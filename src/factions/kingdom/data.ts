import type { Attack, BuildingDef, Faction, UnitDef } from '../../sim/types';

const GROUND = { ground: true, buildings: true }, ALL = { ground: true, air: true, buildings: true };
const melee = (type: Attack['type'], damage: [number, number], cooldown: number): Attack => ({ type, damage, cooldown, range: 0.5, hits: GROUND });

const units: Record<string, UnitDef> = {
  militia: {
    name: 'Militia', text: 'Cheap armoured infantry that holds the line.', role: 'melee',
    hp: 305, regen: 0.25, armor: 4, armorType: 'heavy', speed: 2.7, radius: 0.34, bounty: 4, attack: melee('normal', [26, 26], 1.35),
  },
  shieldbearer: {
    name: 'Shieldbearer', text: 'Takes far less damage from arrows and spells, and sends some arrows back.', role: 'melee',
    hp: 540, regen: 1.75, armor: 7, armorType: 'heavy', speed: 2.5, radius: 0.38, bounty: 9, attack: melee('normal', [37, 50], 1.35),
    traits: { evade: 0.15, guard: { ranged: 0.6, spell: 0.5, reflect: 0.3 } },
  },
  archer: {
    name: 'Archer', text: 'Hits ground and air from afar.', role: 'ranged',
    hp: 273, regen: 0.25, armor: 0, armorType: 'medium', speed: 2.7, radius: 0.32, bounty: 5,
    attack: { type: 'pierce', damage: [31, 36], cooldown: 1.5, range: 5, hits: ALL, shot: 14 }, traits: { crit: { chance: 0.1, times: 1.5 } },
  },
  falconer: {
    name: 'Falconer', text: 'Brings down flyers from very far away. Cannot fight on the ground.', role: 'antiair',
    hp: 440, regen: 0.25, armor: 1, armorType: 'medium', speed: 2.4, radius: 0.32, bounty: 10,
    attack: { type: 'pierce', damage: [41, 92], cooldown: 1, range: 8, hits: { air: true, buildings: true }, shot: 18 }, traits: { crit: { chance: 0.4, times: 2 } },
  },
  templar: {
    name: 'Templar', text: 'A holy knight who heals and strengthens those around.', role: 'support',
    hp: 542, regen: 1, mana: { most: 200, start: 150, regen: 2 }, armor: 6, armorType: 'heavy', speed: 3.2, radius: 0.4, bounty: 9, attack: melee('hero', [37, 51], 1.4),
    traits: {
      cleave: { radius: 1.75, share: 0.25 }, procs: [{ chance: 0.2, damage: 22, inflict: [{ kind: 'stun', value: 1, seconds: 1.5 }] }],
      auras: [{ radius: 4, side: 'ally', kind: 'armor', value: 2 }],
      spells: [{ name: 'Blessing', cooldown: 7, mana: 66, range: 6, aim: 'hurtAlly', heal: 40, inflict: [{ kind: 'regen', value: 10, seconds: 8 }] }],
    },
  },
  trebuchet: {
    name: 'Trebuchet', text: 'Outranges towers and breaks buildings. Helpless up close.', role: 'siege',
    hp: 217, regen: 0.25, armor: 0, armorType: 'light', speed: 2.5, radius: 0.5, bounty: 7,
    attack: { type: 'siege', damage: [37, 44], cooldown: 3.5, range: 9, least: 2.5, hits: GROUND, shot: 9, lobbed: true },
    traits: { splash: { full: 0.4, half: 1.3, quarter: 2.2, halfShare: 0.5, quarterShare: 0.2 }, raze: 1.2 },
  },
  skyrider: {
    name: 'Skyrider', text: 'Flies over the line and throws lightning. Many ground units cannot reach it.', role: 'air',
    hp: 402, regen: 1, armor: 2, armorType: 'light', speed: 3.2, flying: true, radius: 0.6, bounty: 8,
    attack: { type: 'magic', damage: [37, 40], cooldown: 2, range: 4, hits: ALL, shot: 12 }, traits: { procs: [{ chance: 0.1, damage: 100, chain: { targets: 4, loss: 0.25 } }] },
  },
  magister: {
    name: 'Magister', text: 'Burns whole groups. Fragile.', role: 'caster',
    hp: 190, regen: 1.5, mana: { most: 100, start: 60, regen: 2.5 }, armor: 1, armorType: 'unarmored', speed: 2.8, radius: 0.32, bounty: 10,
    attack: { type: 'magic', damage: [17, 18], cooldown: 1.8, range: 5, hits: ALL, shot: 12 },
    traits: { spells: [{ name: 'Firestorm', cooldown: 12, mana: 40, range: 6, aim: 'enemy', radius: 2.2, damage: 98 }] },
  },
  justicar: {
    name: 'Justicar', text: 'Calls one of the fallen back to the fight, again and again.', role: 'support',
    hp: 803, regen: 1.5, mana: { most: 200, start: 100, regen: 2 }, armor: 7, armorType: 'heavy', speed: 3.2, radius: 0.42, bounty: 15, attack: melee('hero', [55, 70], 1.4),
    traits: {
      cleave: { radius: 1.75, share: 0.3 }, auras: [{ radius: 4, side: 'ally', kind: 'armor', value: 3 }],
      spells: [{ name: 'Recall', cooldown: 30, mana: 60, range: 7, aim: 'corpse', raise: 'ally' }, { name: 'Blessing', cooldown: 7, mana: 66, range: 6, aim: 'hurtAlly', heal: 60, inflict: [{ kind: 'regen', value: 14, seconds: 8 }] }],
    },
  },
  dawnChampion: {
    name: 'Dawn Champion', text: 'A legend in gold. Nobody near it falls for good.', role: 'support',
    hp: 2545, regen: 4, mana: { most: 200, start: 100, regen: 5 }, armor: 11, armorType: 'heavy', speed: 3, radius: 0.59, bounty: 60, attack: melee('hero', [127, 157], 1.5),
    traits: {
      legend: true, guard: { spell: 0.4 }, steady: 0.5, cleave: { radius: 1.8, share: 0.4 }, procs: [{ chance: 0.4, damage: 100, inflict: [{ kind: 'stun', value: 1, seconds: 2 }] }],
      auras: [{ radius: 4.5, side: 'ally', kind: 'armor', value: 5 }], spells: [{ name: 'Recall', cooldown: 8, mana: 40, range: 8, aim: 'corpse', raise: 'ally' }],
    },
  },
};

const spawner = (name: string, unit: string, gold: number, spawnTime: number, hp: number, more: Partial<BuildingDef> = {}): BuildingDef =>
  ({ name, text: units[unit].text, role: units[unit].role, gold, timber: 0, yields: 0.02, hp, armor: 5, buildTime: 2, unit, spawnTime, ...more });

const buildings: Record<string, BuildingDef> = {
  musterHall: spawner('Muster Hall', 'militia', 100, 10, 1900, { upgrades: ['shieldHall'] }),
  shieldHall: spawner('Shield Hall', 'shieldbearer', 175, 14, 2100, { upgradeOnly: true }),
  archeryYard: spawner('Archery Yard', 'archer', 140, 11, 1900, { upgrades: ['falconry'] }),
  falconry: spawner('Falconry', 'falconer', 180, 16, 2200, { upgradeOnly: true }),
  siegeYard: spawner('Siege Yard', 'trebuchet', 210, 15, 2100, { yields: 0.018 }),
  eyrie: spawner('Eyrie', 'skyrider', 250, 14, 2100),
  priory: spawner('Priory', 'templar', 265, 14, 2100, { upgrades: ['chapterHouse'] }),
  spire: spawner('Spire', 'magister', 280, 19.5, 2200),
  watchtower: {
    name: 'Watchtower', text: 'Shoots at ground and air. Holds a front, but brings almost no income.', role: 'tower', gold: 150, timber: 300, yields: 0.004, hp: 2400, armor: 5, buildTime: 10,
    attack: { type: 'pierce', damage: [30, 38], cooldown: 0.6, range: 9.5, hits: { ground: true, air: true }, shot: 18 },
  },
  bombard: {
    name: 'Bombard', text: 'Fires at a random building of the enemy, however far away.', role: 'special', gold: 200, timber: 380, yields: 0.009, hp: 1200, armor: 5, buildTime: 4,
    strike: { every: 15, at: 'building', scatter: 1.5, damage: [300, 400], type: 'siege', splash: { full: 0.6, half: 1.5, quarter: 3.2, halfShare: 0.5, quarterShare: 0.2 } },
  },
  chapterHouse: spawner('Chapter House', 'justicar', 240, 18, 2300, { upgradeOnly: true, upgrades: ['dawnSanctum'] }),
  dawnSanctum: spawner('Dawn Sanctum', 'dawnChampion', 600, 50, 2800, { timber: 900, upgradeOnly: true, legend: true, buildTime: 8 }),
  warHorn: {
    name: 'War Horn', text: 'Its call makes a group of your fighting soldiers strike faster, wherever they are.', gold: 250, timber: 600, role: 'special', yields: 0.009, hp: 1200, armor: 5, buildTime: 4,
    deed: { every: 7, aim: 'fightingAlly', radius: 4, inflict: [{ kind: 'haste', value: 0.4, seconds: 15 }] },
  },
  reliquary: {
    name: 'Reliquary', text: 'Holy fire breaks out where somebody has fallen, and burns the enemies around.', gold: 200, timber: 500, role: 'special', yields: 0.009, hp: 1200, armor: 5, buildTime: 4,
    deed: { every: 12, aim: 'corpse', radius: 2.6, damage: 150 },
  },
  heroesHall: { name: 'Heroes\' Hall', text: 'Now and then two soldiers answer the call instead of one, in all your buildings.', gold: 550, timber: 1800, role: 'special', legend: true, yields: 0.009, hp: 1500, armor: 5, buildTime: 8, echo: 0.2 },
};

export const KINGDOM: Faction = { id: 'kingdom', name: 'Kingdom', text: 'Every kind of soldier, stronger together.', buildings, units };
