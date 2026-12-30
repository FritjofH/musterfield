import { armorShare, DAMAGE } from '../../data/damage';
import { ticks } from '../../data/balance';
import { BUILDINGS, FACTIONS, UNITS } from '../../factions';
import type { Game } from '../game';
import { sentBy } from '../sends';
import type { Attack, BuildingDef, Traits, UnitDef } from '../types';

/** How much of each kind of unit a team sends out, in units per minute. */
export type Army = Map<string, number>;

export function armyOf(game: Game, team: number): Army {
  const army: Army = new Map();
  for (const b of game.state.buildings) {
    const def = BUILDINGS[b.kind];
    if (b.team === team && def.spawnTime) for (const [unit, many] of sentBy(def)) army.set(unit, (army.get(unit) ?? 0) + (many * 60) / def.spawnTime);
  }
  return army;
}

/** How many seconds pass, more or less, before somebody who strikes only once does so. */
const LIVES = 30;
/** Blows at one target before it falls, more or less. */
const BLOWS = 4;

export function dps({ attack, traits = {} }: UnitDef): number {
  if (attack.once) return (attack.damage[0] + attack.damage[1]) / 2 / LIVES;
  const crit = traits.crit ? 1 + traits.crit.chance * (traits.crit.times - 1) : 1;
  const spells = (traits.spells ?? []).reduce((sum, s) => sum + ((s.damage ?? 0) * (s.radius ? 2.5 : 1)) / s.cooldown, 0);
  // Those behind the front line all fight at once.
  const afar = 1 + Math.min(attack.range, 8) * 0.07;
  return ((mean(attack) + rising(traits)) / attack.cooldown) * crit * widthOf(traits) * afar + spells;
}

const mean = ({ damage: [least, most] }: Attack) => (least + most) / 2;
const rising = ({ ramp }: Traits) => (ramp ? Math.min(ramp.most, ramp.add * BLOWS) / 2 : 0);
/** How many a blow hits, more or less. */
const widthOf = ({ splash, cleave, line, multishot = 0 }: Traits) => (splash ? 1.8 : 1 + (cleave?.share ?? 0) * 1.5 + (line?.share ?? 0) + multishot * 0.7);

export const toughness = (unit: UnitDef) => (unit.hp / armorShare(unit.armor)) * (1 + (unit.traits?.evade ?? 0) + (unit.traits?.guard?.ranged ?? 0) * 0.5);

const strikes = (attack: Attack | undefined, b: UnitDef) => (b.flying ? attack?.hits.air : attack?.hits.ground) === true;
/** What it would strike the other with, if with anything. */
const against = (a: UnitDef, b: UnitDef) => [a.attack, a.other].find((attack) => strikes(attack, b));

/** Which share of the other it takes in a second. */
function harm(a: UnitDef, b: UnitDef): number {
  const attack = against(a, b);
  if (!attack) return 0.02 / 60;
  return (dps({ ...a, attack }) * DAMAGE[attack.type][b.armorType] * (b.flying ? (a.traits?.hunts ?? 1) : 1)) / toughness(b);
}

/** How well one kind of unit fares against another: above 1 it wins the exchange. */
export function edge(a: UnitDef, b: UnitDef): number {
  const deals = harm(a, b), takes = harm(b, a);
  return Math.max(0.05, Math.min(12, deals / takes));
}

/** Share of an army's gold that is in units for which something holds. */
export function shareOf(army: Army, holds: (unit: UnitDef) => boolean): number {
  let part = 0, whole = 0;
  for (const [kind, many] of army) {
    const worth = many * UNITS[kind].bounty;
    whole += worth;
    if (holds(UNITS[kind])) part += worth;
  }
  return whole === 0 ? 0 : part / whole;
}

const fares = (unit: UnitDef, other: UnitDef) => Math.sqrt(edge(unit, other));

/**
 * How well a building's unit does against this army, compared to how it does against everybody: 1 is no better than usual. Prices are fair,
 * which `tools/arena.ts` sees to, so a bot need not judge how strong a unit is, only whom it suits.
 */
export function valueAgainst(def: BuildingDef, enemy: Army): number {
  const sent = sentBy(def);
  return sent.reduce((sum, [kind, many]) => sum + many * suitsAgainst(kind, enemy), 0) / Math.max(1, sent.reduce((sum, [, many]) => sum + many, 0));
}

function suitsAgainst(name: string, enemy: Army): number {
  const unit = UNITS[name];
  let sum = 0, weight = 0;
  for (const [kind, many] of enemy) { const gold = many * UNITS[kind].bounty; sum += gold * fares(unit, UNITS[kind]); weight += gold; }
  return weight === 0 ? 1 : sum / weight / usual(name);
}

const known = new Map<string, number>();
/** How a unit does against everybody. It never changes, so it is worked out once. */
function usual(kind: string): number {
  const all = Object.values(UNITS), found = known.get(kind) ?? all.reduce((sum, other) => sum + fares(UNITS[kind], other), 0) / all.length;
  known.set(kind, found);
  return found;
}

/** What a building cost with all that it was before. */
export function costOf(kind: string): number {
  const before = Object.keys(BUILDINGS).find((k) => BUILDINGS[k].upgrades?.includes(kind));
  return BUILDINGS[kind].gold + (before ? costOf(before) : 0);
}

const power = (army: Army) => [...army].reduce((sum, [kind, many]) => sum + many * UNITS[kind].bounty, 0);

/** How open the way to the enemy castle is: 0 when their army is at least half of ours, 1 when they have none. */
export function openness(own: Army, enemy: Army): number {
  const ours = power(own), theirs = power(enemy);
  return ours === 0 ? 0 : Math.max(0, 1 - (2 * theirs) / ours);
}

const wallsPerSecond = (unit: UnitDef) => (unit.attack.hits.buildings ? dps(unit) * DAMAGE[unit.attack.type].fortified * (unit.traits?.raze ?? 1) : 0);

/** How much damage a building's soldiers do to walls, for their price, where 1 is what a common swordsman does. */
export function valueAgainstWalls(kind: string): number {
  const def = BUILDINGS[kind];
  if (!def.spawnTime) return 0;
  return (sentBy(def).reduce((sum, [unit, many]) => sum + many * wallsPerSecond(UNITS[unit]), 0) * 60) / def.spawnTime / costOf(kind) / SWORDS;
}
/** A militia hall's 9.4 damage per second to walls, six times a minute, for 100 gold. */
const SWORDS = 0.56;

export const defsOf = (faction: string) => FACTIONS[faction].buildings;
export const seconds = (game: Game) => game.state.tick / ticks(1);
