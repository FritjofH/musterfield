import { describe, expect, it } from 'vitest';
import { BASE_INCOME, HOME_GROUND, START_GOLD, TWILIGHT } from '../src/data/balance';
import { armorShare, DAMAGE } from '../src/data/damage';
import { UNITS } from '../src/factions';
import { rawIncome, taxed } from '../src/sim/economy';
import { hurt } from '../src/sim/damage';
import { spawnUnit } from '../src/sim/spawn';
import { inflict, modsOf } from '../src/sim/status';
import { duel, rich, run } from './helpers';

const by = { id: 0, kind: 'test', owner: 1, team: 1 };

describe('damage', () => {
  it('follows the table and the armour', () => {
    const { world } = duel(), unit = spawnUnit(world, 'militia', 0, 30, 16);
    expect(hurt(world, unit, 10, 'magic', by)).toBeCloseTo((10 * DAMAGE.magic[UNITS.militia.armorType]) / 1.24, 9);
    expect(hurt(world, unit, 10, 'pierce', by)).toBeCloseTo((10 * DAMAGE.pierce[UNITS.militia.armorType]) / 1.24, 9);
    expect(armorShare(-5)).toBeCloseTo(1.3, 9);
  });
  it('has one prey for each common attack', () => {
    const prey = (['normal', 'pierce', 'magic', 'siege'] as const).map((type) => Object.entries(DAMAGE[type]).filter(([, share]) => share >= 1.5).map(([armor]) => armor));
    expect(prey).toEqual([['medium'], ['light'], ['heavy'], ['fortified']]);
  });
  it('pays a bounty for a kill, and counts who did the damage', () => {
    const { world, state } = duel(), unit = spawnUnit(world, 'militia', 0, 30, 16);
    hurt(world, unit, 9999, 'chaos', by);
    expect([state.players[1].gold, state.players[1].dealt.test, state.players[1].kills.test]).toEqual([START_GOLD + 4, UNITS.militia.hp, 1]);
  });
});

describe('statuses', () => {
  it('do not add up, and the stronger one counts', () => {
    const { world } = duel(), unit = spawnUnit(world, 'militia', 0, 30, 16);
    for (const value of [0.2, 0.4, 0.3]) inflict(world, unit, { kind: 'slow', value, seconds: 5 }, { kind: 'militia', owner: 1 });
    expect(modsOf(unit).move).toBeCloseTo(0.6, 9);
  });
  it('run out', () => {
    const game = duel(), unit = spawnUnit(game.world, 'militia', 0, 30, 16);
    inflict(game.world, unit, { kind: 'stun', value: 1, seconds: 2 }, { kind: 'militia', owner: 1 });
    run(game, 1.9);
    expect(unit.x).toBe(30);
    run(game, 1);
    expect(unit.x).toBeGreaterThan(31);
  });
});

describe('fights', () => {
  const survivors = (a: string, b: string, count = 6) => {
    const game = duel(3);
    for (let i = 0; i < count; i++) { spawnUnit(game.world, a, 0, 36, 10 + i * 2); spawnUnit(game.world, b, 1, 48, 10 + i * 2); }
    for (let t = 0; t < 1600 && new Set(game.state.units.map((u) => u.team)).size === 2; t++) game.tick();
    return game.state.units.length === 0 ? 'nobody' : game.state.units[0].kind;
  };
  it('are won by the counter', () => {
    expect(survivors('falconer', 'skyrider')).toBe('falconer');
    expect(survivors('skyrider', 'militia')).toBe('skyrider');
    expect(survivors('archer', 'trebuchet')).toBe('archer');
    expect(survivors('shieldbearer', 'archer')).toBe('shieldbearer');
  });
  it('end at the castle when nobody stops them', () => {
    const game = duel();
    for (let i = 0; i < 40; i++) spawnUnit(game.world, 'shieldbearer', 0, 60, 6 + i / 2);
    run(game, 240);
    expect(game.state.winner).toBe(0);
  });
});

describe('income', () => {
  it('is taxed in steps', () => {
    expect([taxed(25), taxed(100), taxed(200)].map((n) => Math.round(n * 100) / 100)).toEqual([25, 85, 130]);
  });
  it('grows with what stands, and by less with every treasury', () => {
    const game = rich();
    for (const x of [11, 15, 19]) game.dispatch(0, { type: 'build', kind: 'treasury', x, y: 5 });
    expect(rawIncome(game.state, 0)).toBe(BASE_INCOME);
    run(game, 3);
    expect(rawIncome(game.state, 0)).toBeCloseTo(BASE_INCOME * (1 + 0.25 + 0.2125 + 0.180625), 9);
  });
});

describe('home ground', () => {
  const blow = (x: number, minute = 0) => {
    const game = duel();
    game.state.tick = minute * 1200;
    const [mine, foe] = [0, 1].map((team) => spawnUnit(game.world, 'militia', team, x + team, 16));
    return hurt(game.world, foe, 100, 'normal', mine);
  };
  it('makes soldiers fight harder on their own side of the field', () => {
    expect(blow(10)).toBeCloseTo(blow(40) * HOME_GROUND);
    expect(blow(70)).toBeCloseTo(blow(40) / HOME_GROUND);
  });
  it('fades through the dusk, so that a match can be won', () => {
    expect(blow(10, TWILIGHT.begins)).toBeCloseTo(blow(40) * HOME_GROUND);
    expect(blow(10, (TWILIGHT.begins + TWILIGHT.crumbles) / 2)).toBeCloseTo(blow(40) * (1 + (HOME_GROUND - 1) / 2));
    expect(blow(10, TWILIGHT.crumbles + 1)).toBeCloseTo(blow(40));
  });
});

it.each([0, 1])('when both castles crumble untouched, the side that did more damage wins (%i)', (team) => {
  const game = duel();
  game.state.players[team].dealt.militia = 50;
  game.state.tick = 20 * 60 * 17;
  while (game.state.winner === null && game.state.tick < 20 * 60 * 30) game.tick();
  expect(game.state.winner).toBe(team);
});
