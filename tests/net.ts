import { newRoom, Room, type Saved, wake, type World } from '../relay/src/room';
import { type FromRelay, type Hello, PROTOCOL, type Rules, type Stamped } from '../src/net/messages';

export const key = (name: string) => name.toLowerCase().padEnd(16, 'x');
export const RULES: Rules = { size: 2, rich: false, legends: true };
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** A relay without a network: it keeps what it is given, and hands messages to whoever listens. */
export class FakeRelay implements World {
  readonly connected = new Set<string>();
  readonly got = new Map<string, FromRelay[]>();
  readonly ears = new Map<string, (m: FromRelay) => void>();
  log: Stamped[] = [];
  running = false;
  saved: Saved;
  room: Room;
  private stored: Saved;
  private seeds = 100;

  constructor(rules: Partial<Rules> = {}) {
    this.saved = newRoom('RAVEN-123456', { ...RULES, ...rules }, 7);
    this.stored = copy(this.saved);
    this.room = new Room(this.saved, this);
  }

  send(k: string, m: FromRelay): void {
    if (!this.connected.has(k)) return;
    this.got.set(k, [...(this.got.get(k) ?? []), copy(m)]);
    this.ears.get(k)?.(copy(m));
  }
  here(): Set<string> { return this.connected; }
  save(s: Saved): void { this.stored = copy(s); }
  append(m: Stamped): void { this.log.push(copy(m)); }
  movesFrom(n: number): Stamped[] { return this.log.slice(n); }
  forget(): void { this.log = []; }
  clock(on: boolean): void { this.running = on; }
  close(k: string): void { this.connected.delete(k); }
  seed(): number { return this.seeds++; }

  join(name: string, change: Partial<Hello> = {}): string | null {
    const k = change.key ?? key(name), sitting = this.connected.has(k);
    this.connected.add(k);
    const refused = this.room.hello({ t: 'hello', v: PROTOCOL, rules: 'same', name, key: k, spare: false, match: 0, moves: 0, tick: 0, ...change }, sitting);
    if (refused && !sitting) this.connected.delete(k);
    return refused;
  }
  drop(name: string): void { this.connected.delete(key(name)); this.room.gone(key(name)); }
  say(name: string, m: Parameters<Room['handle']>[1]): void { this.room.handle(key(name), m); }
  beat(times = 1): void { for (let i = 0; i < times && this.running; i++) this.room.beat(); }
  /** Everybody is cut off, and only what was stored is left. */
  restart(): void {
    this.connected.clear();
    this.running = false;
    this.saved = wake(copy(this.stored), this.log.at(-1));
    this.room = new Room(this.saved, this);
  }
  last<T extends FromRelay['t']>(name: string, t: T): Extract<FromRelay, { t: T }> | undefined { return this.got.get(key(name))?.filter((m) => m.t === t).at(-1) as Extract<FromRelay, { t: T }> | undefined; }
  seats(): (string | null)[] { return this.saved.seats.map((s) => s.person?.name ?? null); }

  /** Seats these people, and starts. */
  begin(...names: string[]): void {
    for (const n of names) this.join(n);
    for (const n of names) this.say(n, { t: 'ready', ready: true });
    this.say(names[0], { t: 'start' });
    for (const n of names) this.say(n, { t: 'loaded' });
  }
}
