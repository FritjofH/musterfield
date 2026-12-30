import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { ALL_LOOKS } from '../src/factions/looks';
import { sized } from '../src/render/looks';
import { type Packed, read } from '../src/render/pack';
import { shotOf } from '../src/render/shots';
import { turnOf } from '../src/render/structures';

/** Everything in the packed art faces +x. These two are longest behind the pivot, where the stone lies before it is thrown. */
function model(name: string): Packed {
  const { buffer, byteOffset, length } = gunzipSync(readFileSync('public/art/kingdom.pack'));
  return read(buffer.slice(byteOffset, byteOffset + length) as ArrayBuffer).find((m) => m.name === name)!;
}

/** Corners at the start of the attack, or as they stand for a building. */
function corners({ vertices, position, bones, joints, matrices, clips }: Packed): number[][] {
  const first = clips.slice(0, clips.findIndex((c) => c.name === 'attack')).reduce((n, c) => n + c.frames, 0) * bones;
  return Array.from({ length: vertices }, (_, i) => {
    const [x, y, z] = position.subarray(i * 3, i * 3 + 3);
    if (bones === 0) return [x, y, z];
    const m = matrices.subarray((first + joints[i * 4]) * 12);
    return [0, 1, 2].map((r) => m[r] * x + m[3 + r] * y + m[6 + r] * z + m[9 + r]);
  });
}

it.each([['trebuchet', 0.6], ['bombard', 0.85]])('%s faces the enemy, with its stone behind', (name, above) => {
  const all = corners(model(name)), top = Math.max(...all.map((p) => p[1])), engine = all.filter((p) => p[1] > top * above);
  const [pivot] = engine.find((p) => p[1] === top)!, [xs, zs] = [0, 2].map((axis) => engine.map((p) => p[axis]));
  const long = Math.max(...xs) - Math.min(...xs), wide = Math.max(...zs) - Math.min(...zs);
  expect(long).toBeGreaterThan(wide);
  expect(pivot - Math.min(...xs)).toBeGreaterThan((Math.max(...xs) - pivot) * 1.2);
});

it('no part of a trebuchet hangs in the air when it throws', () => {
  const { vertices, joints, bones, matrices, clips } = model('trebuchet'), start = clips.slice(0, clips.findIndex((c) => c.name === 'attack')).reduce((n, c) => n + c.frames, 0);
  const at = (frame: number, bone: number) => [...matrices.subarray(((start + frame) * bones + bone) * 12, ((start + frame) * bones + bone) * 12 + 12)];
  const moving = new Set(Array.from({ length: vertices }, (_, i) => joints[i * 4]).filter((b) => at(0, b).some((v, k) => Math.abs(v - at(8, b)[k]) > 0.01)));
  const all = corners(model('trebuchet')), still = all.filter((_, i) => !moving.has(joints[i * 4])), ground = still.filter((p) => p[1] < 0.3);
  expect(moving.size).toBeGreaterThan(0);
  // What stands still stands on its wheels.
  expect(Math.min(...still.map((p) => p[0]))).toBeGreaterThan(Math.min(...ground.map((p) => p[0])) - 0.05);
});

it('turns only what aims, so that both sides see the fronts of their buildings', () => {
  expect([turnOf('bombard', 0), turnOf('bombard', 1)]).toEqual([0, Math.PI]);
  expect([turnOf('chapel', 1), turnOf('castle@undead', 1), turnOf('treasury@kingdom', 1)]).toEqual([0, 0, 0]);
});

it('a tower shoots what its look says', () => {
  expect(shotOf(ALL_LOOKS.undead, 'soulLantern')).toBe('soul');
  expect(shotOf(ALL_LOOKS.kingdom, 'watchtower')).toBe('arrow');
});

it('a people drawn larger takes fewer steps on the same way', () => {
  const [small] = Object.values(ALL_LOOKS.kingdom.units), { it: large } = sized(2, { it: { ...small, aloft: 0.5 } });
  expect(large).toMatchObject({ height: small.height * 2, stride: small.stride! / 2, aloft: 1 });
});
