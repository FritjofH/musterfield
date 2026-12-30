import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { FACTIONS, UNITS } from '../src/factions';
import { type Packed, read } from '../src/render/pack';
import { spawnUnit } from '../src/sim/spawn';
import { rich } from './helpers';

/** The largest room that a soldier takes. Greater ones would not get through between buildings. */
const MOST = 0.8;

function pack(faction: string): Packed[] {
  const { buffer, byteOffset, length } = gunzipSync(readFileSync(`public/art/${faction}.pack`));
  return read(buffer.slice(byteOffset, byteOffset + length) as ArrayBuffer);
}

/** Where a corner is along the ground at the start of the walk. */
function ground({ position, joints, weights, matrices, bones, clips }: Packed, v: number): [number, number] {
  const first = clips.slice(0, Math.max(0, clips.findIndex((c) => c.name === 'walk'))).reduce((n, c) => n + c.frames, 0) * bones, [x, y, z] = position.subarray(v * 3, v * 3 + 3), at: [number, number] = [0, 0];
  for (let k = 0; k < 4; k++) {
    const m = matrices.subarray((first + joints[v * 4 + k]) * 12), w = weights[v * 4 + k] / 255;
    [0, 2].forEach((r, i) => { at[i] += w * (m[r] * x + m[3 + r] * y + m[6 + r] * z + m[9 + r]); });
  }
  return at;
}

/** Half of how wide it is drawn, without the outermost tips. */
function halfWidth(m: Packed): number {
  const all = Array.from({ length: m.vertices }, (_, v) => ground(m, v));
  const wide = [0, 1].map((axis) => { const line = all.map((p) => p[axis]).sort((a, b) => a - b); return line[Math.floor(line.length * 0.95)] - line[Math.floor(line.length * 0.05)]; });
  return (wide[0] + wide[1]) / 4;
}

it.each(Object.keys(FACTIONS))('soldiers of the %s have about as much room as they are drawn wide, so they do not stand in a heap', (faction) => {
  const tight = pack(faction).filter((m) => UNITS[m.name]).map((m) => ({ name: m.name, half: halfWidth(m), radius: UNITS[m.name].radius })).filter(({ half, radius }) => radius < Math.min(MOST, half * 0.8));
  expect(tight).toEqual([]);
});

it('the largest soldiers keep apart as well', () => {
  const [kind] = Object.entries(UNITS).filter(([, u]) => !u.flying).sort((a, b) => b[1].radius - a[1].radius)[0], game = rich(), two = [0, 1].map((i) => spawnUnit(game.world, kind, 0, 20 + i * 0.2, 16));
  expect(UNITS[kind].radius).toBeLessThanOrEqual(MOST);
  for (let i = 0; i < 60; i++) game.tick();
  expect(Math.abs(two[0].x - two[1].x) + Math.abs(two[0].y - two[1].y)).toBeGreaterThan(UNITS[kind].radius * 1.6);
});
