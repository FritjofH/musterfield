import { expect, it } from 'vitest';
import { newBuilding } from '../src/sim/build';
import { spawnUnit } from '../src/sim/spawn';
import { UNITS } from '../src/factions';
import { rich } from './helpers';

const SENDERS = Object.keys(UNITS).filter((k) => UNITS[k].traits?.guard?.reflect);

it.each(SENDERS)('towers and castles do not hurt themselves by shooting at a %s', (kind) => {
  const game = rich(3), { world, state } = game, tower = newBuilding({ id: world.id(), owner: 0, team: 0, kind: 'watchtower', x: 21, y: 9, half: 1 });
  tower.building = 0;
  world.addBuilding(tower);
  const near = [[27, 9], [12, 16], [12, 16.5]].map(([x, y]) => ({ x, y, unit: spawnUnit(world, kind, 1, x, y) })), castle = world.castle(0);
  let shots = 0, lowest = castle.hp;
  for (let i = 0; i < 20 * 15; i++) {
    for (const { x, y, unit } of near) { unit.x = x; unit.y = y; unit.hp = unit.most; unit.cool = 99; }
    game.tick();
    lowest = Math.min(lowest, castle.hp);
    shots += game.takeEvents().filter((e) => e.type === 'shot').length;
  }
  expect(shots).toBeGreaterThan(20);
  expect([tower.hp, lowest]).toEqual([tower.most, castle.most]);
  expect(state.winner).toBeNull();
});
