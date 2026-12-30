import { FACTIONS } from '../factions';
import type { StyleName } from '../sim/bots/styles';
import { TITLE } from '../title';
import { ANY, PLAIN, SAME, type Start } from '../variants';
import { h } from './dom';

type Option<T> = [value: T, name: string, text?: string];
export const LEVELS: Option<StyleName>[] = [
  ['easy', 'Squire', 'Builds slowly and does not look at what you send.'], ['normal', 'Captain', 'A sound economy, and answers you now and then.'], ['hard', 'Warlord', 'Counters what you build and saves its rescue for the right moment.'],
];

const REMEMBERED = 'musterfield.start';

function remembered(): Start {
  let start = PLAIN;
  try { start = { ...PLAIN, ...(JSON.parse(localStorage.getItem(REMEMBERED) ?? '{}') as Partial<Start>) }; } catch { /* Then it is as if nobody had played. */ }
  const known = (choice: string, also: string[], otherwise: string) => (choice in FACTIONS || also.includes(choice) ? choice : otherwise);
  return { ...start, mine: known(start.mine, [ANY], PLAIN.mine), theirs: known(start.theirs, [ANY, SAME], ANY), rounds: start.rounds === 3 ? 3 : 1 };
}

/** Whoever has never played is offered the guided match first. */
const isNew = () => { try { return localStorage.getItem(REMEMBERED) === null; } catch { return false; } };
function remember(start: Start): void { try { localStorage.setItem(REMEMBERED, JSON.stringify(start)); } catch { /* It is only asked again. */ } }

export interface TitleWays { play(start: Start): void; /** Null where this copy of the game knows no relay. */ online: (() => void) | null; learn(start: Start): void; watch(): void; roster(faction: string): void; help(): void }

/** The first page: whom to play, against what, and by which rules. */
export function titlePage(ways: TitleWays): HTMLElement {
  const start = remembered(), fresh = isNew(), root = h('main', { class: 'title' });
  const set = (change: Partial<Start>) => { Object.assign(start, change); draw(); };
  const draw = () => root.replaceChildren(h('h1', {}, TITLE), h('p', { class: 'motto' }, 'Two castles. You build, they march.'), h('div', { class: 'panel' }, ...choices(start, set), buttons(ways, start, fresh)));
  draw();
  return root;
}

function choices(start: Start, set: (change: Partial<Start>) => void): HTMLElement[] {
  const factions = Object.values(FACTIONS).map((f): Option<string> => [f.id, f.name]);
  return [
    choice('Opponent', '', LEVELS, start.level, (level) => set({ level })),
    choice('You lead', FACTIONS[start.mine]?.text ?? 'A faction chosen at random.', [...factions, [ANY, 'Random']], start.mine, (mine) => set({ mine })),
    choice('Against', '', [...factions, [ANY, 'Random'], [SAME, 'The same']], start.theirs, (theirs) => set({ theirs })),
    h('fieldset', {}, h('legend', {}, 'Rules'), h('div', { class: 'names' },
      option('Best of three', start.rounds === 3, () => set({ rounds: start.rounds === 3 ? 1 : 3 }), 'Whoever wins two rounds wins'),
      option('Rich start', start.rich, () => set({ rich: !start.rich }), 'Four times the gold and timber'),
      option('Without legends', !start.legends, () => set({ legends: !start.legends }), 'No golden buildings and no legendary soldiers'))),
  ];
}

export const option = (name: string, chosen: boolean, onclick: () => void, title = '', text = '') => h('button', { class: chosen ? 'chosen' : '', 'aria-pressed': String(chosen), title, onclick }, h('b', {}, name), text && h('small', {}, text));

/** A row of which one is chosen. Those that need explaining are wide; mere names lie close. */
function choice<T extends string>(legend: string, about: string, options: Option<T>[], now: T, set: (value: T) => void): HTMLElement {
  const wide = options.some(([, , text]) => text);
  return h('fieldset', {}, h('legend', {}, legend), h('div', { class: wide ? 'choices' : 'names' }, ...options.map(([value, name, text]) => option(name, now === value, () => set(value), '', text))), about && h('p', { class: 'dim about' }, about));
}

function buttons({ play, online, learn, watch, roster, help }: TitleWays, start: Start, fresh: boolean): HTMLElement {
  const go = (way: (start: Start) => void) => () => { remember(start); way(start); };
  const guided = h('button', { class: fresh ? 'primary' : '', onclick: go(learn) }, 'Guided first match'), battle = h('button', { class: fresh ? '' : 'primary', onclick: go(play) }, 'To battle');
  return h('div', { class: 'go' }, ...(fresh ? [guided, battle] : [battle, guided]), online && h('button', { onclick: online }, 'Play online'), h('button', { onclick: () => roster(start.mine in FACTIONS ? start.mine : PLAIN.mine) }, 'See the factions'), h('button', { onclick: help }, 'How to play'), h('button', { onclick: watch }, 'Watch two bots'));
}
