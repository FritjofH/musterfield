import { expect, it } from 'vitest';
import { UNITS } from '../src/factions';
import { spawnUnit } from '../src/sim/spawn';
import { rich, run } from './helpers';

it('enemies who walk into each other fight, instead of being too near to be seen', () => {
  // Two who both walk on press into each other, and stay there.
  UNITS.walker = { name: 'Walker', text: '', role: 'melee', hp: 2000, armor: 0, armorType: 'medium', speed: 2.5, radius: 0.35, bounty: 5, attack: { type: 'normal', damage: [20, 20], cooldown: 1, range: 0.5, hits: { ground: true, buildings: true } } };
  const game = rich(1), a = spawnUnit(game.world, 'walker', 0, 42, 16);
  run(game, 1);
  const b = spawnUnit(game.world, 'walker', 1, 45, 16);
  run(game, 4);
  expect([a.hp < a.most, b.hp < b.most]).toEqual([true, true]);
});
