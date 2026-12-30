import type { Attack, BuildingDef, Faction, Inflict, UnitDef } from '../../sim/types';

const GROUND = { ground: true, buildings: true }, ALL = { ground: true, air: true, buildings: true };
const melee = (type: Attack['type'], damage: [number, number], cooldown: number): Attack => ({ type, damage, cooldown, range: 0.5, hits: GROUND });
const chill = (value: number, seconds: number): Inflict => ({ kind: 'slow', value, seconds });
const freeze = (seconds: number): Inflict => ({ kind: 'stun', value: 1, seconds });

const units: Record<string, UnitDef> = {
  snowWolf: {
    name: 'Snow Wolf', text: 'Cheap and fast, first at the enemy. Its bite slows, but it dies quickly.', role: 'melee',
    hp: 609, regen: 0.5, armor: 2, armorType: 'medium', speed: 3.3, radius: 0.37, bounty: 4, attack: melee('normal', [52, 69], 1.4),
    traits: { crit: { chance: 0.1, times: 1.5 }, procs: [{ chance: 0.15, inflict: [chill(0.25, 2)] }] },
  },
  rimehorn: {
    name: 'Rimehorn', text: 'A heavy ox with no weak spot that stuns those it rams. Cannot reach flyers.', role: 'melee',
    hp: 1103, regen: 0.5, armor: 5, armorType: 'unarmored', speed: 3, radius: 0.53, bounty: 9, attack: melee('normal', [84, 101], 1.5),
    traits: { cleave: { radius: 1.75, share: 0.25 }, procs: [{ chance: 0.08, inflict: [freeze(1.2)] }] },
  },
  axeThrower: {
    name: 'Axe Thrower', text: 'Throws axes at ground and air. Tougher than an archer, but must come closer.', role: 'ranged',
    hp: 340, regen: 0.5, armor: 2, armorType: 'medium', speed: 2.8, radius: 0.32, bounty: 5,
    attack: { type: 'pierce', damage: [37, 45], cooldown: 1.2, range: 4, hits: ALL, shot: 12 }, traits: { procs: [{ chance: 0.05, damage: 24, inflict: [freeze(1.5)] }] },
  },
  oathguard: {
    name: 'Oathguard', text: 'A veteran with a great axe who shakes off slows and stuns. Fears magic.', role: 'melee',
    hp: 968, regen: 1, armor: 6, armorType: 'heavy', speed: 2.7, radius: 0.38, bounty: 10, attack: melee('normal', [66, 84], 1.4),
    traits: { steady: 0.4, procs: [{ chance: 0.15, damage: 43, inflict: [chill(0.3, 3)] }] },
  },
  runeSeer: {
    name: 'Rune Seer', text: 'Slows what it hits and covers friends in ice armour. Fragile.', role: 'support',
    hp: 302, regen: 1, mana: { most: 200, start: 100, regen: 2 }, armor: 1, armorType: 'light', speed: 2.7, radius: 0.32, bounty: 6,
    attack: { type: 'magic', damage: [38, 44], cooldown: 1.8, range: 4.2, hits: ALL, shot: 12 },
    traits: { procs: [{ chance: 0.5, inflict: [chill(0.25, 3)] }], spells: [{ name: 'Ice Shield', cooldown: 8, mana: 35, range: 6, aim: 'fightingAlly', inflict: [{ kind: 'armor', value: 4, seconds: 15 }] }] },
  },
  winterWitch: {
    name: 'Winter Witch', text: 'Buries whole groups under frost. Costly, and lost when anything reaches her.', role: 'caster',
    hp: 373, regen: 1.25, mana: { most: 240, start: 120, regen: 4 }, armor: 2, armorType: 'unarmored', speed: 2.8, radius: 0.35, bounty: 12,
    attack: { type: 'magic', damage: [41, 52], cooldown: 1.7, range: 5, hits: ALL, shot: 12 },
    traits: { procs: [{ chance: 0.1, damage: 21, inflict: [freeze(2)] }], spells: [{ name: 'Whiteout', cooldown: 11, mana: 60, range: 6, aim: 'enemy', radius: 2, damage: 87, inflict: [chill(0.3, 4)] }] },
  },
  yeti: {
    name: 'Yeti', text: 'Its fists pound everybody around it. Best against crowds, weak to plain swords.', role: 'melee',
    hp: 875, regen: 1.5, armor: 5, armorType: 'medium', speed: 3, radius: 0.5, bounty: 9, attack: melee('normal', [58, 68], 1.4),
    traits: { procs: [{ chance: 0.22, damage: 67, radius: 1.5, inflict: [chill(0.25, 2)] }] },
  },
  iceBallista: {
    name: 'Ice Ballista', text: 'Breaks buildings from afar, and at times freezes them shut. Helpless up close.', role: 'siege',
    hp: 235, regen: 0.25, armor: 0, armorType: 'light', speed: 2.5, radius: 0.54, bounty: 7,
    attack: { type: 'siege', damage: [42, 51], cooldown: 3.5, range: 9, least: 2.5, hits: GROUND, shot: 13 },
    traits: { splash: { full: 0.3, half: 0.9, quarter: 1.6, halfShare: 0.5, quarterShare: 0.2 }, raze: 1.2, procs: [{ chance: 0.15, inflict: [freeze(2.5)] }] },
  },
  frostDrake: {
    name: 'Frost Drake', text: 'Flies over the line and breathes cold on groups. Must come close to do it.', role: 'air',
    hp: 673, regen: 1.5, armor: 3, armorType: 'heavy', speed: 3.4, flying: true, radius: 0.6, bounty: 9,
    attack: { type: 'magic', damage: [52, 64], cooldown: 1.9, range: 3.2, hits: ALL, shot: 12 },
    traits: { splash: { full: 0.4, half: 1, quarter: 1.5, halfShare: 0.5, quarterShare: 0.25 }, procs: [{ chance: 0.5, radius: 1, inflict: [chill(0.25, 3)] }] },
  },
  frostGiant: {
    name: 'Frost Giant', text: 'Throws ice at two enemies at once, on the ground and in the air.', role: 'ranged',
    hp: 1150, regen: 1, armor: 6, armorType: 'heavy', speed: 2.5, radius: 0.62, bounty: 17,
    attack: { type: 'pierce', damage: [58, 68], cooldown: 1.2, range: 4, hits: ALL, shot: 13 }, traits: { multishot: 1, procs: [{ chance: 0.06, inflict: [freeze(2.5)] }] },
  },
  oldWinter: {
    name: 'Old Winter', text: 'A legend as old as the ice. Whoever it hits may never move again.', role: 'ranged',
    hp: 3000, regen: 3, armor: 9, armorType: 'heavy', speed: 2.4, radius: 0.7, bounty: 60,
    attack: { type: 'pierce', damage: [80, 95], cooldown: 0.9, range: 4.5, hits: ALL, shot: 13 }, traits: { legend: true, guard: { spell: 0.4 }, steady: 0.5, multishot: 3, procs: [{ chance: 0.1, damage: 40, inflict: [freeze(3.5)] }] },
  },
};

const spawner = (name: string, unit: string, gold: number, spawnTime: number, hp: number, more: Partial<BuildingDef> = {}): BuildingDef =>
  ({ name, text: units[unit].text, role: units[unit].role, gold, timber: 0, yields: 0.02, hp, armor: 5, buildTime: 2, unit, spawnTime, ...more });

const buildings: Record<string, BuildingDef> = {
  wolfDen: spawner('Wolf Den', 'snowWolf', 110, 10, 1900, { upgrades: ['oxFold'] }),
  oxFold: spawner('Ox Fold', 'rimehorn', 175, 14.5, 2100, { upgradeOnly: true }),
  axeLodge: spawner('Axe Lodge', 'axeThrower', 150, 13, 1900, { upgrades: ['meadHall'] }),
  meadHall: spawner('Mead Hall', 'oathguard', 165, 15, 2200, { upgradeOnly: true }),
  runeHut: spawner('Rune Hut', 'runeSeer', 175, 11.5, 1900, { upgrades: ['frozenShrine'] }),
  frozenShrine: spawner('Frozen Shrine', 'winterWitch', 210, 21, 2200, { upgradeOnly: true }),
  ballistaShed: spawner('Ballista Shed', 'iceBallista', 215, 15, 2100, { yields: 0.018 }),
  yetiCave: spawner('Yeti Cave', 'yeti', 275, 14, 2100, { upgrades: ['giantsHollow'] }),
  drakeRoost: spawner('Drake Roost', 'frostDrake', 270, 18, 2100),
  frostWatch: {
    name: 'Frost Watch', text: 'Shoots at ground and air and slows what it hits. Brings almost no income.', role: 'tower', gold: 150, timber: 300, yields: 0.004, hp: 2400, armor: 5, buildTime: 10,
    attack: { type: 'pierce', damage: [27, 34], cooldown: 0.6, range: 9, hits: { ground: true, air: true }, shot: 18 }, traits: { procs: [{ chance: 0.3, inflict: [chill(0.3, 2)] }] },
  },
  stormTotem: {
    name: 'Storm Totem', text: 'Calls hail on a random enemy on the ground, and freezes all who stand near.', role: 'special', gold: 200, timber: 380, yields: 0.009, hp: 1200, armor: 5, buildTime: 4,
    strike: { every: 13, at: 'unit', scatter: 0.6, damage: [120, 160], type: 'magic', splash: { full: 1, half: 2, quarter: 3, halfShare: 0.6, quarterShare: 0.3 }, inflict: [freeze(1.5), chill(0.3, 4)] },
  },
  giantsHollow: spawner('Giants\' Hollow', 'frostGiant', 260, 18, 2300, { upgradeOnly: true, upgrades: ['wintersHall'] }),
  wintersHall: spawner('Winter\'s Hall', 'oldWinter', 600, 50, 2800, { timber: 900, upgradeOnly: true, legend: true, buildTime: 8 }),
  iceHurler: {
    name: 'Ice Hurler', text: 'Locks a random enemy building in ice, so that it does nothing for a while.', gold: 210, timber: 475, role: 'special', yields: 0.009, hp: 1200, armor: 5, buildTime: 4, upgrades: ['glacierHurler'],
    deed: { every: 12, aim: 'building', damage: 60, inflict: [freeze(9)] },
  },
  glacierHurler: { name: 'Glacier Hurler', text: 'Locks two buildings at a time in ice.', gold: 260, timber: 575, role: 'special', yields: 0.009, hp: 1200, armor: 5, buildTime: 4, upgradeOnly: true, deed: { every: 14, aim: 'building', times: 2, damage: 100, inflict: [freeze(11)] } },
  snowFont: {
    name: 'Snow Font', text: 'Snow falls where your soldiers fight, and shields all of them who stand in it.', gold: 210, timber: 475, role: 'special', yields: 0.009, hp: 1200, armor: 5, buildTime: 4,
    deed: { every: 14, aim: 'fightingAlly', radius: 3.2, lasts: 12, inflict: [{ kind: 'armor', value: 5, seconds: 1.3 }] },
  },
  snowballer: { name: 'Snowballer', text: 'Knocks a random enemy flyer out of its flight for a moment.', gold: 190, timber: 350, role: 'special', yields: 0.009, hp: 1200, armor: 5, buildTime: 4, deed: { every: 6, aim: 'flyer', damage: 200, inflict: [freeze(2.5)] } },
  heartOfWinter: {
    name: 'Heart of Winter', text: 'Sends three storms over the enemy at once.', gold: 600, timber: 1800, role: 'special', legend: true, yields: 0.009, hp: 1500, armor: 5, buildTime: 8,
    deed: { every: 32, aim: 'enemy', times: 3, radius: 3.5, lasts: 8, damage: 45, inflict: [chill(0.35, 1.3)] },
  },
};

export const NORTHERN: Faction = { id: 'northern', name: 'Northern', text: 'Cold slows and freezes the enemy while strong beasts strike.', buildings, units };
