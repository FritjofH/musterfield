import { describe, expect, it } from 'vitest';
import { spawnUnit } from '../src/sim/spawn';
import { rich, run } from './helpers';

describe('movement', () => {
  it('lets units out when a building is put on top of them', () => {
    const game = rich(), unit = spawnUnit(game.world, 'militia', 0, 13.2, 11.1);
    expect(game.dispatch(0, { type: 'build', kind: 'treasury', x: 13, y: 11 })).toBeNull();
    run(game, 8);
    expect(unit.x).toBeGreaterThan(20);
  });

  it('walks around buildings, never through them', () => {
    const game = rich();
    for (const y of [9, 11, 13, 15, 17, 19, 21]) expect(game.dispatch(0, { type: 'build', kind: 'treasury', x: 17, y })).toBeNull();
    const unit = spawnUnit(game.world, 'militia', 0, 13.5, 15.5);
    for (let i = 0; i < 400; i++) {
      game.tick();
      expect(game.world.ground.at(unit.x, unit.y)).toBe(0);
    }
    expect(unit.x).toBeGreaterThan(30);
  });

  it('keeps a crowd from standing in one another', () => {
    const game = rich(), units = Array.from({ length: 30 }, () => spawnUnit(game.world, 'militia', 0, 20, 16));
    run(game, 4);
    const near = units.flatMap((a, i) => units.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y)));
    expect(near.filter((d) => d < 0.45).length).toBeLessThan(5);
  });
});
