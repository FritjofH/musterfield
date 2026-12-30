import { type FromRelay, type Hello, type Level, type Phase, PROTOCOL, type RoomInfo, type Rules, type SeatInfo, type Stamped, type ToRelay } from '../../src/net/messages';

/** Ticks in a second of a match, and how often the clock sends them, in seconds. */
const TICKS = 20, BEAT = 0.1;
export const BEAT_MS = BEAT * 1000;
/** In seconds: how often the clock is saved, how long to wait for those who still load, and how long somebody can be gone before a bot plays for them. */
const SAVE_EVERY = 5, LOADING = 25, GRACE = 12;
/** Whoever has a page in the background hears late that the match is over. The clock does not run on for them. */
const STRAGGLERS = 20;
/** No honest match comes near these. The clock costs the relay something for as long as it runs. */
const MOST_MOVES = 4000, LONGEST = 30 * 60 * TICKS;
const MOST_PAUSES = 3;
/** How far the players can be ahead of a clock that was saved a while ago, in ticks. */
const SLACK = 2 * SAVE_EVERY * TICKS;
/** Fingerprints that are kept until everybody has sent theirs. */
const PRINTS_KEPT = 6;

type Of<K extends ToRelay['t']> = Extract<ToRelay, { t: K }>;
/** The secret by which the relay knows a player. Others never see it. */
type Key = string;
interface Person { key: Key; name: string; ready: boolean; loaded: boolean; pauses: number; /** Seconds without a connection, while a match runs. */ gone: number; /** A bot plays for them. */ away: boolean; /** For good. */ left: boolean }
interface Seat { faction: string; bot: Level; person: Person | null }
/** Somebody in the room, and the number of their seat. */
interface Sitter { at: number; person: Person }
/** What has to survive when the relay sleeps because nobody says anything. */
export interface Saved {
  code: string; match: number; phase: Phase; seed: number; rules: Rules; /** Which rules of the game these players have. */ version: string | null; seats: Seat[]; host: Key | null;
  tick: number; moves: number; waited: number; pausedBy: Key | null; removed: Key[]; /** For whom the match is over, and for how many seconds. */ over: Key[]; ended: number;
}

/** What a room needs from the outside. */
export interface World {
  send(key: Key, message: FromRelay): void;
  /** Who is connected. */
  here(): Set<Key>;
  save(room: Saved): void;
  append(move: Stamped): void;
  movesFrom(n: number): Stamped[];
  /** Forgets the moves of the last match. */
  forget(): void;
  /** Starts or stops the calls to `beat`. */
  clock(on: boolean): void;
  /** Ends the connection of a player. */
  close(key: Key): void;
  seed(): number;
}

const newSeat = (): Seat => ({ faction: 'any', bot: 'normal', person: null });
export const newRoom = (code: string, rules: Rules, seed: number): Saved => ({
  code, match: 0, phase: 'lobby', seed, rules, version: null, seats: Array.from({ length: rules.size }, newSeat), host: null, tick: 0, moves: 0, waited: 0, pausedBy: null, removed: [], over: [], ended: 0,
});
/** A room as it was saved, brought up to date by the last move: that one is written at once, and the clock only now and then. */
export const wake = (saved: Saved, last: Stamped | undefined): Saved => (last ? { ...saved, moves: last.n + 1, tick: Math.max(saved.tick, last.tick) } : saved);

/** The rules of a room: who is in it, and in what order things happen. It knows nothing about the game itself. */
export class Room {
  private readonly prints = new Map<number, Map<Key, string>>();

  constructor(private readonly s: Saved, private readonly world: World) {}

  /** Lets a player in, or back in. `sitting` tells that somebody is connected with this key. Returns why not, or null. */
  hello(m: Hello, sitting: boolean): string | null {
    const known = this.find(m.key), refused = this.wrongVersion(m) ?? (known ? this.mayNotReturn(m, known.person, sitting) : this.noRoomFor(m));
    if (refused) return refused;
    if (known) this.comeBack(known, m);
    else this.sitDown(m);
    this.changed();
    this.catchUp(m);
    return null;
  }

  /** Sends what somebody has missed of a match. */
  private catchUp({ key, match, moves }: Hello): void {
    const { s } = this;
    if (s.phase !== 'lobby') this.world.send(key, { t: 'moves', match: s.match, list: this.world.movesFrom(match === s.match ? moves : 0), tick: s.tick });
  }

  private wrongVersion({ v, rules }: Hello): string | null {
    const same = v === PROTOCOL && (this.s.version === null || this.s.version === rules);
    return same ? null : 'You have different versions of the game. Reload the page, all of you.';
  }

  private mayNotReturn({ spare }: Hello, { left }: Person, sitting: boolean): string | null {
    if (left) return 'You left this match.';
    return spare && sitting ? 'Somebody already sits there.' : null;
  }

  private noRoomFor({ key, name }: Hello): string | null {
    const { removed, phase, seats } = this.s, taken = seats.some((s) => s.person?.name.toLowerCase() === name.toLowerCase());
    const reasons: [boolean, string][] = [
      [removed.includes(key), 'You were removed from this room.'], [phase !== 'lobby', 'This match has already begun.'],
      [seats.every((s) => s.person), 'This room is full.'], [taken, 'Somebody in this room already has that name.'],
    ];
    return reasons.find(([applies]) => applies)?.[1] ?? null;
  }

  private sitDown({ key, name, rules }: Hello): void {
    this.s.seats.find((s) => !s.person)!.person = { key, name, ready: false, loaded: false, pauses: 0, gone: 0, away: false, left: false };
    this.s.host ??= key;
    this.s.version ??= rules;
  }

  private comeBack({ at, person }: Sitter, { match, tick }: Hello): void {
    const { s } = this, wasAway = person.away;
    Object.assign(person, { gone: 0, away: false });
    if (s.phase !== 'playing') return;
    // The relay may have been restarted. Then the players know better how far the match got, within reason.
    if (match === s.match) s.tick = Math.max(s.tick, Math.min(tick, s.tick + SLACK));
    if (wasAway) this.stamp(at, { type: 'back' });
  }

  private readonly acts: { [K in Exclude<ToRelay['t'], 'hello'>]: (me: Sitter, m: Of<K>) => void } = {
    sit: (me, { seat }) => this.inLobby(() => this.sit(me, seat)),
    faction: ({ at }, { faction }) => this.inLobby(() => { this.s.seats[at].faction = faction; }),
    ready: ({ person }, { ready }) => this.inLobby(() => { person.ready = ready; }),
    bot: (me, m) => this.asHost(me, () => this.setBot(m)),
    rules: (me, { rules }) => this.asHost(me, () => this.setRules(rules)),
    remove: (me, { seat }) => this.asHost(me, () => this.remove(me, this.s.seats[seat]?.person)),
    start: (me) => this.asHost(me, () => this.start()),
    lobby: () => { if (this.s.phase === 'over') this.backToLobby(); },
    loaded: ({ person }) => { person.loaded = true; },
    do: ({ at }, { command }) => this.inMatch(() => { if (this.s.pausedBy === null) this.stamp(at, command); }),
    print: (me, m) => this.inMatch(() => this.compare(me, m)),
    pause: ({ person }, { paused }) => this.inMatch(() => { if (paused) this.pause(person); else this.goOn(); }),
    ping: ({ at }, { x, y }) => this.tellPartners(at, { t: 'ping', seat: at, x, y }),
    over: ({ person }) => this.inMatch(() => this.finish(person)),
    leave: (me) => this.leave(me),
  };

  handle(key: Key, m: Exclude<ToRelay, Hello>): void {
    const me = this.find(key);
    if (me && !me.person.left) (this.acts[m.t] as (me: Sitter, m: ToRelay) => void)(me, m);
  }

  private find(key: Key | null): Sitter | null {
    const at = key === null ? -1 : this.s.seats.findIndex((s) => s.person?.key === key);
    return at < 0 ? null : { at, person: this.s.seats[at].person! };
  }
  private get people(): Person[] { return this.s.seats.flatMap((s) => (s.person ? [s.person] : [])); }
  /** People who are connected and did not leave. */
  private get present(): Person[] { const here = this.world.here(); return this.people.filter((p) => !p.left && here.has(p.key)); }

  private inLobby(change: () => void): void {
    if (this.s.phase !== 'lobby') return;
    change();
    this.changed();
  }
  private asHost({ person }: Sitter, change: () => void): void { if (person.key === this.s.host) this.inLobby(change); }
  private inMatch(act: () => void): void { if (this.s.phase === 'playing') act(); }

  /** To a place where nobody sits. The bot that was there takes the old one. */
  private sit({ at }: Sitter, to: number): void {
    const { seats } = this.s;
    if (isFree(seats[to])) [seats[at], seats[to]] = [seats[to], seats[at]];
  }

  private setBot({ seat, bot, faction }: Of<'bot'>): void {
    const to = this.s.seats[seat];
    if (isFree(to)) Object.assign(to, { bot, faction });
  }

  /** People keep their places if they can. A smaller room must still hold everybody. */
  private setRules(rules: Rules): void {
    const { seats } = this.s;
    if (this.people.length > rules.size) return;
    const kept = seats.slice(0, rules.size), moved = seats.slice(rules.size).filter((s) => s.person);
    for (const seat of moved) kept[kept.findIndex((s) => !s.person)] = seat;
    this.s.seats = [...kept, ...Array.from({ length: rules.size - kept.length }, newSeat)];
    this.s.rules = { size: rules.size, rich: rules.rich, legends: rules.legends };
    // What others agreed to has changed.
    for (const p of this.people) p.ready = false;
  }

  private remove(host: Sitter, person: Person | null | undefined): void {
    if (!person || person === host.person) return;
    this.s.removed.push(person.key);
    this.world.close(person.key);
    this.freeSeat(person.key);
  }

  private start(): void {
    const waited = this.people.filter((p) => p.key !== this.s.host && !p.ready);
    if (waited.length > 0) return;
    Object.assign(this.s, { phase: 'playing', match: this.s.match + 1, seed: this.world.seed(), tick: 0, moves: 0, waited: 0, pausedBy: null, over: [], ended: 0 });
    for (const p of this.people) Object.assign(p, { loaded: false, pauses: 0, gone: 0, away: false });
    this.world.forget();
    this.prints.clear();
  }

  private backToLobby(): void {
    this.s.phase = 'lobby';
    const here = new Set(this.present);
    for (const s of this.s.seats) if (s.person && !here.has(s.person)) s.person = null;
    for (const p of this.people) p.ready = false;
    this.changed();
  }

  private stamp(seat: number, move: Stamped['move']): void {
    if (this.s.moves >= MOST_MOVES) return;
    const stamped: Stamped = { n: this.s.moves++, tick: this.s.tick, seat, move };
    this.world.append(stamped);
    this.tell({ t: 'moves', match: this.s.match, list: [stamped], tick: this.s.tick });
  }

  /** Anybody can stop the clock a few times, and anybody can let it go on. */
  private pause(person: Person): void {
    const { s } = this, may = s.pausedBy === null && person.pauses < MOST_PAUSES;
    if (!may) return;
    person.pauses++;
    s.pausedBy = person.key;
    this.changed();
  }
  private goOn(): void {
    this.s.pausedBy = null;
    this.changed();
  }

  /** Every copy of the match must be the same. Those that differ from most others have to play it again. */
  private compare({ person }: Sitter, { tick, print }: Of<'print'>): void {
    const { prints } = this, sent = prints.get(tick) ?? new Map<Key, string>();
    prints.set(tick, sent.set(person.key, print));
    if (this.present.every((p) => sent.has(p.key))) {
      prints.delete(tick);
      for (const key of strays(sent)) this.world.send(key, { t: 'again' });
    }
    if (prints.size > PRINTS_KEPT) prints.delete(Math.min(...prints.keys()));
  }

  /** A match is over once it is for everybody who is here. */
  private finish({ key }: Person): void {
    if (!this.s.over.includes(key)) this.s.over.push(key);
    this.endIfOver();
  }
  private endIfOver(): void {
    if (this.present.some((p) => !this.s.over.includes(p.key))) return;
    this.s.phase = 'over';
    this.changed();
  }

  /** In a match that means to give up; a bot plays on for a partner who stays. */
  private leave({ at, person }: Sitter): void {
    this.inMatch(() => this.stamp(at, { type: 'yield' }));
    person.left = true;
    this.gone(person.key);
  }

  private freeSeat(key: Key): void {
    for (const s of this.s.seats) if (s.person?.key === key) s.person = null;
  }

  /** Somebody left or lost the connection. In the lobby that frees the seat. */
  gone(key: Key): void {
    if (this.s.phase === 'lobby') this.freeSeat(key);
    // The others may only have waited for this one.
    this.inMatch(() => { if (this.s.over.length > 0) this.endIfOver(); });
    this.changed();
  }

  /** The shared clock. It runs only while somebody plays, so that a room at rest costs nothing. */
  beat(): void {
    if (this.loading) { this.s.waited += BEAT; return; }
    this.s.tick += TICKS * BEAT;
    this.missThoseGone();
    if (this.s.tick % (SAVE_EVERY * TICKS) === 0) this.world.save(this.s);
    this.tell({ t: 'tick', tick: this.s.tick });
    if (this.s.over.length > 0) this.s.ended += BEAT;
    if (this.s.tick >= LONGEST || this.s.ended >= STRAGGLERS) { this.s.phase = 'over'; this.changed(); }
  }

  /** A match begins for all at once, but not even the slowest can hold it up for long. */
  private get loading(): boolean { return this.s.tick === 0 && this.s.waited < LOADING && this.present.some((p) => !p.loaded); }

  private missThoseGone(): void {
    const here = this.world.here(), missing = (p: Person | null) => p !== null && [p.left, p.away, here.has(p.key)].every((reason) => !reason);
    this.s.seats.forEach(({ person }, seat) => { if (missing(person)) this.miss({ at: seat, person: person! }); });
  }
  private miss({ at, person }: Sitter): void {
    person.gone += BEAT;
    if (person.gone < GRACE) return;
    person.away = true;
    this.stamp(at, { type: 'away' });
  }

  private changed(): void {
    const staying = this.people.filter((p) => !p.left);
    if (!staying.some((p) => p.key === this.s.host)) this.s.host = (this.present[0] ?? staying[0])?.key ?? null;
    if (this.people.length === 0) this.s.version = null;
    this.world.save(this.s);
    this.world.clock(this.s.phase === 'playing' && this.s.pausedBy === null && this.present.length > 0);
    this.tellRoom();
  }

  private tell(message: FromRelay): void { for (const p of this.people) if (!p.left) this.world.send(p.key, message); }

  private tellPartners(seat: number, message: FromRelay): void {
    const partners = this.s.seats.filter((_, i) => i !== seat && i % 2 === seat % 2);
    for (const { person } of partners) if (person) this.world.send(person.key, message);
  }

  private tellRoom(): void {
    const { code, match, phase, seed, rules, seats, host, pausedBy } = this.s, here = new Set(this.present);
    const room: RoomInfo = {
      code, match, phase, seed, rules, host: this.find(host)?.at ?? -1, pausedBy: this.find(pausedBy)?.at ?? null,
      seats: seats.map((seat, i) => infoOf(seat, i, here)),
    };
    seats.forEach(({ person }, you) => { if (person && !person.left) this.world.send(person.key, { t: 'room', room, you }); });
  }
}

/** What everybody may know about a seat. */
function infoOf({ faction, bot, person }: Seat, at: number, here: Set<Person>): SeatInfo {
  const free = { team: at % 2, faction, bot, name: null, here: false, ready: true, pauses: MOST_PAUSES };
  return person ? { ...free, name: person.name, here: here.has(person), ready: person.ready, pauses: MOST_PAUSES - person.pauses } : free;
}

const isFree = (seat: Seat | undefined): seat is Seat => seat?.person === null;

/** Those whose match differs from that of most others. In a tie nobody knows who is right, so that is everyone. */
function strays(prints: Map<Key, string>): Key[] {
  const votes = new Map<string, number>();
  for (const print of prints.values()) votes.set(print, (votes.get(print) ?? 0) + 1);
  if (votes.size === 1) return [];
  const most = Math.max(...votes.values()), leaders = [...votes].filter(([, n]) => n === most).map(([print]) => print);
  return [...prints].filter(([, print]) => leaders.length > 1 || print !== leaders[0]).map(([key]) => key);
}
