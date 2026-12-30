/** Makes the small parts we drew ourselves: `npx vite-node tools/own/make.ts [faction]`. Each faction has its own in `of/<faction>.ts`, which become `<faction>-<name>.gltf`. What is worn has its origin at the bone of the head, and faces +z. */
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { GRAND } from './grand';
import { around, belt, cross, dot, type Face, lid, minus, type P, ring, unit } from './shapes';

const THICK = 0.02;
/** Pale parts take light colours; the others take a colour just as it is asked for. */
const PALE = /^(Cloth|Brim|Hem|Feather|Horn|Wood)$/;
/** A stick with three sides that ends in a point. */
const thorn = (from: P, to: P, thick: number, material: string): Face[] => lid(around(3, (a) => [from[0] + Math.sin(a) * thick, from[1], from[2] + Math.cos(a) * thick]), to, material);

/** A line of soft cloth: points along its middle, and half its width at each, sideways. */
function ribbon(points: P[], widths: number[], material: string): Face[] {
  const edge = (side: number) => points.map(([x, y, z], i): P => [x + side * widths[i], y, z]), [left, right] = [edge(-1), edge(1)];
  return points.slice(1).map((_, i) => ({ corners: [left[i], right[i], right[i + 1], left[i + 1]], material }));
}

const jagged = (low: P[], by: number): P[] => low.map(([x, y, z], i) => (i % 2 ? [x * 0.9, y + by, z * 0.9] : [x, y, z]));

const mantle = (hem: (low: P[]) => P[]): Face[] => { const low = hem(ring(12, 0.82, -0.42, 0.95)); return [...belt(ring(12, 0.6, -0.12, 0.92), ring(12, 0.3, 0.04), 'Cloth'), ...belt(low, ring(12, 0.6, -0.12, 0.92), 'Cloth')]; };

/** A great leaning cloth on a pole, to be seen from both sides. `ends` are the points of its lower edge. */
const hung = (ends: [number, number][]): Face[] => [
  ...thorn([0, 0, 0], [0, 2.1, 0], 0.05, 'Wood'), ...thorn([-0.42, 1.8, 0.05], [0.42, 1.8, 0.05], 0.04, 'Wood'),
  ...ends.slice(1).map(([x, y], i): Face => ({ corners: [[ends[i][0], 1.8, 0.05], [x, 1.8, 0.05], [x, y, 0.2], [ends[i][0], ends[i][1], 0.2]], material: 'Cloth' })),
];

const PARTS: Record<string, Face[]> = {
  band: [...belt(ring(12, 0.6, 0.52, 0.98), ring(12, 0.57, 0.8, 0.98), 'Cloth'), ...[-1, 1].flatMap((s) => ribbon([[s * 0.06, 0.66, -0.56], [s * 0.2, 0.62, -0.85], [s * 0.3, 0.4, -1.1]], [0.1, 0.13, 0.05], 'Cloth'))],
  cap: [
    ...belt(around(12, (a) => [Math.sin(a) * 0.72, 0.62 + (Math.cos(a) < 0 ? 0.12 : -0.02), Math.cos(a) * (Math.cos(a) > 0 ? 1.02 : 0.72)]), ring(12, 0.54, 0.68), 'Brim'),
    ...belt(ring(12, 0.56, 0.66), around(12, (a) => [Math.sin(a) * 0.38, 1.05, Math.cos(a) * 0.36 - 0.12]), 'Cloth'), ...lid(around(12, (a) => [Math.sin(a) * 0.38, 1.05, Math.cos(a) * 0.36 - 0.12]), [0, 1.22, -0.5], 'Cloth'),
    ...ribbon([[0.5, 0.75, 0.1], [0.62, 1.05, -0.3], [0.6, 1.25, -0.8], [0.52, 1.2, -1.15]], [0.04, 0.12, 0.13, 0.02], 'Feather'),
  ],
  beret: [...belt(ring(12, 0.52, 0.66), around(12, (a) => [Math.sin(a) * 0.72 - 0.12, 0.86 + Math.sin(a) * 0.12, Math.cos(a) * 0.7]), 'Cloth'), ...lid(around(12, (a) => [Math.sin(a) * 0.72 - 0.12, 0.86 + Math.sin(a) * 0.12, Math.cos(a) * 0.7]), [-0.05, 1.12, 0], 'Cloth'), ...ribbon([[0.4, 0.8, 0.45], [0.55, 1.2, 0.2], [0.5, 1.4, -0.2]], [0.04, 0.1, 0.02], 'Feather')],
  crown: around(9, (a) => [Math.sin(a), 0, Math.cos(a)]).flatMap(([x, , z], i): Face[] => {
    const tall = i % 2 ? 0.42 : 0.6, base: P = [x * 0.54, 0.56, z * 0.54], tip: P = [x * 0.98, 0.72 + tall, z * 0.98], wide = 0.2, mid = [x * 0.8, 0.84, z * 0.8];
    return [{ corners: [base, [mid[0] + z * wide, mid[1], mid[2] - x * wide], tip, [mid[0] - z * wide, mid[1], mid[2] + x * wide]], material: 'Cloth' }];
  }),
  antlers: [-1, 1].flatMap((s) => [
    ...thorn([s * 0.3, 0.75, 0], [s * 0.85, 1.5, -0.25], 0.1, 'Horn'), ...thorn([s * 0.85, 1.4, -0.24], [s * 0.95, 1.95, 0.2], 0.09, 'Horn'),
    ...thorn([s * 0.5, 1.0, -0.1], [s * 0.55, 1.5, 0.4], 0.08, 'Horn'), ...thorn([s * 0.8, 1.35, -0.2], [s * 1.4, 1.7, -0.45], 0.09, 'Horn'),
  ]),
  crest: Array.from({ length: 7 }, (_, i) => (-0.55 + i * 0.4)).flatMap((a, i, all): Face[] => {
    if (i === all.length - 1) return [];
    const at = (angle: number, r: number, x: number): P => [x, 0.52 + Math.cos(angle) * r, 0.05 - Math.sin(angle) * r], b = all[i + 1], w = 0.17, out = (k: number) => 0.84 + 0.13 * Math.sin((k / 6) * Math.PI);
    return [{ corners: [at(a, 0.6, -w), at(b, 0.6, -w), at(b, out(i + 1), -w), at(a, out(i), -w)], material: 'Cloth' }, { corners: [at(a, 0.6, w), at(b, 0.6, w), at(b, out(i + 1), w), at(a, out(i), w)], material: 'Cloth' }, { corners: [at(a, out(i), -w), at(b, out(i + 1), -w), at(b, out(i + 1), w), at(a, out(i), w)], material: 'Cloth' }];
  }),
  mantle: mantle((low) => low),
  rags: mantle((low) => jagged(low, 0.2)),
  scarf: [...belt(ring(12, 0.5, -0.14), ring(12, 0.36, 0.08), 'Cloth'), ...[-1, 1].flatMap((s) => ribbon([[s * 0.12, 0, -0.4], [s * 0.3, 0.12, -0.8], [s * 0.36, 0.02, -1.25], [s * 0.5, 0.1, -1.7]], [0.14, 0.2, 0.22, 0.06], 'Cloth'))],
  /** A blanket over the back of an animal: 1 long and 1 wide. */
  blanket: Array.from({ length: 6 }, (_, i) => -1.75 + i * 0.583).flatMap((a): Face[] => {
    const at = (angle: number, z: number): P => [Math.sin(angle) * 0.5, Math.cos(angle) * 0.5, z], b = a + 0.583;
    return [[-0.5, -0.38, 'Hem'], [-0.38, 0.38, 'Cloth'], [0.38, 0.5, 'Hem']].map(([from, to, material]) => ({ corners: [at(a, from as number), at(b, from as number), at(b, to as number), at(a, to as number)], material: material as string }));
  }),
  /** A pointed roof for a tower. */
  roof: [...belt(ring(8, 0.5, 0), ring(8, 0.27, 0.42), 'Cloth'), ...lid(ring(8, 0.27, 0.42), [0, 1.15, 0], 'Cloth'), ...belt(ring(8, 0.44, -0.04), ring(8, 0.5, 0), 'Wood')],
  standard: hung([[-0.38, 0.45], [0, 0.75], [0.38, 0.45]]),
  /** The same cloth after a hundred winters. */
  tatters: hung([[-0.38, 0.9], [-0.26, 0.45], [-0.14, 0.85], [0, 0.6], [0.1, 1.05], [0.24, 0.5], [0.38, 0.8]]),
  ...GRAND,
};

/** Both sides of every face, a little apart, for each side has its own light. */
function skins({ corners, solid }: Face, center: P): { position: P[]; normal: P } [] {
  const n = unit(cross(minus(corners[1], corners[0]), minus(corners[2], corners[0]))), out: P = dot(n, minus(corners[0], center)) < 0 ? [-n[0], -n[1], -n[2]] : n, flip = out !== n;
  if (solid) return [{ position: corners.slice(2).flatMap((_, i) => [corners[0], corners[i + 1], corners[i + 2]]), normal: n }];
  return [1, -1].map((side) => {
    const round = (side > 0) !== flip ? corners : [...corners].reverse(), moved = round.map(([x, y, z]): P => (side > 0 ? [x, y, z] : [x - out[0] * THICK, y - out[1] * THICK, z - out[2] * THICK]));
    return { position: moved.slice(2).flatMap((_, i) => [moved[0], moved[i + 1], moved[i + 2]]), normal: [out[0] * side, out[1] * side, out[2] * side] as P };
  });
}

function gltf(faces: Face[]): object {
  const all = faces.flatMap((f) => f.corners), center = [0, 1, 2].map((k) => all.reduce((sum, p) => sum + p[k], 0) / all.length) as P;
  const materials = [...new Set(faces.map((f) => f.material))], chunks: Buffer[] = [], accessors: object[] = [], bufferViews: object[] = [];
  let size = 0;
  const put = (list: P[], range: boolean): number => {
    const data = Buffer.from(Float32Array.from(list.flat(), (v) => +v.toFixed(4)).buffer), of = (pick: (...v: number[]) => number) => [0, 1, 2].map((k) => pick(...list.map((p) => Math.fround(+p[k].toFixed(4)))));
    bufferViews.push({ buffer: 0, byteOffset: size, byteLength: data.length });
    chunks.push(data);
    size += data.length;
    return accessors.push({ bufferView: bufferViews.length - 1, componentType: 5126, type: 'VEC3', count: list.length, ...(range ? { min: of(Math.min), max: of(Math.max) } : {}) }) - 1;
  };
  const primitives = materials.map((name, material) => {
    const sides = faces.filter((f) => f.material === name).flatMap((f) => skins(f, center));
    return { attributes: { POSITION: put(sides.flatMap((s) => s.position), true), NORMAL: put(sides.flatMap((s) => s.position.map(() => s.normal)), false) }, material };
  });
  return {
    asset: { version: '2.0', generator: 'made for this game' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'part', mesh: 0 }], meshes: [{ name: 'part', primitives }],
    materials: materials.map((name) => ({ name, pbrMetallicRoughness: { baseColorFactor: [...Array(3).fill(PALE.test(name) ? 0.6 : 0.214), 1] } })), accessors, bufferViews, buffers: [{ byteLength: size, uri: `data:application/octet-stream;base64,${Buffer.concat(chunks).toString('base64')}` }],
  };
}

const save = (name: string, faces: Face[]) => writeFileSync(join('tools', 'own', `${name}.gltf`), JSON.stringify(gltf(faces)));
const only = process.argv.slice(2).find((a) => a !== '--');
if (!only) for (const [name, faces] of Object.entries(PARTS)) save(name, faces);
for (const faction of readdirSync(join('tools', 'own', 'of')).map((f) => f.replace('.ts', '')).filter((f) => !only || f === only)) {
  const { PARTS: own } = (await import(`./of/${faction}.ts`)) as { PARTS: Record<string, Face[]> };
  for (const [name, faces] of Object.entries(own)) save(`${faction}-${name}`, faces);
}
