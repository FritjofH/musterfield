import type { Attack, BuildingDef, Faction, UnitDef } from '../../sim/types';

const GROUND = { ground: true, buildings: true }, ALL = { ground: true, air: true, buildings: true };
const melee = (type: Attack['type'], damage: [number, number], cooldown: number): Attack => ({ type, damage, cooldown, range: 0.5, hits: GROUND });

const units: Record<string, UnitDef> = {
  shambler: {
    name: 'Shambler', text: 'Slow and cheap. Its stench wears down everyone who fights it.', role: 'melee',
    hp: 708, regen: 0.25, armor: 3, armorType: 'medium', speed: 2.4, radius: 0.34, bounty: 4, attack: melee('normal', [61, 69], 1.6),
    traits: { auras: [{ radius: 1.6, side: 'enemy', kind: 'poison', value: 3 }] },
  },
  rotbelly: {
    name: 'Rotbelly', text: 'A bloated wall of flesh that poisons what it hits, and bursts over its killer.', role: 'melee',
    hp: 1595, regen: 1, armor: 5, armorType: 'unarmored', speed: 2.4, radius: 0.42, bounty: 10, attack: melee('normal', [112, 125], 1.7),
    traits: { revenge: 90, auras: [{ radius: 2, side: 'enemy', kind: 'poison', value: 8 }], procs: [{ chance: 0.35, inflict: [{ kind: 'poison', value: 14, seconds: 6 }, { kind: 'slow', value: 0.2, seconds: 6 }] }] },
  },
  boneArcher: {
    name: 'Bone Archer', text: 'Hits ground and air, and its barbed arrows open up armour.', role: 'ranged',
    hp: 252, regen: 0.25, armor: 1, armorType: 'medium', speed: 2.7, radius: 0.32, bounty: 5,
    attack: { type: 'pierce', damage: [32, 38], cooldown: 1.5, range: 5, hits: ALL, shot: 14 }, traits: { procs: [{ chance: 0.25, inflict: [{ kind: 'armor', value: -3, seconds: 6 }] }] },
  },
  gravecaller: {
    name: 'Gravecaller', text: 'Raises the fallen of both sides as skeletons. Fragile when caught.', role: 'caster',
    hp: 242, regen: 0.5, mana: { most: 150, start: 80, regen: 2.5 }, armor: 1, armorType: 'unarmored', speed: 2.7, radius: 0.42, bounty: 7,
    attack: { type: 'magic', damage: [42, 48], cooldown: 1.6, range: 4.5, hits: ALL, shot: 12 },
    traits: { spells: [{ name: 'Call the Fallen', cooldown: 24, mana: 40, range: 6, aim: 'corpse', raise: 'risenBones' }] },
  },
  risenBones: {
    name: 'Risen Bones', text: 'A fallen soldier that fights again. Cannot be bought, only raised.', role: 'melee',
    hp: 334, armor: 3, armorType: 'unarmored', speed: 2.7, radius: 0.32, bounty: 2, attack: melee('normal', [31, 35], 1.35),
  },
  wailer: {
    name: 'Wailer', text: 'A weeping ghost that slows and weakens enemies. Few attacks hurt it much.', role: 'support',
    hp: 373, regen: 0.5, mana: { most: 140, start: 60, regen: 2.5 }, armor: 2, armorType: 'divine', speed: 2.7, radius: 0.42, bounty: 11,
    attack: { type: 'magic', damage: [59, 70], cooldown: 1.6, range: 4, hits: ALL, shot: 11 },
    traits: { auras: [{ radius: 4.5, side: 'enemy', kind: 'power', value: -0.15 }], spells: [{ name: 'Lament', cooldown: 10, mana: 30, range: 6, aim: 'enemy', radius: 1.8, inflict: [{ kind: 'slow', value: 0.3, seconds: 7 }] }] },
  },
  nightkin: {
    name: 'Nightkin', text: 'Heals by striking, and those it kills rise for you. Weak when shot from afar.', role: 'melee',
    hp: 642, regen: 0.5, armor: 3, armorType: 'hero', speed: 3, radius: 0.34, bounty: 8, attack: melee('normal', [51, 60], 1.35),
    traits: { leech: 0.35, convert: 'risenBones' },
  },
  bloodCountess: {
    name: 'Blood Countess', text: 'A fast killer whose presence lets all friends nearby drink life.', role: 'melee',
    hp: 1233, regen: 1, armor: 5, armorType: 'hero', speed: 3.2, radius: 0.38, bounty: 16, attack: melee('normal', [88, 104], 1.1),
    traits: { leech: 0.35, convert: 'risenBones', auras: [{ radius: 4.5, side: 'ally', kind: 'leech', value: 0.2 }] },
  },
  charnelGiant: {
    name: 'Charnel Giant', text: 'Smashes buildings with its fists. Must walk right up to them.', role: 'siege',
    hp: 1040, regen: 1, armor: 5, armorType: 'medium', speed: 2.7, radius: 0.61, bounty: 12, attack: melee('siege', [118, 168], 1.75),
    traits: { raze: 1.2, procs: [{ chance: 0.25, damage: 77, radius: 1.8 }] },
  },
  barrowWyrm: {
    name: 'Barrow Wyrm', text: 'Its cold breath slows whole groups on the ground. Helpless against other flyers.', role: 'air',
    hp: 954, regen: 1, armor: 3, armorType: 'light', speed: 2.8, flying: true, radius: 0.55, bounty: 16,
    attack: { type: 'normal', damage: [87, 154], cooldown: 1.8, range: 3.5, hits: GROUND, shot: 11 },
    traits: { splash: { full: 0.4, half: 1, quarter: 1.7, halfShare: 0.4, quarterShare: 0.2 }, procs: [{ chance: 1, radius: 1.2, inflict: [{ kind: 'slow', value: 0.25, seconds: 4 }] }] },
  },
  boneLord: {
    name: 'Bone Lord', text: 'Raises the fallen two at a time.', role: 'caster',
    hp: 364, regen: 1, mana: { most: 200, start: 100, regen: 3 }, armor: 2, armorType: 'unarmored', speed: 2.6, radius: 0.51, bounty: 14,
    attack: { type: 'magic', damage: [42, 49], cooldown: 1.8, range: 5, hits: ALL, shot: 12 },
    traits: { spells: [{ name: 'Raise', cooldown: 14, mana: 45, range: 7, aim: 'corpse', raise: 'risenBones' }, { name: 'Raise', cooldown: 14, mana: 45, range: 7, aim: 'corpse', raise: 'risenBones' }] },
  },
  paleKing: {
    name: 'Pale King', text: 'A legend that death obeys. It takes lives with a glance and keeps the bones.', role: 'caster',
    hp: 1609, regen: 5, mana: { most: 400, start: 250, regen: 8 }, armor: 8, armorType: 'unarmored', speed: 2.8, radius: 0.54, bounty: 60,
    attack: { type: 'magic', damage: [102, 114], cooldown: 1.6, range: 5.5, hits: ALL, shot: 13 },
    traits: { legend: true, guard: { spell: 0.4 }, steady: 0.5, leech: 0.3, procs: [{ chance: 0.15, kills: true }], spells: [{ name: 'Raise', cooldown: 6, mana: 40, range: 8, aim: 'corpse', raise: 'risenBones' }] },
  },
};

const spawner = (name: string, unit: string, gold: number, spawnTime: number, hp: number, more: Partial<BuildingDef> = {}): BuildingDef =>
  ({ name, text: units[unit].text, role: units[unit].role, gold, timber: 0, yields: 0.02, hp, armor: 5, buildTime: 2, unit, spawnTime, ...more });

const buildings: Record<string, BuildingDef> = {
  restlessGraves: spawner('Restless Graves', 'shambler', 115, 11, 1900, { upgrades: ['festeringHouse'] }),
  festeringHouse: spawner('Festering House', 'rotbelly', 190, 14, 2100, { upgradeOnly: true }),
  boneRange: spawner('Bone Range', 'boneArcher', 140, 11, 1900),
  callersChapel: spawner('Callers\' Chapel', 'gravecaller', 210, 15.5, 2000, { upgrades: ['weepingCloister', 'boneCathedral'] }),
  weepingCloister: spawner('Weeping Cloister', 'wailer', 180, 15.5, 2200, { upgradeOnly: true }),
  bloodCrypt: spawner('Blood Crypt', 'nightkin', 230, 15, 2100, { upgrades: ['nightCourt'] }),
  nightCourt: spawner('Night Court', 'bloodCountess', 265, 18, 2200, { upgradeOnly: true }),
  charnelHouse: spawner('Charnel House', 'charnelGiant', 350, 18, 2100, { yields: 0.018 }),
  wyrmBarrow: spawner('Wyrm Barrow', 'barrowWyrm', 450, 21.5, 2200),
  soulLantern: {
    name: 'Soul Lantern', text: 'Slow bolts at ground and air that sometimes take a soul at once. Brings almost no income.', role: 'tower', gold: 170, timber: 300, yields: 0.004, hp: 2300, armor: 5, buildTime: 10,
    attack: { type: 'magic', damage: [80, 100], cooldown: 1.2, range: 9, hits: { ground: true, air: true }, shot: 14 }, traits: { procs: [{ chance: 0.05, kills: true }] },
  },
  blackWell: {
    name: 'Black Well', text: 'Curses a random enemy soldier and those beside it, however far away.', role: 'special', gold: 220, timber: 380, yields: 0.009, hp: 1200, armor: 5, buildTime: 4,
    strike: { every: 15, at: 'unit', scatter: 0.4, damage: [320, 400], type: 'spell', splash: { full: 0.8, half: 1.6, quarter: 2.6, halfShare: 0.4, quarterShare: 0.2 }, inflict: [{ kind: 'power', value: -0.3, seconds: 8 }] },
  },
  boneCathedral: spawner('Bone Cathedral', 'boneLord', 230, 17, 2200, { upgradeOnly: true, upgrades: ['paleThrone'] }),
  paleThrone: spawner('Pale Throne', 'paleKing', 600, 50, 2700, { timber: 900, upgradeOnly: true, legend: true, buildTime: 8 }),
  bonePile: {
    name: 'Bone Pile', text: 'Raises one of the fallen as a skeleton of yours, wherever they lie.', gold: 160, timber: 250, role: 'special', yields: 0.009, hp: 1200, armor: 5, buildTime: 4, upgrades: ['ossuary'],
    deed: { every: 10, aim: 'corpse', raise: 'risenBones' },
  },
  ossuary: { name: 'Ossuary', text: 'Raises three of the fallen at a time.', gold: 180, timber: 450, role: 'special', yields: 0.009, hp: 1200, armor: 5, buildTime: 4, upgradeOnly: true, deed: { every: 12, aim: 'corpse', raise: 'risenBones', times: 3 } },
  hungryPit: { name: 'Hungry Pit', text: 'Swallows a random enemy soldier, however strong. Only legends escape it.', gold: 315, timber: 625, role: 'special', yields: 0.009, hp: 1200, armor: 5, buildTime: 4, deed: { every: 13, aim: 'enemy', kills: true } },
  witheringSpire: {
    name: 'Withering Spire', text: 'All enemies on the field wither, slowly and without end.', gold: 650, timber: 1800, role: 'special', legend: true, yields: 0.009, hp: 1500, armor: 5, buildTime: 8,
    deed: { every: 5, aim: 'allEnemies', inflict: [{ kind: 'poison', value: 7, seconds: 5.5 }] },
  },
};

export const UNDEAD: Faction = { id: 'undead', name: 'Undead', text: 'Slow, but every death on the field makes them stronger.', buildings, units };
