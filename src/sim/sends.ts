import { UNITS } from '../factions';
import type { BuildingDef, UnitDef } from './types';

/** Whom a building sends out each time, and how many of each on average. */
export function sentBy({ unit, with: along = [], or = [] }: BuildingDef): [kind: string, many: number][] {
  if (!unit) return [];
  if (or.length > 0) return [unit, ...or].map((kind) => [kind, 1 / (or.length + 1)]);
  const list = new Map<string, number>();
  for (const kind of [unit, ...along]) list.set(kind, (list.get(kind) ?? 0) + 1);
  return [...list];
}

export const strikesUp = ({ attack, other }: UnitDef) => attack.hits.air === true || other?.hits.air === true;
/** Whether anybody that comes out of there can strike flyers. */
export const sendsArchers = (def: BuildingDef) => sentBy(def).some(([kind]) => strikesUp(UNITS[kind]));
