import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { FACTIONS as ALL, UNITS } from '../src/factions';
import { ALL_LOOKS, LOOKS } from '../src/factions/looks';
import { type Packed, read } from '../src/render/pack';

it('no two factions build with the same model, so that one sees at a glance whose building it is', () => {
  const owners = new Map<string, Set<string>>();
  for (const [faction, looks] of Object.entries(ALL_LOOKS)) for (const { file } of Object.values(looks.buildings)) owners.set(file, (owners.get(file) ?? new Set()).add(faction));
  expect([...owners].filter(([, who]) => who.size > 1).map(([file, who]) => `${file.split('/').pop()}: ${[...who].join(', ')}`)).toEqual([]);
  expect(Object.keys(LOOKS.buildings).length).toBeGreaterThan(40);
});

it('no two flyers have the same shape, since from above one sees little else', () => {
  const flyers = Object.keys(UNITS).filter((k) => UNITS[k].flying).map((k) => LOOKS.units[k].file);
  expect(flyers.length).toBeGreaterThan(3);
  expect(new Set(flyers).size).toBe(flyers.length);
});

/** Draws a packed model as the camera of the game sees it, on the left side or turned around on the right, and says how much of what is seen has the team's colour. */
function teamShare({ side, bones, vertices, triangles, position, joints, weights, matrices, color, index }: Packed & { side: 1 | -1 }, size = 48): number {
  const seen = Array.from({ length: vertices }, (_, i) => {
    const p = [...position.subarray(i * 3, i * 3 + 3)];
    if (bones === 0) return p;
    const at = [0, 0, 0];
    for (let k = 0; k < 4; k++) { const w = weights[i * 4 + k] / 255, m = matrices.subarray(joints[i * 4 + k] * 12); for (let r = 0; r < 3; r++) at[r] += w * (m[r] * p[0] + m[3 + r] * p[1] + m[6 + r] * p[2] + m[9 + r]); }
    return at;
  }).map(([x, y, z]) => [x * side, z * side * Math.sin(CAMERA) - y * Math.cos(CAMERA), y * Math.sin(CAMERA) + z * side * Math.cos(CAMERA)]);
  const [left, top] = [0, 1].map((axis) => Math.min(...seen.map((p) => p[axis]))), wide = Math.max(...[left, top].map((low, axis) => Math.max(...seen.map((p) => p[axis])) - low));
  const near = new Float32Array(size * size).fill(-Infinity), team = new Float32Array(size * size);
  for (let t = 0; t < triangles; t++) {
    const corner = [0, 1, 2].map((k) => index[t * 3 + k]), [a, b, c] = corner.map((i) => [((seen[i][0] - left) / wide) * size, ((seen[i][1] - top) / wide) * size, seen[i][2]]);
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), own = corner.reduce((sum, i) => sum + color[i * 4 + 3], 0) / 765;
    if (area === 0) continue;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y < Math.min(size, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x < Math.min(size, Math.max(a[0], b[0], c[0])); x++) {
      const u = ((x + 0.5 - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y + 0.5 - a[1])) / area, v = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (x + 0.5 - a[0]) * (b[1] - a[1])) / area;
      const depth = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]), at = y * size + x;
      if (u >= 0 && v >= 0 && u + v <= 1 && depth > near[at]) { near[at] = depth; team[at] = own; }
    }
  }
  return team.reduce((sum, v) => sum + v, 0) / near.filter((v) => v > -Infinity).length;
}

const CAMERA = 0.9;
const packed = (faction: string) => { const { buffer, byteOffset, length } = gunzipSync(readFileSync(`public/art/${faction}.pack`)); return read(buffer.slice(byteOffset, byteOffset + length) as ArrayBuffer); };

it.each(Object.keys(ALL))('one sees from above which team everything of the %s belongs to', (faction) => {
  const pale = packed(faction).map((m) => [m.name, Math.min(teamShare({ ...m, side: 1 }), teamShare({ ...m, side: -1 })), m.bones > 0 ? 0.12 : 0.08] as const).filter(([, share, least]) => share < least);
  expect(pale.map(([name, share]) => `${name} ${Math.round(share * 100)}%`)).toEqual([]);
});

it('the castle of every faction towers over its other buildings', () => {
  const height = ({ position }: Packed) => position.reduce((top, v, i) => (i % 3 === 1 ? Math.max(top, v) : top), 0);
  for (const faction of Object.keys(ALL)) {
    const buildings = packed(faction).filter((m) => m.bones === 0), [castle, ...others] = [...buildings].sort((a, b) => height(b) - height(a));
    expect(castle.name).toBe(`castle@${faction}`);
    expect(height(castle)).toBeGreaterThan(height(others[0]) * 1.1);
  }
});

const FACTIONS = Object.fromEntries(Object.values(ALL).map((f) => [f.id, [f, ALL_LOOKS[f.id]] as const]));

it.each(Object.entries(FACTIONS))('everything of the %s has a look, and its model is in the pack', (faction, [{ units, buildings }, looks]) => {
  const models = new Set(packed(faction).map((m) => m.name.split('@')[0]));
  expect(Object.keys(units).filter((k) => !looks.units[k] || !models.has(k))).toEqual([]);
  expect(Object.keys(buildings).filter((k) => !looks.buildings[k] || !models.has(k))).toEqual([]);
});

it('a legend stands taller than every other soldier of its people', () => {
  for (const [{ units }, looks] of Object.values(FACTIONS)) {
    const tall = (legend: boolean) => Object.keys(units).filter((k) => !!units[k].traits?.legend === legend).map((k) => looks.units[k].height), [legends, others] = [tall(true), tall(false)];
    expect(legends.length).toBeGreaterThan(0);
    expect(Math.min(...legends)).toBeGreaterThan(Math.max(...others) * 1.1);
  }
});

it('no building reaches far into the plot next to it', () => {
  const wide = Object.keys(FACTIONS).flatMap((f) => packed(f)).filter((m) => m.bones === 0 && !m.name.startsWith('castle')).map((m) => [m.name, m.position.reduce((most, v, i) => (i % 3 === 1 ? most : Math.max(most, Math.abs(v))), 0)] as const);
  expect(wide.filter(([, half]) => half > 1.21)).toEqual([]);
});
