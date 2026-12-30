import type { Looks } from '../render/looks';
import { BEASTS_LOOKS } from './beasts/looks';
import { BLIGHT_LOOKS } from './blight/looks';
import { CLANS_LOOKS } from './clans/looks';
import { DEEP_LOOKS } from './deep/looks';
import { DUNES_LOOKS } from './dunes/looks';
import { ELEMENTS_LOOKS } from './elements/looks';
import { ELVES_LOOKS } from './elves/looks';
import { FOREST_LOOKS } from './forest/looks';
import { FOUNDRY_LOOKS } from './foundry/looks';
import { INFERNAL_LOOKS } from './infernal/looks';
import { KINGDOM_LOOKS } from './kingdom/looks';
import { MONASTERY_LOOKS } from './monastery/looks';
import { NORTHERN_LOOKS } from './northern/looks';
import { UNDEAD_LOOKS } from './undead/looks';

/** How everything of all factions looks. Apart from the data, so that the rules never load it. */
export const ALL_LOOKS: Record<string, Looks> = {
  kingdom: KINGDOM_LOOKS, undead: UNDEAD_LOOKS, northern: NORTHERN_LOOKS, forest: FOREST_LOOKS, clans: CLANS_LOOKS, infernal: INFERNAL_LOOKS, deep: DEEP_LOOKS, elements: ELEMENTS_LOOKS, elves: ELVES_LOOKS, beasts: BEASTS_LOOKS, blight: BLIGHT_LOOKS, dunes: DUNES_LOOKS, monastery: MONASTERY_LOOKS, foundry: FOUNDRY_LOOKS,
};
const all = Object.values(ALL_LOOKS);
export const LOOKS: Looks = { units: Object.assign({}, ...all.map((l) => l.units)), buildings: Object.assign({}, ...all.map((l) => l.buildings)) };
