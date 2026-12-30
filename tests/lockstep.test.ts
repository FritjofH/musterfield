import { describe, expect, it } from 'vitest';
import type { MatchSetup } from '../src/match';
import { Lockstep } from '../src/net/lockstep';
import type { FromRelay, Rules } from '../src/net/messages';
import { setupFor } from '../src/net/online';
import type { Command } from '../src/sim/command';
import { fingerprint } from '../src/sim/fingerprint';
import { random } from '../src/sim/state';
import { FakeRelay, key } from './net';

/** A page of a player, at the end of a slow and unreliable line. */
class Page {
  copy: Lockstep;
  private readonly line: { at: number; m: FromRelay }[] = [];
  private now = 0;
  rebuilt = 0;

  constructor(private readonly relay: FakeRelay, readonly name: string, setup: MatchSetup, private readonly dice: { rng: number }) {
    this.copy = new Lockstep(setup, { done: () => {}, away: () => {}, print: (tick, print) => relay.say(name, { t: 'print', tick, print }) });
    relay.ears.set(key(name), (m) => this.arrive(m));
  }

  /** Late by up to a second, but in order, as a socket delivers; and now and then twice. */
  private arrive(m: FromRelay): void {
    const at = Math.max(this.now + random(this.dice), this.line.at(-1)?.at ?? 0);
    this.line.push({ at, m });
    if (m.t === 'moves' && random(this.dice) < 0.3) this.line.push({ at, m });
  }

  frame(dt: number): void {
    this.now += dt;
    while (this.line[0]?.at <= this.now) this.read(this.line.shift()!.m);
    this.copy.advance(dt);
  }

  private read(m: FromRelay): void {
    if (m.t === 'tick') this.copy.clock(m.tick);
    if (m.t === 'again') { this.copy.rebuild(); this.rebuilt++; }
    if (m.t === 'moves' && !this.copy.hear(m.list, m.tick)) this.back();
  }
  /** The line is cut, and what was on it is lost. */
  cut(): void { this.line.length = 0; this.relay.drop(this.name); }
  back(): void { this.relay.join(this.name, { match: 1, ...this.copy.progress }); }
  /** Everything that is known by now. */
  finish(): string {
    for (const { m } of this.line.splice(0)) this.read(m);
    this.copy.catchUp();
    return fingerprint(this.copy.round.game.state);
  }
}

function open(names: string[], rules: Partial<Rules> = {}, seed = 1) {
  const relay = new FakeRelay(rules);
  relay.begin(...names);
  const { room } = relay.last(names[0], 'room')!, setup = setupFor(room);
  const pages = names.map((n, i) => new Page(relay, n, setup, { rng: seed * 100 + i }));
  const play = (seconds: number, each: (tenth: number) => void = () => {}) => { for (let i = 0; i < seconds * 10; i++) { each(i); relay.beat(); for (const p of pages) p.frame(0.1); } };
  return { relay, pages, setup, play };
}

/** Builds what this seat can, somewhere on its side. Some of that is refused, which has to be the same everywhere too. */
function order(relay: FakeRelay, page: Page, seat: number, i: number): void {
  const { game } = page.copy.round, kinds = ['musterHall', 'brawlersPit', 'spire'], command: Command = { type: 'build', kind: kinds[i % 3], x: (seat % 2 ? 63 : 7) + (i % 6) * 2, y: 3 + ((i * 4) % 26) };
  if (game.state.winner === null) relay.say(page.name, { t: 'do', command });
}

describe('copies of a match', () => {
  it('stay the same for two people on slow lines that lose the connection', () => {
    const { relay, pages, play } = open(['Anna', 'Bob']);
    play(240, (i) => {
      if (i % 40 === 0) pages.forEach((p, seat) => order(relay, p, seat, i / 40));
      if (i === 500) pages[1].cut();
      if (i === 560) pages[1].back();
      if (i === 900) pages[0].cut();
      if (i === 1200) pages[0].back();
    });
    expect(relay.log.map((m) => m.move.type)).toEqual(expect.arrayContaining(['build', 'away', 'back']));
    expect(new Set(pages.map((p) => p.finish())).size).toBe(1);
    expect(pages.map((p) => p.rebuilt)).toEqual([0, 0]);
    expect(pages[0].copy.round.game.state.tick).toBe(relay.saved.tick);
  });

  it('stay the same for four, with bots, somebody who leaves, and somebody who comes late', () => {
    const { relay, pages, setup, play } = open(['Anna', 'Bob', 'Cleo'], { size: 4 }, 2);
    play(150, (i) => {
      if (i % 50 === 0) pages.forEach((p, seat) => order(relay, p, seat, i / 50));
      if (i === 700) relay.say('Cleo', { t: 'leave' });
    });
    expect(setup.bots).toEqual([null, null, null, 'normal']);
    const late = new Page(relay, 'Late', setup, { rng: 5 });
    late.copy.hear(relay.movesFrom(0), relay.saved.tick);
    expect(new Set([...pages, late].filter((p) => p.name !== 'Cleo').map((p) => p.finish())).size).toBe(1);
  });

  it('go on where they were when the relay was restarted', () => {
    const { relay, pages, play } = open(['Anna', 'Bob']);
    play(33, (i) => { if (i % 40 === 0) order(relay, pages[0], 0, i / 40); });
    const before = pages[0].copy.progress.tick;
    relay.restart();
    for (const p of pages) p.back();
    expect(relay.saved.tick).toBeGreaterThanOrEqual(before);
    play(30, (i) => { if (i % 40 === 0) order(relay, pages[1], 1, i / 40); });
    expect(new Set(pages.map((p) => p.finish())).size).toBe(1);
  });

  it('are healed by playing again when one goes its own way', () => {
    const { relay, pages, play } = open(['Anna', 'Bob']);
    play(5);
    order(relay, pages[0], 0, 0);
    play(5);
    pages[1].copy.round.game.state.players[0].gold += 5;
    play(40);
    expect(pages[1].rebuilt).toBe(1);
    expect(new Set(pages.map((p) => p.finish())).size).toBe(1);
  });

  it('notice when moves are missing', () => {
    const { pages, relay } = open(['Anna', 'Bob']);
    for (let i = 0; i < 3; i++) order(relay, pages[0], 0, i);
    const { setup } = open(['Anna', 'Bob']), copy = new Lockstep(setup, { done: () => {}, away: () => {}, print: () => {} });
    expect(copy.hear(relay.log.slice(1), 0)).toBe(false);
    expect(copy.hear(relay.log, 0)).toBe(true);
  });
});
