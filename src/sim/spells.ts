import { ticks } from '../data/balance';
import { foesAround, inLine } from './combat';
import { spawnUnit } from './spawn';
import type { Corpse, Spot, Unit } from './state';
import type { Spell } from './types';
import { flies, gap, type Target, unitDef, type World } from './world';
import { suits, work } from './work';
import { lay } from './zones';

const HURT = 0.75;

/** Casts the first spell that is ready and has something to do. */
export function cast(w: World, unit: Unit): boolean {
  const spells = unitDef(unit).traits?.spells;
  if (!spells) return false;
  for (let i = 0; i < spells.length; i++) {
    const spell = spells[i];
    const waits = w.state.tick < unit.spells[i] || unit.mana < spell.mana;
    if (waits || !AIMS[spell.aim](w, unit, spell)) continue;
    unit.mana -= spell.mana;
    unit.spells[i] = w.state.tick + ticks(spell.cooldown);
    return true;
  }
  return false;
}

const AIMS: Record<Spell['aim'], (w: World, unit: Unit, spell: Spell) => boolean> = {
  hurtAlly: (w, unit, spell) => help(w, unit, spell, (ally) => (ally.hp < ally.most * HURT ? ally.hp / ally.most : Infinity)),
  fightingAlly: (w, unit, spell) => help(w, unit, spell, (ally) => (ally.target !== 0 && ally !== unit ? gap(unit.x, unit.y, 0, ally) : Infinity)),
  enemy: (w, unit, spell) => curse(w, unit, spell, () => true),
  flyer: (w, unit, spell) => curse(w, unit, spell, flies),
  self: (w, unit, spell) => unit.target !== 0 && done(w, unit, spell),
  corpse: raise,
};

function shown(w: World, unit: Unit, { name, radius = 0 }: Spell, { x, y }: Spot): true {
  w.events.push({ type: 'spell', id: unit.id, name, x, y, radius });
  return true;
}

function help(w: World, unit: Unit, spell: Spell, rank: (ally: Unit) => number): boolean {
  const best = first(alliesAround(w, unit.team, unit, spell.range), rank);
  if (!best) return false;
  for (const ally of spell.radius ? alliesAround(w, unit.team, best, spell.radius) : [best]) bless(w, unit, ally, spell);
  return shown(w, unit, spell, best);
}

/** The one of lowest rank. Whoever has none does not count. */
function first(units: Unit[], rank: (unit: Unit) => number): Unit | null {
  let best: Unit | null = null, least = Infinity;
  for (const unit of units) {
    const cost = rank(unit);
    if (cost < least) { least = cost; best = unit; }
  }
  return best;
}

const isFriend = (unit: Unit, team: number) => unit.team === team && unit.hp > 0;

function alliesAround(w: World, team: number, { x, y }: Spot, radius: number): Unit[] {
  const list: Unit[] = [];
  w.hash.near(x, y, radius, (u) => { if (isFriend(u, team) && gap(x, y, 0, u) <= radius) list.push(u); });
  return list;
}

function bless(w: World, unit: Unit, ally: Unit, spell: Spell): void {
  const { toughen = 0 } = spell;
  ally.most += toughen;
  ally.hp += toughen;
  work(w, { by: unit, to: ally }, spell);
}

/** On itself, when there is somebody to fight. */
function done(w: World, unit: Unit, spell: Spell): true {
  bless(w, unit, unit, spell);
  return shown(w, unit, spell, unit);
}

/** Who has most of the others around it. */
function midst(foes: Unit[], radius: number): Unit {
  const around = foes.map((foe) => foes.filter((other) => gap(foe.x, foe.y, 0, other) <= radius).length);
  return foes[around.indexOf(Math.max(...around))];
}

/** At the enemy with most others around it, when the spell reaches several, or at the first few. */
function curse(w: World, unit: Unit, spell: Spell, isMeant: (foe: Target) => boolean): boolean {
  const { radius, times = 1 } = spell, near = foesAround(w, unit.team, unit, spell.range), foes = near.filter((f) => !('half' in f) && !f.hidden && isMeant(f) && suits(spell, unit.team, f)) as Unit[];
  if (foes.length === 0) return false;
  for (const aim of radius ? [midst(foes, radius)] : foes.slice(0, times)) {
    if (spell.lasts) lay(w, unit, aim, spell, { radius: radius ?? 1, lasts: spell.lasts });
    else for (const foe of reached(w, unit, spell, aim)) work(w, { by: unit, to: foe }, spell);
    shown(w, unit, spell, aim);
  }
  return true;
}

function reached(w: World, unit: Unit, { radius, line }: Spell, aim: Unit): Target[] {
  if (line) return [aim, ...inLine(w, unit, aim, line)];
  return radius ? foesAround(w, unit.team, aim, radius) : [aim];
}

function raise(w: World, unit: Unit, spell: Spell): boolean {
  const { corpses } = w.state, own = spell.raise === 'ally';
  const usable = (c: Corpse) => c.until > w.state.tick && (!own || c.team === unit.team) && gap(c.x, c.y, 0, unit) <= spell.range;
  const at = corpses.findIndex(usable);
  if (at < 0 || !spell.raise) return false;
  const [corpse] = corpses.splice(at, 1);
  const risen = spawnUnit(w, own ? corpse.kind : spell.raise, own ? corpse.owner : unit.owner, corpse.x, corpse.y);
  w.events.push({ type: 'spawn', id: risen.id, from: unit.id });
  return shown(w, unit, spell, corpse);
}
