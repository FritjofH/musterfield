import { describe, expect, it } from 'vitest';
import type { Link } from '../src/net/link';
import type { ToRelay } from '../src/net/messages';
import { OnlineMatch, setupFor } from '../src/net/online';
import type { Command } from '../src/sim/command';
import { FakeRelay } from './net';

function start() {
  const relay = new FakeRelay();
  relay.begin('Anna', 'Bob');
  const { room, you } = relay.last('Anna', 'room')!, sent: ToRelay[] = [], refused: string[] = [];
  const link = { room, you, online: true, send: (m: ToRelay) => { sent.push(m); return true; }, again: () => {} } as unknown as Link;
  const match = new OnlineMatch(link, 1, setupFor({ ...room, seats: room.seats.map((s) => ({ ...s, faction: 'kingdom' })) }), { refused: (why) => refused.push(why), rebuilt: () => {}, apart: () => {} });
  let n = 0;
  /** The relay sends a command back, stamped. */
  const comes = (command: Command, tick: number) => { match.hear([{ n: n++, tick, seat: 0, move: command }], tick + 2); for (let i = 0; i < 20; i++) match.advance(0.1); };
  return { match, sent, refused, comes, link };
}
const hall: Command = { type: 'build', kind: 'musterHall', x: 11, y: 3 };

describe('an order in a match with others', () => {
  it('shows at once, and stands when it comes back', () => {
    const { match, comes } = start();
    expect(match.submit(hall)).toBeNull();
    expect([match.orders.length, match.game.state.buildings.length]).toEqual([1, 2]);
    comes(hall, 4);
    expect([match.orders.length, match.game.state.buildings.length]).toEqual([0, 3]);
  });
  it('is refused here already when it cannot be', () => {
    const { match, sent } = start();
    expect(match.submit({ ...hall, x: 12 })).toMatch(/grid/);
    expect(match.submit({ ...hall, kind: 'spire', x: 71 })).toMatch(/own side/);
    expect(sent).toEqual([]);
  });
  it('that is given twice by a double click goes out once', () => {
    const { match, sent, refused, comes } = start();
    match.submit(hall);
    comes(hall, 4);
    const { id } = match.game.state.buildings.at(-1)!;
    match.submit({ type: 'sell', id });
    match.submit({ type: 'sell', id });
    expect(sent.filter((m) => m.t === 'do')).toHaveLength(2);
    comes({ type: 'sell', id }, 8);
    expect([refused, match.game.state.buildings.length]).toEqual([[], 2]);
  });
  it('says so when the match is paused or the connection is gone', () => {
    const { match, link } = start();
    link.room!.pausedBy = 1;
    expect(match.submit(hall)).toMatch(/paused/);
    expect(match.notice!.text).toMatch(/Paused by Bob/);
    Object.assign(link, { online: false, send: () => false });
    link.room!.pausedBy = null;
    expect(match.submit(hall)).toMatch(/No connection/);
    expect(match.orders).toHaveLength(0);
  });
});
