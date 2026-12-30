import { beforeEach, describe, expect, it } from 'vitest';
import { isName, makeCode, readCode, readMessage } from '../src/net/messages';
import { FakeRelay, key, RULES } from './net';

let w: FakeRelay;
const info = (name: string) => w.last(name, 'room')!.room;

describe('the lobby', () => {
  beforeEach(() => { w = new FakeRelay({ size: 4 }); });

  it('takes as many people as there are seats, with different names, and nobody once it has begun', () => {
    expect(['Anna', 'Bob', 'Cleo'].map((n) => w.join(n))).toEqual([null, null, null]);
    expect(w.join('ANNA', { key: key('other') })).toMatch(/already has that name/);
    expect(w.join('Dina')).toBeNull();
    expect(w.join('Eric')).toMatch(/full/);
    w.drop('Dina');
    w.begin('Anna', 'Bob', 'Cleo');
    expect(w.join('Dina')).toMatch(/already begun/);
  });
  it('needs everybody to have the same rules of the game', () => {
    expect(w.join('Anna', { rules: 'old' })).toBeNull();
    expect(w.join('Bob', { rules: 'new' })).toMatch(/different versions/);
    w.drop('Anna');
    expect(w.join('Bob', { rules: 'new' })).toBeNull();
  });
  it('starts when the host says so and everybody else is ready; bots take the empty seats', () => {
    w.join('Anna'); w.join('Bob');
    w.say('Bob', { t: 'start' });
    w.say('Anna', { t: 'start' });
    expect(info('Bob').phase).toBe('lobby');
    w.say('Bob', { t: 'ready', ready: true });
    w.say('Anna', { t: 'start' });
    expect(info('Bob')).toMatchObject({ phase: 'playing', match: 1, seats: [{ name: 'Anna' }, { name: 'Bob' }, { name: null, bot: 'normal' }, { name: null }] });
  });
  it('lets people change to a free seat, which changes the team', () => {
    w.join('Anna'); w.join('Bob');
    w.say('Bob', { t: 'sit', seat: 2 });
    expect(w.seats()).toEqual(['Anna', null, 'Bob', null]);
    expect(w.last('Bob', 'room')!.you).toBe(2);
    w.say('Bob', { t: 'sit', seat: 0 });
    expect(w.seats()).toEqual(['Anna', null, 'Bob', null]);
  });
  it('only the host sets the bots and the rules, and removes people', () => {
    w.join('Anna'); w.join('Bob');
    w.say('Bob', { t: 'bot', seat: 3, bot: 'hard', faction: 'elves' });
    w.say('Bob', { t: 'rules', rules: { ...RULES, rich: true } });
    w.say('Bob', { t: 'remove', seat: 0 });
    expect(info('Anna')).toMatchObject({ rules: { size: 4, rich: false }, seats: [{ name: 'Anna' }, {}, {}, { bot: 'normal', faction: 'any' }] });
    w.say('Anna', { t: 'bot', seat: 3, bot: 'hard', faction: 'elves' });
    w.say('Anna', { t: 'remove', seat: 1 });
    expect(info('Anna').seats).toMatchObject([{ name: 'Anna' }, { name: null }, {}, { bot: 'hard', faction: 'elves' }]);
    expect(w.join('Bob')).toMatch(/removed/);
  });
  it('becomes smaller only when all still fit, and everybody has to agree anew', () => {
    w.join('Anna'); w.join('Bob');
    w.say('Bob', { t: 'sit', seat: 3 });
    w.say('Bob', { t: 'ready', ready: true });
    w.say('Anna', { t: 'rules', rules: RULES });
    expect(w.seats()).toEqual(['Anna', 'Bob']);
    expect(info('Bob').seats[1].ready).toBe(false);
    w.say('Anna', { t: 'rules', rules: { ...RULES, size: 4 } });
    w.join('Cleo');
    w.say('Anna', { t: 'rules', rules: RULES });
    expect(w.seats()).toHaveLength(4);
  });
  it('passes on the lead when the host leaves', () => {
    w.join('Anna'); w.join('Bob');
    w.drop('Anna');
    expect(w.seats()).toEqual([null, 'Bob', null, null]);
    expect(info('Bob').host).toBe(1);
  });
});

describe('a match in a room', () => {
  beforeEach(() => { w = new FakeRelay(); });
  const sell = { t: 'do', command: { type: 'sell', id: 9 } } as const;

  it('begins its clock when all have loaded, or after a while without the slowest', () => {
    w.join('Anna'); w.join('Bob');
    w.say('Bob', { t: 'ready', ready: true });
    w.say('Anna', { t: 'start' });
    w.say('Anna', { t: 'loaded' });
    w.beat(100);
    expect(w.saved.tick).toBe(0);
    w.beat(200);
    expect(w.saved.tick).toBeGreaterThan(0);
  });
  it('gives every command a number and a tick, the same for everybody', () => {
    w.begin('Anna', 'Bob');
    w.beat(5);
    w.say('Bob', sell);
    w.beat();
    w.say('Anna', sell);
    expect(w.log).toMatchObject([{ n: 0, tick: 10, seat: 1 }, { n: 1, tick: 12, seat: 0 }]);
    expect(w.last('Anna', 'moves')).toEqual(w.last('Bob', 'moves'));
  });
  it('lets a bot play for somebody who is gone for some time, until they are back', () => {
    w.begin('Anna', 'Bob');
    w.drop('Bob');
    w.beat(50);
    expect(w.log).toEqual([]);
    w.beat(100);
    expect(w.log.map((m) => m.move.type)).toEqual(['away']);
    expect(w.join('Bob', { match: 1 })).toBeNull();
    expect(w.log.map((m) => [m.seat, m.move.type])).toEqual([[1, 'away'], [1, 'back']]);
    expect(w.last('Bob', 'moves')!.list).toHaveLength(2);
  });
  it('sends only what is missing to somebody who comes back', () => {
    w.begin('Anna', 'Bob');
    for (let i = 0; i < 5; i++) w.say('Anna', sell);
    w.drop('Bob');
    w.join('Bob', { match: 1, moves: 3 });
    expect(w.last('Bob', 'moves')!.list.map((m) => m.n)).toEqual([3, 4]);
    w.drop('Bob');
    w.join('Bob', { match: 7, moves: 3 });
    expect(w.last('Bob', 'moves')!.list).toHaveLength(5);
  });
  it('counts leaving as giving up, and lets nobody back who left', () => {
    w.begin('Anna', 'Bob');
    w.say('Bob', { t: 'leave' });
    expect(w.log.at(-1)).toMatchObject({ seat: 1, move: { type: 'yield' } });
    expect(w.join('Bob')).toMatch(/You left/);
  });
  it('can be stopped three times by each, and let go by anybody; nothing happens meanwhile', () => {
    w.begin('Anna', 'Bob');
    for (let i = 0; i < 4; i++) {
      w.say('Bob', { t: 'pause', paused: true });
      expect(w.running).toBe(i === 3);
      w.say('Anna', sell);
      expect(w.log).toHaveLength(i === 3 ? 1 : 0);
      w.say('Anna', { t: 'pause', paused: false });
    }
    expect(w.running).toBe(true);
  });
  it('costs nothing while nobody is there, in the lobby, and after the end', () => {
    w.join('Anna');
    expect(w.running).toBe(false);
    w.begin('Anna', 'Bob');
    expect(w.running).toBe(true);
    w.drop('Anna'); w.drop('Bob');
    expect(w.running).toBe(false);
    w.join('Anna'); w.join('Bob');
    w.say('Anna', { t: 'over' });
    expect(w.running).toBe(true);
    w.say('Bob', { t: 'over' });
    expect(w.running).toBe(false);
  });
  it('does not run on for somebody who has not noticed the end', () => {
    w.begin('Anna', 'Bob');
    w.say('Anna', { t: 'over' });
    w.beat(150);
    expect(w.running).toBe(true);
    w.beat(60);
    expect(w.running).toBe(false);
  });
  it('ends after half an hour whatever happens', () => {
    w.begin('Anna', 'Bob');
    w.beat(30 * 60 * 10 + 5);
    expect(w.running).toBe(false);
    expect(info('Anna').phase).toBe('over');
  });
  it('has those play it again whose match differs from that of most, and all of them in a tie', () => {
    w = new FakeRelay({ size: 4 });
    w.begin('Anna', 'Bob', 'Cleo');
    const print = (name: string, print: string) => w.say(name, { t: 'print', tick: 300, print });
    print('Anna', '00000001'); print('Bob', '00000001'); print('Cleo', '00000002');
    expect(['Anna', 'Bob', 'Cleo'].map((n) => w.last(n, 'again') !== undefined)).toEqual([false, false, true]);
    w = new FakeRelay();
    w.begin('Anna', 'Bob');
    print('Anna', '00000001'); print('Bob', '00000002');
    expect(['Anna', 'Bob'].map((n) => w.last(n, 'again') !== undefined)).toEqual([true, true]);
  });
  it('is followed by another one in the same room, with new luck, and without those who went', () => {
    w = new FakeRelay({ size: 4 });
    w.begin('Anna', 'Bob', 'Cleo');
    const { seed } = info('Anna');
    w.say('Anna', sell);
    w.drop('Cleo');
    w.say('Anna', { t: 'over' }); w.say('Bob', { t: 'over' });
    expect(info('Bob').phase).toBe('over');
    w.say('Bob', { t: 'lobby' });
    expect(w.seats()).toEqual(['Anna', 'Bob', null, null]);
    w.say('Bob', { t: 'ready', ready: true });
    w.say('Anna', { t: 'start' });
    expect(info('Anna')).toMatchObject({ match: 2, phase: 'playing' });
    expect(info('Anna').seed).not.toBe(seed);
    expect(w.log).toEqual([]);
  });
  it('shows a place to the partner only', () => {
    w = new FakeRelay({ size: 4 });
    w.begin('Anna', 'Bob', 'Cleo');
    w.say('Anna', { t: 'ping', x: 5, y: 6 });
    expect(w.last('Cleo', 'ping')).toEqual({ t: 'ping', seat: 0, x: 5, y: 6 });
    expect(w.last('Bob', 'ping')).toBeUndefined();
  });
});

describe('messages', () => {
  it('are read with care', () => {
    expect(readMessage('{"t":"do","command":{"type":"build","kind":"spire","x":1,"y":3}}')).toMatchObject({ t: 'do' });
    for (const bad of ['', 'null', '[]', '{"t":"do"}', '{"t":"do","command":{"type":"away"}}', '{"t":"constructor"}', '{"t":"rules","rules":{"size":3,"rich":false,"legends":true}}', '{"t":"ping","x":1e99,"y":0}', `{"t":"faction","faction":"${'a'.repeat(700)}"}`]) expect(readMessage(bad), bad.slice(0, 60)).toBeNull();
  });
  it('have codes that can be read in many ways', () => {
    const code = makeCode(() => 0.5);
    expect([code, code.toLowerCase(), code.replace('-', ' '), `https://example.org/#${code}`].map(readCode)).toEqual([code, code, code, code]);
    expect(readCode('RUBBISH-123456')).toBeNull();
  });
  it('take names of all languages, and no code', () => {
    expect(['Åsa', 'Li', 'Jean Luc', '王小明'].map(isName)).toEqual([true, true, true, true]);
    expect(['', 'x', ' Bo', '<b>hi</b>', 'a'.repeat(20)].map(isName)).toEqual([false, false, false, false, false]);
  });
});
