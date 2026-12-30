/** What factions are written in. They hold numbers only; every rule that reads them is in `src/sim`. Distances are in cells, times in seconds. */

export type AttackType = 'normal' | 'pierce' | 'magic' | 'siege' | 'hero' | 'chaos' | 'spell';
export type ArmorType = 'light' | 'medium' | 'heavy' | 'unarmored' | 'hero' | 'divine' | 'fortified';
export type Role = 'melee' | 'ranged' | 'siege' | 'air' | 'antiair' | 'caster' | 'support' | 'tower' | 'special' | 'economy' | 'castle';

/**
 * What a status does with its value: `slow` and `haste` are shares of speed, `power` a share of damage, `armor` points,
 * `poison` and `regen` health per second, `leech` a share of the damage done. `stun` and `root` have no value.
 * `blind` is the share of blows that miss. `hex` lets it neither strike nor cast, and slows it by the value. `grounded` flyers can be struck like all
 * who walk, and stay where they are. `thorns` is the share of melee damage that goes back. `ward` swallows the next harm from a special building.
 */
export type StatusKind = 'slow' | 'haste' | 'stun' | 'root' | 'poison' | 'regen' | 'armor' | 'power' | 'leech' | 'blind' | 'hex' | 'grounded' | 'thorns' | 'ward';
export interface Inflict { kind: StatusKind; value: number; seconds: number }

export interface Attack {
  type: AttackType;
  damage: [least: number, most: number];
  cooldown: number;
  /** From edge to edge. */
  range: number;
  /** Cannot strike anything nearer than this. */
  least?: number;
  hits: { ground?: boolean; air?: boolean; buildings?: boolean };
  /** Cells per second. Without it the blow lands at once. */
  shot?: number;
  /** The shot flies to where the target stood, and can miss it. */
  lobbed?: boolean;
  /** It strikes once, and is gone. */
  once?: boolean;
}

/** What can be done to one body. Procs, spells, deeds and moments all share it. */
export interface Effect {
  damage?: number;
  heal?: number;
  inflict?: Inflict[];
  /** Kills outright; does nothing to buildings and legends. */
  kills?: boolean;
  /** Takes away what is good on an enemy, or what is bad on a friend. */
  purge?: boolean;
  /** Burns up to so much mana, and hurts by this many times of what it burnt. */
  burns?: { most: number; times: number };
  /** It fights for the other side from now on. Not legends. */
  turns?: boolean;
  summon?: Summon;
}

/** Bodies that come from nothing. */
export interface Summon {
  /** A unit of the faction, or `copy`: of the body that the effect falls on, or for a proc of whoever strikes. Legends and copies are never copied. */
  unit: string;
  count?: number;
  /** Fades after so many seconds. */
  lasts?: number;
  /** It does this share of the damage, and takes as much more: at 0.5 half and double. */
  weak?: number;
  /** Only if the effect kills. */
  ifKilled?: boolean;
}

/** One of several effects, by lot. An empty one does nothing. */
export interface Lot extends Effect { weight: number }

/** Something that a body does when a thing happens to it. */
export interface Moment extends Effect {
  /** `low` comes once in a life, below a quarter of its health. */
  when: 'kill' | 'death' | 'struck' | 'low';
  /** `other` is whom it killed, or who struck it. */
  to: 'self' | 'other' | 'foes' | 'allies';
  chance?: number;
  /** For `foes` and `allies`: all this near to it, or to the one it killed. */
  radius?: number;
  /** Only when the blow came from this near. */
  near?: number;
  /** Seconds before it can come again. */
  rests?: number;
  /** Jumps so many cells towards its own castle. */
  leap?: number;
}

/** From the target straight on, away from the attacker, everybody within this width. */
export interface Line { length: number; width: number; share: number }

/** An effect with a chance to follow a hit. */
export interface Proc extends Effect {
  chance: number;
  /** Reaches every enemy this near to the target. */
  radius?: number;
  line?: Line;
  /** Leaves a patch of ground that does it for so many seconds. */
  lasts?: number;
  /** Jumps on to so many enemies, and loses a share each time. */
  chain?: { targets: number; loss: number };
}

export interface Aura { radius: number; side: 'ally' | 'enemy'; kind: StatusKind; value: number; only?: 'air' | 'ground' }

export interface Spell extends Effect {
  name: string;
  cooldown: number;
  mana: number;
  range: number;
  aim: 'hurtAlly' | 'fightingAlly' | 'enemy' | 'flyer' | 'corpse' | 'self';
  radius?: number;
  line?: Line;
  /** At so many targets at once. */
  times?: number;
  lasts?: number;
  /** Adds to the most health, for good. */
  toughen?: number;
  /** What rises from the corpse: the fallen ally itself, or a unit of this kind. */
  raise?: string;
}

export interface Traits {
  /** Shares of the damage within the three radii around the target. */
  splash?: { full: number; half: number; quarter: number; halfShare: number; quarterShare: number };
  cleave?: { radius: number; share: number };
  crit?: { chance: number; times: number };
  bounce?: { targets: number; loss: number; radius: number };
  multishot?: number;
  procs?: Proc[];
  leech?: number;
  manaBurn?: { amount: number; times: number };
  /** Damage to buildings times this. */
  raze?: number;
  /** Damage to flyers times this. */
  hunts?: number;
  line?: Line;
  /** Every further blow at the same target does so much more, up to `most`. */
  ramp?: { add: number; most: number };
  moments?: Moment[];
  evade?: number;
  /** Shares of ranged and spell damage that are taken away, and the chance to send a shot back. `block`: points off every blow, but a fifth always gets through. `thorns`: share of melee damage that goes back. */
  guard?: { ranged?: number; spell?: number; reflect?: number; block?: number; thorns?: number };
  /** How long statuses from enemies last on it, as a share. */
  steady?: number;
  auras?: Aura[];
  spells?: Spell[];
  /** Cannot be seen until its first blow, which does this much more. */
  stealth?: number;
  /** Damage to whoever kills it. */
  revenge?: number;
  /** Heals this share of its own most health on a kill. */
  feast?: number;
  /** What its victims turn into. */
  convert?: string;
  /** Cannot be killed at once or made to change sides. */
  legend?: boolean;
}

interface Named { name: string; text: string; role: Role }

export interface UnitDef extends Named {
  hp: number;
  regen?: number;
  mana?: { most: number; start: number; regen: number };
  armor: number;
  armorType: ArmorType;
  speed: number;
  flying?: boolean;
  radius: number;
  bounty: number;
  attack: Attack;
  /** For whatever the first weapon cannot strike. */
  other?: Attack;
  traits?: Traits;
}

/** A blow at the enemy base, or army, from anywhere on the board. */
export interface Strike { every: number; at: 'building' | 'unit'; scatter: number; damage: [number, number]; type: AttackType; splash: NonNullable<Traits['splash']>; inflict?: Inflict[] }

/**
 * What a building does to somebody anywhere on the board. `enemy`, `flyer`, `building`, `corpse` and the allies are one of them by lot, and all
 * around within `radius`. When there is nobody it waits, and does it as soon as there is.
 */
export interface Deed extends Effect {
  every: number;
  /** `ally`: any soldier of the player. `ownBuilding`: the most damaged one. `home`: the place in front of the building itself. */
  aim: 'enemy' | 'hurtEnemy' | 'ally' | 'ownBuilding' | 'home' | 'flyer' | 'building' | 'corpse' | 'hurtAlly' | 'fightingAlly' | 'allEnemies' | 'allAllies';
  radius?: number;
  /** Spell damage; in a patch that lasts, once a second. */
  damage?: number;
  only?: 'air' | 'ground';
  /** A wave that runs from the building through the target to the edge of the board, so wide. */
  wave?: number;
  /** It is done to every enemy of the same kind. */
  kin?: boolean;
  lots?: Lot[];
  /** Takes so many seconds off the wait of every other special building of the player. */
  hurries?: number;
  /** What rises from the corpse. */
  raise?: string;
  /** Leaves a patch of ground that does it for so many seconds. */
  lasts?: number;
  /** To so many at once. */
  times?: number;
}

export interface BuildingDef extends Named {
  gold: number;
  timber: number;
  /** Share of the gold price that comes back with every income. */
  yields: number;
  hp: number;
  armor: number;
  buildTime: number;
  unit?: string;
  spawnTime?: number;
  /** These come along each time, or one of these comes instead, by lot. */
  with?: string[];
  or?: string[];
  upgrades?: string[];
  /** Only as an upgrade of another building. */
  upgradeOnly?: boolean;
  attack?: Attack;
  traits?: Traits;
  strike?: Strike;
  deed?: Deed;
  /** The chance that any building of the player sends out two at once. */
  echo?: number;
  /** Happens to all soldiers of the player. */
  grants?: Moment[];
  /** For the player's own buildings this near, without a radius for all: share off the wait of deeds and strikes, share more damage of towers, armour, and what new soldiers start with. */
  boost?: { radius?: number; hurry?: number; power?: number; armor?: number; newborn?: { toughen?: number; inflict?: Inflict[] } };
  /** A player may have only one of it. */
  legend?: boolean;
  /** Adds this share to the income; every further one adds less. */
  treasury?: number;
}

export interface Faction {
  id: string;
  name: string;
  text: string;
  /** In the order of the building menu. */
  buildings: Record<string, BuildingDef>;
  units: Record<string, UnitDef>;
}
