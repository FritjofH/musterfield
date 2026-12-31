import { beforeAll, describe, expect, it } from 'vitest';
import { BUILDINGS, UNITS } from '../src/factions';
import { newBuilding } from '../src/sim/build';
import { brokenRules } from '../src/sim/check';
import { perform } from '../src/sim/deeds';
import type { Game } from '../src/sim/game';
import { spawnUnit } from '../src/sim/spawn';
import type { Building, Unit } from '../src/sim/state';
import type { Attack, BuildingDef, Deed, Traits, UnitDef } from '../src/sim/types';
import { rich, run } from './helpers';

const FIST: Attack = { type: 'normal', damage: [20, 20], cooldown: 1, range: 0.5, hits: { ground: true, buildings: true } }, BOW: Attack = { ...FIST, range: 5, hits: { ground: true, air: true, buildings: true } };
const DUMMY: UnitDef = { name: 'Dummy', text: '', role: 'melee', hp: 2000, armor: 0, armorType: 'medium', speed: 2.5, radius: 0.35, bounty: 5, attack: { ...FIST, damage: [1, 1] } };
const make = (kind: string, traits: Traits, more: Partial<UnitDef> = {}) => { UNITS[kind] = { ...DUMMY, name: kind, attack: FIST, traits, ...more }; };
const HOUSE: BuildingDef = { name: 'House', text: '', role: 'special', gold: 100, timber: 0, yields: 0, hp: 1000, armor: 5, buildTime: 0 };
const house = (kind: string, more: Partial<BuildingDef>) => { BUILDINGS[kind] = { ...HOUSE, ...more }; };

/** Middle of the field, where nobody has the advantage of home. */
const X = 42, Y = 16;
const put = (game: Game, kind: string, owner: number, x = X, y = Y) => spawnUnit(game.world, kind, owner, x, y);
function build(game: Game, kind: string, owner = 0, x = 11, y = 5): Building {
  const b = newBuilding({ id: game.world.id(), owner, team: owner, kind, x, y, half: 1 });
  b.building = 0;
  game.world.addBuilding(b);
  return b;
}
const has = (u: Unit, kind: string) => u.statuses.some((s) => s.kind === kind);
const of = (game: Game, kind: string, team?: number) => game.state.units.filter((u) => u.kind === kind && (team === undefined || u.team === team));
function deed(what: Omit<Deed, 'every'>, game = rich(3)) {
  const b = build(game, 'bombard');
  return { game, b, now: () => { game.world.hash.fill(game.state.units); return perform(game.world, b, { every: 9, ...what } as Deed); } };
}

beforeAll(() => {
  UNITS.dummy = DUMMY;
  UNITS.weakling = { ...DUMMY, hp: 5 };
  UNITS.bird = { ...DUMMY, flying: true, attack: { ...BOW, damage: [1, 1] } };
  UNITS.legend = { ...DUMMY, traits: { legend: true } };
});

describe('moments', () => {
  it('a kill, being struck, being nearly dead and death each set something off', () => {
    make('rager', { moments: [{ when: 'kill', to: 'self', inflict: [{ kind: 'haste', value: 1, seconds: 9 }] }] });
    make('stinger', { moments: [{ when: 'struck', to: 'other', near: 1.5, rests: 60, damage: 50 }] }, { hp: 3000 });
    const kills = rich(1), rager = put(kills, 'rager', 0);
    put(kills, 'weakling', 1, X + 0.9);
    run(kills, 3);
    expect(has(rager, 'haste')).toBe(true);
    const struck = rich(1), foe = put(struck, 'dummy', 1, X + 0.9);
    UNITS.stinger.attack = { ...FIST, damage: [0, 0] };
    put(struck, 'stinger', 0);
    run(struck, 6);
    expect(foe.hp).toBeCloseTo(foe.most - 50, 0);
  });
  it('one that is nearly dead does it once in its life', () => {
    make('sleeper', { moments: [{ when: 'low', to: 'self', heal: 100 }] });
    const game = rich(1), u = put(game, 'sleeper', 0);
    u.hp = 300;
    run(game, 1);
    expect(u.hp).toBe(400);
    run(game, 1);
    expect(u.hp).toBe(400);
  });
  it('young ones crawl out of the dead, even when poison killed it', () => {
    make('mother', { moments: [{ when: 'death', to: 'self', summon: { unit: 'dummy', count: 2 } }] });
    const game = rich(1), u = put(game, 'mother', 0);
    u.hp = 1;
    u.statuses.push({ kind: 'poison', value: 100, until: 999, by: 1, from: 'dummy' });
    run(game, 1);
    expect(of(game, 'dummy', 0).length).toBe(2);
    expect(brokenRules(game)).toEqual([]);
  });
  it('poison counts for whoever gave it, and not as something of its own', () => {
    make('stinker', { auras: [{ radius: 3, side: 'enemy', kind: 'poison', value: 20 }] }, { attack: { ...FIST, damage: [0, 0] } });
    const game = rich(1);
    put(game, 'stinker', 1);
    put(game, 'dummy', 0, X + 1);
    run(game, 2);
    const { dealt } = game.state.players[1];
    expect(dealt.stinker).toBeGreaterThan(10);
    expect(dealt.poison).toBeUndefined();
  });
  it('bursting next to others who burst comes to an end', () => {
    make('bomb', { moments: [{ when: 'death', to: 'foes', radius: 3, damage: 900 }] }, { hp: 100 });
    const game = rich(1), first = put(game, 'bomb', 0);
    for (let i = 0; i < 6; i++) put(game, 'bomb', i % 2, X + 0.4 * i, Y + 1);
    first.hp = 0.1;
    first.statuses.push({ kind: 'poison', value: 100, until: 999, by: 1, from: 'dummy' });
    run(game, 1);
    expect(of(game, 'bomb').length).toBeLessThan(3);
  });
  it('leaps back and leaves something behind', () => {
    make('leaper', { moments: [{ when: 'struck', to: 'self', rests: 60, leap: 5, summon: { unit: 'weakling' } }] }, { attack: { ...FIST, damage: [0, 0] } });
    const game = rich(1), u = put(game, 'leaper', 0);
    put(game, 'dummy', 1, X + 0.9);
    for (let i = 0; i < 60 && of(game, 'weakling').length === 0; i++) game.tick();
    expect(u.x).toBeLessThan(X - 4);
    expect(of(game, 'weakling', 0)[0].x).toBeGreaterThan(X - 1);
  });
});

describe('summoned bodies', () => {
  it('fade after a while, bring no gold and leave nobody to raise', () => {
    make('caller', { spells: [{ name: 'Call', cooldown: 90, mana: 0, range: 6, aim: 'self', summon: { unit: 'dummy', count: 3, lasts: 4 } }] });
    const game = rich(1);
    put(game, 'caller', 0);
    run(game, 1);
    expect(of(game, 'dummy').length).toBe(0);
    put(game, 'legend', 1, X + 3);
    run(game, 2);
    expect(of(game, 'dummy', 0).length).toBe(3);
    run(game, 5);
    expect([of(game, 'dummy').length, game.state.corpses.length, game.state.players[1].kills]).toEqual([0, 0, {}]);
  });
  it('a copy fights for whoever made it, is weaker, and copies nobody', () => {
    make('double', { procs: [{ chance: 1, summon: { unit: 'copy', weak: 0.5, lasts: 30 } }] }, { hp: 5000 });
    const game = rich(1);
    put(game, 'double', 0);
    put(game, 'legend', 1, X + 0.9);
    for (let i = 0; i < 80 && of(game, 'double').length < 2; i++) game.tick();
    run(game, 0.5);
    const copies = of(game, 'double', 0).filter((u) => u.copied);
    expect(copies.length).toBeGreaterThan(0);
    expect(copies[0].weak).toBe(0.5);
    run(game, 3);
    expect(of(game, 'double', 0).length).toBeLessThan(7);
  });
  it('shows an enemy its own likeness, but never a legend', () => {
    const { game, now } = deed({ aim: 'enemy', summon: { unit: 'copy', lasts: 20 } });
    put(game, 'legend', 1);
    expect(now()).toBe(false);
    put(game, 'dummy', 1);
    expect(now()).toBe(true);
    expect(of(game, 'dummy', 0).length).toBe(1);
  });
  it('comes only for the killed, when it says so', () => {
    const { game, now } = deed({ aim: 'hurtEnemy', damage: 50, summon: { unit: 'bird', ifKilled: true } }), whole = put(game, 'dummy', 1);
    now();
    expect(of(game, 'bird').length).toBe(0);
    whole.hp = 10;
    now();
    expect(of(game, 'bird', 0).length).toBe(1);
  });
});

describe('weapons', () => {
  it('has a second one for what the first cannot strike', () => {
    make('twoArms', {}, { other: { ...BOW, hits: { air: true }, shot: 15, damage: [30, 30] } });
    for (const prey of ['bird', 'dummy']) {
      const game = rich(1), foe = put(game, prey, 1, X + 0.9);
      put(game, 'twoArms', 0);
      run(game, 4);
      expect(foe.hp, prey).toBeLessThan(foe.most - 15);
    }
  });
  it('hunts flyers, goes on in a line, and strikes harder at the same target', () => {
    const loss = (traits: Traits, prey = 'dummy', x = X + 0.9) => {
      make('fighter', traits, { attack: BOW });
      const game = rich(1), foe = put(game, prey, 1, x), behind = put(game, prey, 1, x + 1.5);
      put(game, 'fighter', 0);
      for (let i = 0; i < 100; i++) { game.tick(); foe.x = x; foe.y = Y; behind.x = x + 1.5; behind.y = Y; }
      return [foe.most - foe.hp, behind.most - behind.hp];
    };
    expect(loss({ hunts: 2 }, 'bird')[0]).toBeCloseTo(loss({}, 'bird')[0] * 2, 0);
    expect(loss({ line: { length: 3, width: 1, share: 0.5 } })[1]).toBeCloseTo(loss({})[0] / 2, 0);
    expect(loss({ ramp: { add: 5, most: 50 } })[0]).toBeGreaterThan(loss({})[0] * 1.3);
  });
  it('strikes once and is gone, without gold for anybody', () => {
    make('charge', { splash: { full: 1, half: 2, quarter: 3, halfShare: 0.5, quarterShare: 0.2 } }, { speed: 0, attack: { ...FIST, damage: [300, 300], cooldown: 0.4, once: true } });
    const game = rich(1), foe = put(game, 'dummy', 1, X + 0.9), gold = game.state.players[1].earned;
    put(game, 'charge', 0);
    run(game, 2);
    expect([of(game, 'charge').length, foe.hp < foe.most - 200, game.state.players[1].earned - gold < 60, game.state.corpses.length]).toEqual([0, true, true, 0]);
  });
});

describe('guards and statuses', () => {
  const beaten = (traits: Traits, damage: number, type: Attack['type'] = 'normal') => {
    make('guarded', traits, { attack: { ...FIST, damage: [0, 0] } });
    make('beater', {}, { attack: { ...FIST, type, damage: [damage, damage] } });
    const game = rich(1), u = put(game, 'guarded', 0), foe = put(game, 'beater', 1, X + 0.9);
    run(game, 5);
    return { lost: u.most - u.hp, foe };
  };
  it('takes points off every blow, but a fifth always gets through', () => {
    const plain = beaten({}, 30).lost, small = beaten({}, 5).lost;
    expect(beaten({ guard: { block: 10 } }, 30).lost).toBeLessThan(plain * 0.85);
    expect(beaten({ guard: { block: 500 } }, 5).lost).toBeCloseTo(small / 5, 1);
  });
  it('gives melee damage back', () => { const { foe } = beaten({ guard: { thorns: 0.5 } }, 40); expect(foe.hp).toBeLessThan(foe.most - 30); });
  it('blinds, bewitches and pulls down', () => {
    const game = rich(1), blind = put(game, 'beater', 1, X + 0.9), u = put(game, 'dummy', 0);
    blind.statuses.push({ kind: 'blind', value: 1, until: 999, by: 0, from: 'dummy' });
    run(game, 4);
    expect(u.hp).toBe(u.most);
    blind.statuses = [{ kind: 'hex', value: 0.5, until: 999, by: 0, from: 'dummy' }];
    run(game, 4);
    expect(u.hp).toBe(u.most);
    const air = rich(1), bird = put(air, 'bird', 1, X + 0.9);
    put(air, 'dummy', 0);
    run(air, 2);
    expect(bird.hp).toBe(bird.most);
    bird.statuses.push({ kind: 'grounded', value: 1, until: 999, by: 0, from: 'dummy' });
    bird.x = X + 0.9; bird.y = Y;
    of(air, 'dummy')[0].x = X; of(air, 'dummy')[0].y = Y;
    run(air, 3);
    expect(bird.hp).toBeLessThan(bird.most);
  });
  it('a ward swallows one harmful deed, and only one', () => {
    const { game, now } = deed({ aim: 'enemy', damage: 100 }), foe = put(game, 'dummy', 1);
    foe.statuses.push({ kind: 'ward', value: 1, until: 999, by: 1, from: 'dummy' });
    now();
    expect([foe.hp === foe.most, has(foe, 'ward')]).toEqual([true, false]);
    now();
    expect(foe.hp).toBeLessThan(foe.most);
  });
  it('an aura can reach flyers only, and can stand on a building', () => {
    house('reef', { traits: { auras: [{ radius: 40, side: 'enemy', kind: 'slow', value: 0.2, only: 'air' }] } });
    const game = rich(1), walks = put(game, 'dummy', 1), flies = put(game, 'bird', 1);
    build(game, 'reef');
    run(game, 1);
    expect([has(walks, 'slow'), has(flies, 'slow')]).toEqual([false, true]);
  });
});

describe('purge, mana and minds', () => {
  it('takes the good from enemies and the bad from friends', () => {
    const { game, now } = deed({ aim: 'enemy', purge: true }), foe = put(game, 'dummy', 1);
    expect(now()).toBe(false);
    foe.statuses.push({ kind: 'armor', value: 5, until: 999, by: 1, from: 'dummy' }, { kind: 'slow', value: 0.2, until: 999, by: 0, from: 'dummy' });
    expect(now()).toBe(true);
    expect(foe.statuses.map((s) => s.kind)).toEqual(['slow']);
  });
  it('burns mana and hurts by it', () => {
    make('mage', {}, { mana: { most: 100, start: 60, regen: 0 } });
    const { game, now } = deed({ aim: 'enemy', burns: { most: 200, times: 2 } }), mage = put(game, 'mage', 1);
    now();
    expect(mage.mana).toBe(0);
    expect(mage.hp).toBeLessThan(mage.most - 50);
  });
  it('makes one change sides, for good, and its old friends turn on it', () => {
    const { game, now } = deed({ aim: 'enemy', turns: true });
    put(game, 'legend', 1);
    expect(now()).toBe(false);
    const u = put(game, 'beater', 1, X), friend = put(game, 'dummy', 1, X + 0.9);
    friend.target = u.id;
    while (u.team === 1) now();
    expect(u.owner).toBe(0);
    run(game, 3);
    expect(friend.team === 0 || friend.hp < friend.most).toBe(true);
    expect(brokenRules(game)).toEqual([]);
  });
});

describe('what buildings do further', () => {
  it('a wave rolls across the board and strikes each on the ground once', () => {
    const { game, now } = deed({ aim: 'enemy', wave: 6, damage: 100, only: 'ground' }), foe = put(game, 'dummy', 1, 40, 12), far = put(game, 'dummy', 1, 60, 18), bird = put(game, 'bird', 1, 40, 12);
    while (!now()) { /* It may choose any of them. */ }
    expect(foe.hp).toBe(foe.most);
    run(game, 8);
    expect(Math.min(foe.hp, far.hp)).toBeLessThan(DUMMY.hp);
    expect(Math.min(foe.hp, far.hp)).toBeGreaterThan(DUMMY.hp - 140);
    expect(bird.hp).toBe(bird.most);
    expect(game.state.zones).toEqual([]);
  });
  it('does it to all of a kind', () => {
    const { game, now } = deed({ aim: 'enemy', kills: true, kin: true });
    for (let i = 0; i < 4; i++) put(game, 'dummy', 1, X + i);
    now();
    expect(game.state.units.every((u) => u.hp <= 0)).toBe(true);
  });
  it('draws one of several by lot', () => {
    const { game, now } = deed({ aim: 'fightingAlly', lots: [{ weight: 1, inflict: [{ kind: 'power', value: 1, seconds: 9 }] }, { weight: 1, inflict: [{ kind: 'haste', value: 1, seconds: 9 }] }] });
    const all = Array.from({ length: 12 }, () => { const u = put(game, 'dummy', 0); u.target = 1; return u; });
    for (let i = 0; i < 40; i++) now();
    expect([all.some((u) => has(u, 'power')), all.some((u) => has(u, 'haste'))]).toEqual([true, true]);
  });
  it('mends buildings, sends bodies out of its own door, and hurries the others', () => {
    const { game, b, now } = deed({ aim: 'ownBuilding', heal: 100 }), hall = build(game, 'musterHall', 0, 15, 5);
    expect(now()).toBe(false);
    hall.hp -= 200;
    expect(now()).toBe(true);
    expect(hall.hp).toBe(hall.most - 100);
    const home = deed({ aim: 'home', summon: { unit: 'weakling', count: 2 } });
    home.now();
    expect(of(home.game, 'weakling', 0).every((u) => Math.abs(u.x - home.b.x) < 4)).toBe(true);
    b.timer = 200;
    const gift = build(game, 'bombard', 0, 19, 5);
    put(game, 'dummy', 0);
    perform(game.world, gift, { every: 9, aim: 'ally', kills: true, hurries: 4 });
    expect(b.timer).toBe(120);
  });
  it('sends out several, or one of several', () => {
    house('pair', { unit: 'dummy', with: ['bird'], spawnTime: 1 });
    house('lottery', { unit: 'dummy', or: ['bird'], spawnTime: 1 });
    const pair = rich(1), lot = rich(1);
    build(pair, 'pair').timer = 1;
    pair.tick();
    expect(pair.state.units.map((u) => u.kind)).toEqual(['dummy', 'bird']);
    build(lot, 'lottery').timer = 1;
    run(lot, 12);
    expect([of(lot, 'dummy').length + of(lot, 'bird').length, of(lot, 'dummy').length > 0, of(lot, 'bird').length > 0]).toEqual([12, true, true]);
  });
  it('strengthens the buildings around it, and gives all soldiers a second life', () => {
    house('boiler', { boost: { radius: 5, hurry: 0.5, armor: 3, newborn: { toughen: 50 } } });
    house('barrack', { role: 'melee', unit: 'dummy', spawnTime: 1 });
    house('spring', { grants: [{ when: 'death', to: 'self', summon: { unit: 'copy' } }] });
    const game = rich(1), near = build(game, 'barrack', 0, 11, 5), far = build(game, 'barrack', 0, 11, 25);
    build(game, 'boiler', 0, 13, 5);
    build(game, 'spring', 0, 19, 11);
    near.timer = far.timer = 1;
    game.tick();
    expect(game.state.units.map((u) => u.most)).toEqual([DUMMY.hp + 50, DUMMY.hp]);
    const [first] = game.state.units;
    near.timer = far.timer = 1e6;
    first.hp = 1;
    first.statuses.push({ kind: 'poison', value: 100, until: 999, by: 1, from: 'dummy' });
    run(game, 1);
    expect(game.state.units.length).toBe(2);
    const second = game.state.units.find((u) => u.copied)!;
    second.statuses.push({ kind: 'poison', value: 1e5, until: 999, by: 1, from: 'dummy' });
    run(game, 1);
    expect(game.state.units.length).toBe(1);
  });
});

it('an aura reaches everybody within it, wherever the lines of the search grid fall', () => {
  make('shiner', { auras: [{ radius: 4, side: 'ally', kind: 'armor', value: 2 }] }, { speed: 0 });
  UNITS.still = { ...DUMMY, speed: 0 };
  const game = rich(1), at = [41.9, 42.3, 42.9, 43.4].map((x, i) => { const y = 3 + i * 9 - i; put(game, 'shiner', 0, x, y); return put(game, 'still', 0, x + 4.2, y); });
  run(game, 0.5);
  expect(at.map((u) => has(u, 'armor'))).toEqual([true, true, true, true]);
});

it('nobody who was only called up for a while is copied into somebody who stays', () => {
  const { game, now } = deed({ aim: 'enemy', summon: { unit: 'copy' } }), guest = put(game, 'dummy', 1);
  guest.ends = 1e6;
  expect(now()).toBe(false);
  guest.ends = 0;
  expect(now()).toBe(true);
});
