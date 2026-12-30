import { FACTIONS } from '../factions';
import type { Link } from '../net/link';
import type { Level, RoomInfo, Rules, SeatInfo } from '../net/messages';
import { TEAM_NAMES } from '../render/looks';
import { ANY } from '../variants';
import { h, openPage } from './dom';
import { LEVELS, option } from './titlePage';

/** The address that brings a friend straight to a room. */
const inviteLink = (code: string) => `${location.origin}${location.pathname}#${code}`;

function copyButton(code: string): HTMLElement {
  const button = h('button', { onclick: () => { navigator.clipboard.writeText(inviteLink(code)).then(() => { button.textContent = 'Copied'; }, () => { button.textContent = 'Could not copy'; }); } }, 'Copy link');
  return button;
}

function select<T extends string>(label: string, options: readonly (readonly [T, string])[], now: string, set: (value: T) => void): HTMLElement {
  return h('select', { 'aria-label': label, onchange: (e: Event) => set((e.target as HTMLSelectElement).value as T) }, ...options.map(([value, name]) => h('option', { value, selected: value === now }, name)));
}

const factions = () => [[ANY, 'Random'] as const, ...Object.values(FACTIONS).map((f) => [f.id, f.name] as const)];
const nameOf = (faction: string) => FACTIONS[faction]?.name ?? 'Random';
const levels = LEVELS.map(([level, name]) => [level as Level, name] as const);

/** The page of a room before a match: who sits where, with what, and by which rules. */
export class Lobby {
  private readonly root = h('div', { class: 'lobby' });
  private close: (() => void) | null = null;
  private shown = '';

  constructor(private readonly link: Link, private readonly leave: () => void) {}

  show(room: RoomInfo): void {
    if (!this.close) this.close = openPage('Your room', this.root, { width: '700px', onClose: () => { if (this.close) { this.close = null; this.leave(); } } });
    const { you } = this.link, key = JSON.stringify([room, you]);
    if (key === this.shown) return;
    this.shown = key;
    this.root.replaceChildren(...this.draw(room, you));
  }

  hide(): void {
    const { close } = this;
    this.close = null;
    close?.();
  }

  private draw(room: RoomInfo, you: number): Node[] {
    const leads = you === room.host;
    return [
      h('div', { class: 'code' }, h('span', {}, 'Send your friends the link, or tell them this code:'), h('output', {}, room.code), copyButton(room.code)),
      h('div', { class: 'sides' }, ...[0, 1].map((team) => h('section', {}, h('h3', { class: `side${team}` }, TEAM_NAMES[team]), h('ul', {}, ...room.seats.flatMap((s, seat) => (s.team === team ? [this.seat(room, s, seat)] : [])))))),
      this.rules(room.rules, leads),
      h('div', { class: 'go' }, ...this.go(room, you)),
    ];
  }

  private seat({ host }: RoomInfo, s: SeatInfo, seat: number): HTMLElement {
    const { link } = this, { you } = link, leads = you === host;
    if (seat === you) return h('li', { class: 'you' }, h('b', {}, `${s.name} (you)`), select('Your faction', factions(), s.faction, (faction) => link.send({ t: 'faction', faction })));
    if (s.name !== null) {
      const state = seat === host ? 'Leads this room' : s.ready ? 'Ready' : 'Not ready yet';
      return h('li', {}, h('b', {}, s.name), h('small', { class: s.ready ? 'good' : 'dim' }, `${nameOf(s.faction)} · ${state}`), leads && h('button', { onclick: () => link.send({ t: 'remove', seat }) }, 'Remove'));
    }
    const change = (part: { bot?: Level; faction?: string }) => link.send({ t: 'bot', seat, bot: s.bot, faction: s.faction, ...part });
    return h('li', { class: 'free' }, h('b', {}, 'Free: a bot plays'),
      ...(leads ? [select('How good the bot is', levels, s.bot, (bot) => change({ bot })), select('Faction of the bot', factions(), s.faction, (faction) => change({ faction }))] : [h('small', { class: 'dim' }, `${levels.find(([l]) => l === s.bot)![1]} · ${nameOf(s.faction)}`)]),
      h('button', { onclick: () => link.send({ t: 'sit', seat }) }, 'Sit here'));
  }

  private rules(rules: Rules, leads: boolean): HTMLElement {
    const set = (part: Partial<Rules>) => () => { this.link.send({ t: 'rules', rules: { ...rules, ...part } }); };
    if (!leads) return h('p', { class: 'dim' }, [rules.size === 4 ? 'Two against two' : 'One against one', rules.rich ? 'rich start' : '', rules.legends ? '' : 'without legends'].filter(Boolean).join(', '));
    return h('fieldset', {}, h('legend', {}, 'Rules'), h('div', { class: 'names' },
      option('One against one', rules.size === 2, set({ size: 2 })), option('Two against two', rules.size === 4, set({ size: 4 })),
      option('Rich start', rules.rich, set({ rich: !rules.rich }), 'Four times the gold and timber'), option('Without legends', !rules.legends, set({ legends: !rules.legends }), 'No golden buildings and no legendary soldiers')));
  }

  private go({ phase, seats, host }: RoomInfo, you: number): (Node | string)[] {
    if (phase !== 'lobby') return [h('p', { class: 'dim' }, 'The last match is just ending for the others.')];
    return you === host ? this.toStart(seats.filter((s, i) => i !== host && !s.ready)) : this.toBeReady(seats[you].ready, seats[host]?.name ?? '');
  }

  private toBeReady(ready: boolean, leader: string): Node[] {
    const { link } = this;
    return [h('button', { class: ready ? '' : 'primary', onclick: () => link.send({ t: 'ready', ready: !ready }) }, ready ? 'Not ready after all' : 'Ready'), h('p', { class: 'dim' }, ready ? `${leader} starts the match.` : '')];
  }

  private toStart(late: SeatInfo[]): Node[] {
    const names = late.map((s) => s.name).join(' and ');
    return [h('button', { class: 'primary', disabled: late.length > 0, onclick: () => this.link.send({ t: 'start' }) }, 'Start'), h('p', { class: 'dim' }, names ? `Waiting for ${names} to be ready.` : '')];
  }
}
