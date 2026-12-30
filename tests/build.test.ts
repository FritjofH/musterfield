import { describe, expect, it } from 'vitest';
import { RUIN_REFUND, SPECIALS_MOST, START_GOLD, START_TIMBER } from '../src/data/balance';
import { brokenRules } from '../src/sim/check';
import { spawnUnit } from '../src/sim/spawn';
import { duel, rich, run } from './helpers';

const put = (game: ReturnType<typeof rich>, x: number, y: number, kind = 'treasury') => game.dispatch(0, { type: 'build', kind, x, y });

describe('building', () => {
  it('costs gold, and unit buildings give it back as timber', () => {
    const game = duel(), [me] = game.state.players;
    expect(put(game, 13, 13, 'musterHall')).toBeNull();
    expect([me.gold, me.timber]).toEqual([START_GOLD - 100, START_TIMBER + 100]);
  });
  it('is refused without the money, off the grid, on others and on the far side', () => {
    const game = duel();
    game.state.players[0].gold = 200;
    expect(put(game, 13, 13, 'priory')).toMatch(/gold/);
    expect(put(game, 12, 13, 'musterHall')).toMatch(/grid/);
    expect(put(game, 71, 13, 'musterHall')).toMatch(/own side/);
    expect(put(game, 13, 13, 'shieldHall')).toMatch(/cannot build/);
    expect(put(game, 7, 15, 'musterHall')).toMatch(/stands there/);
  });
  it('allows only a few special buildings, and another one when one is gone', () => {
    const game = rich();
    for (let i = 0; i < SPECIALS_MOST; i++) expect(put(game, 11 + i * 2, 5, 'bombard')).toBeNull();
    expect(put(game, 11, 9, 'bombard')).toMatch(/special/);
    expect(put(game, 11, 9, 'watchtower')).toBeNull();
    game.dispatch(0, { type: 'sell', id: game.state.buildings.find((b) => b.kind === 'bombard')!.id });
    game.tick();
    expect(put(game, 11, 13, 'bombard')).toBeNull();
  });
  it('may not close off a way', () => {
    const game = rich();
    for (let y = 1; y < 31; y += 2) expect(put(game, 21, y)).toBeNull();
    expect(put(game, 21, 31)).toMatch(/way/);
  });
  it('goes on after an enclosed building has fallen', () => {
    const game = rich();
    for (const [x, y] of [[15, 9], [13, 9], [17, 9], [15, 7], [15, 11], [13, 7], [17, 7], [13, 11], [17, 11]]) expect(put(game, x, y)).toBeNull();
    const inner = game.state.buildings.find((b) => b.x === 15 && b.y === 9)!;
    inner.hp = 0;
    run(game, 1);
    expect(brokenRules(game)).toEqual([]);
    expect(put(game, 21, 21)).toBeNull();
    expect(put(game, 21, 25)).toBeNull();
    expect(put(game, 21, 23)).toBeNull();
  });
  it('lets out whoever is caught where an enclosed building fell', () => {
    const game = rich();
    for (const [x, y] of [[15, 9], [13, 9], [17, 9], [15, 7], [15, 11], [13, 7], [17, 7], [13, 11], [17, 11]]) expect(put(game, x, y)).toBeNull();
    game.state.buildings.find((b) => b.x === 15 && b.y === 9)!.hp = 0;
    run(game, 1);
    const caught = spawnUnit(game.world, 'militia', 0, 15, 9);
    expect(brokenRules(game)).toEqual([]);
    run(game, 6);
    expect(game.world.flows[1].reaches(caught.x, caught.y)).toBe(true);
  });
  it('gives part of the price back when the enemy tears it down', () => {
    const game = duel(), [me] = game.state.players;
    put(game, 13, 13, 'musterHall');
    const before = me.gold;
    game.state.buildings.at(-1)!.hp = 0;
    game.tick();
    expect(me.gold).toBe(before + 100 * RUIN_REFUND);
  });
  it('upgrades keep the damage taken and add to the income', () => {
    const game = rich();
    put(game, 13, 13, 'musterHall');
    run(game, 3);
    const hall = game.state.buildings.at(-1)!, before = hall.income;
    hall.hp -= 200;
    expect(game.dispatch(0, { type: 'upgrade', id: hall.id, kind: 'shieldHall' })).toBeNull();
    expect([hall.kind, hall.most - hall.hp, hall.income > before]).toEqual(['shieldHall', 200, true]);
    expect(game.dispatch(1, { type: 'sell', id: hall.id })).toMatch(/cannot/);
  });
});

describe('the rescue', () => {
  it('strikes down enemies in the circle and nobody else', () => {
    const game = duel(), [foe, far, own] = [spawnUnit(game.world, 'militia', 1, 20, 16), spawnUnit(game.world, 'militia', 1, 50, 16), spawnUnit(game.world, 'militia', 0, 21, 16)];
    expect(game.dispatch(0, { type: 'rescue', x: 20, y: 16 })).toBeNull();
    expect(game.state.units).toEqual([far, own]);
    expect(foe.hp).toBeLessThan(0);
    expect(game.dispatch(0, { type: 'rescue', x: 50, y: 16 })).toMatch(/spent/);
  });
  it('comes back when it hit nobody', () => {
    const game = duel();
    game.dispatch(0, { type: 'rescue', x: 40, y: 16 });
    run(game, 179);
    expect(game.state.players[0].rescues).toBe(0);
    run(game, 2);
    expect(game.state.players[0].rescues).toBe(1);
  });
});
