import { SPECIALS_MOST } from '../data/balance';
import { UNITS } from '../factions';
import { isLegend, whyNever } from '../sim/limits';
import type { GameState } from '../sim/state';
import type { Effect, Inflict, Line, Lot, Moment, Proc, Spell, StatusKind, Summon } from '../sim/types';

export const percent = (share: number) => `${Math.round(share * 100)}%`;
const both = (v: number, more: string, less: string) => (v > 0 ? more : less);

/** In a word or two, why no more of a building may be had, however rich one is, or null. */
export function limitWord(state: GameState, player: number, kind: string): string | null {
  if (whyNever(state, player, kind) === null) return null;
  if (!isLegend(kind)) return `${SPECIALS_MOST} of ${SPECIALS_MOST}`;
  return state.rules.legends ? 'Built' : 'Not allowed';
}

/** What a status does, by its value. */
export const STATUS: Record<StatusKind, (v: number) => string> = {
  slow: (v) => `slows by ${percent(v)}`, haste: (v) => both(v, `speeds up attacks by ${percent(v)}`, `slows attacks by ${percent(-v)}`), stun: () => 'stuns', root: () => 'holds in place', poison: (v) => `poisons for ${v} a second`, regen: (v) => `heals ${v} a second`,
  armor: (v) => both(v, `gives ${v} armour`, `takes ${-v} armour`), power: (v) => both(v, `adds ${percent(v)} damage`, `takes ${percent(-v)} of the damage`), leech: (v) => `heals by ${percent(v)} of the damage done`,
  blind: (v) => `blinds, so that ${percent(v)} of blows miss`, hex: (v) => `bewitches: no blows, no spells, ${percent(v)} slower`, grounded: () => 'pulls flyers to the ground', thorns: (v) => `gives back ${percent(v)} of melee damage`, ward: () => 'protects from the next harm by a special building',
};

export const inflicts = (list: Inflict[] = []) => list.map(({ kind, value, seconds }) => `${STATUS[kind](value)} for ${seconds} s`).join(' and ');
const nameOf = (kind: string) => UNITS[kind]?.name ?? kind;
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function summonWords({ unit, count = 1, lasts, weak, ifKilled }: Summon): string {
  const who = unit === 'copy' ? both(count - 1, `${count} copies`, 'a copy') : `${count} ${nameOf(unit)}`, how = [weak && `at ${percent(weak)} strength`, lasts && `for ${lasts} s`].filter(Boolean).join(' ');
  return `${ifKilled ? 'if that kills, ' : ''}calls up ${who}${how ? ` ${how}` : ''}`;
}

type Saying = { [K in keyof Effect]-?: (value: NonNullable<Effect[K]>, each: string) => string };
const SAYS: Saying = {
  kills: () => 'kills outright', turns: () => 'makes it change sides', damage: (v, each) => `${v} spell damage${each}`, burns: ({ most, times }) => `burns up to ${most} mana, for ${times} times that as damage`,
  heal: (v, each) => `heals ${v}${each}`, purge: () => 'takes away what is good on enemies and bad on friends', inflict: (list) => inflicts(list), summon: summonWords,
};

/** Everything an effect does, one after another. `patch` is for how long it lies on the ground. */
export function effectWords(e: Effect, patch?: number): string[] {
  const kept: Effect = patch && e.inflict ? { ...e, inflict: e.inflict.map((i) => ({ ...i, seconds: patch })) } : e;
  return (Object.entries(SAYS) as [keyof Effect, (value: unknown, each: string) => string][]).flatMap(([what, say]) => (kept[what] ? [say(kept[what], patch ? ' a second' : '')] : []));
}

export const lotWords = (lots: Lot[]) => { const all = lots.reduce((sum, l) => sum + l.weight, 0); return `one of these: ${lots.map((l) => `${percent(l.weight / all)} ${effectWords(l).join(', ') || 'nothing'}`).join('; ')}`; };
export const lineWords = ({ length }: Line) => `all in a line of ${length} cells`;

export function procWords(p: Proc): string {
  const chained = p.chain ? [`${p.damage} spell damage that jumps to ${p.chain.targets} enemies`, ...effectWords({ ...p, damage: undefined })] : effectWords(p, p.lasts);
  return `${percent(p.chance)} chance${whereOf(p)}: ${chained.join(', ')}.`;
}

function whereOf({ radius, line, lasts }: Pick<Proc, 'radius' | 'line' | 'lasts'>): string {
  const reach = line ? `on ${lineWords(line)}` : radius ? `on all within ${radius} cells` : '';
  return [reach && ` ${reach}`, lasts && ` for ${lasts} s`].filter(Boolean).join('');
}

export function spellWords(s: Spell): string {
  const raises = s.raise && (s.raise === 'ally' ? 'brings a fallen friend back' : `raises a ${nameOf(s.raise)} from the fallen`), at = s.times ? ` on ${s.times}${s.aim === 'flyer' ? ' flyers' : ''} at once` : s.aim === 'flyer' ? ' on a flyer' : '';
  return `${s.name} every ${s.cooldown} s${at}${whereOf(s)}: ${[...effectWords(s, s.lasts), s.toughen && `adds ${s.toughen} health for good`, raises].filter(Boolean).join(', ')}.`;
}

const WHEN: Record<Moment['when'], string> = { kill: 'when it kills', death: 'when it dies', struck: 'when it is struck', low: 'once, when nearly dead' };

export function momentWords(m: Moment): string {
  const on = { self: '', other: m.when === 'struck' ? 'on whoever struck' : 'on the other', foes: `on enemies within ${m.radius} cells`, allies: `on friends within ${m.radius} cells` }[m.to];
  const when = `${WHEN[m.when]}${m.near ? ' from nearby' : ''}${m.chance ? ` (${percent(m.chance)} chance)` : ''}`, does = [m.leap && 'leaps back', ...effectWords(m)].filter(Boolean).join(', ');
  return `${sentence(when)}${on ? `, ${on}` : ''}: ${does}${m.rests ? `, at most every ${m.rests} s` : ''}.`;
}
