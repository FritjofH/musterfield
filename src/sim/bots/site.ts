import { BUILDINGS } from '../../factions';
import { whyNotHere } from '../build';
import type { Game } from '../game';

const DEPTH: Record<string, number> = { tower: 20, melee: 15, ranged: 13, antiair: 13, siege: 11, caster: 11, support: 13, air: 9, special: 3, economy: 3 };

/** A free plot, near the front for what fights and at the back for what does not. Leaves a lane free between rows. */
export function siteFor(game: Game, player: number, kind: string): { x: number; y: number } | null {
  const { world, state } = game, { board } = world, { team } = state.players[player], side = board.sides[team], want = DEPTH[BUILDINGS[kind].role] ?? 12;
  let best: { x: number; y: number } | null = null, least = Infinity;
  for (let depth = 1; depth < side.to - side.from; depth += board.plot) for (let y = 1; y < board.height; y += board.plot) {
    if (y % 6 === 3 || depth % 6 === 5) continue;
    const x = team === 0 ? depth : board.width - depth, cost = Math.abs(depth - want) * 1.3 + Math.abs(y - side.castle.y);
    if (cost >= least || whyNotHere(world, player, x, y) !== null) continue;
    least = cost;
    best = { x, y };
  }
  return best;
}
