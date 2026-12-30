import type { Building } from './state';
import type { BuildingDef } from './types';
import { buildingDef, type World } from './world';

/** What a building gets from others that stand near it, added up. */
export interface Aid { hurry: number; power: number; armor: number; newborn: NonNullable<NonNullable<BuildingDef['boost']>['newborn']>[] }
const NONE: Readonly<Aid> = { hurry: 0, power: 0, armor: 0, newborn: [] };
/** However many help it, a wait never gets shorter than this share. */
const LEAST_WAIT = 0.5;

/** Works out anew what buildings give to each other, and to all soldiers of their player. */
export function refreshAid(w: World): void {
  w.gifts = w.state.players.map(() => []);
  w.aid.clear();
  for (const b of w.state.buildings) {
    if (b.building === 0 && b.hp > 0) share(w, b, buildingDef(b));
  }
}

function share(w: World, b: Building, { grants, boost }: BuildingDef): void {
  if (grants) w.gifts[b.owner].push(...grants);
  if (boost) for (const other of around(w, b, boost.radius)) help(w, other, boost);
}

function around(w: World, b: Building, radius = Infinity): Building[] {
  const isNear = ({ x, y }: Building) => Math.sqrt((x - b.x) * (x - b.x) + (y - b.y) * (y - b.y)) <= radius;
  const isHelped = (o: Building) => o.owner === b.owner && o !== b && o.kind !== 'castle';
  return w.state.buildings.filter((o) => isHelped(o) && isNear(o));
}

function help(w: World, b: Building, { hurry = 0, power = 0, armor = 0, newborn }: NonNullable<BuildingDef['boost']>): void {
  const had = aidOf(w, b);
  w.aid.set(b.id, { hurry: had.hurry + hurry, power: had.power + power, armor: had.armor + armor, newborn: newborn ? [...had.newborn, newborn] : had.newborn });
}

export const aidOf = (w: World, { id }: { id: number }): Readonly<Aid> => w.aid.get(id) ?? NONE;
/** Which share of its usual wait is left to a special building. */
export const waitOf = (w: World, b: Building) => Math.max(LEAST_WAIT, 1 - aidOf(w, b).hurry);
