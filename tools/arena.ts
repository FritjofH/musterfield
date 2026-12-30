/**
 * Lets every kind of soldier fight every other kind for the same gold, both with the same escort, and shows who is worth the price:
 * `npm run arena -- <rounds> [fit]`. A score of 0 is fair, 1 wins everything and loses nobody. With `fit` it also changes health and damage
 * between the rounds until all are fair, and prints what they should be. Each round, every kind meets a dozen others.
 */
import { FACTIONS, UNITS } from '../src/factions';
import { valueAgainst } from '../src/sim/bots/scout';
import { Game } from '../src/sim/game';
import { spawnUnit } from '../src/sim/spawn';
import { random } from '../src/sim/state';
import type { BuildingDef } from '../src/sim/types';

const GOLD = 900, WAVES = 4, APART = 8, LONGEST = 75, OPPONENTS = 12, MIDDLE = 42;
/** Those who are there for walls or flyers have to be worse in the field. */
const GOALS: Record<string, number> = { siege: -0.35, antiair: 0 };

interface Kind { unit: string; def: BuildingDef; faction: string; gold: number; perWave: number; worth: number }

/** An upgrade costs what the building under it did too. */
function kinds(): Kind[] {
  return Object.entries(FACTIONS).flatMap(([faction, { buildings }]) => Object.entries(buildings).filter(([, d]) => d.unit).map(([kind, def]) => {
    const before = Object.values(buildings).find((d) => d.upgrades?.includes(kind)), gold = def.gold + (before?.gold ?? 0);
    const worth = (gold * def.spawnTime!) / 60;
    return { unit: def.unit!, def, faction, gold, worth, perWave: GOLD / worth / WAVES };
  }));
}

/** What stands of a side when it is over, minus what stands of the other, as a share of what each sent. */
function fight(a: Kind, b: Kind, seed: number): number {
  const game = Game.start({ seed, seats: [0, 1].map((team) => ({ team, faction: 'kingdom' })) }), { state, world } = game, sides = [a, b], sent = [0, 0];
  const place = (kind: string, team: number, i: number) => spawnUnit(world, kind, team, MIDDLE + (team === 0 ? -1 : 1) * (7 + (i >> 3)), 12.5 + (i % 8));
  // Any escort suits some better than others, so it is another one every time.
  const any = (from: Kind[]) => from[Math.floor(random(state) * from.length)].unit, escorts = [any(fronts), any(fronts), any(archers), any(archers)];
  const wave = () => sides.forEach((kind, team) => {
    escorts.forEach((escort, i) => place(escort, team, i * 2));
    const many = Math.floor(kind.perWave + random(state));
    for (let i = 0; i < many; i++) place(kind.unit, team, i + 8);
    sent[team] += many * kind.worth;
  });
  for (let t = 0; t < LONGEST * 20; t++) {
    if (t < WAVES * APART * 20 && t % (APART * 20) === 0) wave();
    game.tick();
    world.events.length = 0;
    if (t > WAVES * APART * 20 && t % 20 === 0 && [0, 1].some((team) => !state.units.some((u) => u.team === team))) break;
  }
  const left = sides.map((kind, team) => state.units.reduce((sum, u) => sum + (u.team === team && u.kind === kind.unit ? (kind.worth * u.hp) / UNITS[u.kind].hp : 0), 0) / Math.max(1, sent[team]));
  const all = [0, 1].map((team) => state.units.some((u) => u.team === team));
  // Those who wiped the enemy out did well even when they themselves are few.
  return Math.max(-1, Math.min(1, left[0] - left[1] + (all[0] && !all[1] ? 0.3 : 0) - (all[1] && !all[0] ? 0.3 : 0)));
}

const list = kinds(), fronts = list.filter((k) => k.def.role === 'melee' && k.gold < 300), archers = list.filter((k) => k.def.role === 'ranged' && k.gold < 300), factor = new Map(list.map((k) => [k.unit, 1])), before = new Map(list.map((k) => [k.unit, structuredClone(UNITS[k.unit])]));
const [rounds, fit] = [Number(process.argv[2] ?? 3), process.argv[3] === 'fit'], dice = { rng: Number(process.argv[4] ?? 7) };
const guess = (a: Kind, b: Kind) => { const v = (x: Kind, y: Kind) => valueAgainst(x.def, new Map([[y.unit, 1]])); return Math.log(v(a, b) / v(b, a)); };
let scores = new Map<string, number[]>(), guesses = new Map<string, number[]>();

function round(): void {
  for (const a of list) for (let i = 0; i < OPPONENTS / 2; i++) {
    const b = list[Math.floor(random(dice) * list.length)], result = fight(a, b, Math.floor(random(dice) * 1e6)), thought = guess(a, b);
    if (a === b) continue;
    for (const [who, sign] of [[a, 1], [b, -1]] as const) { (scores.get(who.unit) ?? scores.set(who.unit, []).get(who.unit)!).push(result * sign); (guesses.get(who.unit) ?? guesses.set(who.unit, []).get(who.unit)!).push(thought * sign); }
  }
}
const mean = (l: number[] = []) => l.reduce((x, y) => x + y, 0) / Math.max(1, l.length);

function adjust(step: number): void {
  for (const { unit, def } of list) {
    const by = 1 - step * (mean(scores.get(unit)) - (GOALS[def.role] ?? 0)), was = before.get(unit)!, now = UNITS[unit], f = Math.max(0.5, Math.min(1.8, factor.get(unit)! * by));
    if (def.role === 'antiair') continue;
    factor.set(unit, f);
    now.hp = Math.round((was.hp * f) / 5) * 5;
    now.attack.damage = was.attack.damage.map((d) => Math.round(d * f)) as [number, number];
    const spells = [...(was.traits?.spells ?? []), ...(was.traits?.procs ?? [])];
    [...(now.traits?.spells ?? []), ...(now.traits?.procs ?? [])].forEach((s, i) => { if (spells[i].damage) s.damage = Math.round(spells[i].damage * f); });
  }
}

for (let r = 0; r < rounds; r++) {
  if (fit) { scores = new Map(); guesses = new Map(); }
  round();
  if (fit) { console.error(`round ${r + 1}: off by ${mean(list.map((k) => Math.abs(mean(scores.get(k.unit)) - (GOALS[k.def.role] ?? 0)))).toFixed(3)}`); if (r < rounds - 1) adjust(0.5 / (1 + r * 0.15)); }
}
for (const k of [...list].sort((a, b) => mean(scores.get(b.unit)) - mean(scores.get(a.unit)))) {
  const { hp, attack } = UNITS[k.unit];
  console.log(`${k.faction.padEnd(9)} ${k.unit.padEnd(15)} ${k.def.role.padEnd(8)} ${String(k.gold).padStart(4)} gold  score ${mean(scores.get(k.unit)).toFixed(2).padStart(5)}  bot thinks ${mean(guesses.get(k.unit)).toFixed(2).padStart(5)}  x${factor.get(k.unit)!.toFixed(2)}  hp ${hp} damage ${attack.damage.join('-')}`);
}
