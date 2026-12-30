import { CASTLE, STURDY, TREASURY } from '../data/balance';
import type { BuildingDef, Faction, UnitDef } from '../sim/types';
import { CLANS } from './clans/data';
import { INFERNAL } from './infernal/data';
import { DEEP } from './deep/data';
import { ELEMENTS } from './elements/data';
import { ELVES } from './elves/data';
import { BLIGHT } from './blight/data';
import { DUNES } from './dunes/data';
import { MONASTERY } from './monastery/data';
import { FOUNDRY } from './foundry/data';
import { BEASTS } from './beasts/data';
import { FOREST } from './forest/data';
import { KINGDOM } from './kingdom/data';
import { NORTHERN } from './northern/data';
import { UNDEAD } from './undead/data';

const all = [KINGDOM, UNDEAD, NORTHERN, FOREST, CLANS, INFERNAL, DEEP, ELEMENTS, ELVES, BEASTS, BLIGHT, DUNES, MONASTERY, FOUNDRY];
export const FACTIONS: Record<string, Faction> = Object.fromEntries(all.map((f) => [f.id, f]));
export const UNITS: Record<string, UnitDef> = Object.assign({}, ...all.map((f) => f.units));
const sturdy = (list: Record<string, BuildingDef>) => Object.fromEntries(Object.entries(list).map(([kind, def]) => [kind, { ...def, hp: Math.round(def.hp * STURDY) }]));
export const BUILDINGS: Record<string, BuildingDef> = Object.assign({ castle: CASTLE }, sturdy({ treasury: TREASURY }), ...all.map((f) => sturdy(f.buildings)));

/** What a player of this faction may build from nothing, in the order of the menu: soldiers, tower and treasury, and after them what is special. */
export function menuOf(faction: string): string[] {
  const all = Object.keys(FACTIONS[faction].buildings).filter((k) => !BUILDINGS[k].upgradeOnly), isSpecial = (k: string) => BUILDINGS[k].role === 'special';
  return [...all.filter((k) => !isSpecial(k)), 'treasury', ...all.filter(isSpecial)];
}
