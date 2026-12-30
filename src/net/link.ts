import { keysFor, storeSeat } from './me';
import { type FromRelay, PROTOCOL, type RoomInfo, type Rules, type Stamped, type ToRelay } from './messages';

/** Which rules of the game this page has: a number made from their code when the page is built. */
declare const __RULES__: string;

const local = () => ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname);
/** Where the relay is. Empty means that this copy of the game has none, and can only be played alone. */
export const relayAddress = (): string => import.meta.env.VITE_RELAY || (import.meta.env.DEV && local() ? 'http://127.0.0.1:5221' : '');

const UNREACHABLE = 'The game server cannot be reached. Try again in a moment.';

export async function createRoom(rules: Rules): Promise<string> {
  const answer = await fetch(`${relayAddress()}/rooms`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rules) }).catch(() => null);
  if (answer?.status === 429) throw new Error('That was a lot of rooms. Wait a minute, and try again.');
  if (!answer?.ok) throw new Error(UNREACHABLE);
  return ((await answer.json()) as { code: string }).code;
}

export interface Listener {
  room?(room: RoomInfo, you: number): void;
  moves?(match: number, list: Stamped[], tick: number): void;
  tick?(tick: number): void;
  again?(): void;
  /** The partner shows a place. */
  ping?(seat: number, x: number, y: number): void;
  /** The connection went away, or is back. */
  online?(on: boolean): void;
  /** The relay ended it for good, such as when the first player removed this one. */
  gone?(why: string): void;
}

/** Longest wait in ms between two tries to get back in. */
const LONGEST_WAIT = 8000;

/** The connection to a room. Once in, it finds its own way back after every interruption. */
export class Link {
  listener: Listener = {};
  /** What this copy of the game has already, so that the relay sends only the rest. */
  progress = () => ({ match: 0, moves: 0, tick: 0 });
  room: RoomInfo | null = null;
  you = -1;
  online = false;
  private socket: WebSocket | null = null;
  private tries = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private over = false;

  private constructor(readonly code: string, private readonly name: string, readonly key: string) {}

  /** Joins a room. Fails with a reason that can be shown. */
  static async join(code: string, name: string): Promise<Link> {
    const refused: unknown[] = [];
    for (const { key, spare } of keysFor(code)) {
      const link = new Link(code, name, key);
      try { await link.enter(spare); storeSeat(code, key); return link; } catch (e) { refused.push(e); link.close(); }
    }
    throw refused[0];
  }

  private enter(spare: boolean) {
    return new Promise<void>((done, fail) => {
      this.open(spare, (why) => (why === null ? done() : fail(new Error(why))));
    });
  }

  /** `first` hears whether it worked. Later on, failures lead to new tries instead. */
  private open(spare = false, first?: (why: string | null) => void) {
    const socket = new WebSocket(`${relayAddress().replace(/^http/, 'ws')}/rooms/${this.code}`);
    // A socket does not tell why it could not be opened.
    let refused: string | null = null;
    this.socket = socket;
    socket.onopen = () => {
      refused = UNREACHABLE;
      this.send({ t: 'hello', v: PROTOCOL, rules: __RULES__, name: this.name, key: this.key, spare, ...this.progress() });
    };
    socket.onmessage = ({ data }) => {
      const m = JSON.parse(data as string) as FromRelay;
      if (m.t === 'no') refused = m.why;
      else this.hear(m);
      if (m.t !== 'room') return;
      refused = 'This match was opened in another tab.';
      first?.(null);
    };
    socket.onclose = ({ code }) => {
      if (first && this.room === null) void this.explain(refused).then(first);
      else this.lost(code, refused ?? UNREACHABLE);
    };
  }

  /** A relay that answers knows no such room; one that does not cannot be reached. */
  private async explain(refused: string | null): Promise<string> {
    if (refused) return refused;
    const answer = await fetch(`${relayAddress()}/rooms/${this.code}`).catch(() => null);
    return answer?.status === 404 ? 'There is no room with that code.' : UNREACHABLE;
  }

  private lost(code: number, why: string) {
    this.setOnline(false);
    // 1000 is the relay's own choice, such as when this seat was opened in another tab.
    if (code === 1000) this.listener.gone?.(why);
    else if (!this.over) this.retry();
  }

  private retry() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.open(), Math.min(LONGEST_WAIT, 500 * 2 ** this.tries++));
  }

  private setOnline(on: boolean) {
    if (on) this.tries = 0;
    if (on === this.online) return;
    this.online = on;
    this.listener.online?.(on);
  }

  private readonly ears: { [K in Exclude<FromRelay['t'], 'no'>]: (m: Extract<FromRelay, { t: K }>) => void } = {
    room: ({ room, you }) => { [this.room, this.you] = [room, you]; this.setOnline(true); this.listener.room?.(room, you); },
    moves: ({ match, list, tick }) => this.listener.moves?.(match, list, tick),
    tick: ({ tick }) => this.listener.tick?.(tick),
    again: () => this.listener.again?.(),
    ping: ({ seat, x, y }) => this.listener.ping?.(seat, x, y),
  };
  private hear(m: Exclude<FromRelay, { t: 'no' }>) { (this.ears[m.t] as (m: FromRelay) => void)(m); }

  /** False when there is no connection to send it over. */
  send(message: ToRelay): boolean {
    if (this.socket?.readyState !== WebSocket.OPEN) return false;
    this.socket.send(JSON.stringify(message));
    return true;
  }

  /** Comes in anew, to hear everything that is missing. */
  again() {
    const old = this.socket;
    if (!old) return;
    // It can take long until the other end confirms the close, so nobody waits for that.
    old.onclose = old.onmessage = null;
    old.close(4000);
    this.setOnline(false);
    this.retry();
  }

  close() {
    this.over = true;
    clearTimeout(this.timer);
    this.listener = {};
    this.socket?.close(1000);
  }
}
