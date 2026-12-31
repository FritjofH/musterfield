import type { Level } from '../net/messages';
import { TEAM_NAMES } from '../render/looks';
import { h } from './dom';
import { castleOf, factionName, factionText, pickFaction } from './factionPicker';
import { LEVELS } from './levels';

/** One seat as it is shown. What may not be changed here has no function for it. */
export interface Card {
  team: number; who: string; faction: string; mine?: boolean; note?: string; good?: boolean;
  /** Set where a bot plays. */
  level?: Level; setLevel?(level: Level): void;
  setFaction?(faction: string): void; /** Whether "the same as you" can be chosen. */ same?: boolean;
  deed?: { name: string; run(): void };
}
export interface Switch { name: string; text: string; on: boolean; toggle(): void }
/** Everything the page shows before a match, alone or with others. */
export interface Plan {
  title: string; cards: Card[]; size: 2 | 4;
  /** Null for guests, who only read about the rules. */
  setSize: ((size: 2 | 4) => void) | null; switches: Switch[];
  /** What stands above the seats, such as the code of a room. */
  above?: HTMLElement | null;
  go: { name: string; run: (() => void) | null; primary?: boolean; note?: string };
}

const SIZES = [[2, 'One against one'], [4, 'Two against two']] as const;

/** The page where a match is set up. It shows a plan, and knows nothing about where that comes from. */
export class SetupPage {
  readonly root = h('main', { class: 'title setup' });
  private closePicker: (() => void) | null = null;
  private unfolded = false;

  constructor(private readonly back: () => void) {}

  show(plan: Plan): void {
    const { activeElement: focused } = document, key = this.root.contains(focused) ? (focused as HTMLElement).dataset.key : undefined, { scrollTop } = this.root;
    this.root.replaceChildren(
      h('header', {}, h('button', { 'data-key': 'back', onclick: this.back }, '← Back'), h('h2', {}, plan.title)),
      plan.above ?? '',
      h('div', { class: plan.size === 4 ? 'sides four' : 'sides' }, this.side(plan, 0), h('span', { class: 'versus', 'aria-hidden': 'true' }, 'against'), this.side(plan, 1)),
      this.rules(plan), this.go(plan));
    // Drawing anew must neither take the keyboard away from where it was, nor move the page.
    if (key) this.root.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus({ preventScroll: true });
    this.root.scrollTop = scrollTop;
  }

  /** Closes what lies over the page. */
  close(): void {
    this.closePicker?.();
    this.closePicker = null;
  }

  private side({ cards }: Plan, team: number): HTMLElement {
    return h('section', { class: `side side-of-${team}` }, h('h3', { class: `side${team}` }, TEAM_NAMES[team]), ...cards.map((card, seat) => card.team === team && this.card(card, seat)));
  }

  private card(card: Card, seat: number): HTMLElement {
    const { who, faction, mine, note, good, deed } = card;
    return h('div', { class: mine ? 'seat panel mine' : 'seat panel' }, this.faction(card, seat),
      h('div', { class: 'who-sits' }, h('b', {}, who), mine && h('small', {}, factionText(faction)), note && h('small', { class: good ? 'good' : 'dim' }, note), this.level(card, seat), deed && h('button', { 'data-key': `deed${seat}`, onclick: deed.run }, deed.name)));
  }

  private faction({ team, who, faction, setFaction, same = false }: Card, seat: number): HTMLElement {
    const shown = [castleOf(faction, team), h('span', { class: 'faction' }, h('b', {}, factionName(faction)), setFaction && h('small', {}, 'Change'))];
    if (!setFaction) return h('div', { class: 'banner' }, ...shown);
    const open = () => { this.closePicker = pickFaction({ team, now: faction, same, pick: (chosen) => { this.closePicker = null; setFaction(chosen); } }); };
    return h('button', { class: 'banner', 'data-key': `faction${seat}`, 'aria-label': `${who}: ${factionName(faction)}. Change the faction`, onclick: open }, ...shown);
  }

  private level({ who, level, setLevel }: Card, seat: number): HTMLElement | false {
    if (!level) return false;
    if (!setLevel) return h('small', { class: 'dim' }, `Bot: ${LEVELS[level].name}`);
    const options = (Object.keys(LEVELS) as Level[]).map((l) => h('button', { 'data-key': `level${seat}${l}`, class: l === level ? 'chosen' : '', 'aria-pressed': String(l === level), title: LEVELS[l].text, onclick: () => setLevel(l) }, LEVELS[l].name));
    return h('div', { class: 'level' }, h('div', { class: 'segments', role: 'group', 'aria-label': `How good the bot is: ${who}` }, ...options), h('small', { class: 'dim about-bot' }, LEVELS[level].text));
  }

  private rules({ size, setSize, switches }: Plan): HTMLElement {
    const on = switches.filter((s) => s.on).map((s) => s.name), named = on.join(', ');
    if (!setSize) return h('p', { class: 'rules dim' }, [SIZES.find(([n]) => n === size)![1], ...on].join(' · '));
    const sizes = SIZES.map(([n, name]) => h('button', { 'data-key': `size${n}`, class: n === size ? 'chosen' : '', 'aria-pressed': String(n === size), onclick: () => setSize(n) }, name));
    const list = h('div', { class: 'switches panel', hidden: !this.unfolded }, ...switches.map(({ name, text, on: isOn, toggle }) => h('label', {}, h('input', { type: 'checkbox', 'data-key': name, checked: isOn, onchange: toggle }), h('span', {}, h('b', {}, name), h('small', { class: 'dim' }, text)))));
    const more = h('button', { class: 'quiet fold', 'data-key': 'more', 'aria-expanded': String(this.unfolded), onclick: () => { this.unfolded = !this.unfolded; list.hidden = !this.unfolded; more.setAttribute('aria-expanded', String(this.unfolded)); } }, 'More rules', named && `: ${named}`);
    return h('div', { class: 'rules' }, h('div', { class: 'segments', role: 'group', 'aria-label': 'How many play' }, ...sizes), more, list);
  }

  private go({ go: { name, run, primary = true, note } }: Plan): HTMLElement {
    return h('div', { class: 'start' }, h('button', { 'data-key': 'go', class: primary ? 'primary large' : 'large', disabled: run === null, onclick: () => run?.() }, name), h('p', { class: 'dim', role: 'status' }, note));
  }
}
