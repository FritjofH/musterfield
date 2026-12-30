import { TICKS } from '../data/balance';
import { type MatchSetup, Round } from '../match';
import type { Command } from '../sim/command';
import { fingerprint } from '../sim/fingerprint';
import type { Absence, Stamped } from './messages';

/** Ticks to stay behind the shared clock, so that late news does not make the match stutter. */
const BUFFER = 4;
/** Further behind than this, it plays as fast as it can until it has caught up. */
const FAR_BEHIND = 3 * TICKS;
/** Milliseconds of a frame to spend on catching up. */
const BUDGET = 14;
/** Ticks between two fingerprints. */
const PRINT_EVERY = 15 * TICKS;
/** Who plays for somebody who is gone. */
const STAND_IN = 'normal';

export interface Watcher {
  /** A command of this seat was carried out, or refused. */
  done(seat: number, command: Command, refused: string | null): void;
  print(tick: number, print: string): void;
  /** Bots took over a seat, or gave it back. */
  away(seat: number, away: boolean): void;
}

const isAbsence = (move: Stamped['move']): move is Absence => move.type === 'away' || move.type === 'back';

/** One copy of a shared match. Every copy carries out the same moves at the same ticks, and so stays the same. */
export class Lockstep {
  round: Round;
  /** All moves so far, and how many of them were carried out. */
  private log: Stamped[] = [];
  private done = 0;
  /** The shared clock: nothing before this tick can change any more. */
  private limit = 0;
  private debt = 0;

  constructor(private readonly setup: MatchSetup, private readonly watch: Watcher) { this.round = new Round(setup); }

  private get tick(): number { return this.round.game.state.tick; }
  private get over(): boolean { return this.round.game.state.winner !== null; }
  get progress(): { moves: number; tick: number } { return { moves: this.log.length, tick: this.limit }; }
  /** How far the picture is between two ticks. */
  get alpha(): number { return Math.min(1, this.debt); }
  /** Whether it is so far behind that it runs through what happened. */
  get catchingUp(): boolean { return !this.over && this.limit - this.tick > FAR_BEHIND; }
  /** The part of the match so far that has been played here. */
  get share(): number { return this.limit === 0 ? 1 : this.tick / this.limit; }

  /** False when moves are missing in between. */
  hear(list: readonly Stamped[], tick: number): boolean {
    for (const m of list) {
      if (m.n > this.log.length) return false;
      if (m.n === this.log.length) this.log.push(m);
    }
    this.clock(tick);
    return true;
  }
  clock(tick: number): void { this.limit = Math.max(this.limit, tick); }

  /** Starts over, from the moves. */
  rebuild(): void {
    this.round = new Round(this.setup);
    this.done = this.debt = 0;
  }

  /** Plays on for `dt` seconds, a little faster or slower to stay close behind the shared clock. */
  advance(dt: number): void {
    if (this.catchingUp) { this.catchUp(performance.now() + BUDGET); return; }
    const behind = this.limit - this.tick, pull = Math.min(1.5, Math.max(0.5, 1 + (behind - BUFFER) / TICKS));
    this.debt = Math.min(this.debt + dt * TICKS * pull, behind + 1);
    this.carryOutDue();
    for (; this.debt >= 1 && this.mayStep; this.debt--) this.step();
  }

  /** Plays up to the shared clock, or until the time is up. */
  catchUp(until = Infinity): void {
    this.carryOutDue();
    while (this.mayStep && performance.now() < until) this.step();
    this.debt = 0;
  }

  private get mayStep(): boolean { return this.tick < this.limit && !this.over; }

  private step(): void {
    this.round.step();
    // Before the moves of this tick: some copies may not have heard of those yet.
    if (this.tick % PRINT_EVERY === 0 && !this.catchingUp) this.watch.print(this.tick, fingerprint(this.round.game.state));
    this.carryOutDue();
  }

  private carryOutDue(): void {
    for (let m = this.log[this.done]; m && m.tick <= this.tick; m = this.log[this.done]) {
      this.done++;
      this.carryOut(m);
    }
  }

  private carryOut({ seat, move }: Stamped): void {
    if (isAbsence(move)) { this.standIn(seat, move.type === 'away'); return; }
    const refused = this.round.game.dispatch(seat, move);
    // Whoever gives up while the partner fights on.
    const leaves = move.type === 'yield' && !this.over;
    if (leaves) this.standIn(seat, true);
    this.watch.done(seat, move, refused);
  }

  private standIn(seat: number, away: boolean): void {
    this.round.setBot(seat, away ? STAND_IN : null);
    this.watch.away(seat, away);
  }
}
