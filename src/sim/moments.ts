import { ticks } from '../data/balance';
import { foesAround } from './combat';
import { lucky } from './damage';
import { isBuilding, type Unit } from './state';
import type { Moment } from './types';
import { gap, type Target, unitDef, type World } from './world';
import { work } from './work';

/** A time that never comes, for what happens once in a life. */
const NEVER = Number.MAX_SAFE_INTEGER;

/** Something has happened to a unit. Its own traits may answer, and what its player's buildings give to all. `other` is whom it killed or who struck it. */
export function happen(w: World, when: Moment['when'], unit: Unit, other?: Target): void {
  const own = unitDef(unit).traits?.moments ?? [], gifts = w.gifts[unit.owner] ?? [];
  own.forEach((moment, i) => {
    if (moment.when !== when || w.state.tick < unit.rested[i] || !comes(w, moment, unit, other)) return;
    if (when === 'low') unit.rested[i] = NEVER;
    else if (moment.rests) unit.rested[i] = w.state.tick + ticks(moment.rests);
    enact(w, moment, unit, other);
  });
  for (const moment of gifts) if (moment.when === when && comes(w, moment, unit, other)) enact(w, moment, unit, other);
}

function comes(w: World, { near, chance }: Moment, unit: Unit, other?: Target): boolean {
  if (near !== undefined && !(other && gap(unit.x, unit.y, unitDef(unit).radius, other) <= near)) return false;
  return chance === undefined || lucky(w, chance);
}

function enact(w: World, moment: Moment, unit: Unit, other?: Target): void {
  const { when, to, radius = 0, summon, leap } = moment, middle = when === 'kill' && other ? other : unit;
  if (radius > 0 || summon) w.events.push({ type: 'moment', x: middle.x, y: middle.y, radius, helps: to === 'self' || to === 'allies' });
  for (const body of WHOM[to](w, unit, middle, radius, other)) work(w, { by: unit, to: body }, moment);
  if (leap) leapBack(w, unit, leap);
}

const WHOM: Record<Moment['to'], (w: World, unit: Unit, middle: Target, radius: number, other?: Target) => Target[]> = {
  self: (_, unit) => [unit],
  other: (_w, _u, _m, _r, other) => (other && other.hp > 0 ? [other] : []),
  foes: (w, unit, middle, radius) => foesAround(w, unit.team, middle, radius),
  allies: (w, unit, middle, radius) => w.state.units.filter((u) => u.team === unit.team && u !== unit && u.hp > 0 && gap(middle.x, middle.y, 0, u) <= radius),
};

/** Straight back towards its own side, as far as the ground is free. */
function leapBack(w: World, unit: Unit, far: number): void {
  const step = unit.team === 0 ? -0.5 : 0.5;
  for (let gone = 0; gone < far && w.ground.free(unit.x + step, unit.y); gone += 0.5) unit.x += step;
  unit.target = 0;
}

/** Who struck, if it is still there. */
export const struck = (w: World, unit: Target, by: number): void => { if (!isBuilding(unit) && unit.hp > 0) happen(w, 'struck', unit, w.living(by)); };
