import { around, belt, bent, circle, type Face, gem, lathe, lid, lump, type P, placed, plate, plus, ring, thinning, tube } from '../shapes';

const steps = (count: number): number[] => Array.from({ length: count + 1 }, (_, i) => i / count);
const scaled = (faces: Face[], x: number, y = x, z = x): Face[] => faces.map((f) => ({ ...f, corners: f.corners.map(([a, b, c]): P => [a * x, b * y, c * z]) }));
/** The same every time, but without a pattern that one sees. */
const chance = (n: number): number => { const v = Math.sin(n * 91.7) * 4371.3; return v - Math.floor(v); };

/** One tongue of fire: thick near its foot, bent like an S. */
const tongue = (foot: P, tip: P, thick: number, material: string, curl = 0.16): Face[] => {
  const along: P = [tip[0] - foot[0], tip[1] - foot[1], tip[2] - foot[2]], shape = [0.55, 1, 0.92, 0.66, 0.34, 0];
  return tube(steps(5).map((t) => plus(plus(foot, along, t), [Math.sin(t * 5.6) * curl * along[1], 0, Math.cos(t * 4.4 + 0.6) * curl * 0.5 * along[1]])), shape.map((s) => s * thick), 6, material);
};
/** Dark tongues outside, bright ones in the middle, for from above one looks right into it. */
const flame = (size: number, count = 5): Face[] => scaled([
  ...circle(count, (i) => tongue([0, 0, 0.26], [0.08, 0.62 + (i % 2) * 0.22, 0.62], 0.2, 'Ember')), ...circle(count - 1, (i) => tongue([0, 0.05, 0.13], [-0.05, 1.0 + (i % 2) * 0.2, 0.26], 0.2, 'Flame'), 0.4), ...tongue([0, 0.05, 0], [0.02, 1.5, 0], 0.22, 'Core'),
], size);

/** A stream of wind around the middle that starts and ends as nothing. */
const swirl = (radius: number, y: number, from: number, sweep: number, thick: number, material: string, { rise = 0, grow = 0, count = 14, flat = 1 } = {}): Face[] => scaled(tube(steps(count).map((t): P => [Math.sin(from + sweep * t) * (radius + grow * t), (y + rise * t) / flat, Math.cos(from + sweep * t) * (radius + grow * t)]), steps(count).map((t) => Math.max(0.004, thick * Math.sin(Math.PI * t) ** 0.6)), 4, material), 1, flat, 1);
/** A whirl that stands on its point. */
const whirl = (high: number, wide: number, turns: number, thick: number): Face[] => [0, 1, 2].flatMap((k) => tube(steps(turns * 9).map((t): P => { const a = (k * Math.PI * 2) / 3 + t * turns * Math.PI * 2, r = wide * (0.12 + 0.88 * t ** 1.3); return [Math.sin(a) * r, 0.05 + high * t, Math.cos(a) * r]; }), steps(turns * 9).map((t) => thick * (0.35 + 0.65 * t) * (t > 0.97 ? 0.1 : 1)), 4, ['Wind', 'Mist', 'Cloth'][k]));

/** A breaking wave that rolls to +z, from one side to the other. */
const wave = (wide: number, high: number, deep: number, sides = 8): Face[] => {
  const line: [number, number][] = [[-0.62, 0], [-0.7, 0.36], [-0.6, 0.72], [-0.3, 1], [0.12, 1.08], [0.46, 0.92], [0.55, 0.66], [0.4, 0.5]], matter = ['Deep', 'Water', 'Deep', 'Water', 'Water', 'Foam', 'Foam'];
  const at = (u: number, v: number): P => { const s = 1 - 0.5 * u * u, [z, y] = line[v]; return [u * wide, y * high * s, (z * s - 0.32 * u * u) * deep]; };
  return [
    ...line.slice(1).flatMap((_, v) => steps(sides).slice(1).map((t, i): Face => { const a = (i / sides) * 2 - 1, b = t * 2 - 1; return { corners: [at(a, v), at(b, v), at(b, v + 1), at(a, v + 1)], material: matter[v] }; })),
    ...steps(sides - 2).map((t) => t * 1.7 - 0.85).flatMap((u, i) => lump(at(u, 6), [0.15 * high, 0.12 * high, 0.13 * high].map((v) => v * (0.7 + 0.6 * chance(i + sides))) as P, 'Foam', 5, i)),
  ];
};
/** A spout that falls back on all sides. */
const spout = (high: number, wide: number, count = 6): Face[] => [...tube([[0, 0, 0], [0, high * 0.6, 0], [0, high, 0]], [wide * 0.34, wide * 0.22, wide * 0.1], 6, 'Water'), ...circle(count, (i) => tube(bent([[0, high * 0.85, 0], [0, high * 1.05, wide * 0.5], [0, 0, wide]], 6), thinning(6, wide * 0.13, wide * 0.09), 4, i % 2 ? 'Foam' : 'Water'))];

const zigzag = (points: P[], thick: number, material = 'Spark'): Face[] => tube(points, points.map((_, i) => (i === 0 || i === points.length - 1 ? 0.004 : thick * (1.1 - (0.5 * i) / points.length))), 4, material);
/** Lightning that comes down, with one branch. */
const bolt = (high: number, wide = 0.22): Face[] => [...zigzag([[0, 1, 0], [0.9, 0.64, 0], [-0.7, 0.52, 0], [0.55, 0.24, 0], [-0.35, 0, 0]].map(([x, y, z]): P => [x * wide * high, y * high, z]), 0.085 * high), ...zigzag([[-0.6, 0.54, 0], [-1.3, 0.34, 0.2], [-1, 0.3, 0.2], [-1.5, 0.1, 0.3]].map(([x, y, z]): P => [x * wide * high, y * high, z * wide * high]), 0.045 * high)];

type Sign = 'fire' | 'water' | 'wind' | 'stone' | 'storm';
const STROKES: Record<Sign, [number, number][][]> = {
  fire: [[[-0.34, -0.5], [0, 0.02], [0.34, -0.5]], [[0, 0.02], [0, 0.5]]],
  water: [[[-0.4, 0.16], [-0.14, 0.42], [0.14, 0.16], [0.4, 0.42]], [[-0.4, -0.34], [-0.14, -0.08], [0.14, -0.34], [0.4, -0.08]]],
  wind: [[[-0.36, -0.46], [0.36, -0.3], [0.32, 0.4], [-0.3, 0.36], [-0.24, -0.04], [0.06, 0]]],
  stone: [[[0, 0.5], [0.36, 0], [0, -0.5], [-0.36, 0], [0, 0.5]]],
  storm: [[[0.24, 0.52], [-0.26, 0.06], [0.24, -0.06], [-0.24, -0.52]]],
};
/** A sign of one element that stands out a little from the stone, seen from the front. */
const rune = (sign: Sign, size: number, material = 'Cloth', thick = 0.17): Face[] => scaled(STROKES[sign].flatMap((line) => line.slice(1).flatMap(([x, y], i) => {
  const [a, b] = line[i], long = Math.hypot(x - a, y - b) / 2 + thick / 2, w = thick / 2;
  return placed(plate([[-long, -w], [long, -w], [long, w], [-long, w]], 0.1, material), { at: [(x + a) / 2, (y + b) / 2, 0], roll: Math.atan2(y - b, x - a) });
})), size);

/** A stone that somebody put up long ago, with a slanted top. */
const menhir = (high: number, wide: number, seed: number, { lean = 0, deep = 0.72, sides = 7, material = 'Stone' } = {}): Face[] => {
  const rings = [[0, 0.98], [0.14, 1.04], [0.48, 0.92], [0.84, 0.74], [1, 0.46]].map(([up, r], k) => around(sides, (a, i): P => {
    const rough = 0.88 + 0.24 * chance(seed * 7 + i + (k > 2 ? k * 13 : 0)), slant = k > 2 ? Math.sin(a + seed) * 0.05 * high : 0;
    return [Math.sin(a) * wide * r * rough, up * high + slant, Math.cos(a) * wide * r * rough * deep + lean * up * high];
  })), top = rings[4].reduce((sum, p) => plus(sum, p, 1 / sides), [0, 0, 0] as P);
  return [...rings.slice(1).flatMap((r, k) => belt(rings[k], r, material, true)), ...lid(rings[4], plus(top, [0, 0.02 * high, 0]), 'Pale', true)];
};
/** The same with a sign on the side that faces +z. */
const marked = (high: number, wide: number, seed: number, sign: Sign, more: Parameters<typeof menhir>[3] = {}, size = wide * 1.4): Face[] => [...menhir(high, wide, seed, more), ...placed(rune(sign, size, 'Cloth', 0.19), { at: [0, high * 0.58, wide * (more.deep ?? 0.72) * 0.9 + (more.lean ?? 0) * high * 0.58], tip: 0.1 + (more.lean ?? 0) })];

/** A flat stone between two circles. */
const slab = (near: number, far: number, from: number, to: number, high: number, material: string): Face[] => {
  const at = (r: number, a: number, y: number): P => [Math.sin(a) * r, y, Math.cos(a) * r], edge = (y: number, by: number): P[] => [at(near + by, from + by, y), at(far - by, from + by, y), at((far - by) * 1.02, (from + to) / 2, y), at(far - by, to - by, y), at(near + by, to - by, y)], low = edge(0, 0), top = edge(high, 0.02);
  return [...belt(low, top, material, true), { corners: top, material, solid: true }];
};
/** The cracked ground under every building, with a line of power in the team's colour let into it. */
const yard = (seed: number, { line = 0.6, wide = 0.15, middle = true } = {}): Face[] => [
  ...belt(ring(12, 0.95, 0), ring(12, 0.93, 0.05), 'Crack', true), ...lid(ring(12, 0.93, 0.05), [0, 0.05, 0], 'Crack', true), ...belt(ring(20, line + wide / 2, 0.085), ring(20, line - wide / 2, 0.085), 'Cloth', true),
  ...Array.from({ length: 9 }, (_, i) => slab(line + wide / 2 + 0.01, 0.92 + 0.07 * chance(seed + i), ((i + 0.24 * chance(seed * 3 + i)) / 9) * Math.PI * 2, ((i + 0.96 + 0.2 * chance(seed * 3 + i + 1)) / 9) * Math.PI * 2 - 0.05, 0.08 + 0.06 * chance(seed * 5 + i), chance(seed + i * 3) > 0.6 ? 'Pale' : 'Stone')).flat(),
  ...(middle ? Array.from({ length: 5 }, (_, i) => slab(0.02, line - wide / 2 - 0.01, ((i + 0.04) / 5) * Math.PI * 2, ((i + 0.93) / 5) * Math.PI * 2, 0.09 + 0.05 * chance(seed * 9 + i), i % 2 ? 'Stone' : 'Pale')).flat() : []),
];

/** The ring that every being wears, as wide as `radius`, with stones let into it. */
const hoop = (radius: number, thick: number, studs: number, matter = 'Stone', sides = 14): Face[] => {
  const rim = (r: number, y: number) => ring(sides, r, y);
  return [...belt(rim(radius, -thick), rim(radius + thick * 0.55, 0), 'Cloth', true), ...belt(rim(radius + thick * 0.55, 0), rim(radius, thick), 'Cloth', true), ...belt(rim(radius, thick), rim(radius - thick * 0.6, thick), 'Cloth', true), ...belt(rim(radius - thick * 0.6, thick), rim(radius - thick * 0.6, -thick), 'Cloth', true), ...circle(studs, (i) => lump([0, 0, radius + thick * 0.2], [thick * 0.75, thick * 1.35, thick * 0.75], matter, 5, i), 0.3)];
};

const drop = (size: number): Face[] => scaled(lathe(8, [[0, -0.5], [0.34, -0.42], [0.5, -0.12], [0.42, 0.2], [0.2, 0.55], [0, 0.95]], 'Water'), size);
const cloud = (wide: number, high: number, puffs: number): Face[] => [...lump([0, 0, 0], [wide * 0.7, high, wide * 0.62], 'Wind', 9, 2), ...circle(puffs, (i) => lump([0, -high * 0.25 + (i % 2) * high * 0.3, wide * 0.6], [wide * 0.42, high * (0.62 + (i % 3) * 0.12), wide * 0.36], i % 2 ? 'Mist' : 'Wind', 7, i))];
/** A basin on a foot, with its rim in the team's colour. */
const bowl = (radius: number, high: number, inside: string, count = 12): Face[] => [
  ...lathe(count, [[radius * 0.62, 0], [radius * 0.56, high * 0.3], [radius * 0.98, high * 0.82]], 'Stone'), ...belt(ring(count, radius * 0.98, high * 0.82), ring(count, radius * 1.04, high), 'Pale', true), ...belt(ring(count, radius * 1.04, high), ring(count, radius * 0.8, high), 'Cloth', true),
  ...belt(ring(count, radius * 0.8, high), ring(count, radius * 0.76, high * 0.84), 'Crack', true), ...lid(ring(count, radius * 0.78, high * 0.86), [0, high * 0.86, 0], inside, true),
];
const pebble = (x: number, y: number, z: number, r: number, seed: number, material = 'Stone'): Face[] => lump([x, y, z], [r, r * 0.66, r * 0.9], material, 7, seed);
/** Stones that lie on each other, each smaller than the one below. */
const cairn = (sizes: [number, number][], seed: number, painted: number): Face[] => {
  let y = 0;
  return sizes.flatMap(([r, h], i) => {
    y += h;
    const at: P = [(chance(seed + i) - 0.5) * r * 0.24, y, (chance(seed * 2 + i) - 0.5) * r * 0.24], stone = lump(at, [r, h * 1.06, r * 0.86], i === painted ? 'Cloth' : i % 2 ? 'Pale' : 'Stone', 9, seed + i);
    y += h * 0.86;
    return stone;
  });
};

const SIGNS: Sign[] = ['fire', 'water', 'wind', 'stone', 'storm'];
/** What each of the five looks like when it floats in the air. */
const orb = (i: number, size: number): Face[] => [
  () => flame(size * 1.05, 4).map((f) => ({ ...f, corners: f.corners.map((p) => plus(p, [0, -size * 0.55, 0])) })), () => [...drop(size * 1.25), ...swirl(size * 0.72, -size * 0.1, 0, 5.6, size * 0.12, 'Foam', { rise: size * 0.2 })], () => [...lump([0, 0, 0], [size * 0.42, size * 0.42, size * 0.42], 'Wind', 7), ...[-0.3, 0.05, 0.4].flatMap((y, k) => swirl(size * (0.62 + k * 0.1), size * y, k * 2, 5.2, size * 0.13, k === 1 ? 'Mist' : 'Wind'))],
  () => [...lump([0, 0, 0], [size * 0.66, size * 0.6, size * 0.6], 'Stone', 7, 3), ...lump([0, size * 0.3, 0], [size * 0.58, size * 0.42, size * 0.52], 'Moss', 7, 5)], () => [...gem([0, -size * 0.75, 0], [0, size * 0.75, 0], size * 0.42, 'Spark', 5, 0.5), ...circle(3, () => placed(zigzag([[0, -0.5, 0], [0.2, -0.1, 0], [-0.1, 0.1, 0], [0.15, 0.55, 0]].map((p) => p.map((v) => v * size * 1.2) as P), size * 0.09, 'Core'), { at: [0, 0, size * 0.62] }))],
][i]();

const hole = (wide: number, high: number): [number, number][] => around(8, (a) => [Math.cos(a) * wide, Math.sin(a) * high, 0]).map(([x, y]) => [x, y]);
/** One face of the Fifth Voice, that looks to +z with its mouth open. Every matter is a part of its own, for only parts of several colours turn. */
const MASK = {
  stone: [
    ...plate([[-0.3, -0.95], [0.3, -0.95], [0.52, -0.3], [0.56, 0.45], [0.34, 0.98], [0, 1.3], [-0.34, 0.98], [-0.56, 0.45], [-0.52, -0.3]], 0.26, 'Stone', 0.1), ...placed(plate([[-0.5, -0.07], [0.5, -0.07], [0.42, 0.13], [0, 0.04], [-0.42, 0.13]], 0.3, 'Stone'), { at: [0, 0.5, 0.2] }), ...gem([0, 0.55, 0.2], [0, -0.2, 0.36], 0.14, 'Stone', 4, 0.8), 
  ],
  dark: [...[-1, 1].flatMap((s) => placed(plate(hole(0.2, 0.2), 0.06, 'Hollow'), { at: [s * 0.25, 0.22, 0.23] })), ...placed(plate(hole(0.24, 0.36), 0.06, 'Hollow'), { at: [0, -0.5, 0.21] })],
  light: [...[-1, 1].flatMap((s) => placed(plate(hole(0.12, 0.12), 0.1, 'Core'), { at: [s * 0.25, 0.22, 0.25] })), ...placed(plate(hole(0.13, 0.22), 0.1, 'Core'), { at: [0, -0.52, 0.23] })],
};
const five = (faces: Face[]): Face[] => circle(5, () => placed(faces, { at: [0, 1.95, 0.55], tip: -0.3 }));

const idol = (): Face[] => [...five(MASK.stone), ...lathe(7, [[0, 0], [0.2, 0.2], [0.42, 0.62], [0.5, 1.0]], 'Stone', 0.12), ...lathe(5, [[0.5, 1], [0.44, 2.6], [0.2, 3.05]], 'Stone')];
const idolLight = (): Face[] => [...five(MASK.light), ...gem([0, 2.7, 0], [0, 4.0, 0], 0.3, 'Core', 6, 0.35)];
const idolCloth = (): Face[] => [...belt(ring(15, 0.78, 1.0), ring(15, 0.55, 1.22), 'Cloth'), ...circle(5, () => [{ corners: [[-0.42, 1.0, 0.7], [0.42, 1.0, 0.7], [0.3, 0.45, 0.92], [0, 0.2, 0.96], [-0.3, 0.45, 0.92]] as P[], material: 'Cloth' }]), ...five([...placed(rune('stone', 0.34, 'Cloth', 0.3), { at: [0, 0.84, 0.2] })])];

export const PARTS: Record<string, Face[]> = {
  // Worn by the beings, in the size of their models.
  breeze: [...swirl(1.25, 0.5, 0, 4.9, 0.17, 'Wind', { rise: 0.18 }), ...swirl(1.5, 0.1, 2.4, 4.6, 0.24, 'Cloth', { rise: 0.2 }), ...swirl(0.95, -0.35, 4.4, 5, 0.19, 'Cloth', { rise: 0.18 }), ...swirl(0.55, -0.75, 1, 5, 0.13, 'Wind', { rise: 0.15 })],
  gale: [...swirl(1.85, 0.75, 0, 3.6, 0.2, 'Wind', { rise: 0.3, grow: 0.3 }), ...swirl(1.85, 0.75, Math.PI, 3.6, 0.27, 'Cloth', { rise: 0.3, grow: 0.3 }), ...swirl(1.7, -0.1, 1.2, 4.6, 0.3, 'Cloth', { rise: 0.2 }), ...swirl(1.25, -0.6, 3.4, 5, 0.24, 'Wind', { rise: 0.2 }), ...swirl(0.8, -1.05, 0.4, 5.2, 0.2, 'Cloth', { rise: 0.18 }), ...swirl(0.4, -1.4, 2, 5.2, 0.14, 'Wind', { rise: 0.15 })],
  puff: cloud(1.25, 0.55, 8),
  crest: wave(0.95, 1, 1.05),
  /** Waves that roll away on all sides, and a fountain on the head. */
  surge: circle(5, () => placed(wave(0.62, 0.78, 0.62, 5), { at: [0, 0, 0.95] }), 0.5),
  fountain: spout(1.15, 0.82, 8),
  puddle: [...hoop(1.02, 0.17, 7, 'Foam')],
  blaze: [...tongue([0, -0.2, 0.1], [0, 1.7, -0.75], 0.46, 'Core', 0.1), ...[-1, 1].flatMap((s) => [...tongue([s * 0.3, -0.25, 0], [s * 0.75, 1.3, -1.0], 0.42, 'Flame', s * 0.12), ...tongue([s * 0.5, -0.4, -0.2], [s * 1.25, 0.6, -1.2], 0.38, 'Ember', s * 0.14)]), ...tongue([0, -0.2, -0.35], [0, 0.7, -1.4], 0.36, 'Ember', 0.1)],
  inferno: [...circle(7, (i) => tongue([0, -0.15, 0.36], [0.1, 0.75 + (i % 2) * 0.4, 0.95], 0.3, 'Ember')), ...circle(5, (i) => tongue([0, 0, 0.2], [-0.08, 1.5 + (i % 2) * 0.35, 0.42], 0.3, 'Flame'), 0.4), ...tongue([0, 0, 0], [0, 2.3, -0.1], 0.34, 'Core', 0.08)],
  firebelt: hoop(1.42, 0.27, 7, 'Core'),
  firering: hoop(0.95, 0.24, 6, 'Core'),
  /** Flames that rise around the legs. */
  pyre: [...circle(8, (i) => tongue([0, -0.45, 0.4], [0.05, 0.5 + (i % 2) * 0.35, 0.95], 0.3, 'Ember')), ...circle(6, (i) => tongue([0, -0.4, 0.3], [-0.05, 0.75 + (i % 2) * 0.3, 0.62], 0.28, 'Flame'), 0.3)],
  /** Lightning in all directions, so that from above it looks like a star. */
  bolts: circle(5, () => [...zigzag([[0, 0.1, 0.5], [0.3, 0.2, 0.95], [-0.12, 0.25, 1.15], [0.24, 0.4, 1.65], [0, 0.45, 1.8], [0.08, 0.6, 2.3]], 0.17, 'Hot'), ...swirl(1.4, 0, 0.2, 0.95, 0.27, 'Cloth', { count: 5 })]),
  yoke: hoop(1, 0.24, 6, 'Pale', 10),
  shoulder: [...lump([0, 0, 0], [1, 0.85, 0.95], 'Stone', 8, 4), ...lump([0.05, 0.42, 0], [0.8, 0.52, 0.78], 'Moss', 8, 2), ...lump([0.5, 0.75, 0.25], [0.36, 0.32, 0.34], 'Pale', 6, 5)],
  pine: [...tube([[0, 0, 0], [0.03, 0.7, 0]], [0.12, 0.09], 5, 'Bark'), ...[[0.62, 0.4, 0.62], [0.48, 0.82, 0.58], [0.32, 1.22, 0.55]].flatMap(([r, y, h], i) => [...lathe(7, [[r, y], [0, y + h]], i % 2 ? 'Fern' : 'Moss', 0.3), ...lid([...ring(7, r, y)].reverse(), [0, y + 0.08, 0], 'Moss', true)])],
  chest: [...lump([0, 0, 0], [1, 0.95, 1.25], 'Stone', 9, 3), ...lump([0.15, 0.62, 0.55], [0.6, 0.5, 0.6], 'Pale', 7, 5), ...lump([0.2, 0.6, -0.6], [0.62, 0.5, 0.6], 'Stone', 7, 7), ...lump([-0.55, 0.35, 0], [0.55, 0.55, 0.8], 'Moss', 8, 2)],
  /** Flat stones on the head, and a whole hill on the back. */
  stack: cairn([[0.95, 0.3], [0.8, 0.28], [0.5, 0.22]], 4, 1),
  hill: [...lump([0, 0, 0], [0.8, 0.7, 1.15], 'Stone', 9, 6), ...lump([0.05, 0.28, 0], [0.78, 0.6, 1.08], 'Moss', 9, 4), ...lump([-0.1, 0.72, -0.5], [0.3, 0.26, 0.28], 'Pale', 6, 5)],

  // The legend. Its base and the parts that keep still have one matter each.
  voice: idol(),
  voicelight: idolLight(),
  voicedark: five(MASK.dark),
  voicecloth: idolCloth(),
  voices: [...circle(5, (i) => placed(orb(i, 0.6), { at: [0, 0.95, 1.28] })), ...circle(5, () => swirl(1.3, 0.9, 0.24, 0.78, 0.13, 'Cloth', { count: 7 }))],

  // Buildings, in cells.
  windcage: [...yard(3), ...circle(4, (i) => placed([...tube(bent([[0, 0, 0.62], [0, 0.75, 0.82], [0.03, 1.3 + (i % 2) * 0.12, 0.42]], 6), [0.17, 0.17, 0.16, 0.14, 0.12, 0.09, 0.03], 5, 'Stone'), ...tube(bent([[0, 0.6, 0.79], [0, 0.72, 0.81], [0, 0.84, 0.8]], 2), [0.175, 0.18, 0.17], 5, 'Cloth')], {}), Math.PI / 4), ...whirl(1.0, 0.46, 3, 0.07)],
  windtemple: [...yard(5), ...circle(6, (i) => placed(marked(1.05 + (i % 2) * 0.2, 0.2, i + 2, 'wind', { lean: -0.06 }), { at: [0, 0.05, 0.74] }), Math.PI / 6), ...whirl(1.75, 0.68, 4, 0.085), ...circle(3, (i) => pebble(0, 1.45 + i * 0.12, 0.74, 0.12, i))],
  springbasin: [...yard(7, { line: 0.72 }), ...placed(bowl(0.56, 0.42, 'Water'), { at: [0, 0.06, 0.1] }), ...placed(spout(0.5, 0.32), { at: [0, 0.4, 0.1] }), ...placed(marked(1.15, 0.27, 4, 'water'), { at: [0, 0.05, -0.66] }), ...[-1, 1].flatMap((s) => placed(menhir(0.6, 0.18, s + 3), { at: [s * 0.62, 0.05, -0.5], turn: -s * 0.6 }))],
  deepbasin: [
    ...yard(9, { line: 0.86, wide: 0.12 }), ...placed(bowl(0.8, 0.44, 'Deep', 14), { at: [0, 0.04, 0] }), ...swirl(0.5, 0.45, 0, 5.4, 0.05, 'Foam', { count: 18, grow: 0.06 }), ...swirl(0.32, 0.45, 2, 5.2, 0.05, 'Water', { count: 14 }),
    ...placed(wave(0.52, 1.1, 0.62, 8), { at: [0.02, 0.38, -0.08], turn: 0.75 }), ...circle(3, (i) => placed(marked([1.25, 0.8, 0.8][i], [0.25, 0.2, 0.2][i], i + 6, 'water'), { at: [0, 0, 0.84] }), Math.PI),
  ],
  firebowl: [...yard(11), ...placed(bowl(0.52, 0.62, 'Core', 10), { at: [0, 0.06, 0] }), ...placed(flame(0.62), { at: [0, 0.6, 0] }), ...circle(4, (i) => placed(marked(0.62, 0.17, i + 9, 'fire'), { at: [0, 0.04, 0.8] }), Math.PI / 4)],
  firecrown: [
    ...yard(13, { line: 0.86, wide: 0.13 }), ...placed(bowl(0.6, 0.5, 'Core', 10), { at: [0, 0.06, 0] }), ...placed(flame(1.0, 6), { at: [0, 0.46, 0] }),
    ...circle(7, (i) => [...tube(bent([[0, 0, 0.72], [0, 0.6, 0.9], [0, 1.02 + (i % 2) * 0.22, 0.66]], 5), [0.17, 0.18, 0.15, 0.12, 0.07, 0.01], 5, 'Stone'), ...lump([0, 0.42, 0.9], [0.09, 0.12, 0.07], 'Core', 5, i)]),
  ],
  hall: [
    ...yard(15, { line: 0.5, wide: 0.3 }), ...circle(5, (i) => [...placed(marked(1.5, 0.2, i + 4, SIGNS[i], { sides: 6 }, 0.32), { at: [0, 0.05, 0.8] }), ...placed(orb(i, 0.32), { at: [0, 1.86, 0.8] })], Math.PI),
    ...lathe(8, [[0.36, 0.1], [0.34, 0.24], [0.26, 0.26]], 'Pale'), ...scaled([...idol(), ...five(MASK.dark), ...idolLight(), ...idolCloth()], 0.4).map((f) => ({ ...f, corners: f.corners.map((p) => plus(p, [0, 0.2, 0])) })),
  ],
  stormpillar: [
    ...yard(17), ...lathe(8, [[0.42, 0.06], [0.4, 0.2], [0.27, 0.24]], 'Pale'), ...lathe(8, [[0.25, 0.24], [0.21, 0.72]], 'Stone', 0.1), ...lathe(8, [[0.27, 0.72], [0.27, 0.86]], 'Cloth'), ...lathe(8, [[0.21, 0.86], [0.18, 1.3]], 'Stone', 0.1), ...lathe(8, [[0.18, 1.3], [0.32, 1.42], [0.3, 1.5], [0.1, 1.5]], 'Pale'),
    ...gem([0, 1.5, 0], [0, 2.3, 0], 0.2, 'Spark', 6, 0.45), ...circle(4, () => placed(bolt(1.15, 0.2), { at: [0, 0.1, 0.62], turn: 0.5, tip: -0.32 }), 0.4), ...circle(4, (i) => pebble(0, 0.1, 0.82, 0.13, i), 1.1),
  ],
  smallcairn: [...yard(19), ...placed(cairn([[0.52, 0.16], [0.42, 0.14], [0.34, 0.12], [0.22, 0.1]], 3, 2), { at: [0.05, 0.06, -0.08] }), ...placed(cairn([[0.24, 0.09], [0.17, 0.07], [0.11, 0.06]], 8, 1), { at: [-0.62, 0.06, 0.4] }), ...placed(cairn([[0.22, 0.09], [0.15, 0.07]], 5, 1), { at: [0.64, 0.06, 0.45] }), ...lump([0.08, 0.36, -0.36], [0.3, 0.1, 0.16], 'Moss', 7), ...pebble(0.66, 0.12, -0.5, 0.16, 4, 'Moss')],
  greatcairn: [
    ...yard(21, { line: 0.84, wide: 0.14 }), ...placed(cairn([[0.68, 0.24], [0.54, 0.23], [0.48, 0.2], [0.36, 0.17], [0.28, 0.14], [0.16, 0.1]], 11, 2), { at: [0, 0.04, -0.05] }), ...lump([0.1, 0.5, 0.36], [0.4, 0.1, 0.2], 'Moss', 7), ...lump([-0.32, 0.9, 0], [0.24, 0.09, 0.26], 'Moss', 7, 3),
    ...[-1, 1].flatMap((s) => placed(marked(0.8, 0.22, s + 13, 'stone', { lean: -0.12 }), { at: [s * 0.66, 0.05, 0.52], turn: s * 0.5 })),
  ],
  standingstone: [
    ...yard(23), ...menhir(2.15, 0.4, 4, { deep: 0.62, sides: 8 }), ...[rune('storm', 0.8, 'Cloth', 0.17)].flatMap((r) => [...placed(r, { at: [0, 1.42, 0.24], tip: 0.06 }), ...placed(r, { at: [0, 1.42, -0.24], turn: Math.PI, tip: 0.06 })]), ...[0.62, 0.86].flatMap((y, i) => belt(ring(8, 0.44 - i * 0.02, y, 0.68), ring(8, 0.43 - i * 0.02, y + 0.1, 0.68), i ? 'Spark' : 'Cloth', true)),
    ...circle(5, (i) => pebble(0, 1.1 + (i % 3) * 0.32, 0.64, 0.14, i, i % 2 ? 'Pale' : 'Stone')), ...circle(4, (i) => pebble(0, 0.14, 0.76, 0.2, i + 3), 0.6),
  ],
  foursprings: [
    ...yard(25, { line: 0.28, wide: 0.16, middle: false }), ...marked(1.3, 0.22, 6, 'stone', { deep: 0.9 }), ...circle(4, (i) => placed([...bowl(0.29, 0.3, ['Core', 'Mist', 'Moss', 'Water'][i], 8), ...[() => placed(flame(0.34, 4), { at: [0, 0.26, 0] }), () => placed(whirl(0.5, 0.2, 2, 0.035), { at: [0, 0.24, 0] }), () => cairn([[0.17, 0.09], [0.12, 0.07], [0.08, 0.05]], 4, 9).map((f) => ({ ...f, corners: f.corners.map((p) => plus(p, [0, 0.24, 0])) })), () => placed(spout(0.34, 0.17, 5), { at: [0, 0.24, 0] })][i]()], { at: [0, 0.06, 0.66] }), Math.PI / 4),
  ],
  raincaller: [
    ...yard(27, { line: 0.74 }), ...lid(ring(12, 0.62, 0.15), [0, 0.15, 0], 'Water', true), ...circle(5, (i) => placed(marked(0.72, 0.17, i + 5, 'water'), { at: [0, 0.05, 0.8] }), Math.PI), ...placed(cloud(0.62, 0.26, 7), { at: [0, 1.52, 0] }), ...swirl(0.74, 1.4, 0, 5.6, 0.07, 'Cloth'),
    ...Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, r = 0.14 + 0.4 * Math.sqrt(i / 13), y = 0.3 + 0.5 * chance(i); return tube([[Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a) * r + 0.04, y + 0.42, Math.cos(a) * r]], [0.032, 0.012], 4, i % 3 ? 'Water' : 'Foam'); }).flat(),
  ],
  starsieve: [
    ...yard(29), ...placed([...circle(11, (i) => placed(menhir(0.36, 0.17, i, { sides: 5 }), { at: [0, -0.1, 0.62], tip: Math.PI / 2 - 0.1 })), ...belt(ring(22, 0.62, 0.17), ring(22, 0.52, 0.17), 'Cloth'), ...[-0.36, -0.12, 0.12, 0.36].flatMap((x) => { const half = Math.sqrt(0.36 - x * x); return [...tube([[x, 0.02, -half], [x, 0.02, half]], [0.022, 0.022], 3, 'Core'), ...tube([[-half, 0.02, x], [half, 0.02, x]], [0.022, 0.022], 3, 'Core')]; })], { at: [0, 1.12, -0.05], tip: 0.5 }),
    ...[-1, 1].flatMap((s) => placed(menhir(0.98, 0.18, s + 7), { at: [s * 0.62, 0.05, -0.1], roll: -s * 0.08 })), ...menhir(0.75, 0.2, 3).map((f) => ({ ...f, corners: f.corners.map((p) => plus(p, [0, 0.05, -0.62])) })), ...[[0.1, 0.62, 0.2], [-0.25, 0.4, 0.05], [0.28, 0.32, -0.12], [-0.05, 1.5, -0.1]].flatMap(([x, y, z], i) => [...lump([x, y, z], [0.09, 0.09, 0.09], 'Ember', 5, i), ...tongue([x, y, z], [x, y + 0.34, z], 0.07, 'Core', 0.05)]),
  ],
  leyline: [
    ...yard(31, { line: 0.2, wide: 0.12, middle: false }), ...tube(steps(16).map((t): P => [-0.86 + 1.72 * t, 0.12, Math.sin(t * Math.PI * 2) * 0.42]), Array(17).fill(0.11), 6, 'Cloth'), ...tube(steps(16).map((t): P => [-0.87 + 1.74 * t, 0.2, Math.sin(t * Math.PI * 2) * 0.42]), Array(17).fill(0.05), 4, 'Core'),
    ...[[-0.66, -0.42, 0.95, 'wind'], [-0.3, 0.74, 0.62, 'fire'], [0.3, -0.72, 1.05, 'water'], [0.66, 0.42, 0.72, 'storm']].flatMap(([x, z, high, sign], i) => placed(marked(high as number, 0.21, i + 2, sign as Sign), { at: [x as number, 0.05, z as number] })), ...gem([0, 0.12, 0], [0, 0.95, 0], 0.16, 'Core', 6, 0.4),
  ],
  heart: [
    ...yard(33, { line: 0.72, wide: 0.2 }), ...circle(5, (i) => tube(bent([[0, 0.02, 0.6], [0, 0.5, 0.9], [0, 1.05 + (i % 2) * 0.12, 0.8]], 6), [0.18, 0.18, 0.16, 0.13, 0.1, 0.07, 0.02], 5, 'Stone'), Math.PI), ...circle(5, (i) => orb(i, 0.2).map((f) => ({ ...f, corners: f.corners.map((p) => plus(p, [0, 0.26, 0.9])) }))),
    ...placed([...[-1, 1].flatMap((s) => lump([s * 0.2, 0.18, 0], [0.33, 0.33, 0.27], 'Cloth', 8, 2)), ...tube([[0, 0.22, 0], [0, -0.1, 0], [0, -0.62, 0]], [0.4, 0.4, 0.01], 8, 'Cloth'), ...circle(1, () => gem([0, -0.3, 0], [0, 0.85, 0], 0.15, 'Core', 6, 0.5))], { at: [0, 1.12, 0], tip: -0.45 }), ...swirl(0.6, 1.0, 0, 5.8, 0.045, 'Core', { rise: 0.2 }),
  ],
  geode: [
    ...yard(35), ...[-1, 1].flatMap((s) => placed([...lathe(9, [[0.2, -0.42], [0.46, -0.28], [0.56, 0]], 'Stone'), ...belt(ring(9, 0.56, 0), ring(9, 0.45, 0.01), 'Pale', true), ...lid(ring(9, 0.46, 0.0), [0, -0.12, 0], 'Cloth', true), ...circle(6, (i) => gem([0, -0.06, 0.24], [0, 0.22 + (i % 2) * 0.1, 0.3], 0.1, ['Cloth', 'Core', 'Water'][i % 3], 5)), ...gem([0, -0.1, 0], [0, 0.42, 0], 0.14, 'Core', 5)], { at: [s * 0.42, 0.5, 0], roll: s * 0.75, tip: 0.35 })), ...circle(7, (i) => gem([0, 0.08, 0.7], [0.1, 0.3, 0.76], 0.075, ['Core', 'Cloth', 'Water', 'Spark'][i % 4], 5), 0.3),
  ],

  // For the castle, 1 wide.
  terrace: [...[[1, 0, 0.12, 'Stone'], [0.84, 0.12, 0.22, 'Pale'], [0.66, 0.22, 0.34, 'Stone']].flatMap(([r, low, high, m]) => { const wide = r as number, edge = around(14, (a, i): P => [Math.sin(a) * wide * (0.95 + 0.07 * chance(i + wide)), high as number, Math.cos(a) * wide * (0.95 + 0.07 * chance(i + wide))]); return [...belt(edge.map(([x, , z]): P => [x * 1.03, low as number, z * 1.03]), edge, m as string, true), ...lid(edge, [0, high as number, 0], m as string, true)]; }), ...belt(ring(28, 0.8, 0.235), ring(28, 0.71, 0.235), 'Cloth', true), ...belt(ring(24, 0.56, 0.355), ring(24, 0.46, 0.355), 'Cloth', true)],
  giants: circle(5, (i) => [...placed(marked(2.3, 0.36, i + 2, SIGNS[i], { lean: -0.05, sides: 8 }, 0.66), { at: [0, 0, 1.5] }), ...placed(orb(i, 0.56), { at: [0, 2.9, 1.4] })], Math.PI),
  world: [
    ...lathe(10, [[0, -1.2], [0.16, -0.9], [0.42, -0.5], [0.72, -0.2], [0.86, 0]], 'Stone', 0.12), ...belt(ring(10, 0.86, 0), ring(10, 0.8, 0.12), 'Moss', true), ...lid(ring(10, 0.8, 0.12), [0, 0.16, 0], 'Moss', true), ...hoop(1.12, 0.15, 10, 'Core', 24),
    ...circle(5, (i) => placed(menhir(0.62, 0.17, i + 4), { at: [0, 0.1, 0.6] }), 0.6), ...gem([0, 0.12, 0], [0, 1.35, 0], 0.3, 'Core', 6, 0.42), ...placed(gem([0, 0, 0], [0, 0.7, 0], 0.17, 'Spark', 6, 0.5), { at: [0.2, 0.12, 0.12], roll: -0.4 }), ...placed(gem([0, 0, 0], [0, 0.6, 0], 0.16, 'Water', 6, 0.5), { at: [-0.2, 0.12, 0.1], roll: 0.45 }),
  ],
  /** Five streams that run from the middle to the five stones. */
  streams: circle(5, (i) => { const line = bent([[0, 0.16, 0.2], [0.08, 0.12, 0.7], [0, 0.05, 1.15]], 6); return tube(line, thinning(6, 0.09, 0.07), 5, ['Flame', 'Water', 'Wind', 'Moss', 'Spark'][i]); }, Math.PI),
};
