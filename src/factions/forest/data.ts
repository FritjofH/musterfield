import type { Attack, BuildingDef, Faction, UnitDef } from '../../sim/types';

const GROUND = { ground: true, buildings: true }, ALL = { ground: true, air: true, buildings: true };
const melee = (type: Attack['type'], damage: [number, number], cooldown: number): Attack => ({ type, damage, cooldown, range: 0.5, hits: GROUND });
const afar = (type: Attack['type'], damage: [number, number], cooldown: number, range: number, shot: number): Attack => ({ type, damage, cooldown, range, hits: ALL, shot });

const units: Record<string, UnitDef> = {
  glenstag: {
    name: 'Glen Stag', text: 'Fast and sturdy, it leads the charge. Arrows do not scare it, blades do.', role: 'melee',
    hp: 714, regen: 0.5, armor: 2, armorType: 'medium', speed: 3.4, radius: 0.42, bounty: 6, attack: melee('normal', [49, 58], 1.4), traits: { evade: 0.08 },
  },
  spiritStag: {
    name: 'Spirit Stag', text: 'Hard to hit, and it weakens armour. Best against knights and other heavy soldiers.', role: 'melee',
    hp: 998, regen: 1.6, armor: 5, armorType: 'light', speed: 3.4, radius: 0.48, bounty: 13, attack: melee('magic', [62, 100], 1),
    traits: { evade: 0.3, steady: 0.5, feast: 0.15, revenge: 200, procs: [{ chance: 1, inflict: [{ kind: 'armor', value: -4, seconds: 1.5 }] }] },
  },
  thornbow: {
    name: 'Thornbow', text: 'Quick archer that hits ground and air, but falls fast to arrows.', role: 'ranged',
    hp: 234, regen: 0.5, armor: 1, armorType: 'light', speed: 3, radius: 0.32, bounty: 5, attack: afar('pierce', [27, 32], 1.5, 4.5, 15), traits: { evade: 0.1 },
  },
  windbow: {
    name: 'Windbow', text: 'Shoots three enemies at once and dodges many blows. Weak when caught by arrows.', role: 'ranged',
    hp: 407, regen: 0.5, armor: 2, armorType: 'light', speed: 3, radius: 0.33, bounty: 11, attack: afar('pierce', [33, 50], 1.35, 4.75, 17), traits: { evade: 0.18, multishot: 2 },
  },
  nightblade: {
    name: 'Nightblade', text: 'Strikes unseen and burns the mana of casters. Poor in a long fight.', role: 'melee',
    hp: 591, regen: 0.5, armor: 2, armorType: 'medium', speed: 3.2, radius: 0.32, bounty: 7, attack: melee('pierce', [44, 58], 1), traits: { evade: 0.18, stealth: 150, manaBurn: { amount: 40, times: 1.7 } },
  },
  grovekeeper: {
    name: 'Grovekeeper', text: 'Holds strong enemies in place with roots. Needs others in front.', role: 'caster',
    hp: 182, regen: 0.5, mana: { most: 200, start: 125, regen: 1.5 }, armor: 1, armorType: 'unarmored', speed: 2.85, radius: 0.32, bounty: 7, attack: afar('magic', [21, 29], 1.7, 4.5, 12),
    traits: { spells: [{ name: 'Grasping Roots', cooldown: 14, mana: 35, range: 6, aim: 'enemy', radius: 1.2, damage: 38, inflict: [{ kind: 'root', value: 1, seconds: 3 }, { kind: 'poison', value: 10, seconds: 4 }] }] },
  },
  mosscap: {
    name: 'Old Mosscap', text: 'A slow giant of the wood that shields and heals its friends. Magic hurts it badly.', role: 'support',
    hp: 1173, regen: 3, armor: 6, armorType: 'heavy', speed: 2.4, radius: 0.55, bounty: 13, attack: melee('normal', [62, 82], 1.6),
    traits: { cleave: { radius: 1.6, share: 0.3 }, auras: [{ radius: 4, side: 'ally', kind: 'regen', value: 4 }], procs: [{ chance: 0.2, inflict: [{ kind: 'root', value: 1, seconds: 2 }] }] },
  },
  dewwing: {
    name: 'Dewwing', text: 'A flyer that heals its friends and drains mana. Archers bring it down.', role: 'air',
    hp: 318, regen: 0.5, mana: { most: 200, start: 100, regen: 2 }, armor: 2, armorType: 'light', speed: 3.4, flying: true, radius: 0.46, bounty: 8, attack: afar('magic', [31, 37], 1.9, 3.75, 12),
    traits: { manaBurn: { amount: 25, times: 1 }, spells: [{ name: 'Healing Dew', cooldown: 6, mana: 25, range: 4.5, aim: 'hurtAlly', heal: 100 }] },
  },
  sporeling: {
    name: 'Spore Spitter', text: 'Its spores jump between buildings and soldiers from far away. Cannot fight up close.', role: 'siege',
    hp: 176, regen: 0.5, armor: 2, armorType: 'heavy', speed: 2.5, radius: 0.48, bounty: 9,
    attack: { type: 'siege', damage: [33, 41], cooldown: 3.5, range: 10, least: 2, hits: GROUND, shot: 11 }, traits: { bounce: { targets: 3, loss: 0.35, radius: 4 }, splash: { full: 0.3, half: 0.9, quarter: 1.4, halfShare: 0.4, quarterShare: 0.2 } },
  },
  moonArcher: {
    name: 'Moon Archer', text: 'A legend with a bow of moonlight. Five fall before one has heard the string.', role: 'ranged',
    hp: 1358, regen: 4, armor: 5, armorType: 'light', speed: 3.1, radius: 0.45, bounty: 60,
    attack: { type: 'pierce', damage: [62, 101], cooldown: 1, range: 5.5, hits: ALL, shot: 18 }, traits: { legend: true, guard: { spell: 0.4 }, steady: 0.5, multishot: 4, evade: 0.25 },
  },
};

const spawner = (name: string, unit: string, gold: number, spawnTime: number, hp: number, more: Partial<BuildingDef> = {}): BuildingDef =>
  ({ name, text: units[unit].text, role: units[unit].role, gold, timber: 0, yields: 0.02, hp, armor: 5, buildTime: 2, unit, spawnTime, ...more });

const buildings: Record<string, BuildingDef> = {
  stagGlade: spawner('Stag Glade', 'glenstag', 140, 11, 1900, { upgrades: ['spiritGlade'] }),
  spiritGlade: spawner('Spirit Glade', 'spiritStag', 210, 16, 2100, { upgradeOnly: true }),
  bowLodge: spawner('Bow Lodge', 'thornbow', 150, 11, 1900, { upgrades: ['windLodge'] }),
  windLodge: spawner('Wind Lodge', 'windbow', 205, 17, 2100, { upgradeOnly: true, upgrades: ['moonCourt'] }),
  duskDen: spawner('Dusk Den', 'nightblade', 180, 12.5, 1900),
  sporeGarden: spawner('Spore Garden', 'sporeling', 250, 15, 2100, { yields: 0.018 }),
  dewTree: spawner('Dew Mill', 'dewwing', 260, 14.5, 2100),
  rootCircle: spawner('Root Circle', 'grovekeeper', 190, 15, 1900, { upgrades: ['mossHall'] }),
  mossHall: spawner('Moss Hall', 'mosscap', 215, 14.5, 2200, { upgradeOnly: true }),
  wispTower: {
    name: 'Wisp Tower', text: 'Burns the mana of ground and air enemies. Holds a front, but brings almost no income.', role: 'tower', gold: 160, timber: 300, yields: 0.004, hp: 2200, armor: 5, buildTime: 10,
    attack: { type: 'magic', damage: [44, 60], cooldown: 0.6, range: 9, hits: { ground: true, air: true }, shot: 16 }, traits: { manaBurn: { amount: 25, times: 1 } },
  },
  thornStone: {
    name: 'Thorn Stone', text: 'Thorns burst out under a random enemy, however far away, and hold all around it.', role: 'special', gold: 210, timber: 350, yields: 0.009, hp: 1200, armor: 5, buildTime: 4,
    strike: { every: 14, at: 'unit', scatter: 0.8, damage: [170, 230], type: 'magic', splash: { full: 1, half: 2, quarter: 3, halfShare: 0.6, quarterShare: 0.3 }, inflict: [{ kind: 'root', value: 1, seconds: 3 }] },
  },
  moonCourt: spawner('Moon Court', 'moonArcher', 600, 50, 2700, { timber: 900, upgradeOnly: true, legend: true, buildTime: 8 }),
  motherTree: {
    name: 'Mother Tree', text: 'Waits until one of yours is hurt, then heals and shields all around.', gold: 225, timber: 550, role: 'special', yields: 0.009, hp: 1200, armor: 5, buildTime: 4,
    deed: { every: 15, aim: 'hurtAlly', radius: 3.2, heal: 175, inflict: [{ kind: 'armor', value: 6, seconds: 6 }] },
  },
  barkCircle: {
    name: 'Bark Circle', text: 'Gives your fighting soldiers a skin of bark that lasts.', gold: 220, timber: 350, role: 'special', yields: 0.009, hp: 1200, armor: 5, buildTime: 4,
    deed: { every: 7, aim: 'fightingAlly', times: 2, inflict: [{ kind: 'armor', value: 8, seconds: 60 }, { kind: 'regen', value: 5, seconds: 60 }] },
  },
  starfall: {
    name: 'Star Ring', text: 'Stars fall for a long time on the place where a random enemy stood.', gold: 650, timber: 1800, role: 'special', legend: true, yields: 0.009, hp: 1500, armor: 5, buildTime: 8,
    deed: { every: 28, aim: 'enemy', times: 2, radius: 3.5, lasts: 10, damage: 52 },
  },
};

export const FOREST: Faction = { id: 'forest', name: 'Forest', text: 'Hard to hit and full of tricks, but it breaks when it is caught.', buildings, units };
