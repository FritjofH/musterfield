/** Plays matches between armies with different weights on their soldiers, and prints a line per match. Started by `tools/armies.mjs`. */
import { BUILDINGS, FACTIONS, UNITS } from '../src/factions';
import { autoplay, type BotSeat } from '../src/sim/autoplay';
import { BASE } from '../src/sim/bots/styles';
import type { Game } from '../src/sim/game';
import { random } from '../src/sim/state';
import type { BuildingDef } from '../src/sim/types';

const ARMIES = ['mixed', 'melee', 'ranged', 'magic', 'air', 'siege'] as const, NAMES = Object.keys(FACTIONS);
const PAIRS = NAMES.flatMap((a, i) => NAMES.slice(i).map((b) => [a, b])).flatMap((p) => (p[0] === p[1] ? [p] : [p, p]));
/** How much more it likes the soldiers of its kind, and how far its liking for each single one goes up and down. */
const LEANS = 5, SPREAD = 0.7;

function kindOf(def: BuildingDef): string {
  const unit = UNITS[def.unit as string];
  if (unit.flying) return 'air';
  if (def.role === 'siege') return 'siege';
  if (unit.attack.range < 1.5) return 'melee';
  return def.role === 'caster' || def.role === 'support' ? 'magic' : 'ranged';
}

const [first, count] = process.argv.slice(2).map(Number), dice = { rng: 0 };
const bell = () => Math.sqrt(-2 * Math.log(1 - random(dice))) * Math.cos(2 * Math.PI * random(dice));

function seatOf(faction: string) {
  const army = ARMIES[Math.floor(random(dice) * ARMIES.length)], luck: Record<string, number> = {}, likes: Record<string, number> = {};
  for (const [kind, def] of Object.entries(BUILDINGS)) if (def.unit && kind in FACTIONS[faction].buildings) {
    luck[kind] = bell();
    likes[kind] = Math.exp(luck[kind] * SPREAD) * (kindOf(def) === army ? LEANS : 1);
  }
  const seat: BotSeat = { faction, style: { ...BASE, likes, variety: army === 'mixed' ? 0.9 : 0.5, siege: army === 'siege' ? 0.6 : 0.2 } };
  return { faction, army, luck, seat };
}

/** Gold that stands in each kind of building, looked at all through the match. */
function look(game: Game, sums: Record<string, number>[]): void {
  for (const b of game.state.buildings) if (BUILDINGS[b.kind]?.unit) sums[b.owner][b.kind] = (sums[b.owner][b.kind] ?? 0) + b.gold;
}

for (let seed = first; seed < first + count; seed++) {
  dice.rng = (seed * 2654435761) >>> 0;
  const pair = PAIRS[seed % PAIRS.length], sides = (Math.floor(seed / PAIRS.length) % 2 ? [pair[1], pair[0]] : pair).map(seatOf), sums: Record<string, number>[] = [{}, {}];
  try {
    const { state } = autoplay(seed, [sides[0].seat, sides[1].seat], 200, undefined, (game) => look(game, sums));
    console.log(JSON.stringify({ seed, minutes: state.tick / 1200, winner: state.winner, sides: sides.map(({ faction, army, luck }, i) => ({ faction, army, luck, gold: sums[i] })) }));
  } catch (error) { console.log(JSON.stringify({ seed, broken: String(error) })); }
}
