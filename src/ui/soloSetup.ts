import { PLAIN, readStart, type Rival, type Start } from '../variants';
import { type Card, type Plan, SetupPage } from './setupPage';

const REMEMBERED = 'musterfield.start';
const stored = (): string | null => { try { return localStorage.getItem(REMEMBERED); } catch { return null; } };

export function remembered(): Start { try { return readStart(JSON.parse(stored() ?? 'null')); } catch { return PLAIN; } }
export function remember(start: Start): void { try { localStorage.setItem(REMEMBERED, JSON.stringify(start)); } catch { /* It is only asked again. */ } }
/** Whoever has never played is offered the guided match first. */
export const isNew = (): boolean => stored() === null;

/** What each other seat is to the player. */
const ROLES = ['Opponent', 'Partner', 'Opponent'];

/** A match against bots, as the page shows it. */
export function soloPlan(start: Start, set: (change: Partial<Start>) => void, play: () => void): Plan {
  const change = (i: number, part: Partial<Rival>) => set({ others: start.others.map((o, at) => (at === i ? { ...o, ...part } : o)) as Start['others'] });
  const bot = ({ faction, level }: Rival, i: number): Card => ({ team: (i + 1) % 2, who: ROLES[i], faction, same: true, level, setFaction: (f) => change(i, { faction: f }), setLevel: (l) => change(i, { level: l }) });
  return {
    title: 'Your match', size: start.size, setSize: (size) => set({ size }),
    cards: [{ team: 0, who: 'You', mine: true, faction: start.mine, setFaction: (mine) => set({ mine }) }, ...start.others.slice(0, start.size - 1).map(bot)],
    switches: [
      { name: 'Best of three', text: 'Whoever wins two rounds wins', on: start.rounds === 3, toggle: () => set({ rounds: start.rounds === 3 ? 1 : 3 }) },
      ...sharedSwitches(start, set),
    ],
    go: { name: 'To battle', run: play },
  };
}

/** Rules that exist alone and online. */
export const sharedSwitches = ({ rich, legends }: { rich: boolean; legends: boolean }, set: (change: { rich?: boolean; legends?: boolean }) => void): Plan['switches'] => [
  { name: 'Rich start', text: 'Four times the gold and timber', on: rich, toggle: () => set({ rich: !rich }) },
  { name: 'Without legends', text: 'No golden buildings and no legendary soldiers', on: !legends, toggle: () => set({ legends: !legends }) },
];

/** Sets up a match against bots. What was chosen last time is still chosen. */
export function soloSetup({ play, back }: { play(start: Start): void; back(): void }): HTMLElement {
  let start = remembered();
  const page = new SetupPage(back), show = () => page.show(soloPlan(start, (change) => { start = { ...start, ...change }; remember(start); show(); }, () => { remember(start); play(start); }));
  show();
  return page.root;
}
