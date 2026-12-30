import { type Board, boardFor, CASTLE_SIZE } from '../data/board';
import { CASTLE_SHARED, RESCUE, RICH_START, START_GOLD, START_TIMBER, ticks } from '../data/balance';
import { build, newBuilding, sell, upgrade } from './build';
import { runBuildings, runCastles } from './buildings';
import { moveShots } from './combat';
import type { Command } from './command';
import { bury, hurt } from './damage';
import { refreshAid } from './aid';
import { runZones } from './zones';
import { payIncome } from './economy';
import { settle } from './movement';
import type { Building, GameState, Player, Rules } from './state';
import { gap, type GameEvent, World } from './world';
import { moveUnits } from './units';

export interface Seat { team: number; faction: string; /** Nobody has to wait until a bot gives up. */ bot?: boolean }
export interface Setup { seed: number; seats: Seat[]; board?: Board; rules?: Partial<Rules> }

const newPlayer = ({ team, faction, bot = false }: Seat, times: number): Player =>
  ({ team, person: !bot, faction, gold: START_GOLD * times, timber: START_TIMBER * times, spent: 0, earned: 0, rescues: 1, rescueBack: 0, dealt: {}, kills: {} });

/** The more players share a castle, the more enemies it has. */
function newCastle({ castle: { x, y } }: Board['sides'][number], team: number, seats: Seat[]): Building {
  const castle = newBuilding({ id: team + 1, owner: seats.findIndex((s) => s.team === team), team, kind: 'castle', x, y, half: CASTLE_SIZE / 2 });
  castle.hp = castle.most = castle.most * (1 + CASTLE_SHARED * (seats.filter((s) => s.team === team).length - 1));
  return castle;
}

export function newState({ seed, seats, board = boardFor(seats.length), rules: { rich = false, legends = true } = {} }: Setup): GameState {
  const castles = board.sides.map((side, team) => newCastle(side, team, seats));
  return {
    version: 1, seed, rng: seed >>> 0, tick: 0, nextId: castles.length + 1, players: seats.map((seat) => newPlayer(seat, rich ? RICH_START : 1)), teams: castles.map(({ id }) => ({ castle: id })),
    buildings: castles, units: [], shots: [], shells: [], zones: [], rules: { rich, legends }, corpses: [], winner: null,
  };
}

/** One match. Everything a player does goes through `dispatch`; the same seed and commands always give the same match. */
export class Game {
  readonly world: World;

  constructor(readonly state: GameState, board: Board = boardFor(state.players.length)) { this.world = new World(state, board); }

  static start(setup: Setup): Game { return new Game(newState(setup), setup.board); }

  /** Returns why it cannot be done, or null when it was. */
  dispatch(player: number, command: Command): string | null {
    if (this.state.winner !== null) return 'The match is over.';
    if (!this.state.players[player]) return 'There is no such player.';
    return this.carryOut(player, command);
  }

  private carryOut(player: number, c: Command): string | null {
    const { world: w } = this;
    switch (c.type) {
      case 'build': return build(w, player, c);
      case 'upgrade': return upgrade(w, player, c.id, c.kind);
      case 'sell': return sell(w, player, c.id);
      case 'rescue': return this.rescue(player, c.x, c.y);
      case 'yield': return this.giveUp(this.state.players[player]);
    }
  }

  /** A team goes on as long as there is a person in it. */
  private giveUp(player: Player): null {
    player.person = false;
    return this.state.players.some((p) => p.person && p.team === player.team) ? null : this.win(1 - player.team);
  }

  /** Takes what has happened since the last time, for drawing and sound. */
  takeEvents(): GameEvent[] {
    const { events } = this.world;
    this.world.events = [];
    return events;
  }

  tick(): void {
    const { state, world: w } = this;
    if (state.winner !== null) return;
    state.tick++;
    payIncome(w);
    this.returnRescues();
    refreshAid(w);
    runBuildings(w);
    moveUnits(w);
    settle(w);
    moveShots(w);
    runZones(w);
    runCastles(w);
    this.judge();
    bury(w);
  }

  /** Strikes down every enemy unit in a circle. One that hits nobody comes back after a while. */
  private rescue(index: number, x: number, y: number): string | null {
    const { state, world: w } = this, player = state.players[index];
    if (player.rescues < 1) return 'Your rescue is spent.';
    player.rescues--;
    w.hash.fill(state.units);
    const hit = state.units.filter((u) => u.team !== player.team && u.hp > 0 && gap(x, y, 0, u) <= RESCUE.radius);
    for (const unit of hit) hurt(w, unit, 99999, 'chaos', { id: 0, kind: 'rescue', owner: index, team: player.team });
    if (hit.length === 0) player.rescueBack = state.tick + ticks(RESCUE.returnsAfter);
    w.events.push({ type: 'rescue', x, y, team: player.team });
    bury(w);
    return null;
  }

  private returnRescues(): void {
    for (const player of this.state.players) if (player.rescueBack === this.state.tick) { player.rescues++; player.rescueBack = 0; }
  }

  /** When both castles fall in one tick, the one that was hit less hard wins, and after that the side that did more damage. */
  private judge(): void {
    const { world: w } = this, [a, b] = [w.castle(0).hp, w.castle(1).hp];
    if (a <= 0 || b <= 0) this.win((a === b ? this.dealt(0) >= this.dealt(1) : a > b) ? 0 : 1);
  }

  private dealt(team: number): number {
    return this.state.players.filter((p) => p.team === team).flatMap((p) => Object.values(p.dealt)).reduce((sum, d) => sum + d, 0);
  }

  private win(team: number): null {
    this.state.winner = team;
    this.world.events.push({ type: 'won', team });
    return null;
  }
}
