import { expect, it } from 'vitest';
import { UNITS } from '../src/factions';
import { spawnUnit } from '../src/sim/spawn';
import { rich } from './helpers';

const FLYERS = Object.keys(UNITS).filter((k) => UNITS[k].flying), ENGINES = Object.keys(UNITS).filter((k) => UNITS[k].attack.lobbed && !UNITS[k].attack.hits.air);

/** Someone on the ground right under the flyer draws the fire, so that stones burst there. */
it.each(ENGINES)('what a %s throws does not hurt flyers, not even when it bursts under them', (kind) => {
  const game = rich(2), { world } = game;
  for (let i = 0; i < 6; i++) spawnUnit(world, kind, 0, 38, 13 + i);
  const flyer = spawnUnit(world, FLYERS[0], 1, 44, 16), bait = spawnUnit(world, 'shieldbearer', 1, 44, 16);
  let hurt = 0, burst = 0;
  for (let i = 0; i < 20 * 20; i++) {
    bait.hp = bait.most; for (const u of [bait, flyer]) { u.x = 44; u.y = 16; }
    const before = flyer.hp; game.tick(); if (flyer.hp < before) hurt += before - flyer.hp;
    if (bait.hp < bait.most) burst++;
  }
  expect(burst).toBeGreaterThan(5);
  expect(hurt).toBe(0);
});
