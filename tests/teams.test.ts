import { describe, expect, it } from 'vitest';
import { BROAD, boardFor, PLAINS } from '../src/data/board';
import { FACTIONS, UNITS } from '../src/factions';
import { autoplay } from '../src/sim/autoplay';
import { release } from '../src/sim/combat';
import { hurt } from '../src/sim/damage';
import { Game, type Seat } from '../src/sim/game';
import { spawnUnit } from '../src/sim/spawn';
import { run } from './helpers';

const seats: Seat[] = [{ team: 0, faction: 'kingdom' }, { team: 1, faction: 'elves' }, { team: 0, faction: 'clans' }, { team: 1, faction: 'deep' }];
const four = (list = seats) => Game.start({ seed: 1, seats: list });

describe('two against two', () => {
  it('is played on a wider board, one against one on the usual one', () => {
    expect([boardFor(2), boardFor(4)]).toEqual([PLAINS, BROAD]);
    expect(four().world.board).toBe(BROAD);
    expect(BROAD.height).toBeGreaterThan(PLAINS.height);
  });

  it('partners share one castle, and it is stronger than that of one player', () => {
    const { state, world } = four(), alone = Game.start({ seed: 1, seats: seats.slice(0, 2) });
    expect(state.buildings.map((b) => b.kind)).toEqual(['castle', 'castle']);
    expect(world.castle(0).hp).toBeGreaterThan(alone.world.castle(0).hp);
    expect(world.castle(0).hp).toBe(world.castle(0).most);
  });

  it('a shared castle strikes once as hard for each partner', () => {
    const blow = (list: Seat[]) => {
      const { state, world } = Game.start({ seed: 1, seats: list }), { x, y } = world.castle(0);
      const foe = spawnUnit(world, 'militia', 1, x + 6, y);
      release(world, world.castle(0), foe);
      return state.shots[0].damage;
    };
    expect(blow(seats)).toBe(2 * blow(seats.slice(0, 2)));
  });

  it('partners share the gold for whom their castle kills', () => {
    const { state, world } = four(), { id, kind, owner, team } = world.castle(0), before = state.players.map((p) => p.gold);
    hurt(world, spawnUnit(world, 'militia', 1, 20, 16), 1e5, 'chaos', { id, kind, owner, team });
    const got = state.players.map((p, i) => p.gold - before[i]);
    expect(got).toEqual([UNITS.militia.bounty / 2, 0, UNITS.militia.bounty / 2, 0]);
  });

  it('partners build anywhere on their side, each from their own purse, and sell only their own', () => {
    const game = four(), { players, buildings } = game.state;
    expect(game.dispatch(0, { type: 'build', kind: 'musterHall', x: 11, y: 3 })).toBeNull();
    expect(game.dispatch(2, { type: 'build', kind: 'brawlersPit', x: 11, y: 5 })).toBeNull();
    expect(game.dispatch(2, { type: 'build', kind: 'brawlersPit', x: 11, y: 3 })).toMatch(/stands there/);
    expect(players[0].gold).not.toBe(players[2].gold);
    expect(game.dispatch(0, { type: 'sell', id: buildings.at(-1)!.id })).toMatch(/cannot be sold/);
  });

  it('soldiers of partners do not fight each other', () => {
    const game = four();
    game.dispatch(0, { type: 'build', kind: 'musterHall', x: 11, y: 21 });
    game.dispatch(2, { type: 'build', kind: 'brawlersPit', x: 11, y: 27 });
    run(game, 25);
    const { units } = game.state;
    expect(new Set(units.map((u) => u.owner))).toEqual(new Set([0, 2]));
    expect(units.every((u) => u.hp === u.most)).toBe(true);
  });

  it('a team has lost when the last person in it gives up', () => {
    const game = four();
    game.dispatch(1, { type: 'yield' });
    expect(game.state.winner).toBeNull();
    game.dispatch(3, { type: 'yield' });
    expect(game.state.winner).toBe(0);
  });

  it('a bot as partner does not keep a match going that its person gave up', () => {
    const game = four(seats.map((s, i) => ({ ...s, bot: i === 2 })));
    game.dispatch(0, { type: 'yield' });
    expect(game.state.winner).toBe(1);
  });

  it('bots play matches to their end without breaking a rule', () => {
    const names = Object.keys(FACTIONS), at = (i: number) => ({ faction: names[i % names.length], style: 'counter' as const });
    for (const seed of [1, 2]) expect(autoplay(seed, [at(seed), at(seed + 4), at(seed + 7), at(seed + 10)], 100).state.winner).not.toBeNull();
  });
});
