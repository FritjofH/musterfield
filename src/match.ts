import { TICKS } from './data/balance';
import { Bot } from './sim/bots/bot';
import { armyOf } from './sim/bots/scout';
import type { StyleName } from './sim/bots/styles';
import type { Command } from './sim/command';
import { incomeOf } from './sim/economy';
import { Game, type Seat, type Setup } from './sim/game';
import { UNITS } from './factions';

export interface MatchSetup { seed: number; seats: Seat[]; rules?: Setup['rules']; /** Who plays each seat; null is the person here. */ bots: (StyleName | null)[] }
/** One moment of a match, for the curves on the end page. */
export interface Sample { income: number[]; army: number[] }

const SAMPLE_EVERY = 10, MOST_AT_ONCE = 12;

/** A running match: the game, those who play it, and its clock. All commands pass `submit`, which is where a network would sit. */
export class Match {
  readonly game: Game;
  readonly samples: Sample[] = [];
  /** The seat of the person here, or 0 when bots play each other. */
  readonly me: number;
  readonly watching: boolean;
  speed = 1;
  paused = false;
  private debt = 0;
  private readonly bots: { seat: number; bot: Bot }[];

  constructor(readonly setup: MatchSetup) {
    this.game = Game.start(setup);
    this.me = Math.max(0, setup.bots.indexOf(null));
    this.watching = !setup.bots.includes(null);
    this.bots = setup.bots.flatMap((style, seat) => (style ? [{ seat, bot: new Bot(this.game, seat, style) }] : []));
  }

  get over(): boolean { return this.game.state.winner !== null; }
  get running(): boolean { return !this.paused && !this.over; }
  /** How far the clock is into the next tick, to draw what moves in between. */
  get alpha(): number { return Math.min(1, this.debt); }
  /** How fast animations go. They follow the soldiers, or feet would slide. */
  get pace(): number { return this.paused ? 0 : this.over ? 1 : this.speed; }

  submit(command: Command): string | null { return this.watching ? 'You are only watching.' : this.game.dispatch(this.me, command); }

  advance(dt: number): void {
    if (!this.running) return;
    this.debt += dt * this.speed * TICKS;
    // After a hitch it goes on from where it is, rather than rush to catch up.
    if (this.debt > MOST_AT_ONCE) this.debt = MOST_AT_ONCE;
    for (; this.debt >= 1 && !this.over; this.debt--) this.step();
  }

  step(): void {
    const { game } = this, moves = this.bots.map(({ bot }) => bot.move());
    moves.forEach((move, i) => { if (move) game.dispatch(this.bots[i].seat, move); });
    game.tick();
    if (game.state.tick % (SAMPLE_EVERY * TICKS) === 0) this.samples.push(this.sample());
  }

  private sample(): Sample {
    const { game } = this, worth = (team: number) => [...armyOf(game, team)].reduce((sum, [kind, many]) => sum + many * UNITS[kind].bounty, 0);
    return { income: game.state.players.map((_, i) => incomeOf(game.state, i)), army: game.state.teams.map((_, i) => worth(i)) };
  }
}
