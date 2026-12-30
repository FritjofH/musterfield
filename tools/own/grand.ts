/** Our own parts for legends, for the buildings that do deeds, and for the greater forms of buildings. Lengths are in cells for buildings, and in the size of the model for what is worn. */
import { belt, bent, block, circle, crescent, type Face, gem, horn, lathe, lid, lump, type P, placed, plate, ring, starOf, thinning, tube } from './shapes';

/** Cloth that hangs behind somebody from the shoulders to the ground, and drags behind. */
function cape(length: number, wide: number): Face[] {
  const rows = [[0.26, -0.1, 0.4], [0.12, -0.36, 0.55], [-0.35, -0.52, 0.7], [-0.74, -0.78, 0.85], [-0.84, -length, 0.98], [-0.87, -length - 0.14, 1.02]], cells = 6;
  const at = (r: number, c: number): P => { const [y, z, w] = rows[r], s = (c / cells) * 2 - 1; return [s * w * wide, y - 0.05 * Math.abs(s) + (c % 2 ? 0.035 : 0), z + s * s * 0.3 * (r > 0 ? 1 : 0.4) + (c % 2 ? 0.05 : 0)]; };
  return rows.slice(1).flatMap((_, r) => Array.from({ length: cells }, (_, c): Face => ({ corners: [at(r, c), at(r, c + 1), at(r + 1, c + 1), at(r + 1, c)], material: r === rows.length - 2 ? 'Hem' : 'Cloth' })));
}

const pillar = (x: number, z: number, high: number, thick: number, y = 0): Face[] => [...block([x, y, z], [thick * 1.5, 0.08, thick * 1.5], 'Stone'), ...placed(lathe(6, [[thick * 0.55, 0], [thick * 0.45, high - 0.08]], 'Stone'), { at: [x, y + 0.08, z] }), ...block([x, y + high - 0.06, z], [thick * 1.5, 0.08, thick * 1.5], 'Gold')];
const steps = (count: number, radius: number, high: number, levels: number, material = 'Stone'): Face[] => Array.from({ length: levels }, (_, i) => { const r = radius * (1 - i * 0.14), y = (high * (i + 1)) / levels; return [...belt(ring(count, r, y - high / levels), ring(count, r * 0.98, y), material, true), ...lid(ring(count, r * 0.98, y), [0, y, 0], material, true)]; }).flat();
const disc = (count: number, radius: number, y: number, material: string): Face[] => lid(ring(count, radius, y), [0, y, 0], material, true);
/** A flame of three tongues around a bright core. */
const flame = (size: number): Face[] => [...circle(4, (i) => horn([[0.22, 0, 0], [0.34, 0.4, 0.05], [0.1 + (i % 2) * 0.12, 0.85 + (i % 2) * 0.2, 0]], 0.2, 0, 'Flame', 4, 5)), ...gem([0, -0.05, 0], [0, 1.35, 0], 0.27, 'Glow', 6, 0.35)].map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x * size, y * size, z * size]) }));
const sun = (rays: number, far: number, near: number, thick: number): Face[] => [...plate(starOf(rays, far, near), thick, 'Gold'), ...plate(starOf(10, near * 0.82, near * 0.8), thick * 1.6, 'Glow', thick * 0.8)];
/** A sword that stands on its point. */
const blade = (high: number): Face[] => [...plate([[0, -0.5], [0.1, -0.34], [0.1, 0.5], [-0.1, 0.5], [-0.1, -0.34]], 0.03, 'Steel', 0.04), ...placed(block([0, 0, 0], [0.3, 0.08, 0.09], 'Gold'), { at: [0, 0.5, 0] }), ...block([0, 0.58, 0], [0.07, 0.24, 0.07], 'Cloth'), ...lump([0, 0.88, 0], [0.08, 0.08, 0.08], 'Gold', 6)].map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x * high, (y + 0.5) * high, z * high]) }));
/** A spire of ice with six sides. */
const ice = (x: number, z: number, high: number, thick: number, lean: [number, number] = [0, 0], material = 'Ice'): Face[] => [...tube([[x, 0, z], [x + lean[0] * 0.62, high * 0.62, z + lean[1] * 0.62], [x + lean[0], high, z + lean[1]]], [thick * 0.8, thick, 0], 6, material)];
const snowball = (x: number, y: number, z: number, r: number, seed = 1): Face[] => lump([x, y, z], [r, r, r], 'Snow', 8, seed);
const root = (turn: number, far: number): Face[] => placed(horn([[0.15, 0.35, 0], [far * 0.55, 0.12, 0.06], [far, 0, -0.05]], 0.16, 0.03, 'Bark', 4, 5), { turn });

export const GRAND: Record<string, Face[]> = {
  cape: cape(1.15, 0.92),
  train: cape(1.42, 1.08),
  /** Rays around the head, leaning back so that one sees them from above. */
  halo: placed([...belt(ring(14, 0.62, 0.03), ring(14, 0.8, 0.03), 'Gold'), ...circle(14, (i) => [{ corners: [[-0.08, 0.03, 0.8], [0.08, 0.03, 0.8], [0, 0.03, i % 2 ? 0.98 : 1.18]], material: 'Gold' }])], { at: [0, 0.82, -0.3], tip: -0.6 }),
  dawncrown: [...belt(ring(12, 0.6, 0.62), ring(12, 0.66, 0.84), 'Gold'), ...circle(8, (i) => placed(plate([[0, i % 2 ? 0.34 : 0.62], [-0.12, 0], [0.12, 0]], 0.05, i % 2 ? 'Cloth' : 'Glow'), { at: [0, 0.82, 0.64], tip: 0.45 }))],
  /** Tall uneven spikes of a dead king. */
  palecrown: [...belt(ring(10, 0.5, 0.6), ring(10, 0.58, 0.8), 'Gold'), ...circle(9, (i) => horn([[0, 0.72, 0.54], [0, 1.0 + (i % 3) * 0.08, 0.72], [0, 1.4 + (i % 3) * 0.24, 0.74]], 0.12, 0, 'Glow', 3, 4))],
  horns: [-1, 1].flatMap((s) => [...horn([[s * 0.34, 0.6, 0], [s * 0.98, 0.85, -0.05], [s * 1.0, 1.55, 0.1]], 0.17, 0.01, 'Bone', 6, 6), ...horn([[s * 0.4, 0.42, 0.1], [s * 0.78, 0.3, 0.3], [s * 0.72, 0.36, 0.72]], 0.1, 0.01, 'Bone', 4, 5)]),
  /** Ice that has grown on the head and the shoulders of a giant, with a long beard of snow. */
  winter: [
    ...circle(9, (i) => gem([0, 0.55, 0.42], [0, 1.15 + (i % 2) * 0.35, 0.95], 0.13, i % 2 ? 'Glow' : 'Ice', 5), 0.17), ...lump([0, 0.62, -0.1], [0.72, 0.36, 0.7], 'Snow', 9, 3),
    ...[-0.36, -0.18, 0, 0.18, 0.36].flatMap((x) => horn([[x, 0.02, 0.62], [x * 1.15, -0.4, 0.86], [x * 0.7, -1.0 + Math.abs(x) * 1.1, 0.72]], 0.17, 0.01, 'Snow', 4, 5)),
  ],
  shards: [-1, 1].flatMap((s) => [...gem([s * 0.42, 0.2, -0.1], [s * 1.05, 1.1, -0.35], 0.2, 'Ice', 5), ...gem([s * 0.6, 0.2, -0.15], [s * 1.35, 0.6, -0.3], 0.17, 'Glow', 5), ...gem([s * 0.2, 0.2, -0.45], [s * 0.45, 1.0, -0.95], 0.18, 'Ice', 5)]),
  /** A bow that is a new moon. It lies in the hand like the other bows. */
  moonbow: [...placed(crescent(1.25, 0.12, 'Glow', 1.25, 16, 0.36), { roll: Math.PI / 2 }), ...tube([[-1.18, 0.39, 0], [1.18, 0.39, 0]], [0.018, 0.018], 3, 'Silver')].map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, z, -(y + 1.05)]) })),
  /** It stands so that one sees it from the side, for soldiers walk to the left and to the right. */
  moonhorns: placed(crescent(0.72, 0.16, 'Glow', 0.9), { at: [0, 1.5, -0.38], turn: -Math.PI / 2, roll: Math.PI / 5 }),

  sun: placed(sun(12, 1, 0.52, 0.12), { at: [0, 1, 0] }),
  dome: [...lathe(10, [[0.42, 0], [0.42, 0.12], [0.54, 0.28], [0.5, 0.52], [0.3, 0.75], [0.1, 0.92], [0, 1.2]], 'Gold'), ...lathe(10, [[0.5, -0.06], [0.5, 0.06], [0.42, 0.06]], 'Stone')],
  warhorn: (() => {
    const line = bent([[-0.98, 1.2, 0], [-0.3, 0.52, 0], [0.86, 1.35, 0]], 10), thick = [0.05, 0.075, 0.1, 0.125, 0.15, 0.18, 0.21, 0.25, 0.3, 0.37, 0.47], end = line[10], before = line[9], along: P = [end[0] - before[0], end[1] - before[1], 0];
    return [
      ...tube(line, thick, 9, 'Bone').slice(0, -9), ...tube([line[10], [end[0] - along[0] * 1.6, end[1] - along[1] * 1.6, 0]], [0.44, 0.12], 9, 'Dark').map((f) => ({ ...f, corners: [...f.corners].reverse() })),
      ...[[0, 1], [3, 4], [6, 7], [9, 10]].flatMap(([a, b], i) => tube([line[a], line[b]], [thick[a] + 0.035, thick[b] + 0.035], 9, i % 2 ? 'Cloth' : 'Gold').slice(0, 9)),
      ...[-0.5, 0.32].flatMap((x) => [-1, 1].flatMap((s) => tube([[x, 0.1, s * 0.52], [x, 1.02, -s * 0.16]], [0.065, 0.05], 5, 'Wood'))), ...tube([[-0.7, 0.42, 0.35], [0.55, 0.42, 0.35]], [0.045, 0.045], 5, 'Wood'), ...tube([[-0.7, 0.42, -0.35], [0.55, 0.42, -0.35]], [0.045, 0.045], 5, 'Wood'),
      ...steps(10, 0.95, 0.16, 2),
    ];
  })(),
  reliquary: [
    ...steps(8, 1, 0.36, 3), ...disc(8, 0.7, 0.375, 'Cloth'), ...lathe(8, [[0.3, 0.36], [0.12, 0.5], [0.12, 0.66], [0.42, 0.86], [0.5, 1.0], [0.4, 1.0], [0.2, 0.9]], 'Gold'), ...placed(flame(1), { at: [0, 1.0, 0] }),
    ...circle(4, () => [...pillar(0, 0.78, 0.95, 0.2, 0.12), ...lid(ring(4, 0.2, 1.05).map(([x, y, z]): P => [x, y, z + 0.78]), [0, 1.45, 0.78], 'Cloth', true), ...block([0, 1.0, 0.78], [0.28, 0.05, 0.28], 'Gold')], Math.PI / 4),
  ],
  pantheon: [
    ...block([0, 0, 0], [1.9, 0.1, 1.9], 'Stone'), ...block([0, 0.1, 0], [1.7, 0.1, 1.74], 'Stone'), ...block([0, 0.2, 0], [1.0, 0.8, 1.2], 'Stone'),
    ...[-0.72, 0.72].flatMap((x) => [-0.76, -0.25, 0.25, 0.76].flatMap((z) => pillar(x, z, 0.82, 0.17, 0.2))), ...[-0.25, 0.25].flatMap((x) => [-0.76, 0.76].flatMap((z) => pillar(x, z, 0.82, 0.17, 0.2))),
    ...block([0, 1.0, 0], [1.72, 0.12, 1.8], 'Gold'),
    ...[1, -1].flatMap((s): Face[] => [
      ...Array.from({ length: 5 }, (_, i): Face[] => { const at = (r: number, z: number): P => [s * r * 0.98, 1.76 - r * 0.66 + (z % 1 ? 0 : 0.03), (z * 0.4 - 1) * s * 0.98]; return [[0.02, 0.12], [0.12, 0.88], [0.88, 1]].map(([a, b]) => ({ corners: [at(a, i + 1), at(b, i + 1), at(b, i), at(a, i)], material: 'Cloth' })); }).flat(),
      { corners: s > 0 ? [[-0.9, 1.12, 0.86], [0.9, 1.12, 0.86], [0, 1.7, 0.86]] : [[0.9, 1.12, -0.86], [-0.9, 1.12, -0.86], [0, 1.7, -0.86]], material: 'Stone', solid: true },
      ...tube([[0.98 * s, 1.12, 0.98], [0, 1.78, 0.98]], [0.05, 0.05], 4, 'Gold'), ...tube([[0.98 * s, 1.12, -0.98], [0, 1.78, -0.98]], [0.05, 0.05], 4, 'Gold'), ...placed(plate(starOf(8, 0.22, 0.12), 0.05, 'Glow', 0.03), { at: [0, 1.34, 0.9 * s] }),
    ]), ...tube([[0, 1.78, -1], [0, 1.78, 1]], [0.06, 0.06], 4, 'Gold'),
  ],
  /** A crown as big as a house. */
  greatcrown: [...belt(ring(12, 0.5, 0), ring(12, 0.56, 0.24), 'Gold'), ...circle(6, (i) => [...plate([[-0.13, 0], [0.13, 0], [0, 0.4]], 0.05, 'Gold').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y + 0.22, z + 0.54 + y * 0.18]) })), ...lump([0, 0.66, 0.61], [0.07, 0.07, 0.07], 'Glow', 5, i), ...lump([0, 0.12, 0.55], [0.08, 0.08, 0.05], 'Cloth', 5, i)])],
  blade: blade(1.5),

  ribs: [-0.75, -0.25, 0.25, 0.75].flatMap((z, i) => [-1, 1].flatMap((s) => horn([[s * 0.72, 0, z], [s * 1.02, 0.85, z], [s * (0.2 + (i % 2) * 0.06), 1.62, z + 0.05]], 0.115, 0.02, 'Bone', 7, 5))),
  throne: [
    ...block([0, 0, 0], [1.9, 0.16, 1.7], 'Stone'), ...block([0, 0.16, -0.05], [1.6, 0.16, 1.4], 'Stone'), ...block([0, 0.32, -0.05], [1.2, 0.42, 0.95], 'Stone'), ...block([0, 0.74, 0], [0.8, 0.06, 0.88], 'Cloth'), ...block([0, 0.32, 0.36], [0.8, 0.44, 0.13], 'Cloth'),
    ...plate([[-0.62, 0], [0.62, 0], [0.66, 1.3], [0.4, 1.55], [0, 1.9], [-0.4, 1.55], [-0.66, 1.3]], 0.2, 'Stone').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y + 0.32, z - 0.55 - y * 0.08]) })),
    ...[1, -1].flatMap((s) => placed(plate([[-0.42, 0], [0.42, 0], [0.42, 1.1], [0, 1.45], [-0.42, 1.1]], 0.05, 'Cloth'), { at: [0, 0.6, -0.59 + s * 0.14], tip: -0.08 })),
    ...[-1, 1].flatMap((s) => [...block([s * 0.52, 0.32, 0], [0.2, 0.72, 0.95], 'Stone'), ...horn([[s * 0.52, 1.0, 0.4], [s * 0.6, 1.2, 0.62], [s * 0.56, 1.5, 0.66]], 0.12, 0.01, 'Bone', 4, 5), ...[0.95, 1.4, 1.8].flatMap((y, i) => horn([[s * 0.55, y, -0.6], [s * (0.98 - i * 0.1), y + 0.12, -0.62], [s * (1.0 - i * 0.16), y + 0.62, -0.68]], 0.13, 0.01, 'Bone', 5, 5))]),
    ...horn([[0, 2.1, -0.7], [0, 2.4, -0.7], [0, 2.75, -0.72]], 0.13, 0, 'Bone', 3, 5),
  ],
  mound: [...lump([0, 0.05, 0], [0.92, 0.62, 0.85], 'Bone', 11, 5), ...circle(11, (i) => horn([[0, 0.05, 0.62], [0, 0.4, 0.8], [0.12, 0.62 + (i % 3) * 0.1, 0.98]], 0.07, 0.015, 'Bone', 3, 4))].filter((f) => f.corners.some(([, y]) => y > 0)).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, Math.max(0, y), z]) })),
  /** Terraces for the skulls of an ossuary. */
  ossuary: [...block([0, 0, 0], [1.95, 0.14, 1.95], 'Stone'), ...block([0, 0.14, 0], [1.3, 0.46, 1.3], 'Dark'), ...block([0, 0.6, 0], [1.4, 0.05, 1.4], 'Cloth'), ...block([0, 0.65, 0], [0.7, 0.43, 0.7], 'Dark'), ...block([0, 1.08, 0], [0.84, 0.05, 0.84], 'Cloth')],
  pit: [
    ...belt(ring(12, 0.98, 0), ring(12, 0.86, 0.34), 'Stone', true), ...belt(ring(12, 0.86, 0.34), ring(12, 0.7, 0.36), 'Stone', true), ...belt(ring(12, 0.7, 0.36), ring(12, 0.52, 0.16), 'Cloth', true), ...belt(ring(12, 0.52, 0.16), ring(12, 0.36, 0.06), 'Dark', true), ...disc(12, 0.36, 0.06, 'Dark'), ...disc(9, 0.17, 0.075, 'Glow'),
    ...circle(9, (i) => horn([[0, 0.25, 0.78], [0, 0.72 + (i % 2) * 0.12, 0.86], [0, 1.02 + (i % 2) * 0.22, 0.45 + (i % 2) * 0.05]], 0.13, 0.005, 'Bone', 5, 5)),
    ...circle(5, (i) => lump([0, 0.08, 0.92], [0.17, 0.16 + (i % 2) * 0.06, 0.14], 'Stone', 6, i), 0.3),
  ],
  wither: [
    ...lathe(6, [[0.62, 0], [0.4, 0.3], [0.3, 0.9], [0.33, 1.05], [0.22, 1.5], [0.24, 1.65], [0.13, 2.1], [0.2, 2.3]], 'Stone', 0.32),
    ...[0, Math.PI].flatMap((from) => tube(Array.from({ length: 15 }, (_, i): P => { const t = i / 14, r = 0.58 - 0.4 * t ** 0.7, a = from + t * 9; return [Math.sin(a) * r, 0.18 + t * 1.95, Math.cos(a) * r]; }), thinning(14, 0.13, 0.08), 4, 'Cloth')),
    ...circle(4, () => horn([[0, 2.2, 0.14], [0, 2.5, 0.52], [0, 3.12, 0.22]], 0.1, 0.005, 'Dark', 5, 5)), ...gem([0, 2.22, 0], [0, 2.95, 0], 0.26, 'Glow', 6, 0.5),
    ...circle(6, (i) => horn([[0, 0.1, 0.42], [0, 0.32, 0.72], [0, 0.6 + (i % 2) * 0.4, 0.94]], 0.15, 0.005, 'Dark', 5, 5)), ...circle(6, () => gem([0, 0, 0.6], [0, 0.42, 0.7], 0.1, 'Glow', 5), 0.5),
  ],

  tusks: [-1, 1].flatMap((s) => horn([[s * 0.8, 0, 0], [s * 1.02, 0.85, 0.32], [s * 0.18, 1.62, 0.5]], 0.23, 0.02, 'Bone', 8, 7)),
  glacier: [...ice(0, -0.1, 2.5, 0.34), ...ice(-0.42, -0.3, 1.8, 0.26, [-0.16, -0.1], 'Glow'), ...ice(0.45, -0.28, 1.95, 0.27, [0.16, -0.1]), ...ice(-0.72, 0.1, 1.2, 0.22, [-0.2, 0.05]), ...ice(0.74, 0.12, 1.25, 0.22, [0.2, 0.05], 'Glow'), ...ice(0.12, -0.7, 1.4, 0.26, [0.05, -0.2]), ...ice(-0.28, 0.42, 0.95, 0.2, [-0.06, 0.14]), ...ice(0.34, 0.4, 0.8, 0.18, [0.08, 0.14], 'Glow')],
  iceblock: [...lump([0, 0, 0], [0.5, 0.42, 0.48], 'Ice', 7, 2), ...gem([0, 0, 0], [0.35, 0.75, 0.1], 0.2, 'Glow', 5), ...gem([0, 0, 0], [-0.4, 0.62, 0.22], 0.18, 'Ice', 5), ...gem([0, 0, 0], [-0.02, 0.62, -0.5], 0.18, 'Glow', 5)],
  plinth: [...steps(8, 1, 0.3, 2, 'Snow')],
  snowfont: [
    ...belt(ring(10, 1, 0), ring(10, 0.98, 0.36), 'Snow', true), ...belt(ring(10, 0.98, 0.36), ring(10, 0.8, 0.38), 'Cloth', true), ...belt(ring(10, 0.8, 0.38), ring(10, 0.78, 0.2), 'Snow', true), ...disc(10, 0.8, 0.24, 'Glow'),
    ...lathe(8, [[0.26, 0.2], [0.14, 0.45], [0.14, 0.85], [0.5, 1.05], [0.52, 1.14], [0.12, 1.12]], 'Snow'), ...disc(8, 0.46, 1.13, 'Ice'), ...gem([0, 1.05, 0], [0, 2.0, 0], 0.17, 'Ice', 6, 0.4),
    ...circle(8, (i) => horn([[0, 1.15, 0.12], [0, 1.62, 0.42], [0, 0.3, 0.72 - (i % 2) * 0.1]], 0.09, 0.05, i % 2 ? 'Glow' : 'Ice', 7, 4)),
  ],
  slinger: [
    ...steps(8, 0.98, 0.14, 1, 'Snow'),
    ...placed([
      ...tube([[0, 0.1, 0], [0, 0.8, 0]], [0.17, 0.15], 6, 'Wood'),
      ...[-1, 1].flatMap((s) => [...horn([[0, 0.66, 0], [s * 0.5, 1.05, 0], [s * 0.6, 1.9, 0]], 0.15, 0.11, 'Wood', 5, 6), ...tube([[s * 0.59, 1.62, 0], [s * 0.6, 1.95, 0]], [0.17, 0.16], 6, 'Cloth'), ...tube([[s * 0.58, 1.76, 0], [s * 0.2, 1.36, 0.36]], [0.06, 0.06], 4, 'Cloth')]),
      ...snowball(0, 1.32, 0.42, 0.34, 2),
    ], { at: [-0.22, 0, -0.32], turn: -0.75 }), ...snowball(0.4, 0.4, 0.42, 0.28), ...snowball(0.72, 0.38, -0.05, 0.26, 4), ...snowball(-0.12, 0.36, 0.62, 0.24, 6), ...snowball(0.34, 0.8, 0.22, 0.25, 7), ...snowball(0.35, 0.36, -0.12, 0.25, 9),
  ],
  winterheart: [
    ...steps(6, 1, 0.24, 2, 'Snow'), ...circle(6, (i) => gem([0, 0.1, 0.62], [0, 1.0 + (i % 2) * 0.35, 0.95], 0.17, i % 2 ? 'Glow' : 'Ice', 5)), ...belt(ring(6, 0.58, 0.255), ring(6, 0.3, 0.27), 'Cloth', true), ...disc(6, 0.3, 0.27, 'Cloth'),
    ...placed([...circle(1, () => []), ...Array.from({ length: 6 }, (_, i) => placed([...block([0, 0.3, 0], [0.13, 0.75, 0.1], 'Ice'), ...plate([[0, 0.2], [-0.13, 0], [0.13, 0]], 0.1, 'Ice').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y + 1.05, z]) })), ...[-1, 1].flatMap((s) => [...placed(block([0, 0, 0], [0.1, 0.34, 0.1], 'Ice'), { at: [0, 0.62, 0], roll: s * 0.95 }), ...placed(block([0, 0, 0], [0.09, 0.22, 0.1], 'Ice'), { at: [0, 0.85, 0], roll: s * 0.95 })])], { roll: (i * Math.PI) / 3 })).flat(), ...gem([0, -0.5, 0], [0, 0.5, 0], 0.36, 'Glow', 6, 0.5)], { at: [0, 1.62, 0] }),
  ],

  moon: placed(crescent(1, 0.2, 'Glow'), { at: [0, 1, 0], roll: Math.PI / 5 }),
  /** A round terrace with posts that carry small moons. */
  moonyard: [
    ...steps(12, 1, 0.2, 2, 'Moss'), ...belt(ring(12, 0.84, 0.215), ring(12, 0.7, 0.215), 'Silver', true), ...belt(ring(12, 0.7, 0.21), ring(12, 0.4, 0.22), 'Cloth', true),
    ...circle(4, () => [...horn([[0, 0.12, 0.8], [0.02, 0.5, 0.86], [0, 1.0, 0.8]], 0.09, 0.06, 'Bark', 3, 5), ...lathe(6, [[0.24, 0], [0, 0.34]], 'Cloth').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y + 0.92, z + 0.8]) }))], Math.PI / 4), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, z]) => placed(crescent(0.17, 0.07, 'Glow'), { at: [x * 0.566, 1.42, z * 0.566], roll: Math.PI / 5 })),
  ],
  mothertree: [
    ...tube([[0, 0, 0], [0.03, 0.35, 0], [-0.04, 0.8, 0.02], [0.02, 1.3, 0]], [0.36, 0.25, 0.2, 0.24], 8, 'Bark'), ...[0.2, 1.25, 2.3, 3.4, 4.4, 5.4].flatMap((t, i) => root(t, 0.82 + (i % 2) * 0.13)),
    ...[0.5, 1.8, 3.1, 4.3, 5.5].flatMap((t) => placed(horn([[0.08, 0.95, 0], [0.35, 1.15, 0], [0.55, 1.6, 0]], 0.1, 0.05, 'Bark', 3, 5), { turn: t })),
    ...circle(5, (i) => lump([0, 1.62 + (i % 2) * 0.14, 0.58], [0.4, 0.3, 0.38], i % 2 ? 'Leaf' : 'Fern', 8, i)), ...lump([0, 2.05, 0], [0.62, 0.46, 0.6], 'Fern', 9, 8), ...lump([0.05, 2.45, -0.02], [0.34, 0.26, 0.34], 'Leaf', 8, 3),
    ...circle(10, (i) => lump([0, i % 2 ? 2.08 : 1.66, i % 2 ? 0.58 : 0.92], [0.18, 0.17, 0.18], 'Cloth', 6, i), 0.15), ...circle(4, (i) => lump([0, 2.42, 0.3], [0.16, 0.15, 0.16], 'Cloth', 6, i)),
    ...lump([0, 0.72, 0.2], [0.1, 0.16, 0.08], 'Glow', 6),
  ],
  barkring: [
    ...steps(9, 0.96, 0.1, 1, 'Moss'), ...disc(9, 0.52, 0.115, 'Cloth'),
    ...circle(7, (i) => { const high = 1.15 + (i % 3) * 0.22, rows: [number, number, number][] = [[0, 0.8, 0.3], [0.5, 0.92, 0.33], [0.95 * high, 0.84, 0.27], [1.25 * high, 0.6, 0.05]], at = (r: number, s: number): P => [s * rows[r][2], rows[r][0], rows[r][1] - s * s * 0.13]; return [...rows.slice(1).flatMap((_, r) => [-1, 0].map((s): Face => ({ corners: [at(r, s), at(r, s + 1), at(r + 1, s + 1), at(r + 1, s)], material: r === 0 && i % 2 ? 'Moss' : 'Bark' }))), ...tube([[-0.3, 0.52, 0.8], [0, 0.55, 0.97], [0.3, 0.52, 0.8]], [0.06, 0.06, 0.06], 4, 'Cloth')]; }),
    ...gem([0, 0.15, 0], [0, 1.0, 0], 0.22, 'Glow', 6, 0.55),
  ],
  starring: [
    ...steps(10, 1, 0.16, 2, 'Moss'), ...placed(plate(starOf(5, 0.72, 0.32), 0.04, 'Cloth'), { at: [0, 0.18, 0], tip: Math.PI / 2 }),
    ...circle(5, () => [...horn([[0, 0.1, 0.82], [0.05, 0.6, 0.96], [0, 1.1, 0.78]], 0.13, 0.08, 'Bark', 4, 5), ...placed(plate(starOf(5, 0.2, 0.09), 0.06, 'Glow', 0.05), { at: [0, 1.42, 0.8], tip: -0.5 })]), ...tube(Array.from({ length: 21 }, (_, i): P => [Math.sin((i / 20) * Math.PI * 2) * 0.8, 1.12 + 0.05 * Math.sin(i * 1.9), Math.cos((i / 20) * Math.PI * 2) * 0.8]), Array(21).fill(0.09), 5, 'Bark'),
    ...tube(Array.from({ length: 41 }, (_, i): P => { const a = (i / 40) * Math.PI * 2, r = 0.8 + 0.12 * Math.cos(i * 1.2); return [Math.sin(a) * r, 1.12 + 0.12 * Math.sin(i * 1.2), Math.cos(a) * r]; }), Array(41).fill(0.045), 4, 'Cloth'),
    ...placed([...plate(starOf(5, 0.68, 0.29), 0.1, 'Glow', 0.17)], { at: [0, 1.75, 0], tip: -0.25 }),
  ],
};
