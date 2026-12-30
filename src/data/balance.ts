import type { BuildingDef, Traits } from '../sim/types';

export const TICKS = 20;
export const ticks = (seconds: number) => Math.round(seconds * TICKS);

export const START_GOLD = 500, START_TIMBER = 250;
/** How many times that a rich start gives. */
export const RICH_START = 4;
export const INCOME_EVERY = 10, BASE_INCOME = 24;
/** Income is taxed in steps of this much; every step keeps a tenth less than the one before. */
export const TAX_STEP = 25, TAX_LEAST_KEPT = 0.2;
/** Every further treasury adds this share less than the one before. */
export const TREASURY_FADE = 0.15;
export const SELL_SHARE = 0.5;
/** Soldiers on their own side of the field hit this much harder and take as much less, so one lost battle is not a lost match. */
export const HOME_GROUND = 1.35;
/** Share of the price that comes back when the enemy tears a building down. */
export const RUIN_REFUND = 0.45;
/** Buildings last this much longer than their definitions say. One number for all factions sets how fast a base falls. */
export const STURDY = 1.8;
/** How long the fallen can be raised, in seconds. */
export const CORPSE_LASTS = 25;

/** Special buildings reach across the whole field, so a player may have only a few. The soldiers decide the match. */
export const SPECIALS_MOST = 3;
/** And of each legend, only so many. */
export const LEGENDS_MOST = 1;

export const RESCUE = { radius: 7, returnsAfter: 180 };

/** Seconds that a shell of a special building is in the air. */
export const SHELL_FLIES = 1.8;
/** A match may not go on for ever: castles stop healing, lose armour, and at last crumble. In minutes. */
export const TWILIGHT = { begins: 12, crumbles: 17, armorEvery: 0.5, crumblePerMinute: 0.35 };

const CASTLE_SPLASH: Traits = { splash: { full: 0.5, half: 1, quarter: 1.5, halfShare: 0.5, quarterShare: 0.25 } };

export const CASTLE: BuildingDef = {
  name: 'Castle', text: 'Lose it and the match is lost. It shoots at enemies that come near.', role: 'castle',
  gold: 0, timber: 0, yields: 0, hp: 20000, armor: 5, buildTime: 0,
  attack: { type: 'chaos', damage: [190, 240], cooldown: 1, range: 8, hits: { ground: true, air: true }, shot: 16 }, traits: CASTLE_SPLASH,
};
/** How much more health a castle has for each further player of its team. */
export const CASTLE_SHARED = 0.6;
export const CASTLE_REGEN = 0.5;

export const TREASURY: BuildingDef = {
  name: 'Treasury', text: 'Raises your income by a quarter. Every further one adds a little less.', role: 'economy',
  gold: 350, timber: 500, yields: 0, hp: 1800, armor: 5, buildTime: 2, treasury: 0.25,
};
