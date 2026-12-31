import type { Link } from '../net/link';
import type { RoomInfo, SeatInfo, ToRelay } from '../net/messages';
import { h } from './dom';
import { type Card, type Plan, SetupPage } from './setupPage';
import { sharedSwitches } from './soloSetup';

/** The address that brings a friend straight to a room. */
const inviteLink = (code: string) => `${location.origin}${location.pathname}#${code}`;

/** How friends get here. Kept while the room is drawn anew, so that "Copied" stays readable. */
function invitation(code: string): HTMLElement {
  const button = h('button', { 'data-key': 'copy', onclick: () => { navigator.clipboard.writeText(inviteLink(code)).then(() => { button.textContent = 'Copied'; }, () => { button.textContent = 'Could not copy'; }); } }, 'Copy link');
  return h('div', { class: 'code' }, h('span', { class: 'dim' }, 'Room'), h('output', {}, code), button);
}

type Send = (message: ToRelay) => void;

/** A room, as the page shows it to one of those in it. */
export function roomPlan(room: RoomInfo, you: number, send: Send): Plan {
  const { rules, seats, host } = room, leads = you === host;
  return {
    title: leads ? 'Your room' : `${seats[host]?.name ?? 'Another'}'s room`, size: rules.size, setSize: leads ? (size) => send({ t: 'rules', rules: { ...rules, size } }) : null,
    cards: seats.map((s, seat) => (s.name === null ? openSeat(s, { seat, leads, send }) : person(s, { seat, leads, send, you, host }))),
    switches: sharedSwitches(rules, (change) => send({ t: 'rules', rules: { ...rules, ...change } })), go: wayOn(room, you, send),
  };
}

interface Place { seat: number; leads: boolean; send: Send }

function openSeat({ team, faction, bot }: SeatInfo, { seat, leads, send }: Place): Card {
  const change = (part: { bot?: SeatInfo['bot']; faction?: string }) => send({ t: 'bot', seat, bot, faction, ...part });
  const may: Partial<Card> = leads ? { setFaction: (f) => change({ faction: f }), setLevel: (level) => change({ bot: level }) } : {};
  return { team, who: 'Free seat', note: 'A bot plays until a friend sits here.', faction, level: bot, ...may, deed: { name: 'Sit here', run: () => send({ t: 'sit', seat }) } };
}

function person(s: SeatInfo, { seat, leads, send, you, host }: Place & { you: number; host: number }): Card {
  const { team, faction, name } = s, state = seat === host ? 'Leads this room' : s.ready ? 'Ready' : 'Not ready yet', good = seat !== host && s.ready;
  if (seat === you) return { team, who: `${name} (you)`, mine: true, faction, note: state, good, setFaction: (f) => send({ t: 'faction', faction: f }) };
  return { team, who: name!, faction, note: state, good, deed: leads ? { name: 'Remove', run: () => send({ t: 'remove', seat }) } : undefined };
}

function wayOn({ phase, seats, host }: RoomInfo, you: number, send: Send): Plan['go'] {
  if (phase !== 'lobby') return { name: 'Start', run: null, note: 'The last match is just ending for the others.' };
  const { ready } = seats[you];
  if (you !== host) return { name: ready ? 'Not ready after all' : 'Ready', primary: !ready, run: () => send({ t: 'ready', ready: !ready }), note: ready ? `${seats[host]?.name} starts the match.` : '' };
  const late = seats.filter((s, i) => i !== host && !s.ready).map((s) => s.name).join(' and ');
  return { name: 'Start', run: late ? null : () => send({ t: 'start' }), note: late && `Waiting for ${late} to be ready.` };
}

/** The page of a room before a match. */
export class Lobby {
  private readonly page: SetupPage;
  private readonly invite: HTMLElement;
  private shown = '';

  constructor(private readonly link: Link, leave: () => void) {
    this.page = new SetupPage(leave);
    this.invite = invitation(link.code);
  }

  get root(): HTMLElement { return this.page.root; }

  show(room: RoomInfo): void {
    const { you } = this.link, key = JSON.stringify([room, you]);
    if (key === this.shown) return;
    this.shown = key;
    this.page.show({ ...roomPlan(room, you, (m) => { this.link.send(m); }), above: this.invite });
  }

  /** Before a match starts, or when the room is left. */
  hide(): void { this.page.close(); }
}
