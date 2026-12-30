/** Bears, mammoths and porcupines that nobody gives away, and their dens. What an animal wears is drawn where it sits on the whole animal, in the size of its model. */
import { around, belt, bent, circle, type Face, horn, lathe, lid, lump, type P, placed, plate, ring, thinning, tube } from '../shapes';

const BOTH = [-1, 1], FULL = Math.PI * 2;
const range = (count: number) => Array.from({ length: count }, (_, i) => i);
/** The same every time, so that the pack does not change when nothing did. */
const chance = (i: number, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const mirrored = (faces: (side: number) => Face[]): Face[] => BOTH.flatMap(faces);

/** A trunk of rings from back to front: where along it, how high its middle is, half its width and half its height. `paint` gives the colour by ring and by side; side 0 and the last one are the spine. */
function trunk(rows: [z: number, y: number, w: number, h: number][], sides: number, paint: (row: number, side: number) => string): Face[] {
  const rings = rows.map(([z, y, w, h], r) => around(sides, (a, i): P => { const rough = 0.96 + 0.08 * chance(i, r); return [-Math.sin(a) * w * rough, y + Math.cos(a) * h * rough, z]; }));
  const last = rows.length - 1, end = (r: number): P => [0, rows[r][1], rows[r][0]];
  return [
    ...rings.slice(1).flatMap((high, r) => belt(rings[r], high, '', true).map((f, i) => ({ ...f, material: paint(r, i) }))),
    ...lid([...rings[0]].reverse(), end(0), paint(0, sides >> 1), true), ...lid(rings[last], end(last), paint(last - 1, sides >> 1), true),
  ];
}
/** How many sides away from the spine. */
const off = (side: number, sides: number) => Math.min(side, sides - 1 - side);
/** A hair, a quill or a straw: a point without a bottom. */
const spike = (from: P, to: P, thick: number, material: string, sides = 3): Face[] => tube([from, to], [thick, 0], sides, material).slice(0, sides);
/** Hair that hangs or stands around a line, one spike beside the other. */
const fringe = (count: number, at: (t: number, i: number) => [from: P, to: P], thick: number, materials: string[]): Face[] => range(count).flatMap((i) => spike(...at(count === 1 ? 0 : i / (count - 1), i), thick, materials[i % materials.length]));
/** A lock of hair that bends outwards, away from the middle of the animal, before it hangs. */
const lock = (from: P, to: P, thick: number, material: string): Face[] => {
  const out = Math.hypot(from[0], 0.001), mid: P = [(from[0] + to[0]) / 2 + (from[0] / out) * thick * 0.35, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
  return tube([from, mid, to], [thick * 0.8, thick * 0.72, 0], 4, material).slice(0, 8);
};
const locks = (count: number, at: (t: number, i: number) => [from: P, to: P], thick: number, materials: string[], seed = 0): Face[] => range(count).flatMap((i) => lock(...at((i + 0.6 * (chance(i, seed) - 0.5)) / (count - 1), i), thick * (0.75 + 0.5 * chance(i, seed + 1)), materials[Math.floor(chance(i, seed + 2) * materials.length)]));
const paw = (z: number, wide: number, claw = 'Claw'): Face[] => [...lump([0, wide * 0.5, z], [wide, wide * 0.55, wide * 1.2], 'Coat', 7), ...[-0.55, 0, 0.55].flatMap((x) => spike([x * wide, wide * 0.4, z + wide], [x * wide * 1.1, 0.02, z + wide * 1.65], wide * 0.2, claw))];

/** Five petals around a yellow heart, open to the sky. */
const blossom = (size: number, petal = 'Cloth', heart = 'Heart'): Face[] => [
  ...circle(5, () => [{ corners: [[0, 0.05, 0.05], [0.34, 0.2, 0.55], [0, 0.26, 1], [-0.34, 0.2, 0.55]], material: petal }]), ...lid(ring(5, 0.27, 0.12), [0, 0.42, 0], heart, true),
].map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x * size, y * size, z * size]) }));
const flower = (at: P, size: number, tip = 0, turn = 0, petal?: string): Face[] => placed(blossom(size, petal), { at, tip, turn });
/** A braid of moss and straw with flowers in the team's colour, lying flat around its middle. */
const wreath = (radius: number, thick: number, count: number, size: number): Face[] => [
  ...tube(range(17).map((i): P => [Math.sin((i / 16) * FULL) * radius, thick * 0.3 * Math.sin(i * 2.4), Math.cos((i / 16) * FULL) * radius]), Array(17).fill(thick), 5, 'Moss').slice(0, -10),
  ...circle(count * 2, (i) => spike([0, 0, radius], [0.3 * (i % 2 ? 1 : -1) * radius, thick * 0.6, radius + thick * 2.4], thick * 0.6, i % 3 ? 'Straw' : 'Moss')),
  ...circle(count, (i) => flower([0, thick * 0.7, radius], size * (0.85 + 0.3 * chance(i)), 0.35)),
];

const bear = (paint: (row: number, side: number) => string): Face[] => [
  ...trunk([[-1.85, 1.6, 0.3, 0.32], [-1.68, 1.64, 0.76, 0.84], [-1.3, 1.7, 1.04, 1.14], [-0.8, 1.68, 1.06, 1.08], [-0.35, 1.6, 0.94, 0.9], [0.05, 1.62, 0.93, 0.92], [0.45, 1.76, 1.06, 1.08], [0.85, 1.9, 1.14, 1.18], [1.25, 1.95, 0.98, 1.08], [1.65, 2.1, 0.64, 0.72]], 12, paint),
  ...mirrored((s) => [
    ...locks(9, (t, i) => [[s * (0.94 + 0.1 * Math.abs(t * 2 - 1)), 1.45, -1.45 + t * 2.7], [s * (1.02 + 0.1 * chance(i)), 0.72 + 0.14 * chance(i, 2), -1.7 + t * 2.7]], 0.2, ['Coat', 'Under', 'Coat'], s + 2),
    ...locks(4, (t) => [[s * (0.25 + 0.65 * t), 2.95 - 0.85 * t * t, 0.95], [s * (0.3 + 0.85 * t), 3.02 - 1.05 * t * t, 0.32]], 0.22, ['Coat'], s + 5), ...locks(3, (t) => [[s * (0.2 + 0.6 * t), 2.2 - 0.6 * t, -1.6], [s * (0.22 + 0.72 * t), 1.75 - 0.8 * t, -2.0]], 0.22, ['Coat', 'Under'], s + 7),
  ]),
];
const striped = bear((row, side) => ([2, 4, 6].includes(row) && off(side, 12) < 3 ? 'Cloth' : off(side, 12) > 3 ? 'Under' : 'Coat'));
/** Snow lies on an old back, thinner towards the sides. */
const frosted = bear((row, side) => (row < 8 && off(side, 12) < 3 ? 'Pale' : off(side, 12) > 3 ? 'Under' : 'Coat'));
const bearhead = (ruff: Face[] = []): Face[] => [
  ...trunk([[1.35, 2.42, 0.5, 0.5], [1.65, 2.5, 0.72, 0.62], [2.05, 2.5, 0.74, 0.62], [2.35, 2.42, 0.6, 0.5]], 10, (_, side) => (off(side, 10) > 3 ? 'Under' : 'Coat')),
  ...trunk([[2.3, 2.34, 0.42, 0.38], [2.6, 2.28, 0.34, 0.31], [2.95, 2.24, 0.27, 0.23]], 8, () => 'Muzzle'), ...lump([0, 2.42, 2.97], [0.17, 0.12, 0.12], 'Dark', 6),
  ...mirrored((s) => [...lump([s * 0.56, 3.05, 1.75], [0.27, 0.27, 0.13], 'Coat', 8), ...lump([s * 0.56, 3.05, 1.84], [0.16, 0.16, 0.09], 'Muzzle', 6), ...lump([s * 0.3, 2.7, 2.4], [0.09, 0.1, 0.07], 'Dark', 5)]), ...ruff,
];
/** Long fur in the team's colour that stands around the neck. */
const ruff: Face[] = [0, 1].flatMap((row) => range(15).flatMap((i) => { const a = ((i + row / 2) / 15) * FULL, r = 0.72 + row * 0.08, long = 1.36 + 0.2 * chance(i, row) - row * 0.06; return spike([Math.sin(a) * r, 2.25 + Math.cos(a) * r, 1.45 - row * 0.2], [Math.sin(a) * long, 2.12 + Math.cos(a) * long, 0.95 - row * 0.5], 0.27, row || i % 3 ? 'Cloth' : 'Pale', 4); }));

const mammoth: Face[] = [
  ...trunk([[-2, 1.95, 0.35, 0.5], [-1.75, 2.02, 0.85, 0.88], [-1.25, 2.1, 1.12, 1.04], [-0.7, 2.13, 1.2, 1.06], [-0.1, 2.18, 1.2, 1.1], [0.4, 2.3, 1.24, 1.24], [0.85, 2.4, 1.22, 1.32], [1.3, 2.5, 1.02, 1.22], [1.7, 2.7, 0.7, 0.9]], 12, (row, side) => (row > 0 && row < 5 && off(side, 12) < 4 ? (row === 1 || off(side, 12) === 3 ? 'Weave' : 'Cloth') : 'Coat')),
  ...mirrored((s) => [
    ...locks(13, (t, i) => [[s * 1.12, 1.75 + t * 0.2, -1.6 + t * 2.95], [s * (1.14 + 0.14 * chance(i)), 0.45 + 0.35 * chance(i, 2), -1.72 + t * 2.95]], 0.25, ['Coat', 'Shag'], s + 2), ...locks(5, (t, i) => [[s * 1.12, 2.5 + 0.2 * t, 0.55 + t * 0.75], [s * (1.2 + 0.1 * chance(i, 4)), 1.45 + 0.2 * chance(i, 5), 0.45 + t * 0.85]], 0.24, ['Shag', 'Coat'], s + 9),
    ...fringe(9, (t, i) => [[s * 1.16, 2.35, -1.6 + t * 1.9], [s * 1.3, 1.62 + 0.12 * chance(i), -1.65 + t * 1.9]], 0.14, ['Cloth', 'Weave']),
    ...locks(5, (t) => [[s * (1.1 - t * 0.85), 2.95 + t * 0.62, 0.95], [s * (1.3 - t * 1.0), 2.75 + t * 0.85, 0.2]], 0.26, ['Shag', 'Coat'], s + 5),
  ]),
  ...locks(6, (t) => [[-0.7 + t * 1.4, 1.8, -1.72], [-0.75 + t * 1.5, 0.6, -1.95]], 0.26, ['Shag', 'Coat']), ...tube([[0, 2.5, -1.95], [0, 1.9, -2.3], [0, 1.3, -2.25]], [0.1, 0.07, 0.12], 4, 'Shag'),
];
const mammothhead: Face[] = [
  ...lump([0, 3.3, 2.05], [0.82, 0.9, 0.78], 'Coat', 10, 2), ...lump([0, 3.95, 1.95], [0.5, 0.42, 0.5], 'Shag', 8, 3), ...locks(7, (t) => [[-0.4 + t * 0.8, 4.12, 2.15], [-0.52 + t * 1.04, 3.55, 2.78]], 0.17, ['Shag', 'Coat'], 3),
  ...tube(bent([[0, 3.2, 2.5], [0, 1.9, 3.35], [0, 0.85, 3.75]], 8), thinning(8, 0.42, 0.15), 7, 'Hide').map((f, i) => (Math.floor(i / 7) % 2 ? { ...f, material: 'Coat' } : f)),
  ...mirrored((s) => [
    ...tube(bent([[s * 0.42, 2.75, 2.5], [s * 1.12, 1.75, 3.5], [s * 0.55, 2.35, 4.75]], 9), [0.23, 0.23, 0.22, 0.21, 0.2, 0.18, 0.15, 0.11, 0.07, 0.01], 7, 'Tusk'), ...tube([[s * 0.4, 2.8, 2.42], [s * 0.6, 2.45, 2.82]], [0.3, 0.27], 7, 'Shag'),
    ...placed(plate([[0, 0.5], [0.3 * s, 0.62], [0.68 * s, 0.35], [0.7 * s, -0.25], [0.4 * s, -0.7], [0.08 * s, -0.4]], 0.1, 'Hide', 0.05), { at: [s * 0.7, 3.3, 1.75], turn: s * 0.45 }), ...lump([s * 0.55, 3.3, 2.68], [0.1, 0.11, 0.09], 'Dark', 5),
  ]),
];

/** Dark at the root, pale in the middle, and dipped in the team's colour. */
function quill(from: P, to: P, thick: number): Face[] {
  const at = (t: number): P => [0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * t) as P, cuts = [0, 0.3, 0.58, 1], wide = [thick * 0.7, thick, thick * 0.92, 0];
  return ['Dark', 'Pale', 'Cloth'].flatMap((material, i) => tube([at(cuts[i]), at(cuts[i + 1])], [wide[i], wide[i + 1]], 3, material).slice(0, 3));
}
const quills: Face[] = [
  ...trunk([[-2.35, 1.2, 0.35, 0.4], [-2, 1.3, 0.8, 0.85], [-1.2, 1.35, 1, 1.05], [-0.3, 1.35, 0.95, 1], [0.5, 1.35, 0.72, 0.8], [0.95, 1.4, 0.5, 0.55]], 10, () => 'Coat'),
  ...range(6).flatMap((row) => range(11).flatMap((i) => {
    const t = row / 5, a = ((i + (row % 2) / 2) / 10.5 - 0.5) * 3.5, z = 0.75 - t * 2.7, w = 0.62 + 0.36 * Math.sin(Math.min(1, t * 1.3) * 1.6), long = 1.15 + t * 0.3 + 0.3 * chance(i, row), up = 0.72 - t * 0.12, back = 0.7 + t * 0.08;
    const from: P = [Math.sin(a) * w, 1.35 + Math.cos(a) * w, z];
    return quill(from, [from[0] + Math.sin(a) * long * up, from[1] + Math.cos(a) * long * up * 0.95 + 0.1, z - long * back], 0.105);
  })),
  ...range(9).flatMap((i) => quill([(i - 4) * 0.12, 1.1 + (i % 2) * 0.2, -2.1], [(i - 4) * 0.34, 0.6 + (i % 2) * 0.55, -2.95 + Math.abs(i - 4) * 0.08], 0.09)),
];
const quillhead: Face[] = [
  ...trunk([[0.6, 1.4, 0.5, 0.5], [1, 1.42, 0.58, 0.56], [1.45, 1.36, 0.5, 0.5], [1.85, 1.24, 0.36, 0.36], [2.1, 1.2, 0.24, 0.24]], 9, (row) => (row > 1 ? 'Muzzle' : 'Coat')), ...lump([0, 1.32, 2.1], [0.17, 0.13, 0.1], 'Dark', 6), ...mirrored((s) => [...lump([s * 0.46, 1.72, 1.05], [0.15, 0.18, 0.08], 'Muzzle', 6), ...lump([s * 0.34, 1.54, 1.62], [0.09, 0.1, 0.09], 'Dark', 5), ...spike([s * 0.09, 1.05, 2.05], [s * 0.08, 0.75, 2.1], 0.08, 'Pale')]),
  ...range(7).flatMap((i) => { const x = (i - 3) * 0.13; return quill([x, 1.85 - Math.abs(x) * 0.4, 1.1], [x * 2.6, 2.7 - Math.abs(x) * 0.8, 0.3], 0.08); }),
];

const CREAM = 'Pale';
const badgerhead: Face[] = [
  ...trunk([[-0.5, 2.32, 0.3, 0.32], [-0.3, 2.38, 0.52, 0.5], [0.05, 2.4, 0.58, 0.54], [0.4, 2.36, 0.48, 0.46], [0.7, 2.24, 0.28, 0.29], [1.05, 2.16, 0.17, 0.18]], 12, (row, side) => (row < 1 ? 'Coat' : [1, 2].includes(off(side, 12)) ? 'Dark' : off(side, 12) > 4 ? 'Dark' : CREAM)), ...lump([0, 2.24, 1.06], [0.13, 0.1, 0.09], 'Dark', 6),
  ...mirrored((s) => [...lump([s * 0.48, 2.78, -0.05], [0.16, 0.18, 0.1], 'Dark', 6), ...lump([s * 0.48, 2.84, -0.02], [0.1, 0.13, 0.1], CREAM, 6), ...lump([s * 0.31, 2.5, 0.6], [0.06, 0.07, 0.05], 'Heart', 5)]),
];
/** A leaf that hangs down and away from the middle. */
const leaf = (radius: number, y: number, long: number, wide: number, flat: number, material: string): Face => ({ corners: [[0, y, radius], [wide, y - long * 0.45, radius + long * flat * 0.6], [0, y - long, radius + long * flat], [-wide, y - long * 0.45, radius + long * flat * 0.6]], material });
const leafcape: Face[] = [
  ...circle(9, (i) => [leaf(0.42, 1.55, 0.72, 0.27, 0.55, i % 3 ? 'Cloth' : 'Moss')]), ...circle(9, (i) => [leaf(0.22, 1.86, 0.62, 0.25, 0.85, i % 3 === 1 ? 'Moss' : 'Cloth')], 0.35), ...belt(ring(9, 0.3, 1.82), ring(9, 0.2, 1.98), 'Straw'),
];
const herbs: Face[] = [...lump([0.52, 0.95, -0.12], [0.22, 0.26, 0.2], 'Straw', 7), ...tube([[0.4, 1.12, 0.1], [0, 1.72, 0.32], [-0.36, 1.86, 0]], [0.04, 0.04, 0.04], 4, 'Bark'), ...range(5).flatMap((i) => spike([0.5, 1.12, -0.12], [0.36 + i * 0.12, 1.55, -0.3 + (i % 2) * 0.2], 0.07, 'Moss')), ...flower([0.66, 1.3, -0.1], 0.13)];
const stick: Face[] = [...tube([[0, -0.85, 0], [0.04, 0, 0.02], [-0.03, 0.7, 0], [0.12, 1.15, 0.02]], [0.05, 0.065, 0.06, 0.05], 5, 'Bark'), ...horn([[-0.02, 0.75, 0], [-0.22, 1.0, 0], [-0.1, 1.35, 0]], 0.045, 0.01, 'Bark', 3, 4), ...horn([[0.1, 1.05, 0], [0.25, 1.25, 0], [0.12, 1.5, 0]], 0.045, 0.01, 'Bark', 3, 4), ...lump([0.03, 1.32, 0], [0.13, 0.15, 0.13], 'Glow', 6)];

/** The back of an old ape: wide shoulders, and long hair in the team's colour. */
const apeback: Face[] = [
  ...lump([0, 1.5, -0.32], [0.86, 0.5, 0.5], 'Coat', 10, 2), ...mirrored((s) => lump([s * 0.62, 1.6, -0.12], [0.36, 0.34, 0.36], 'Coat', 8, 4)),
  ...[0, 1, 2].flatMap((row) => fringe(7 - row, (t, i) => { const x = (t - 0.5) * (1.45 - row * 0.2), y = 1.98 - row * 0.32 - x * x * 0.35; return [[x, y, -0.42 - row * 0.12], [x * 1.12, y - 0.55 - 0.1 * chance(i, row), -0.98 + row * 0.04 + x * x * 0.3]]; }, 0.2, row === 2 ? ['Coat', 'Cloth'] : ['Cloth', 'Cloth', 'Pale'])),
  ...fringe(7, (t) => { const x = (t - 0.5) * 1.3; return [[x, 1.92 - x * x * 0.3, -0.25], [x * 1.2, 2.06 - x * x * 0.4, -0.85]]; }, 0.2, ['Cloth']),
];
const apehead: Face[] = [
  ...trunk([[-0.62, 2.25, 0.2, 0.24], [-0.45, 2.3, 0.46, 0.5], [-0.1, 2.36, 0.6, 0.62], [0.25, 2.36, 0.62, 0.6], [0.55, 2.3, 0.54, 0.5], [0.72, 2.25, 0.42, 0.4]], 10, () => 'Coat'), ...lump([0, 2.88, -0.12], [0.24, 0.22, 0.4], 'Coat', 7), ...lump([0, 2.52, 0.66], [0.5, 0.13, 0.17], 'Coat', 9, 2),
  ...lump([0, 2.3, 0.68], [0.42, 0.34, 0.16], 'Muzzle', 9, 3), ...lump([0, 2.06, 0.74], [0.4, 0.24, 0.27], 'Muzzle', 9, 4), ...mirrored((s) => [...lump([s * 0.19, 2.38, 0.83], [0.08, 0.075, 0.05], 'Dark', 6), ...lump([s * 0.09, 2.18, 0.97], [0.055, 0.045, 0.04], 'Dark', 5), ...lump([s * 0.64, 2.36, 0.12], [0.09, 0.18, 0.15], 'Muzzle', 6), ...locks(4, (t) => [[s * 0.52, 2.55 - t * 0.5, 0.42], [s * 0.75, 2.2 - t * 0.45, 0.2 - t * 0.1]], 0.14, ['Coat'], s + 3)]),
];
const boulder: Face[] = [...lump([0, 0, 0], [0.62, 0.56, 0.6], 'Stone', 7, 3), ...lump([0.05, 0.3, -0.05], [0.45, 0.31, 0.44], 'Moss', 7, 5)];

const twig = (points: [P, P, P], thick: number): Face[] => horn(points, thick, thick * 0.25, 'Bark', 4, 4);
/** Antlers that are a bush: twigs, moss and flowers. */
const twigs: Face[] = [
  ...mirrored((s) => [
    ...twig([[s * 0.16, 2.35, 1.95], [s * 0.85, 2.9, 1.65], [s * 1.0, 3.95, 1.8]], 0.12), ...twig([[s * 0.5, 2.62, 1.8], [s * 1.2, 2.85, 1.5], [s * 1.6, 3.3, 1.35]], 0.09), ...twig([[s * 0.8, 3, 1.7], [s * 0.6, 3.4, 1.9], [s * 0.5, 3.85, 2.15]], 0.08), ...twig([[s * 0.93, 3.3, 1.7], [s * 1.35, 3.6, 1.75], [s * 1.5, 4.05, 1.95]], 0.07), ...twig([[s * 0.4, 2.6, 1.85], [s * 0.7, 2.7, 2.2], [s * 0.85, 3.05, 2.5]], 0.07),
    ...lump([s * 0.72, 2.9, 1.68], [0.26, 0.17, 0.24], 'Moss', 6, 2), ...flower([s * 1.0, 3.95, 1.8], 0.34, 0.2), ...flower([s * 1.6, 3.3, 1.35], 0.34, -0.2), ...flower([s * 0.5, 3.85, 2.15], 0.27, 0.4), ...flower([s * 1.5, 4.05, 1.95], 0.26), ...flower([s * 0.85, 3.05, 2.5], 0.24, 0.5),
  ]),
  ...fringe(7, (t, i) => [[(t - 0.5) * 0.5, 1.98, 2.1 + 0.2 * Math.sin(t * Math.PI)], [(t - 0.5) * 0.4, 1.05 + Math.abs(t - 0.5) * 0.9, 2.15 + 0.1 * (i % 2)]], 0.1, ['Moss', 'Lichen']),
];
/** Moss over the back of an animal, with flowers in it: along `rows`, hanging `low`. */
const mossback = (from: number, to: number, y: (t: number) => number, wide: number, low: number, count: number, size: number, flowers: Face[]): Face[] => [
  ...trunk(range(8).map((i): [number, number, number, number] => { const t = i / 7, round = Math.sin(Math.min(0.97, Math.max(0.03, t)) * Math.PI) ** 0.7; return [from + (to - from) * t, y(t) - low * 0.5, wide * (0.3 + 0.7 * round), (low * 0.45 + wide * 0.24) * round]; }), 10, (row, side) => (chance(row, side) > 0.35 ? 'Moss' : 'Lichen')),
  ...mirrored((s) => locks(count, (t, i) => [[s * wide * 0.8, y(t) - low * 0.25, from + (to - from) * (0.08 + t * 0.84)], [s * wide * (0.98 + 0.12 * chance(i)), y(t) - low * (1.0 + 0.45 * chance(i, 3)), from + (to - from) * (0.06 + t * 0.84)]], size, ['Lichen', 'Moss'], s + 2)), ...flowers,
];

const stump: Face[] = [
  ...lathe(11, [[1.02, 0.12], [0.98, 0.5], [0.9, 1.0], [0.94, 1.5], [1.06, 1.86]], 'Bark', 0.08).filter((f) => !(f.corners.every(([x, y, z]) => z > 0.45 && Math.abs(x) < 0.75 && y > 0.4 && y < 1.6))),
  ...circle(11, (i) => spike([0, 1.8, 0.92], [0.05, 2.1 + 0.45 * chance(i), 1.02], 0.3, 'Bark', 4)), ...lid(ring(11, 0.96, 1.8), [0, 1.86, 0], 'Wood', true), ...lid(ring(11, 0.5, 1.87), [0, 1.9, 0], 'Heart', true),
  ...circle(6, (i) => horn([[0, 0.55, 0.8], [0, 0.35, 1.2], [0.1, 0.02, 1.5 + 0.2 * chance(i)]], 0.27, 0.08, 'Bark', 4, 5), 0.5),
  ...lump([-0.55, 1.75, -0.35], [0.55, 0.3, 0.5], 'Moss', 8, 3), ...lump([0.8, 1.2, 0.3], [0.3, 0.42, 0.35], 'Moss', 7, 6),
  ...mirrored((s) => twig([[s * 0.85, 1.2, 0], [s * 1.5, 1.3, 0.2], [s * 1.75, 2.0, 0.35]], 0.17)), ...twig([[1.4, 1.42, 0.2], [1.75, 1.4, 0.5], [2.05, 1.65, 0.7]], 0.1),
];
/** Mushrooms with caps in the team's colour. */
const cap = ([x, y, z]: P, size: number): Face[] => [...tube([[x, y, z], [x, y + size * 0.8, z]], [size * 0.28, size * 0.22], 5, 'Pale'), ...placed([...lathe(8, [[0.95, 0], [0.72, 0.42], [0.3, 0.68]], 'Cloth'), ...lid(ring(8, 0.3, 0.68), [0, 0.74, 0], 'Cloth', true), ...circle(4, () => lump([0, 0.42, 0.68], [0.15, 0.08, 0.13], 'Pale', 5))], { at: [x, y + size * 0.7, z], size })];
const caps: Face[] = [...cap([-0.45, 1.85, -0.3], 0.52), ...cap([0.42, 1.8, -0.35], 0.68), ...cap([0.1, 1.8, 0.4], 0.4), ...cap([-0.95, 1.0, -0.65], 0.36)];

/** Horns as wide as a gate, long hair and a crown of flowers. */
const greathorns: Face[] = [
  ...mirrored((s) => [...tube(bent([[s * 0.4, 4.3, 3.95], [s * 2.25, 4.35, 4.3], [s * 2.55, 6.3, 4.1]], 10), thinning(10, 0.36, 0.02), 8, 'Tusk'), ...range(3).flatMap((i) => { const [a, b] = [bent([[s * 0.4, 4.3, 3.95], [s * 2.25, 4.35, 4.3], [s * 2.55, 6.3, 4.1]], 20)].flatMap((l) => [l[4 + i * 4], l[5 + i * 4]]); return tube([a, b], [0.36 - i * 0.06, 0.35 - i * 0.06], 8, i % 2 ? 'Straw' : 'Cloth'); })]),
  ...lump([0, 4.4, 3.95], [0.7, 0.45, 0.6], 'Coat', 9, 2), ...locks(10, (t, i) => [[(t - 0.5) * 1.1, 4.6, 4.2], [(t - 0.5) * 1.3, 3.5 + Math.abs(t - 0.5) * 0.7, 4.85 - 0.1 * (i % 2)]], 0.2, ['Coat', 'Shag', 'Fawn'], 4),
  ...placed(wreath(0.72, 0.13, 7, 0.44), { at: [0, 4.75, 3.85], tip: -0.15 }),
];
const motherhair: Face[] = [
  ...mirrored((s) => [
    ...locks(20, (t, i) => [[s * 1.0, 2.6 + 0.2 * Math.sin(t * 3), -2.5 + t * 4.8], [s * (1.16 + 0.16 * chance(i)), 0.7 + 0.5 * chance(i, 1), -2.65 + t * 4.8]], 0.27, ['Coat', 'Shag', 'Fawn'], s + 2),
    ...locks(19, (t, i) => [[s * 0.85, 3.85, -2.5 + t * 4.5], [s * (1.32 + 0.14 * chance(i, 5)), 2.1 + 0.6 * chance(i, 4), -2.65 + t * 4.5]], 0.27, ['Shag', 'Coat', 'Fawn'], s + 6), ...locks(9, (t, i) => [[s * 0.35, 4.32, -2.3 + t * 3.6], [s * (1.15 + 0.1 * chance(i, 2)), 3.45 + 0.35 * chance(i, 3), -2.55 + t * 3.6]], 0.26, ['Coat', 'Fawn'], s + 8),
  ]),
  ...trunk([[-2.7, 3.7, 0.6, 0.5], [-2.1, 3.7, 1.02, 0.78], [-1.2, 3.65, 1.14, 0.8], [-0.2, 3.6, 1.16, 0.8], [0.8, 3.65, 1.14, 0.88], [1.6, 3.6, 1.0, 0.95]], 12, (_, side) => (side % 2 ? 'Coat' : 'Shag')),
];
const mothermane: Face[] = [...range(3).flatMap((row) => mirrored((s) => locks(4, (t) => { const z = 1.9 + row * 0.6, y = 4.25 - row * 0.12, x = 0.12 + t * 0.62; return [[s * x, y - x * x * 0.7, z], [s * (x * 1.35 + 0.25), y - 0.75 - x * 0.9, z - 0.42]]; }, 0.27, ['Coat', 'Shag', 'Fawn'], row * 3 + s + 2))), ...locks(7, (t) => [[-0.5 + t, 2.5, 2.5], [-0.55 + t * 1.1, 1.3 + Math.abs(t - 0.5) * 0.8, 2.55]], 0.26, ['Shag', 'Coat'], 5)];
/** A cloak of flowers over neck and shoulders. */
const motherflowers: Face[] = [
  ...placed(wreath(1.28, 0.24, 11, 0.62), { at: [0, 3.35, 1.9], tip: 1.02 }), ...[[-0.45, 1.05], [0.5, 0.9], [0, 0.45], [-0.75, 0.1], [0.75, -0.05], [0.05, -0.45], [-0.5, -0.85], [0.5, -1.05], [0, -1.6]].flatMap(([x, z], i) => flower([x, 4.58 - x * x * 0.4 - (z < 0 ? 0.08 : 0), z], 0.5 + 0.14 * chance(i), 0, i)),
];

/** The body of a spider behind its legs, with a sign on its back. */
const spiderback = (sign: (row: number, side: number) => boolean, long = 1): Face[] => trunk([[-1.05, 1.2, 0.3, 0.26], [-1.25, 1.3, 0.62, 0.52], [-1.55, 1.4, 0.88, 0.74], [-1.95, 1.45, 0.98, 0.82], [-2.35, 1.42, 0.86, 0.72], [-2.65, 1.34, 0.56, 0.5], [-2.85, 1.26, 0.22, 0.22]].map(([z, y, w, h]): [number, number, number, number] => [-1.0 + (z + 1.05) * long, y - 0.42, w, h]).reverse(), 12, (row, side) => (sign(row, side) ? 'Cloth' : off(side, 12) > 3 ? 'Under' : 'Coat'));
/** White silk, wound around something that no longer moves. */
const silksack: Face[] = [...lump([0, 1.5, -2.6], [0.78, 0.7, 0.95], 'Silk', 10, 4), ...range(4).flatMap((i) => tube(circleLine([0, 1.5, -2.6 + (i - 1.5) * 0.4], 0.8 - Math.abs(i - 1.5) * 0.12, i * 0.3), Array(9).fill(i % 2 ? 0.05 : 0.11), 4, i % 2 ? 'Web' : 'Cloth')), ...fringe(4, (t) => [[(t - 0.5) * 0.9, 1.65, -1.75], [(t - 0.5) * 0.5, 1.4, -0.9]], 0.06, ['Silk'])];
function circleLine([x, y, z]: P, r: number, lean: number, count = 8): P[] { return range(count + 1).map((i) => { const a = (i / count) * FULL; return [x + Math.sin(a) * r, y + Math.cos(a) * r * 0.9, z + Math.sin(a) * lean * r]; }); }

/** The hornet flies along +x. Its body bends, so each bone carries a piece. */
const hornetparts: Face[][] = (() => {
  const line: P[] = [[0.44, 2.45, -0.04], [0.22, 2.25, -0.05], [0, 2.02, -0.05], [-0.13, 1.72, -0.06], [-0.15, 1.4, -0.06], [-0.05, 1.12, -0.06], [0.12, 0.92, -0.06], [0.33, 0.8, -0.06]], thick = [0.32, 0.45, 0.56, 0.61, 0.57, 0.47, 0.33, 0.17], bands = ['Dark', 'Cloth', 'Dark', 'Amber', 'Dark', 'Cloth', 'Dark'];
  const whole = tube(line, thick, 9, ''), from = (first: number, last: number) => bands.slice(first, last).flatMap((material, k) => whole.slice((first + k) * 9, (first + k + 1) * 9).map((f) => ({ ...f, material })));
  return [from(0, 2), from(2, 4), [...from(4, 7), ...tube(bent([[0.3, 0.8, -0.06], [0.75, 0.6, -0.06], [1.2, 0.7, -0.06]], 4), [0.13, 0.1, 0.07, 0.04, 0], 5, 'Tusk')]];
})();

const hornetchest: Face[] = [
  ...['Dark', 'Amber', 'Dark'].flatMap((material, i) => tube([[0.34 + i * 0.22, 2.42 + i * 0.13, -0.04], [0.56 + i * 0.22, 2.55 + i * 0.13, -0.04]], [[0.34, 0.44], [0.46, 0.43], [0.42, 0.26]][i], 9, material)), ...range(9).flatMap((i) => { const a = (i / 9) * FULL; return spike([0.72, 2.66 + Math.cos(a) * 0.4, -0.04 + Math.sin(a) * 0.4], [0.42, 2.66 + Math.cos(a) * 0.56, -0.04 + Math.sin(a) * 0.56], 0.13, 'Straw'); }),
  ...mirrored((s) => [0, 1, 2].flatMap((i) => [...tube([[0.5 + i * 0.16, 2.38 + i * 0.06, s * 0.2 - 0.04], [0.62 + i * 0.24, 2.2 + i * 0.04, s * (0.62 - i * 0.05) - 0.04], [0.6 + i * 0.26, 1.5 + i * 0.16, s * (0.45 - i * 0.05) - 0.04], [0.66 + i * 0.22, 1.12 + i * 0.2, s * 0.36 - 0.04]], [0.075, 0.065, 0.045, 0.02], 5, 'Dark')])),
];
const hornethead: Face[] = [
  ...lump([1.27, 2.84, -0.03], [0.32, 0.36, 0.36], 'Amber', 9, 2), ...mirrored((s) => [...lump([1.34, 2.92, s * 0.3 - 0.03], [0.17, 0.24, 0.14], 'Dark', 8), ...tube(bent([[1.35, 3.12, s * 0.14 - 0.03], [1.7, 3.5, s * 0.34 - 0.03], [2.15, 3.3, s * 0.46 - 0.03]], 5), [0.05, 0.05, 0.045, 0.045, 0.05, 0.06], 4, 'Dark'), ...spike([1.45, 2.62, s * 0.16 - 0.03], [1.68, 2.42, s * 0.03 - 0.03], 0.09, 'Dark', 4)]),
];

/** A firefly as big as a hand: dark head, wing cases in the team's colour, and a lamp behind. */
const firefly = (at: P, turn: number, size: number): Face[] => placed([
  ...lump([0, 0, -0.34], [0.26, 0.24, 0.34], 'Glow', 7), ...lump([0, 0.02, 0.36], [0.17, 0.15, 0.15], 'Dark', 6), ...mirrored((s) => [{ corners: [[s * 0.02, 0.24, 0.3], [s * 0.3, 0.12, 0.2], [s * 0.5, 0.34, -0.42], [s * 0.14, 0.42, -0.3]], material: 'Cloth' }, { corners: [[s * 0.1, 0.18, 0.18], [s * 0.75, 0.42, 0.2], [s * 0.85, 0.42, -0.12], [s * 0.2, 0.2, -0.05]], material: 'Silk' }]),
], { at, turn, size });
const flight = (count: number, radius: number, size: number, from: number): Face[] => circle(count, (i) => firefly([0, 0.5 + 0.32 * Math.sin(i * 2.4 + from), radius * (0.9 + 0.2 * chance(i, from))], Math.PI / 2, size), from);

// Dens

const blob = (count: number, radius: number, y: number, seed: number, rough = 0.16) => around(count, (a, i): P => { const r = radius * (1 - rough * chance(i, seed)); return [Math.sin(a) * r, y, Math.cos(a) * r]; });
/** Scratched earth, with straw and pebbles on it. */
const earth = (seed: number, radius = 1.02, straws = 9): Face[] => {
  const low = blob(13, radius, 0, seed), high = low.map(([x, , z]): P => [x * 0.93, 0.06, z * 0.93]), inner = low.map(([x, , z], i): P => [x * (0.62 + 0.14 * chance(i, seed + 5)), 0.075, z * (0.62 + 0.14 * chance(i, seed + 5))]);
  return [
    ...belt(low, high, 'Earth', true), ...belt(high, inner, 'Moss', true), ...lid(inner, [0, 0.08, 0], 'Earth', true),
    ...range(straws).flatMap((i) => { const a = chance(i, seed + 1) * FULL, r = 0.55 + 0.35 * chance(i, seed + 2), t = chance(i, seed + 3) * FULL, l = 0.16 + 0.12 * chance(i, seed); return spike([Math.sin(a) * r, 0.08, Math.cos(a) * r], [Math.sin(a) * r + Math.sin(t) * l, 0.12, Math.cos(a) * r + Math.cos(t) * l], 0.025, 'Straw'); }),
    ...range(5).flatMap((i) => { const a = chance(i, seed + 7) * FULL; return lump([Math.sin(a) * 0.88, 0.08, Math.cos(a) * 0.88], [0.09, 0.07, 0.08], 'Stone', 5, i); }),
  ];
};
const tufts = (count: number, radius: number, high: number, seed: number, materials = ['Moss', 'Straw', 'Lichen']): Face[] => range(count).flatMap((i) => { const a = chance(i, seed) * FULL, x = Math.sin(a) * radius, z = Math.cos(a) * radius; return range(4).flatMap((k) => spike([x + (k - 1.5) * 0.045, 0.05, z], [x + (k - 1.5) * 0.12, 0.05 + high * (0.7 + 0.5 * chance(i, k)), z + (k % 2 ? 0.05 : -0.05)], 0.035, materials[i % materials.length])); });
const clipped = (faces: Face[]): Face[] => faces.filter((f) => f.corners.some(([, y]) => y > 0)).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, Math.max(0, y), z]) }));
/** A hill of earth, mossy above. */
const hill = (at: P, size: P, seed: number, sides = 11): Face[] => clipped(lump(at, size, 'Earth', sides, seed)).map((f) => (f.corners.reduce((sum, [, y]) => sum + y, 0) / f.corners.length > at[1] + size[1] * 0.42 ? { ...f, material: 'Moss' } : f));
/** The dark way in: a hole with an edge of stones or roots around it. It lies on the ground and looks to +z. */
const mouth = (wide: number, high: number, edge: (at: P, i: number) => Face[], stones = 9): Face[] => {
  const arch = (r: number): [number, number][] => range(11).map((i) => { const a = -Math.PI / 2 + (i / 10) * Math.PI; return [Math.sin(-a) * wide * r, Math.cos(a) * high * r]; });
  return [...lid(arch(1).map(([x, y]): P => [x, Math.max(0, y), 0]), [0, high * 0.3, 0.07], 'Dark', true), { corners: [[-wide, 0.085, 0], [wide, 0.085, 0], [wide * 0.8, 0.085, wide], [-wide * 0.8, 0.085, wide]], material: 'Dark' }, ...range(stones).flatMap((i) => { const a = -Math.PI / 2 + (i / (stones - 1)) * Math.PI; return edge([Math.sin(a) * wide * 1.08, Math.max(0.05, Math.cos(a) * high * 1.05), 0.03], i); })];
};
const cobble = (size: number, material = 'Stone') => (at: P, i: number): Face[] => lump(at, [size * (0.85 + 0.4 * chance(i, 3)), size * (0.8 + 0.3 * chance(i, 4)), size * 1.1], material, 6, i);
/** A garland over an opening, from one side to the other. */
const garland = (points: [P, P, P], count: number, size: number, thick = 0.045): Face[] => { const line = bent(points, Math.max(8, count * 2)); return [...tube(line, Array(line.length).fill(thick), 4, 'Moss'), ...range(count).flatMap((i) => { const [x, y, z] = line[Math.round(((i + 0.5) / count) * (line.length - 1))]; return flower([x, y + thick, z + thick], size * (0.85 + 0.3 * chance(i, count)), 0.55); })]; };
const nest = (radius: number, high: number, seed = 1, straws = 46): Face[] => [
  ...belt(blob(12, radius * 0.72, 0, seed), blob(12, radius, high * 0.75, seed + 1, 0.06), 'Straw', true), ...belt(blob(12, radius, high * 0.75, seed + 1, 0.06), ring(12, radius * 0.72, high), 'Straw', true), ...belt(ring(12, radius * 0.72, high), ring(12, radius * 0.5, high * 0.55), 'Twig', true), ...lid(ring(12, radius * 0.5, high * 0.55), [0, high * 0.5, 0], 'Twig', true),
  ...range(straws).flatMap((i) => { const a = chance(i, seed) * FULL, y = high * (0.15 + 0.8 * chance(i, seed + 1)), r = radius * (0.8 + 0.2 * (y / high)), b = a + (chance(i, seed + 2) > 0.5 ? 0.62 : -0.62); return spike([Math.sin(a) * r * 1.02, y, Math.cos(a) * r * 1.02], [Math.sin(b) * r * 1.2, y + high * 0.3 * (chance(i, seed + 3) - 0.3), Math.cos(b) * r * 1.2], radius * 0.05, i % 3 ? 'Straw' : 'Twig'); }),
];
/** An egg with a coloured girdle. */
const egg = (at: P, size: number, tip = 0, turn = 0): Face[] => placed([['Silk', 0.62, -0.72, 0.92, -0.25], ['Cloth', 0.92, -0.25, 0.9, 0.3], ['Silk', 0.9, 0.3, 0.5, 0.95]].flatMap(([m, a, b, c, d]) => lathe(9, [[a as number, b as number], [c as number, d as number]], m as string)).concat(lid(ring(9, 0.5, 0.95), [0, 1.2, 0], 'Silk', true)), { at, size, tip, turn });
/** Thorny branches that stand around in a ring and lean out and in by turns. */
const thicket = (count: number, radius: number, high: number, seed = 1): Face[] => circle(count, (i) => {
  const tall = high * (0.75 + 0.45 * chance(i, seed)), lean = (i % 2 ? 0.2 : -0.12) * radius, side = (chance(i, seed + 1) - 0.5) * 0.5, line: [P, P, P] = [[0, 0, radius], [side * 0.6, tall * 0.55, radius + lean], [side, tall, radius - 0.1 * radius]], mid = bent(line, 6);
  return [...horn(line, 0.075, 0.015, 'Twig', 4, 4), ...[1, 2, 3, 4, 5].flatMap((k) => spike(mid[k], [mid[k][0] + (k % 2 ? 0.17 : -0.17), mid[k][1] + 0.09, mid[k][2] + (k % 3 ? 0.07 : -0.05)], 0.035, 'Bark'))];
});
const branch = (points: [P, P, P], thick: number, material = 'Bark'): Face[] => horn(points, thick, thick * 0.3, material, 5, 5);
/** A wheel of silk between branches, from the front. */
const web = (radius: number, spokes: number): Face[] => { const at = (i: number, r: number): P => { const a = (i / spokes) * FULL; return [Math.sin(a) * radius * r, Math.cos(a) * radius * r, 0]; }; return [
  ...range(spokes).flatMap((i) => tube([[0, 0, 0], at(i, 1.08)], [0.014, 0.014], 3, 'Silk').slice(0, 3)),
  ...[0.3, 0.5, 0.72, 0.95].flatMap((r, k) => range(spokes).flatMap((i) => tube([at(i, r), at(i + 1, r)], [k === 2 ? 0.035 : 0.018, k === 2 ? 0.035 : 0.018], 3, k === 2 ? 'Cloth' : 'Silk').slice(0, 3)))]; };
const pool = (radius: number, material: string, seed: number): Face[] => lid(blob(14, radius, 0.09, seed, 0.12), [0, 0.09, 0], material, true);
const poppy = (at: P, high: number, size: number, turn: number): Face[] => [...tube([[at[0], 0.05, at[2]], [at[0] + 0.03, high * 0.6, at[2]], [at[0], high, at[2] + 0.03]], [0.022, 0.018, 0.018], 3, 'Moss').slice(0, 6), ...placed([...circle(4, (i) => [{ corners: [[0, 0, 0.02], [0.72, 0.32 + (i % 2) * 0.1, 0.35], [0.3, 0.5 + (i % 2) * 0.1, 1], [-0.3, 0.5 + (i % 2) * 0.1, 1], [-0.72, 0.32 + (i % 2) * 0.1, 0.35]], material: 'Cloth' }]), ...lump([0, 0.2, 0], [0.26, 0.22, 0.26], 'Dark', 6)], { at: [at[0], high, at[2]], size, turn, tip: 0.3 })];

/** A great bird that is about to leave: it looks to +z. */
const roc: Face[] = [
  ...trunk([[-0.62, 0.42, 0.12, 0.08], [-0.42, 0.5, 0.26, 0.24], [-0.1, 0.56, 0.36, 0.36], [0.2, 0.68, 0.34, 0.36], [0.42, 0.86, 0.22, 0.24]], 9, (_, side) => (off(side, 9) < 1 ? 'Cloth' : off(side, 9) < 3 ? 'Coat' : 'Pale')), ...lump([0, 1.06, 0.5], [0.23, 0.24, 0.25], 'Silk', 8), ...tube(bent([[0, 1.07, 0.68], [0, 1.08, 0.95], [0, 0.84, 1.0]], 4), [0.12, 0.11, 0.08, 0.05, 0.01], 5, 'Heart'), ...mirrored((s) => lump([s * 0.17, 1.13, 0.64], [0.045, 0.05, 0.05], 'Dark', 5)), ...fringe(5, (t) => [[(t - 0.5) * 0.24, 1.22, 0.42], [(t - 0.5) * 0.5, 1.42, 0.05]], 0.07, ['Cloth']),
  ...range(5).flatMap((i): Face[] => { const x = (i - 2) * 0.11; return [{ corners: [[x * 0.5, 0.46, -0.45], [x * 1.5 + 0.09, 0.4, -0.95], [x * 2, 0.36, -1.15], [x * 1.5 - 0.09, 0.4, -0.95]], material: i % 2 ? 'Pale' : 'Cloth' }]; }),
  ...mirrored((s) => [...[[0.3, 0.75, 0.25], [0.75, 1.08, 0.16]].map(([x, y, z], i): Face => { const [a, b, c] = i ? [1.3, 1.12, -0.05] : [0.75, 1.08, 0.16]; return { corners: [[s * x, y, z], [s * a, b, c], [s * a, b - 0.06, c - 0.42], [s * x, y - 0.06, z - 0.5]], material: i ? 'Cloth' : 'Coat' }; }), ...range(8).map((i): Face => { const t = i / 7, x = 0.34 + t * 0.95, y = 0.7 + Math.min(1, t * 1.8) * 0.34, z = -0.22 - t * 0.02; return { corners: [[s * (x - 0.07), y, z], [s * (x + 0.08), y, z + 0.03], [s * (x + 0.12 + t * 0.32), y - 0.05 + t * 0.1, z - 0.52 + t * 0.12], [s * (x - 0.02 + t * 0.3), y - 0.05 + t * 0.1, z - 0.55 + t * 0.1]], material: i % 4 === 1 ? 'Pale' : 'Cloth' }; })]),
];
/** A skull as big as a hut, of something that no longer lives. Its jaw is the gate. */
const greatskull: Face[] = [
  ...lump([0, 1.15, -0.3], [0.62, 0.78, 0.6], 'Old', 11, 3), ...lump([0, 0.82, 0.18], [0.44, 0.62, 0.5], 'Old', 9, 5), ...lump([0, 1.12, 0.5], [0.24, 0.2, 0.2], 'Dark', 8, 2), ...tube([[-0.3, 1.36, 0.42], [0, 1.44, 0.58], [0.3, 1.36, 0.42]], [0.08, 0.12, 0.08], 6, 'Old'),
  ...mirrored((s) => [...lump([s * 0.5, 0.82, 0.3], [0.13, 0.17, 0.16], 'Dark', 7), ...horn([[s * 0.36, 1.05, 0.42], [s * 0.72, 0.98, 0.28], [s * 0.62, 0.55, 0.2]], 0.11, 0.09, 'Old', 5, 6), ...tube([[s * 0.24, 0.95, 0.45], [s * 0.42, 0.45, 0.75]], [0.17, 0.25], 8, 'Old'), ...tube(bent([[s * 0.4, 0.52, 0.7], [s * 1.3, 0.25, 1.25], [s * 0.95, 1.35, 1.75]], 10), [0.21, 0.21, 0.2, 0.19, 0.18, 0.16, 0.14, 0.12, 0.09, 0.05, 0.01], 8, 'Tusk'), ...((l) => [2, 5].flatMap((i) => tube([l[i], l[i + 1]], [0.225 - i * 0.012, 0.215 - i * 0.012], 8, 'Cloth')))(bent([[s * 0.4, 0.52, 0.7], [s * 1.3, 0.25, 1.25], [s * 0.95, 1.35, 1.75]], 10))]),
  ...placed(mouth(0.36, 0.42, cobble(0.05, 'Old'), 7), { at: [0, 0.02, 0.72] }),
];


export const PARTS: Record<string, Face[]> = {
  bear: striped, winterbear: frosted, bearhead: bearhead(), winterhead: bearhead(ruff),
  bearfore: tube([[0, 1.75, 0.92], [0, 1.0, 0.9]], [0.44, 0.33], 7, 'Coat'), bearpaw: [...tube([[0, 1.15, 0.9], [0, 0.3, 1.02]], [0.33, 0.27], 7, 'Coat'), ...paw(1.16, 0.33)],
  bearthigh: lump([0, 1.35, -0.7], [0.4, 0.68, 0.6], 'Coat', 8, 2), bearshank: tube([[0, 1.15, -0.55], [0, 0.55, -1.08]], [0.36, 0.28], 6, 'Coat'), bearfoot: [...tube([[0, 0.72, -1.15], [0, 0.25, -0.98]], [0.27, 0.27], 6, 'Coat'), ...paw(-0.82, 0.31)],
  mammoth, mammothhead,
  mammothfore: tube([[0, 2.1, 1.0], [0, 0.95, 1.08]], [0.5, 0.4], 7, 'Coat'), mammothshin: [...tube([[0, 1.15, 1.08], [0, 0.35, 1.05], [0, 0.02, 1.08]], [0.4, 0.36, 0.43], 8, 'Shag'), ...[-0.25, 0, 0.25].flatMap((x) => lump([x, 0.12, 1.46 - x * x], [0.11, 0.12, 0.08], 'Tusk', 5))],
  mammoththigh: tube([[0, 2.2, -1.2], [0, 1.4, -1.05]], [0.55, 0.45], 7, 'Coat'), mammothshank: tube([[0, 1.7, -0.95], [0, 0.95, -1.35]], [0.45, 0.38], 7, 'Coat'), mammothfoot: [...tube([[0, 1.15, -1.4], [0, 0.35, -1.42], [0, 0.02, -1.4]], [0.38, 0.35, 0.42], 8, 'Shag'), ...[-0.25, 0, 0.25].flatMap((x) => lump([x, 0.12, -1.03 - x * x], [0.11, 0.12, 0.08], 'Tusk', 5))],
  quills, quillhead, quillpaw: [...tube([[0, 0.7, 0.5], [0, 0.2, 0.62]], [0.24, 0.2], 6, 'Coat'), ...paw(0.78, 0.24)], quillfoot: [...tube([[0, 0.95, -1.15], [0, 0.2, -1.4]], [0.3, 0.22], 6, 'Coat'), ...paw(-1.15, 0.26)],
  badgerhead, leafcape, herbs, stick, apeback, apehead, boulder, twigs, stump, caps,
  elderback: mossback(-1.15, 1.25, (t) => 2.52 - 0.14 * Math.sin(t * Math.PI), 0.7, 0.85, 12, 0.17, [[-0.28, 0.75], [0.3, 0.45], [-0.2, 0.05], [0.28, -0.35], [-0.18, -0.75]].flatMap(([x, z], i) => flower([x, 2.43 - Math.abs(z) * 0.12, z], 0.42, 0, i))),
  greathorns, motherhair, mothermane, motherflowers,
  palespider: [...spiderback((row, side) => row < 5 && off(side, 12) < 3), ...range(3).flatMap((i) => mirrored((s) => lump([s * (0.3 - i * 0.05), 1.76 - Math.abs(i - 1) * 0.07, -1.45 - i * 0.4], [0.12, 0.05, 0.13], 'Coat', 6, i)))], silkspider: spiderback((row, side) => off(side, 12) < 4 && row !== 3, 0.85), silksack, hornetchest, hornethead, hornettop: hornetparts[0], hornetmid: hornetparts[1], hornettail: hornetparts[2],
  swarm: [...flight(4, 1.0, 0.72, 0), ...lump([0, 0.5, 0], [0.12, 0.12, 0.12], 'Glow', 6)], swarmtwo: flight(3, 0.45, 0.62, 1.1),

  earth: earth(1), earthtwo: earth(4), wreath: wreath(0.8, 0.09, 9, 0.26), nest: nest(1, 0.55),
  eggden: [
    ...earth(2), ...belt(blob(14, 0.98, 0.04, 2), blob(14, 0.88, 0.36, 3), 'Earth', true), ...belt(blob(14, 0.88, 0.36, 3), blob(14, 0.74, 0.52, 4, 0.08), 'Moss', true), ...belt(blob(14, 0.74, 0.52, 4, 0.08), blob(14, 0.56, 0.24, 5), 'Twig', true), ...lid(blob(14, 0.56, 0.24, 5), [0, 0.2, 0], 'Web', true),
    ...[[-0.3, 0.42, 0.2, 0.3], [0.31, 0.43, 0.17, 0.32], [0.02, 0.46, -0.3, 0.33], [0.02, 0.4, 0.42, 0.24], [0.02, 0.76, 0.02, 0.27]].flatMap(([x, y, z, size], i) => egg([x, y, z], size, 0.25 * Math.cos(i * 2), i)), ...placed(wreath(0.79, 0.07, 9, 0.21), { at: [0, 0.52, 0] }),
    ...circle(8, (i) => tube(bent([[0, 0.04, 1.02], [0.04, 0.42, 0.88], [0.1, 0.42 + (i % 2) * 0.12, 0.42]], 4), Array(5).fill(0.016), 3, 'Silk'), 0.2), ...branch([[-0.75, 0.2, -0.45], [-0.95, 0.9, -0.5], [-0.45, 1.4, -0.35]], 0.09), ...branch([[0.7, 0.2, -0.5], [0.95, 0.8, -0.55], [0.5, 1.25, -0.45]], 0.08), ...placed(web(0.36, 8), { at: [0, 1.0, -0.42], tip: -0.35 }), ...tube(bent([[-0.6, 1.3, -0.4], [0, 1.18, -0.42], [0.6, 1.2, -0.48]], 5), Array(6).fill(0.016), 3, 'Silk'),
  ],
  silkden: [
    ...earth(3), ...clipped(lump([0, 0.1, -0.1], [0.72, 0.6, 0.66], 'Silk', 11, 3)), ...placed(mouth(0.24, 0.34, cobble(0.075, 'Silk'), 7), { at: [0, 0.03, 0.66], tip: -0.15 }), ...branch([[-0.72, 0, -0.35], [-0.92, 0.9, -0.42], [-0.5, 1.75, -0.35]], 0.12), ...branch([[0.72, 0, -0.35], [0.95, 0.95, -0.42], [0.45, 1.85, -0.35]], 0.12), ...branch([[-0.85, 0.75, -0.4], [-1.0, 1.05, -0.2], [-0.95, 1.4, 0]], 0.06), ...branch([[0.88, 0.8, -0.4], [1.0, 1.15, -0.2], [0.92, 1.5, 0.05]], 0.06),
    ...[[0.24, 0.72, 0.12], [0.46, 0.6, -0.1]].flatMap(([y, r, tip]) => placed(tube(circleLine([0, 0, 0], r, 0, 16).map(([a, b, c]): P => [a, c, b]), Array(17).fill(0.05), 4, 'Cloth'), { at: [0, y, -0.1], tip })), ...placed(web(0.66, 10), { at: [0, 1.2, -0.3], tip: -0.35 }), ...egg([-0.68, 0.22, 0.5], 0.2, 0.2), ...egg([0.7, 0.22, 0.42], 0.22, -0.1, 1), ...egg([0.42, 0.2, 0.75], 0.17), ...garland([[-0.42, 0.12, 0.76], [0, 0.72, 0.68], [0.42, 0.12, 0.76]], 5, 0.15),
  ],
  burrow: [
    ...earth(5), ...hill([0, 0.1, -0.12], [0.9, 0.88, 0.76], 4), ...placed(mouth(0.33, 0.44, cobble(0.1)), { at: [0, 0.05, 0.72], tip: -0.12 }), ...tufts(7, 0.86, 0.26, 3),
    ...garland([[-0.48, 0.16, 0.8], [0, 0.88, 0.72], [0.48, 0.16, 0.8]], 7, 0.17), ...placed(wreath(0.5, 0.06, 8, 0.2), { at: [0, 0.78, -0.12] }), ...flower([0, 0.97, -0.12], 0.24),
    ...branch([[0.72, 0, 0.42], [0.92, 0.6, 0.4], [0.55, 1.0, 0.52]], 0.05), ...range(3).flatMap((i) => range(4).flatMap((k) => spike([0.58 + i * 0.12, 0.96 - i * 0.06, 0.5], [0.52 + i * 0.12 + k * 0.045, 0.62 - i * 0.06, 0.5 + (k % 2) * 0.06], 0.03, i === 1 ? 'Heart' : 'Lichen'))),
  ],
  cairn: [...lump([0, 0.2, 0], [0.34, 0.24, 0.32], 'Stone', 7, 2), ...lump([0.03, 0.52, 0], [0.26, 0.17, 0.25], 'Cloth', 7, 3), ...lump([-0.02, 0.76, 0.01], [0.19, 0.14, 0.18], 'Stone', 7, 4), ...lump([0.01, 0.95, 0], [0.12, 0.1, 0.12], 'Cloth', 6, 5)],
  fruit: [...branch([[0, 0, 0], [-0.2, 0.9, 0], [0.35, 1.5, 0.05]], 0.12), ...branch([[-0.1, 0.8, 0], [-0.45, 1.05, 0.05], [-0.5, 1.4, 0.1]], 0.06), ...[[0.3, 1.42, 0.05], [-0.48, 1.32, 0.1]].flatMap(([x, y, z], k) => circle(6 - k, (i) => horn([[0, 0, 0.03], [0, -0.1, 0.16], [0, -0.3, 0.13]], 0.05, 0.025, i % 3 ? 'Heart' : 'Straw', 3, 4)).map((f) => ({ ...f, corners: f.corners.map(([a, b, c]): P => [a + x, b + y, c + z]) }))), ...circle(5, () => [leaf(0.04, 0, 0.07, 0.06, 3, 'Lichen')]).map((f) => ({ ...f, corners: f.corners.map(([a, b, c]): P => [a + 0.33, b + 1.55, c + 0.05]) }))],
  boulders: [...lump([-0.28, 0.24, 0], [0.3, 0.27, 0.28], 'Stone', 7, 2), ...lump([0.28, 0.22, 0.05], [0.28, 0.25, 0.27], 'Stone', 7, 5), ...lump([0.02, 0.22, 0.38], [0.24, 0.23, 0.24], 'Stone', 7, 8), ...lump([0.02, 0.58, 0.1], [0.27, 0.24, 0.26], 'Cloth', 7, 9)],
  vines: [...garland([[-0.95, 0.1, 0.1], [-0.4, 0.75, 0.35], [0.1, 0.35, 0.65]], 5, 0.17), ...garland([[0.1, 0.35, 0.65], [0.5, 0.9, 0.35], [0.95, 0.15, 0.1]], 5, 0.17)],
  quillbush: [...earth(6), ...thicket(11, 0.78, 0.85, 3), ...hill([0, 0.05, -0.05], [0.5, 0.34, 0.46], 2, 9), ...range(16).flatMap((i) => { const a = i * 2.4, r = 0.1 + 0.3 * Math.sqrt(i / 16); return quill([Math.sin(a) * r, 0.25, Math.cos(a) * r - 0.05], [Math.sin(a) * r * 2.2, 1.55 - r * 1.1 + 0.15 * chance(i), Math.cos(a) * r * 2.2 - 0.05], 0.075); })],
  elderbush: [
    ...earth(7), ...thicket(13, 0.84, 0.9, 6), ...tube([[0, 0, -0.1], [0.05, 0.6, -0.1], [-0.03, 1.1, -0.08]], [0.3, 0.2, 0.17], 7, 'Bark'), ...mirrored((s) => [...branch([[0, 1.0, -0.08], [s * 0.7, 1.15, -0.1], [s * 0.8, 1.95, 0]], 0.12), ...branch([[s * 0.4, 1.22, -0.08], [s * 0.35, 1.6, 0.1], [s * 0.25, 1.95, 0.3]], 0.07), ...branch([[s * 0.68, 1.45, -0.05], [s * 0.98, 1.6, 0], [s * 1.02, 1.95, 0.15]], 0.06), ...lump([s * 0.35, 1.18, -0.05], [0.24, 0.13, 0.2], 'Moss', 7, 3), ...flower([s * 0.8, 1.95, 0], 0.28, 0.2), ...flower([s * 0.25, 1.95, 0.3], 0.26, 0.3), ...flower([s * 1.0, 1.95, 0.15], 0.17, 0.2), ...flower([s * 0.55, 1.3, 0.05], 0.2, 0.5)]),
    ...lump([0, 1.1, -0.05], [0.27, 0.17, 0.24], 'Moss', 7), ...flower([0, 1.27, 0], 0.27, 0.3), ...fringe(7, (t) => [[(t - 0.5) * 0.9, 1.12, 0.08], [(t - 0.5) * 0.95, 0.55 + Math.abs(t - 0.5) * 0.5, 0.12]], 0.055, ['Moss', 'Lichen']), ...range(5).flatMap((i) => flower([Math.sin(i * 1.3 - 2.6) * 0.52, 0.1, Math.cos(i * 1.3 - 2.6) * 0.52], 0.17, 0, i)),
  ],
  heartbush: [
    ...earth(8, 1.08), ...thicket(17, 0.92, 0.95, 9), ...mirrored((s) => [...tube(bent([[s * 0.55, 0, -0.35], [s * 1.12, 1.1, -0.35], [s * 0.3, 2.3, -0.3]], 9), thinning(9, 0.17, 0.02), 7, 'Tusk'), ...tube(bent([[s * 0.62, 0, 0.4], [s * 1.08, 0.75, 0.42], [s * 0.6, 1.4, 0.45]], 7), thinning(7, 0.12, 0.015), 6, 'Tusk')]),
    ...branch([[0, 0, -0.1], [0.08, 0.5, -0.1], [0, 1.05, -0.05]], 0.2, 'Moss'), ...circle(5, (i) => [{ ...leaf(0.1, 0.6, 0.25, 0.2, 2.2, 'Lichen') }, ...flower([0, 0.12, 0.62], 0.2, 0, i)]),
    ...placed([...circle(8, () => [{ corners: [[0, 0.02, 0.1], [0.32, 0.12, 0.6], [0, 0.12, 1.02], [-0.32, 0.12, 0.6]], material: 'Cloth' }]), ...circle(8, () => [{ corners: [[0, 0.05, 0.05], [0.24, 0.32, 0.4], [0, 0.44, 0.74], [-0.24, 0.32, 0.4]], material: 'Cloth' }], Math.PI / 8), ...lump([0, 0.2, 0], [0.25, 0.24, 0.25], 'Glow', 8), ...circle(8, () => spike([0, 0.25, 0.18], [0, 0.55, 0.36], 0.03, 'Heart'))], { at: [0, 1.1, 0], tip: 0.35, size: 0.78 }),
  ],
  cave: mouth(0.5, 0.62, cobble(0.13), 9), bonecave: mouth(0.55, 0.72, (at, i) => (i % 2 ? cobble(0.14)(at, i) : spike([at[0] * 1.05, at[1], 0], [at[0] * 0.6, at[1] * 0.62, 0.22], 0.09, 'Tusk', 5)), 11),
  overcave: garland([[-0.72, 0.1, 0.1], [0, 0.98, 0], [0.72, 0.1, 0.1]], 7, 0.21, 0.06),
  /** Ice that grew out of the rock, for the winter's bear lives in a cave of the same shape as the other. */
  icepeak: [[0, 0, 1.5, 0.26, 0], [-0.42, 0.1, 1.05, 0.2, -0.25], [0.4, 0.05, 1.15, 0.2, 0.22], [-0.2, 0.32, 0.7, 0.15, -0.12], [0.25, 0.34, 0.6, 0.14, 0.16]].flatMap(([x, z, high, thick, lean], i) => tube([[x, 0, z], [x + lean * 0.6, high * 0.7, z], [x + lean, high, z]], [thick * 0.85, thick, 0], 6, i % 2 ? 'Tusk' : 'Rime')),
  scratched: [...tube([[-0.5, 0.15, 0], [0.5, 0.15, 0]], [0.15, 0.13], 8, 'Bark'), ...lid(ring(8, 0.13, 0), [0, 0.02, 0], 'Wood', true).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [0.5 + y, 0.15 + x, z]) })), ...[-0.15, 0, 0.15].flatMap((x) => tube([[x, 0.27, -0.09], [x + 0.06, 0.29, 0.05], [x + 0.08, 0.2, 0.13]], [0.018, 0.022, 0.018], 3, 'Heart'))],
  hive: [
    ...earth(9), ...branch([[-0.7, 0, -0.25], [-0.95, 1.2, -0.3], [-0.1, 2.05, -0.05]], 0.17), ...branch([[0.75, 0, -0.3], [0.9, 1.0, -0.35], [0.1, 1.95, -0.05]], 0.14), ...branch([[-0.75, 1.1, -0.28], [-1.02, 1.4, -0.1], [-0.95, 1.8, 0.1]], 0.06), ...branch([[0.75, 1.1, -0.3], [1.0, 1.35, -0.2], [0.98, 1.65, 0]], 0.05),
    ...placed([[0.12, 0], [0.32, 0.1], [0.47, 0.25], [0.58, 0.43], [0.65, 0.63], [0.67, 0.83], [0.63, 1.03], [0.52, 1.22], [0.37, 1.39], [0.22, 1.54], [0.12, 1.66]].flatMap(([r, y], i, all) => { if (i === all.length - 1) return []; const [q, v] = all[i + 1]; return [...lathe(12, [[r * 1.07, y - 0.03], [q * 0.99, v]], ['Cloth', 'Paper', 'Straw'][i % 3], 0.1), ...belt(ring(12, r * 0.9, y), ring(12, r * 1.07, y - 0.03), 'Twig', true)]; }), { at: [0, 0.38, 0] }),
    ...placed([...lid(ring(9, 0.19, 0), [0, -0.06, 0], 'Dark', true), ...circle(9, (i) => lump([0, 0, 0.2], [0.075, 0.05, 0.06], 'Paper', 5, i))], { at: [0, 1.32, 0.68], tip: 1.2 }), ...hill([0.1, 0, 0], [0.42, 0.2, 0.36], 3, 8), ...tufts(5, 0.8, 0.24, 8),
  ],
  valley: [...mirrored((s) => tube(bent([[s * 0.55, 0, 0.6], [s * 1.15, 1.0, 0.7], [s * 0.1, 1.95, 0.5]], 9), [0.19, 0.19, 0.18, 0.17, 0.16, 0.14, 0.12, 0.09, 0.05, 0.01], 8, 'Tusk')), ...mirrored((s) => { const l = bent([[s * 0.55, 0, 0.6], [s * 1.15, 1.0, 0.7], [s * 0.1, 1.95, 0.5]], 9); return [1, 3, 6].flatMap((i) => tube([l[i], l[i + 1]], [0.22 - i * 0.013, 0.21 - i * 0.013], 8, 'Cloth')); }), ...garland([[-0.86, 1.05, 0.8], [0, 0.72, 0.95], [0.86, 1.05, 0.8]], 7, 0.23, 0.05), ...range(4).flatMap((i) => lid(ring(8, 0.13, 0.095, 1.15), [0, 0.09, 0], 'Dark', true).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x + (i % 2 ? 0.15 : -0.15), y, z + 0.85 - i * 0.3]) })))],
  roc, perchtree: [...earth(10), ...tube([[0, 0, 0], [0.06, 0.6, 0], [-0.04, 1.15, 0.02], [0, 1.6, 0]], [0.34, 0.22, 0.19, 0.26], 8, 'Bark'), ...circle(5, (i) => horn([[0, 0.35, 0.16], [0, 0.14, 0.45], [0.06, 0, 0.75 + 0.12 * chance(i)]], 0.13, 0.03, 'Bark', 4, 5)), ...circle(5, (i) => branch([[0, 1.3, 0.12], [0, 1.45, 0.45], [0, 1.72 + 0.1 * (i % 2), 0.62]], 0.09), 0.3), ...branch([[-0.1, 0.8, 0], [-0.5, 0.9, 0.15], [-0.72, 1.25, 0.2]], 0.08), ...tufts(5, 0.75, 0.24, 2), ...lump([0.6, 0.15, 0.5], [0.2, 0.17, 0.19], 'Stone', 7), ...lump([-0.5, 0.12, 0.62], [0.16, 0.13, 0.15], 'Stone', 7, 4)],
  whirl: [
    ...earth(11), ...belt(ring(12, 0.78, 0.06), ring(12, 0.6, 0.24), 'Earth', true), ...belt(ring(12, 0.6, 0.24), ring(12, 0.3, 0.1), 'Twig', true), ...lid(ring(12, 0.3, 0.1), [0, 0.08, 0], 'Dark', true),
    ...[0, 1, 2].flatMap((k) => { const line = range(23).map((i): P => { const t = i / 22, r = 0.12 + 0.72 * t ** 1.35, a = (k / 3) * FULL + t * 8.5; return [Math.sin(a) * r + 0.08 * Math.sin(t * 5), 0.12 + t * 1.75, Math.cos(a) * r]; }); return tube(line, range(23).map((i) => 0.07 + 0.075 * (i / 22) - (i > 20 ? 0.05 * (i - 20) : 0)), 5, k === 1 ? 'Cloth' : k ? 'Dust' : 'Straw'); }),
    ...range(12).flatMap((i) => { const t = 0.2 + 0.8 * chance(i, 2), r = 0.3 + 0.75 * t, a = chance(i, 5) * FULL; return i % 3 ? spike([Math.sin(a) * r, 0.2 + t * 1.6, Math.cos(a) * r], [Math.sin(a + 0.35) * r, 0.28 + t * 1.6, Math.cos(a + 0.35) * r], 0.035, 'Straw') : lump([Math.sin(a) * r, 0.2 + t * 1.6, Math.cos(a) * r], [0.07, 0.06, 0.07], 'Stone', 5, i); }),
  ],
  poppies: [...earth(12, 1.04, 5), ...hill([0, 0, -0.1], [0.72, 0.24, 0.6], 5), ...tufts(16, 0.72, 0.3, 11, ['Moss', 'Lichen']), ...tufts(8, 0.36, 0.42, 5, ['Moss', 'Lichen']), ...range(14).flatMap((i) => { const a = i * 2.4 + 0.4, r = 0.84 * Math.sqrt((i + 1) / 14); return poppy([Math.sin(a) * r, 0, Math.cos(a) * r], 0.42 + 0.5 * (1 - r) + 0.14 * chance(i), 0.2 + 0.06 * chance(i, 2), i); }), ...poppy([0, 0, -0.08], 1.15, 0.42, 0.4), ...poppy([-0.42, 0, 0.2], 0.85, 0.32, 1.4), ...poppy([0.45, 0, 0.12], 0.92, 0.34, 2)],
  marsh: [
    ...earth(13, 1.1, 5), ...pool(0.86, 'Water', 3), ...lid(blob(10, 0.5, 0.098, 6), [0, 0.1, 0], 'Shine', true),
    ...range(15).flatMap((i) => { const a = 0.9 + (i / 14) * 4.5, r = 0.78 + 0.16 * chance(i, 1), x = Math.sin(a) * r, z = Math.cos(a) * r, h = 0.75 + 0.6 * chance(i, 2); return [...tube([[x, 0.05, z], [x * 1.05, h, z * 1.05]], [0.022, 0.014], 3, 'Moss').slice(0, 3), ...(i % 2 ? tube([[x * 1.05, h - 0.12, z * 1.05], [x * 1.06, h + 0.16, z * 1.06]], [0.055, 0.05], 5, 'Bark') : spike([x + 0.05, 0.05, z], [x * 1.12 + 0.1, h * 0.9, z * 1.1], 0.045, 'Lichen'))]; }),
    ...branch([[-0.55, 0, -0.5], [-0.75, 1.15, -0.5], [0.1, 1.75, -0.2]], 0.15), ...branch([[-0.5, 1.1, -0.45], [-0.3, 1.6, -0.4], [-0.5, 2.0, -0.2]], 0.07), ...branch([[-0.15, 1.55, -0.3], [0.35, 1.6, -0.1], [0.6, 1.4, 0.1]], 0.06), ...[[-0.5, 2.0, -0.2], [0.1, 1.75, -0.2], [0.6, 1.4, 0.1]].flatMap(([x, y, z], i) => [...tube([[x, y, z], [x, y - 0.22, z]], [0.012, 0.012], 3, 'Silk'), ...lump([x, y - 0.36, z], [0.13, 0.16, 0.13], 'Glow', 8, i), ...circle(5, () => [leaf(0.03, 0, 0.16, 0.08, 0.9, 'Cloth')]).map((f) => ({ ...f, corners: f.corners.map(([a, b, c]): P => [x + a, y - 0.2 + b, z + c]) }))]),
    ...[[0.35, 0.35, 0.27], [-0.3, 0.42, 0.23], [0.05, 0.02, 0.25], [-0.45, -0.05, 0.19], [0.5, -0.2, 0.22]].flatMap(([x, z, r], i) => [...lid(blob(9, r, 0.115, i, 0.1), [0, 0.125, 0], 'Lichen', true).map((f) => ({ ...f, corners: f.corners.map(([a, b, c]): P => [a + x, b, c + z]) })), ...flower([x, 0.13, z], r * 0.95, 0.15, i)]), ...firefly([0.45, 0.85, 0.5], 1.2, 0.36), ...firefly([-0.35, 1.0, 0.45], -0.8, 0.34), ...firefly([0.75, 1.5, -0.35], 2.6, 0.32), ...firefly([0.05, 0.65, 0.75], 0.4, 0.3),
  ],
  hoard: [
    ...earth(14), ...placed(nest(0.82, 0.5, 5, 50), { at: [0, 0.05, 0] }), ...clipped(lump([0, 0.3, 0], [0.5, 0.36, 0.48], 'Gold', 10, 4)), ...range(16).flatMap((i) => { const a = i * 2.4, r = 0.46 * Math.sqrt((i + 0.5) / 16); return placed(lathe(7, [[0.085, 0], [0.085, 0.03]], 'Gold').concat(lid(ring(7, 0.085, 0.03), [0, 0.035, 0], 'Heart', true)), { at: [Math.sin(a) * r, 0.64 - r * r * 0.7, Math.cos(a) * r], tip: 0.5 * Math.cos(a), roll: -0.5 * Math.sin(a) }); }),
    ...egg([-0.26, 0.68, 0.2], 0.15, 0.3), ...egg([0.3, 0.68, 0.05], 0.16, -0.2, 1), ...egg([0.02, 0.76, -0.24], 0.16, 0.1),
    ...circle(6, (i) => { const long = 0.75 + 0.25 * chance(i, 3); return placed([{ corners: [[0, 0, 0], [0.12, long * 0.55, 0.02], [0, long, 0.08], [-0.12, long * 0.55, 0.02]], material: i % 3 === 2 ? 'Pale' : 'Cloth' }, ...tube([[0, -0.1, 0.02], [0, long * 0.95, 0.07]], [0.015, 0.008], 3, 'Silk')], { at: [0, 0.36, 0.6], tip: 0.18, roll: 0.3 * (chance(i, 8) - 0.5) }); }, 0.6),
  ],
  greatskull, crag: [...circle(5, (i) => horn([[0, -0.75 - 0.1 * (i % 2), 0.5], [0, -0.2, 0.42], [0, 0.18, 0.75]], 0.12, 0.05, 'Bark', 5, 5), 0.3), ...circle(6, (i) => locks(2, (t) => [[(t - 0.5) * 0.3, -0.05, 0.62], [(t - 0.5) * 0.32, -0.5 - 0.15 * chance(i), 0.72]], 0.09, ['Moss', 'Lichen'], i))], crownlet: wreath(0.7, 0.1, 6, 0.42), clutch: [[-0.24, 0.1], [0.25, 0.08], [0, -0.26]].flatMap(([x, z], i) => egg([x, 0.24, z], 0.27, 0.15, i)),
  castlemound: [...earth(15, 1.02, 26), ...circle(6, (i) => hill([0, 0, 0.82], [0.2, 0.12 + 0.06 * chance(i), 0.16], i + 2, 7), 0.4)],
  greatarch: mirrored((s) => [...tube(bent([[s * 0.95, 0, 0], [s * 1.5, 1.3, 0.1], [s * 0.1, 2.35, 0.2]], 11), thinning(11, 0.2, 0.02), 8, 'Tusk'), ...[3, 6].flatMap((i) => { const l = bent([[s * 0.95, 0, 0], [s * 1.5, 1.3, 0.1], [s * 0.1, 2.35, 0.2]], 11); return tube([l[i], l[i + 1]], [0.22 - i * 0.015, 0.2 - i * 0.015], 8, 'Cloth'); })]),
  totem: [...branch([[0, 0, 0], [0.12, 0.9, 0], [-0.05, 1.7, 0]], 0.14), ...branch([[0.06, 0.8, 0], [0.4, 1.05, 0.05], [0.5, 1.5, 0.1]], 0.08), ...branch([[0.02, 1.15, 0], [-0.35, 1.3, 0.1], [-0.45, 1.7, 0.1]], 0.07), ...[[0.5, 1.5, 0.1], [-0.45, 1.7, 0.1], [-0.05, 1.7, 0]].flatMap(([x, y, z], i) => flower([x, y, z], 0.3, 0.3, i)), ...lump([0.06, 0.9, 0], [0.2, 0.13, 0.18], 'Moss', 6), ...fringe(5, (t) => [[-0.3 + t * 0.65, 1.2, 0.06], [-0.32 + t * 0.7, 0.75 + 0.1 * Math.sin(t * 9), 0.08]], 0.05, ['Lichen', 'Moss'])],
};
