import { TICKS } from './data/balance';
import { Bot } from './sim/bots/bot';
import { armyOf } from './sim/bots/scout';
import type { StyleName } from './sim/bots/styles';
import type { Command } from './sim/command';
import { incomeOf } from './sim/economy';
import { Game, type Seat, type Setup } from './sim/game';
import { UNITS } from './factions';

export interface MatchSetup { seed: number; seats: Seat[]; rules?: Setup['rules']; /** Who plays each seat; null is a person. */ bots: (StyleName | null)[]; /** What the people are called, where there are several. */ names?: (string | null)[] }
/** One moment of a match by team, for the curves on the end page. */
export interface Sample { income: number[]; army: number[] }

const SAMPLE_EVERY = 10, MOST_AT_ONCE = 12;

export type BuildCommand = Extract<Command, { type: 'build' }>;
export interface Notice { text: string; share?: number }

/** The game, and the bots in it. */
export class Round {
  readonly game: Game;
  readonly samples: Sample[] = [];
  private readonly bots = new Map<number, Bot>();

  constructor(setup: MatchSetup) {
    this.game = Game.start({ ...setup, seats: setup.seats.map((seat, i) => ({ ...seat, bot: setup.bots[i] !== null })) });
    setup.bots.forEach((style, seat) => this.setBot(seat, style));
  }

  /** Lets a bot play a seat from now on, or nobody but its person. */
  setBot(seat: number, style: StyleName | null): void {
    if (style) this.bots.set(seat, new Bot(this.game, seat, style));
    else this.bots.delete(seat);
  }

  step(): void {
    // All of them think before anybody acts, and always in the same order.
    const { game } = this, moves = [...this.bots].sort(([a], [b]) => a - b).map(([seat, bot]) => ({ seat, move: bot.move() }));
    for (const { seat, move } of moves) if (move) game.dispatch(seat, move);
    game.tick();
    if (game.state.tick % (SAMPLE_EVERY * TICKS) === 0) this.samples.push(sampleOf(game));
  }
}

/** What the picture and the interface need to know about a match, wherever its clock is. */
export abstract class Match {
  abstract readonly round: Round;
  /** The seat of the person here, or 0 when bots play each other. */
  abstract readonly me: number;
  abstract readonly paused: boolean;
  /** How far the clock is into the next tick, to draw what moves in between. */
  abstract readonly alpha: number;
  readonly watching: boolean = false;
  /** Whether other people play too. Then nothing here can stop the match or make it faster. */
  readonly shared: boolean = false;
  /** Buildings that were ordered and do not stand yet. */
  get orders(): readonly BuildCommand[] { return []; }
  /** Seats that a bot plays although a person belongs there. */
  readonly away: ReadonlySet<number> = new Set();
  speed = 1;

  constructor(readonly setup: MatchSetup) {}

  get game(): Game { return this.round.game; }
  get samples(): Sample[] { return this.round.samples; }
  get over(): boolean { return this.game.state.winner !== null; }
  get running(): boolean { return !this.paused && !this.over; }
  /** How fast animations go. They follow the soldiers, or feet would slide. */
  get pace(): number { return this.paused ? 0 : this.over ? 1 : this.speed; }

  /** What keeps the match from going on as it should, for the player to read. `share` is how much of it is done. */
  get notice(): Notice | null { return null; }

  /** Returns why it cannot be done, or null. */
  abstract submit(command: Command): string | null;
  /** Returns why not, or null. */
  abstract pause(on: boolean): string | null;
  /** Shows the partner a place. False when there is nobody to show it to. */
  ping(_x: number, _y: number): boolean { return false; }
  abstract advance(dt: number): void;
}

/** A match against bots, or between them, with a clock of its own. */
export class LocalMatch extends Match {
  readonly round: Round;
  readonly me: number;
  override readonly watching: boolean;
  paused = false;
  private debt = 0;

  constructor(setup: MatchSetup) {
    super(setup);
    this.round = new Round(setup);
    this.me = Math.max(0, setup.bots.indexOf(null));
    this.watching = !setup.bots.includes(null);
  }

  get alpha(): number { return Math.min(1, this.debt); }
  submit(command: Command): string | null { return this.watching ? 'You are only watching.' : this.game.dispatch(this.me, command); }
  pause(on: boolean): null { this.paused = on; return null; }

  advance(dt: number): void {
    if (!this.running) return;
    this.debt += dt * this.speed * TICKS;
    // After a hitch it goes on from where it is, rather than rush to catch up.
    if (this.debt > MOST_AT_ONCE) this.debt = MOST_AT_ONCE;
    for (; this.debt >= 1 && !this.over; this.debt--) this.step();
  }

  step(): void { this.round.step(); }
}

function sampleOf(game: Game): Sample {
  const worth = (team: number) => [...armyOf(game, team)].reduce((sum, [kind, many]) => sum + many * UNITS[kind].bounty, 0);
  return { income: game.state.teams.map((_, team) => game.state.players.reduce((sum, p, i) => sum + (p.team === team ? incomeOf(game.state, i) : 0), 0)), army: game.state.teams.map((_, i) => worth(i)) };
}
