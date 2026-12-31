import type { Effect, StatusKind } from './types';

/** All of a match, as plain data. Things point at each other by id, so it can be saved, sent and compared. Times are ticks. */
export interface GameState {
  version: 1;
  seed: number;
  rng: number;
  tick: number;
  nextId: number;
  players: Player[];
  teams: Team[];
  buildings: Building[];
  units: Unit[];
  shots: Shot[];
  shells: Shell[];
  zones: Zone[];
  rules: Rules;
  corpses: Corpse[];
  /** The team that won, or null while the match goes on. */
  winner: number | null;
}

/** What differs from an ordinary match. */
export interface Rules { rich: boolean; legends: boolean }

export interface Player {
  team: number;
  /** Whether a person plays here who has not given up. */
  person: boolean;
  faction: string;
  gold: number;
  timber: number;
  /** All that was ever spent and earned, for the end page and the bots. */
  spent: number;
  earned: number;
  rescues: number;
  /** When a wasted rescue comes back, or 0. */
  rescueBack: number;
  /** Damage done and gold in units killed, by kind of unit or building. */
  dealt: Record<string, number>;
  kills: Record<string, number>;
}

export interface Team { castle: number }

/** A place on the board; whatever stands somewhere is one too. */
export interface Spot { x: number; y: number }

export interface Status { kind: StatusKind; value: number; until: number; by: number; from: string }

/** What units and buildings have in common: all that can be hit. */
interface Body {
  id: number;
  kind: string;
  owner: number;
  team: number;
  x: number;
  y: number;
  hp: number;
  most: number;
  statuses: Status[];
  target: number;
  /** Ticks until it may strike again, and until the blow it has begun lands (-1 when it has not). */
  cool: number;
  swing: number;
}

export interface Building extends Body {
  half: number;
  /** Ticks of building left. */
  building: number;
  /** Ticks until the next unit or strike. */
  timer: number;
  /** All the gold and timber put into it, upgrades too. */
  gold: number;
  timber: number;
  income: number;
  /** Armour lost to the twilight. */
  worn: number;
}

export interface Unit extends Body {
  /** Where it was one tick ago, to draw it in between. */
  ox: number;
  oy: number;
  /** The direction it faces. */
  fx: number;
  fy: number;
  mana: number;
  spells: number[];
  hidden: boolean;
  moving: boolean;
  /** Ticks without getting on, and the target it gave up on. */
  stuck: number;
  shunned: number;
  shunUntil: number;
  /** When each of its moments may come again. */
  rested: number[];
  /** What the last blows at the same target have added, and who that is. */
  ramp: number;
  rampOn: number;
  /** The tick in which a summoned body fades, or 0. It leaves nothing behind and is worth no gold. */
  ends: number;
  /** Its share of damage; it takes as much more. */
  weak: number;
  copied: boolean;
}

export interface Shot {
  id: number;
  kind: string;
  by: number;
  owner: number;
  team: number;
  to: number;
  x: number;
  y: number;
  /** Where it goes: follows the target unless it is lobbed. */
  tx: number;
  ty: number;
  damage: number;
  /** Fired with the second weapon. */
  second: boolean;
  left: number;
  /** Ids already hit by a bouncing shot. */
  hit: number[];
}

/** What a special building fires across the board. Where it lands is settled when it is fired, unless it follows a unit. */
export interface Shell { by: number; kind: string; owner: number; team: number; to: number; fromX: number; fromY: number; x: number; y: number; /** How far it falls from the middle of its aim. */ offX: number; offY: number; damage: number; fired: number; lands: number }

/** A patch of ground that does something once a second to all who stand in it. */
export interface Zone { by: number; kind: string; owner: number; team: number; x: number; y: number; radius: number; helps: boolean; only?: 'air' | 'ground'; effect: Effect; began: number; until: number; /** A wave moves so far each tick, and strikes each once. */ roll?: { dx: number; dy: number; hit: number[] } }

export interface Corpse { id: number; kind: string; owner: number; team: number; x: number; y: number; until: number }

/** Mulberry32, with its state kept in the game. */
export function random(s: { rng: number }): number {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const between = (s: { rng: number }, [least, most]: [number, number]) => least + random(s) * (most - least);

export const isBuilding = (body: Unit | Building): body is Building => 'half' in body;
