import type { Role } from '../sim/types';

/** A colour rule. The first one that fits decides; without one the model keeps its own colour. */
export interface Dye {
  /** Parts of the model by name, or all of them. */
  part?: RegExp;
  /** Material by name, for models without a picture. */
  material?: RegExp;
  /** Range of hue, from 0 to 1. It may pass over 1, as in [0.95, 1.05]. */
  hue?: [number, number];
  /** Range of saturation, and of lightness. */
  strong?: [number, number];
  bright?: [number, number];
  /** The new colour, which keeps the shades of the old one. `team` takes the colour of the team. */
  to: string;
}

/** Turns of one part of a model that has no clips of its own, in degrees at even steps of time. */
export interface Swing { node: string; axis: 'x' | 'y' | 'z'; degrees: number[] }

export interface ModelLook {
  /** The file in the folder of raw art, or in `tools` when it starts with `own/`. Used by `tools/art.ts` only. */
  file: string;
  /** Parts to leave out. */
  without?: RegExp;
  dyes?: Dye[];
  /** Brightens or darkens the whole, and how strong colours are. */
  light?: number;
  vivid?: number;
  /** About how many triangles to keep. */
  triangles?: number;
}

export type Held = NonNullable<UnitLook['holds']>[number];

/** How a unit is drawn. Without a model that loaded, a simple shape for its role stands in. */
export interface UnitLook extends ModelLook {
  /** What it holds, by the bone that holds it. */
  holds?: { file: string; at: string; size?: number; dyes?: Dye[]; /** Stands straight, this far from the bone, whichever way the bone lies. */ upright?: [number, number, number] }[];
  /** Parts that turn in every clip, such as wings that the model did not come with. */
  flaps?: { seconds: number; swings: Swing[] };
  clips: { idle: string; walk: string; attack: string; /** Without one it sinks into the ground. */ death?: string } | Record<'walk' | 'attack', { seconds: number; swings: Swing[] }> & { idle?: { seconds: number; swings: Swing[] } };
  /** Height in cells, and walk cycles per cell so that feet do not slide. */
  height: number;
  stride?: number;
  /** Quarter turns from the direction the model faces to +x. */
  turns?: number;
  /** Share of the attack clip at which the blow lands. */
  lands?: number;
  /** How high it flies. */
  aloft?: number;
  /** What it shoots. */
  shot?: ShotLook;
}
export type ShotLook = 'arrow' | 'bolt' | 'fire' | 'frost' | 'stone' | 'soul' | 'leaf';

/** A building may be put together from several models. `at` is in cells from its middle. */
export interface BuildingLook extends ModelLook { width: number; turn?: number; extras?: (ModelLook & { at: [number, number, number]; width: number; turn?: number })[]; shot?: ShotLook; /** Points at the enemy, while everything else shows its front to the camera. */ aims?: true }

export interface Looks { units: Record<string, UnitLook>; buildings: Record<string, BuildingLook> }

/** The same people drawn larger, with longer steps to match. */
export const sized = (by: number, units: Looks['units']): Looks['units'] =>
  Object.fromEntries(Object.entries(units).map(([name, u]) => [name, { ...u, height: u.height * by, stride: (u.stride ?? STRIDE) / by, ...(u.aloft && { aloft: u.aloft * by }) }]));

/** Walk cycles per cell when a look does not say. */
export const STRIDE = 0.6;

/** Left is blue and right is red, as in most games; both are also told apart by brightness. */
export const TEAM_COLORS = ['#3f8cff', '#ff4b38'];
export const TEAM_NAMES = ['Blue', 'Red'];

export const ROLE_HEIGHT: Partial<Record<Role, number>> = { siege: 1.1, air: 1.2 };

const WORN: Dye[] = [{ material: /Cloth/, to: 'team' }, { material: /Brim|Hem|Feather/, to: '#f0e6c8' }, { material: /Horn/, to: '#c09a5c' }, { material: /Wood/, to: '#7a5a3c' }];
/** What our own grand parts are made of, unless somebody asks for another colour. */
const STUFF: Record<string, string> = { Gold: '#e6a82a', Glow: '#fff0a0', Steel: '#cdd7e2', Silver: '#dfe6ee', Bone: '#e2d7ba', Dark: '#2b2536', Ice: '#7cc9e8', Snow: '#e9f1f8', Stone: '#b4b8c4', Bark: '#74583a', Moss: '#6f8f45', Leaf: '#4f8f3a', Fern: '#6aa544', Flame: '#ff9d1c' };
export const stuff = (other: Record<string, string> = {}): Dye[] => [...Object.entries(other).map(([name, to]) => ({ material: new RegExp(name), to })), ...WORN, ...Object.entries(STUFF).map(([name, to]) => ({ material: new RegExp(name), to }))];
/** Something of our own to wear on the head or around the neck, mostly in the team's colour, for from above one sees little else of a soldier. */
export const wears = (part: 'band' | 'cap' | 'beret' | 'crown' | 'antlers' | 'crest', more: Partial<Held> = {}): Held => ({ file: `own/${part}.gltf`, at: 'head', upright: [0, 0, 0], dyes: WORN, ...more });
export const drapes = (part: 'mantle' | 'rags' | 'scarf', more: Partial<Held> = {}): Held => ({ file: `own/${part}.gltf`, at: 'chest', upright: [0, 0.27, 0], dyes: WORN, ...more });
/** A cape for legends that drags behind them, and what only legends and their like wear on the head. */
export const cape = (part: 'cape' | 'train', other?: Record<string, string>, more: Partial<Held> = {}): Held => ({ file: `own/${part}.gltf`, at: 'hips', upright: [0, 0.56, 0], dyes: stuff(other), ...more });
export const crowned = (part: 'halo' | 'dawncrown' | 'palecrown' | 'horns' | 'winter' | 'shards' | 'moonhorns', other?: Record<string, string>, more: Partial<Held> = {}): Held => ({ file: `own/${part}.gltf`, at: 'head', upright: [0, 0, 0], dyes: stuff(other), ...more });
export const blanket = (at: string, size: number, upright: [number, number, number]): Held => ({ file: 'own/blanket.gltf', at, size, upright, dyes: WORN });

type Extra = NonNullable<BuildingLook['extras']>[number];
/** A tall banner of our own, and a pointed roof for a tower. */
export const standard = (x: number, z: number, width = 0.7, file: 'standard' | 'tatters' = 'standard'): Extra => ({ file: `own/${file}.gltf`, dyes: WORN, at: [x, 0, z], width });
export const roof = (x: number, y: number, z: number, width: number): Extra => ({ file: 'own/roof.gltf', dyes: WORN, at: [x, y, z], width });
/** Any other part of our own on a building. */
export const own = (file: string, width: number, at: [number, number, number], other?: Record<string, string>, turn = 0): Extra => ({ file: `own/${file}.gltf`, dyes: stuff(other), at, width, turn });
