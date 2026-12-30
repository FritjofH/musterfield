import { BUILDINGS, FACTIONS, UNITS } from '../factions';
import { sentBy } from '../sim/sends';
import { edge } from '../sim/bots/scout';

const SHOWN = 4;

/** Every kind of soldier that a building sends out, with that building and its faction. */
export const SENT = Object.values(FACTIONS).flatMap((f) => Object.keys(f.buildings).flatMap((kind) => { return sentBy(BUILDINGS[kind]).map(([unit]) => ({ unit, kind, faction: f.id })); }));

/** How a kind fares for the same gold: above 1 it wins. Twice as many are worth more than twice as much, since they all fight at once. */
export const faresFor = (a: string, b: string) => edge(UNITS[a], UNITS[b]) * (UNITS[b].bounty / UNITS[a].bounty) ** 2;

const fighters = SENT.filter((s) => UNITS[s.unit].role !== 'siege');
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
const strength = new Map(SENT.map(({ unit }) => [unit, mean(fighters.map((s) => Math.log(faresFor(unit, s.unit))))]));

/**
 * Whom a soldier beats, and who beats it. Those that stand out come first: a name that beats everybody says little about this one.
 * Siege engines are left out, since anybody who reaches one beats it.
 */
export function rivals(unit: string): { beats: typeof SENT; fears: typeof SENT } {
  const all = fighters.filter((s) => s.unit !== unit).map((s) => { const fares = Math.log(faresFor(unit, s.unit)); return { s, fares, special: fares - strength.get(unit)! + strength.get(s.unit)! }; }).sort((a, b) => b.special - a.special);
  return { beats: all.filter((x) => x.fares > 0).slice(0, SHOWN).map((x) => x.s), fears: all.filter((x) => x.fares < 0).slice(-SHOWN).reverse().map((x) => x.s) };
}
