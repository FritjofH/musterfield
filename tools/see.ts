/**
 * Draws what is in a pack, as the camera of the game sees it, to judge it without a browser:
 * `npx vite-node tools/see.ts -- <faction[,faction]> <out.png> [units|buildings|name,name] [game|side] [size] [blue|red]`. Units stand as in the middle of their blow, facing the enemy.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { UNITS } from '../src/factions';
import { type Packed, read } from '../src/render/pack';
import { writePng } from './png';

const [factions, out, which = 'units', view = 'game', wide = '220', team = 'blue'] = process.argv.slice(2).filter((a) => a !== '--'), size = Number(wide), COLUMNS = Math.max(4, Math.floor(1500 / size));
const TEAM = team === 'red' ? [255, 75, 56] : [63, 140, 255], TILT = 0.9;
const packed = (faction: string): Packed[] => { const { buffer, byteOffset, length } = gunzipSync(readFileSync(`public/art/${faction}.pack`)); return read(buffer.slice(byteOffset, byteOffset + length) as ArrayBuffer); };
const wanted = ({ name, bones }: Packed) => (which === 'units' ? bones > 0 : which === 'buildings' ? bones === 0 : which.split(',').includes(name.split('@')[0]));

/** Where a corner is in one pose, in cells. */
function pose(m: Packed): number[][] {
  const at = m.clips.findIndex((c) => c.name === 'attack'), frame = at < 0 ? 0 : m.clips.slice(0, at).reduce((sum, c) => sum + c.frames, 0) + Math.floor(m.clips[at].frames * 0.4), lift = UNITS[m.name]?.flying ? 0.5 : 0;
  return Array.from({ length: m.vertices }, (_, v) => {
    const p = [...m.position.subarray(v * 3, v * 3 + 3)];
    if (m.bones === 0) return p;
    const moved = [0, lift, 0];
    for (let k = 0; k < 4; k++) { const w = m.weights[v * 4 + k] / 255, t = m.matrices.subarray((frame * m.bones + m.joints[v * 4 + k]) * 12); for (let r = 0; r < 3; r++) moved[r] += w * (t[r] * p[0] + t[3 + r] * p[1] + t[6 + r] * p[2] + t[9 + r]); }
    return moved;
  });
}

const list = factions.split(',').flatMap(packed).filter(wanted), rows = Math.ceil(list.length / COLUMNS), width = COLUMNS * size, picture = Buffer.alloc(width * rows * size * 3, 118);
list.forEach((m, k) => {
  const cells = m.bones > 0 ? 2.7 : m.name.startsWith('castle') ? 5.8 : 3, scale = size / cells, left = (k % COLUMNS) * size, top = Math.floor(k / COLUMNS) * size, depth = new Float32Array(size * size).fill(-Infinity);
  const turned = team === 'red' && m.bones > 0 ? -1 : 1, seen = pose(m).map(([x, y, z]) => [x * turned, y, z * turned]).map(([x, y, z]) => (view === 'side' ? [size / 2 + x * scale, size * 0.92 - y * scale, z] : [size / 2 + x * scale, size * 0.76 - (y * Math.cos(TILT) - z * Math.sin(TILT)) * scale, y * Math.sin(TILT) + z * Math.cos(TILT)]));
  for (let t = 0; t < m.triangles; t++) {
    const corner = [0, 1, 2].map((i) => m.index[t * 3 + i]), [a, b, c] = corner.map((i) => seen[i]), area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    // The game draws faces from their front only.
    if (area >= 0) continue;
    const ys = [a[1], b[1], c[1]], xs = [a[0], b[0], c[0]], slope = Math.abs(area) / (Math.hypot(...[0, 1, 2].map((i) => (b[i] - a[i]) * (i === 2 ? scale : 1))) * Math.hypot(...[0, 1, 2].map((i) => (c[i] - a[i]) * (i === 2 ? scale : 1))) + 1e-6), light = 0.72 + 0.38 * Math.min(1, slope);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(size, Math.max(...ys)); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x < Math.min(size, Math.max(...xs)); x++) {
      const u = ((x + 0.5 - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y + 0.5 - a[1])) / area, v = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (x + 0.5 - a[0]) * (b[1] - a[1])) / area, far = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
      if (u < 0 || v < 0 || u + v > 1 || far <= depth[y * size + x]) continue;
      depth[y * size + x] = far;
      const mix = (i: number) => m.color[corner[0] * 4 + i] * (1 - u - v) + m.color[corner[1] * 4 + i] * u + m.color[corner[2] * 4 + i] * v, own = mix(3) / 255, grey = (mix(0) * 0.3 + mix(1) * 0.59 + mix(2) * 0.11) / 255;
      for (let i = 0; i < 3; i++) picture[((top + y) * width + left + x) * 3 + i] = Math.min(255, light * (mix(i) * (1 - own) + own * TEAM[i] * (m.bones > 0 ? 0.35 + grey * 1.1 : 0.3 + grey * 0.9)));
    }
  }
});
writeFileSync(out, writePng(picture, width, rows * size));
console.log(list.map((m, k) => `${Math.floor(k / COLUMNS) + 1}.${(k % COLUMNS) + 1} ${m.name}`).join(', '));
