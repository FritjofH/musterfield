import type { Unit } from './state';
import type { Attack } from './types';
import { flies, gap, isFoe, sizeOf, type Target, unitDef, type World } from './world';

/** How far fighters look for enemies, beyond what their weapon reaches. */
export const SIGHT = 8;
const MELEE = 1.5, CROWDED = 2.5, TRIES = 4;

export const isMelee = (attack: Attack) => attack.range < MELEE;

export function canHit(attack: Attack, body: Target): boolean {
  if ('half' in body) return attack.hits.buildings === true;
  return !body.hidden && (flies(body) ? attack.hits.air === true : attack.hits.ground === true);
}

/** What it strikes this one with: the second weapon only when the first cannot. */
export const weaponOf = ({ attack, other }: { attack: Attack; other?: Attack }, to: Target): Attack => (other && !canHit(attack, to) && canHit(other, to) ? other : attack);

const mayStrike = (team: number, attack: Attack, body: Target) => isFoe(body, team) && canHit(attack, body);

/** How many can stand around something and strike it. */
const placesAt = (body: Target) => Math.floor(2 + sizeOf(body) * 9);

/** Only engines have such a limit. Everybody else may even stand in the target. */
export const isTooNear = ({ least }: Attack, far: number) => least !== undefined && far < least;

interface Found { body: Target; cost: number }
const found: Found[] = [];

/** Who looks for a target, and how far. */
interface Search { unit: Unit; attack: Attack; radius: number; reach: number }

const shuns = (w: World, unit: Unit, body: Target) => body.id === unit.shunned && w.state.tick < unit.shunUntil;

function consider(w: World, { unit, attack, radius, reach }: Search, body: Target): void {
  if (!mayStrike(unit.team, attack, body) || shuns(w, unit, body)) return;
  const far = gap(unit.x, unit.y, radius, body);
  if (far > reach || isTooNear(attack, far)) return;
  found.push({ body, cost: far + (isMelee(attack) && body.id !== unit.target ? queue(w, body) : 0) });
}

/** What it costs to come late to somebody who is surrounded already. */
function queue(w: World, body: Target): number {
  const over = (w.crowd.get(body.id) ?? 0) - placesAt(body);
  return over >= 0 ? CROWDED * (over + 1) : 0;
}

function reachable(w: World, { unit, attack }: Search, { body, cost }: Found): boolean {
  if (cost <= attack.range || flies(unit)) return true;
  return w.ground.clear(unit, body, body.id);
}

function pick(w: World, search: Search): Target | null {
  found.sort((a, b) => a.cost - b.cost || a.body.id - b.body.id);
  for (let i = 0; i < found.length && i < TRIES; i++) if (reachable(w, search, found[i])) return found[i].body;
  return null;
}

/** The nearest enemy that can be hit and walked to. Buildings only when there is nobody to fight, and the second weapon only when there is nobody for the first. */
export function findTarget(w: World, unit: Unit): Target | null {
  const { attack, other } = unitDef(unit), weapons = other ? [attack, other] : [attack];
  for (const look of [fighterFor, wallFor]) for (const weapon of weapons) {
    const target = look(w, unit, weapon);
    if (target) return target;
  }
  return null;
}

const searchWith = (unit: Unit, attack: Attack): Search => ({ unit, attack, radius: unitDef(unit).radius, reach: Math.max(SIGHT, attack.range) });

function fighterFor(w: World, unit: Unit, attack: Attack): Target | null {
  const search = searchWith(unit, attack);
  found.length = 0;
  w.hash.near(unit.x, unit.y, search.reach + 1, (body) => consider(w, search, body));
  return pick(w, search);
}

function wallFor(w: World, unit: Unit, attack: Attack): Target | null {
  if (!attack.hits.buildings) return null;
  const search = searchWith(unit, attack);
  found.length = 0;
  for (const b of w.state.buildings) consider(w, search, b);
  return pick(w, search);
}

/** For towers and castles, which stay where they are. */
export function nearestTo(w: World, from: Target, attack: Attack): Target | null {
  const size = sizeOf(from), reach = attack.range + size;
  let best: Target | null = null, least = Infinity;
  w.hash.near(from.x, from.y, reach + 1, (other) => {
    if (!mayStrike(from.team, attack, other)) return;
    const far = gap(from.x, from.y, size, other);
    if (far <= attack.range && far < least) { least = far; best = other; }
  });
  return best;
}
