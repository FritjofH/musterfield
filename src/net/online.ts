import { FACTIONS } from '../factions';
import { type BuildCommand, Match, type MatchSetup, type Notice, type Round } from '../match';
import { whyNotBuild } from '../sim/build';
import type { Command } from '../sim/command';
import { random } from '../sim/state';
import { ANY } from '../variants';
import type { Link } from './link';
import { Lockstep } from './lockstep';
import type { RoomInfo, Stamped } from './messages';

/** The match of a room. Every page works out the same one: factions left to chance come from the seed, and so do names that this version does not know. */
export function setupFor({ seed, rules: { rich, legends }, seats }: RoomInfo): MatchSetup {
  const dice = { rng: seed >>> 0 }, all = Object.keys(FACTIONS), drawn = (faction: string) => { const lot = all[Math.floor(random(dice) * all.length)]; return faction !== ANY && Object.hasOwn(FACTIONS, faction) ? faction : lot; };
  return {
    seed, seats: seats.map((s) => ({ team: s.team, faction: drawn(s.faction) })), rules: { rich, legends },
    bots: seats.map((s) => (s.name === null ? s.bot : null)), names: seats.map((s) => s.name),
  };
}

export interface OnlineEvents {
  /** An order given here was refused after all, because something else happened first. */
  refused(why: string): void;
  /** Everything was played again from the start. */
  rebuilt(): void;
  /** The match on this page does not stay the same as the others. */
  apart(): void;
}

const NOT_CONNECTED = 'No connection. Trying to get back in';
/** Milliseconds between two pings. The relay does not take more. */
const PING_EVERY = 1000;
/** How often it is played again before saying that it does not help. */
const TRIES = 2;

/** A match that others play too. What is done here goes to the relay first, and happens when it comes back. */
export class OnlineMatch extends Match {
  override readonly shared = true;
  readonly me: number;
  /** What was sent to the relay and has not come back yet. */
  private pending: Command[] = [];
  override readonly away = new Set<number>();
  private readonly lockstep: Lockstep;
  private tries = 0;
  private told = false;
  private pinged = 0;

  constructor(private readonly link: Link, readonly number: number, setup: MatchSetup, private readonly events: OnlineEvents) {
    super(setup);
    this.me = link.you;
    this.lockstep = new Lockstep(setup, {
      done: (seat, command, refused) => this.done(seat, command, refused),
      print: (tick, print) => { link.send({ t: 'print', tick, print }); },
      away: (seat, away) => { if (away) this.away.add(seat); else this.away.delete(seat); },
    });
  }

  override get orders(): readonly BuildCommand[] { return this.pending.filter((c) => c.type === 'build'); }
  get round(): Round { return this.lockstep.round; }
  get alpha(): number { return this.lockstep.alpha; }
  get progress(): { match: number; moves: number; tick: number } { return { match: this.number, ...this.lockstep.progress }; }
  get paused(): boolean { return this.link.room?.pausedBy !== null; }
  /** The clock may have stopped while there are still a few ticks to play. */
  override get running(): boolean { return !this.over; }
  /** How much of what has happened was played here, from 0 to 1, or null when it is up to date. */
  get behind(): number | null { return this.lockstep.catchingUp ? this.lockstep.share : null; }

  submit(command: Command): string | null {
    if (this.paused) return 'The match is paused.';
    const no = command.type === 'build' ? whyNotBuild(this.game.world, this.me, command) : null;
    if (no) return no;
    // A double click means it once.
    if (this.waitsFor(command) >= 0) return null;
    if (!this.link.send({ t: 'do', command })) return NOT_CONNECTED;
    this.pending.push(command);
    return null;
  }
  private waitsFor(command: Command): number { const text = JSON.stringify(command); return this.pending.findIndex((c) => JSON.stringify(c) === text); }

  pause(on: boolean): string | null {
    if (on && this.link.room?.seats[this.me].pauses === 0) return 'You have used up your three pauses.';
    return this.link.send({ t: 'pause', paused: on }) ? null : NOT_CONNECTED;
  }

  override ping(x: number, y: number): boolean {
    const now = performance.now(), partner = this.setup.names?.some((name, seat) => name !== null && seat !== this.me && seat % 2 === this.me % 2);
    if (!partner || now - this.pinged < PING_EVERY) return false;
    this.pinged = now;
    return this.link.send({ t: 'ping', x, y });
  }

  override get notice(): Notice | null {
    const { behind, link: { online, room } } = this;
    if (this.over) return null;
    if (!online) return { text: NOT_CONNECTED };
    if (behind !== null) return { text: 'Catching up with what happened', share: behind };
    if (room && room.pausedBy !== null) return { text: `Paused by ${room.pausedBy === this.me ? 'you' : room.seats[room.pausedBy].name}. Space goes on` };
    return this.lockstep.progress.tick === 0 ? { text: 'Waiting until everybody is ready' } : null;
  }

  hear(list: readonly Stamped[], tick: number): void { if (!this.lockstep.hear(list, tick)) this.link.again(); }
  clock(tick: number): void { this.lockstep.clock(tick); }

  /** Orders given while the connection broke may never have arrived. */
  lost(): void { this.pending = []; }

  /** This copy differs from the others. Mistakes of this kind are rare, and playing it again from the orders heals them. */
  again(): void {
    if (this.tries++ >= TRIES) { this.events.apart(); return; }
    this.lockstep.rebuild();
    this.pending = [];
    this.away.clear();
    this.events.rebuilt();
  }

  advance(dt: number): void {
    const { behind } = this;
    this.lockstep.advance(dt);
    // What happened long ago should be neither seen nor heard.
    if (behind !== null) this.game.takeEvents();
    if (this.over && !this.told) this.told = this.link.send({ t: 'over' });
  }

  private done(seat: number, command: Command, refused: string | null): void {
    if (seat !== this.me) return;
    const waited = this.waitsFor(command);
    if (waited >= 0) this.pending.splice(waited, 1);
    if (this.behind !== null) return;
    if (refused) this.events.refused(refused);
  }
}
