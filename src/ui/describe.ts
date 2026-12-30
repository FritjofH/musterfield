import { SPECIALS_MOST } from '../data/balance';
import { ARMOR_ORDER, DAMAGE } from '../data/damage';
import { BUILDINGS, UNITS } from '../factions';
import { sentBy } from '../sim/sends';
import type { ArmorType, Attack, AttackType, BuildingDef, Deed, Traits, UnitDef } from '../sim/types';
import { ARMOR_NAMES, armorSign, attackSign, ATTACK_NAMES, sign } from './icons';
import { h } from './dom';
import { effectWords, inflicts, lineWords, lotWords, momentWords, percent, procWords, spellWords, STATUS } from './words';

const COMMON: ArmorType[] = ['light', 'medium', 'heavy', 'fortified'];

/** Armour that an attack does well and badly against. */
export const preyOf = (type: AttackType) => COMMON.filter((a) => DAMAGE[type][a] >= 1.5);
export const poorAgainst = (type: AttackType) => COMMON.filter((a) => DAMAGE[type][a] <= 0.8);
export const feared = (armor: ArmorType) => (['normal', 'pierce', 'magic', 'siege'] as const).filter((t) => DAMAGE[t][armor] >= 1.5);
export const ARMORS = ARMOR_ORDER;

type Say = { [K in keyof Traits]-?: (value: NonNullable<Traits[K]>) => string | string[] };
/** Every special trait in plain words, worked out from its numbers. */
const SAY: Say = {
  splash: ({ half }) => `Hits everything within ${half} cells.`,
  cleave: ({ share }) => `Blows also hit those beside the target for ${percent(share)}.`,
  crit: ({ chance, times }) => (times < 1 ? `${percent(chance)} of attacks do only ${percent(times)} of the damage.` : `${percent(chance)} of attacks do ${times} times the damage.`),
  bounce: ({ targets }) => `Its shot jumps to ${targets} enemies in turn.`,
  multishot: (n) => `Strikes ${n + 1} enemies at once.`,
  procs: (list) => list.map(procWords),
  leech: (v) => `Heals by ${percent(v)} of the damage it does.`,
  manaBurn: ({ amount, times }) => `Burns ${amount} mana, and does ${times} times that as damage.`,
  raze: (v) => `Does ${percent(v - 1)} more damage to buildings.`,
  evade: (v) => `Dodges ${percent(v)} of attacks.`,
  guard: ({ ranged, spell, reflect, block, thorns }) => [block && `Stops ${block} of every blow.`, thorns && `Gives back ${percent(thorns)} of melee damage.`, ranged && `Takes ${percent(ranged)} less from shots.`, spell && `Takes ${percent(spell)} less from spells.`, reflect && `Sends ${percent(reflect)} of shots back at soldiers.`].filter((s): s is string => Boolean(s)),
  steady: (v) => `Slows, stuns and poison last ${percent(1 - v)} shorter.`,
  auras: (list) => list.map((a) => `${a.side === 'ally' ? 'Friends' : 'Enemies'}${a.only ? { air: ' in the air', ground: ' on the ground' }[a.only] : ''} within ${a.radius} cells: ${STATUS[a.kind](a.value)}.`),
  spells: (list) => list.map(spellWords),
  moments: (list) => list.map(momentWords),
  hunts: (v) => `Does ${percent(v - 1)} more damage to flyers.`,
  line: (l) => `Blows go on through ${lineWords(l)}, for ${percent(l.share)}.`,
  ramp: ({ add, most }) => `Each further blow at the same target does ${add} more, up to ${most}.`,
  stealth: (v) => `Unseen until it strikes${v > 0 ? `; the first blow does ${v} more` : ''}.`,
  revenge: (v) => `Whoever kills it takes ${v} damage.`,
  feast: (v) => `Every kill heals ${percent(v)} of its health.`,
  legend: () => 'A legend: cannot be killed at once or made to change sides.',
  convert: (kind) => `Those it kills rise as ${UNITS[kind]?.name ?? kind}.`,
};

export const traitLines = (traits: Traits = {}) => (Object.entries(traits) as [keyof Traits, never][]).flatMap(([key, value]) => (SAY[key] as (v: never) => string | string[])(value));

const reach = ({ hits }: Attack) => [hits.ground && 'ground', hits.air && 'air', hits.buildings && 'buildings'].filter(Boolean).join(', ');
const row = (icon: Node, ...text: (Node | string)[]) => h('div', { class: 'fact' }, icon, h('span', {}, ...text));
const names = (list: ArmorType[]) => list.map((a) => ARMOR_NAMES[a]).join(', ');

export function attackRows(attack: Attack): HTMLElement[] {
  const [least, most] = attack.damage, prey = preyOf(attack.type), poor = poorAgainst(attack.type);
  return [
    row(attackSign(attack.type), h('b', {}, `${ATTACK_NAMES[attack.type]} ${least === most ? least : `${least}–${most}`}`), attack.once ? ' once, and is gone' : ` every ${attack.cooldown} s`, ` · hits ${reach(attack)}`),
    row(sign('range'), attack.range < 1.5 ? 'Close combat' : `Range ${attack.range}${attack.least ? `, not nearer than ${attack.least}` : ''}`),
    prey.length > 0 && h('div', { class: 'good' }, `Strong against ${names(prey)}`), poor.length > 0 && poor.length < 3 && h('div', { class: 'bad' }, `Weak against ${names(poor)}`),
  ].filter((el) => el !== false);
}

export function unitRows(def: UnitDef, hp = def.hp, most = def.hp): HTMLElement[] {
  const fear = feared(def.armorType);
  return [
    row(sign('health'), h('b', {}, hp === most ? String(most) : `${Math.max(1, Math.ceil(hp))} / ${most}`), ' health', def.flying ? ' · flies' : ''),
    row(armorSign(def.armorType), h('b', {}, `${ARMOR_NAMES[def.armorType]} ${def.armor}`), fear.length > 0 ? ` · fears ${fear.map((t) => ATTACK_NAMES[t]).join(', ')}` : ' · no weakness'),
    ...attackRows(def.attack), ...(def.other ? attackRows(def.other) : []), ...traitLines(def.traits).map((line) => h('div', { class: 'trait' }, line)),
  ];
}

const WHOM: Record<Deed['aim'], string> = {
  hurtEnemy: 'the enemy who is hurt most', ally: 'one of yours', ownBuilding: 'your most damaged building', home: 'at its door',
  enemy: 'a random enemy', flyer: 'a random enemy flyer', building: 'a random enemy building', corpse: 'one of the fallen', hurtAlly: 'one of yours who is hurt', fightingAlly: 'one of yours who fights', allEnemies: 'all enemies on the field', allAllies: 'all of yours on the field',
};

/** What a building does from afar, in plain words worked out from its numbers. */
export const deedLines = ({ deed, echo, grants = [], boost }: BuildingDef) => [
  echo ? `${percent(echo)} chance that a building of yours sends out two.` : '', deed ? deedLine(deed) : '', boost ? boostLine(boost) : '', ...grants.map((g) => `All your soldiers: ${momentWords(g)}`),
].filter(Boolean);

function deedLine(deed: Deed): string {
  const { every, lasts, raise, hurries, lots } = deed, does = [...(lots ? [lotWords(lots)] : effectWords(deed, lasts)), raise && `rises as ${UNITS[raise].name}`, hurries && `your other special buildings wait ${hurries} s less`].filter(Boolean).join(', ');
  return `Every ${every} s, ${whomOf(deed)}: ${does}${lasts ? `, for ${lasts} s` : ''}.`;
}

function whomOf({ aim, only, times = 1, radius, wave, kin }: Deed): string {
  const more = wave ? `, a wave ${wave} cells wide rolls through` : kin ? ' and all of its kind' : radius ? ` and all within ${radius} cells` : '';
  return `${times > 1 ? `${times} times ` : ''}${WHOM[aim]}${only ? { air: ' in the air', ground: ' on the ground' }[only] : ''}${more}`;
}

function boostLine({ radius, hurry, power, armor, newborn }: NonNullable<BuildingDef['boost']>): string {
  const gives = [hurry && `special ones wait ${percent(hurry)} less`, power && `towers do ${percent(power)} more damage`, armor && `${armor} armour`, newborn?.toughen && `new soldiers have ${newborn.toughen} more health`, newborn?.inflict && `new soldiers: ${inflicts(newborn.inflict)}`];
  return `Your buildings${radius ? ` within ${radius} cells` : ''}: ${gives.filter(Boolean).join(', ')}.`;
}

const limitRow = ({ role, legend }: BuildingDef) => (role === 'special' || legend ? [h('div', { class: 'dim' }, legend ? 'A legend: you can have only one' : `${SPECIALS_MOST} special buildings at most`)] : []);

/** Who comes out, by name. */
export function sendsWords(def: BuildingDef): string {
  const list = sentBy(def).map(([k, many]) => (many > 1 ? `${many} × ${UNITS[k].name}` : UNITS[k].name));
  return def.or ? `one of ${list.join(', ')}` : list.length === 1 && !/^\d/.test(list[0]) ? `a ${list[0]}` : list.join(' and ');
}

/** Everything about a building, and about what it sends out. */
export function buildingRows(kind: string): HTMLElement[] {
  const def: BuildingDef = BUILDINGS[kind], unit = def.unit ? UNITS[def.unit] : null, others = [...(def.with ?? []), ...(def.or ?? [])].filter((k, i, all) => k !== def.unit && all.indexOf(k) === i), gain = def.gold * def.yields;
  return [
    ...(unit ? [h('div', { class: 'sends' }, `Sends ${sendsWords(def)} every ${def.spawnTime} s`), h('p', { class: 'dim' }, unit.text), ...unitRows(unit), ...others.flatMap((k) => [h('div', { class: 'sends' }, UNITS[k].name), ...unitRows(UNITS[k])])] : [h('p', { class: 'dim' }, def.text)]),
    ...(def.attack ? attackRows(def.attack) : []), ...traitLines(def.traits).map((line) => h('div', { class: 'trait' }, line)),
    ...(def.strike ? [row(attackSign(def.strike.type), h('b', {}, `${def.strike.damage[0]}–${def.strike.damage[1]}`), ` every ${def.strike.every} s`)] : []),
    ...deedLines(def).map((line) => h('div', { class: 'trait' }, line)),
    ...limitRow(def),
    ...(gain > 0 ? [row(sign('income'), `+${gain.toFixed(1)} income`, unit ? ` · gives ${Math.round(def.gold * (def.role === 'siege' ? 0.75 : 1))} timber` : '')] : []),
  ];
}

export function priceOf(kind: string): HTMLElement {
  const { gold, timber } = BUILDINGS[kind];
  return h('span', { class: 'price' }, sign('gold', 15), String(gold), timber > 0 && sign('timber', 15), timber > 0 && String(timber));
}
