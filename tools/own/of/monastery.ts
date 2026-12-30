import { around, belt, block, circle, type Face, horn, lathe, lid, lump, minus, type P, placed, plate, plus, ring, tube } from '../shapes';

const mixed = (a: P, b: P, t: number): P => plus(a, minus(b, a), t);
const scaled = (faces: Face[], by: number): Face[] => placed(faces, { size: by });

interface Roof { /** Half of its width and depth at the eaves. */ wide: number; deep?: number; high: number; /** Half the length of its ridge; without one it ends in a point. */ ridge?: number; /** Corners, when it is not a rectangle. */ sides?: number; y?: number; lift?: number; ribs?: number; field?: string; edge?: string; /** Rows of tiles in the colour of the edge. */ band?: number }

/** The tiled roof that makes this faction: hollow slopes that end in raised corners. */
function pagoda({ wide, deep = wide, high, ridge = 0, sides, y = 0, lift = wide * 0.24, ribs = 8, field = 'Jade', edge = 'Cloth', band = 2 }: Roof): Face[] {
  const corners: P[] = sides ? ring(sides, wide, 0) : [[-wide, 0, deep], [wide, 0, deep], [wide, 0, -deep], [-wide, 0, -deep]], tops: P[] = sides ? corners.map(() => [0, 0, 0]) : [[-ridge, 0, 0], [ridge, 0, 0], [ridge, 0, 0], [-ridge, 0, 0]];
  const rows = [0, 0.16, 0.34, 0.62, 1], thick = wide * 0.045, far = Math.min(wide, deep), next = (i: number) => (i + 1) % corners.length;
  const on = (side: number, u: number, v: number, up = 0): P => {
    const low = 1 - v, end = Math.abs(2 * u - 1), [x, , z] = mixed(mixed(corners[side], corners[next(side)], u), mixed(tops[side], tops[next(side)], u), v), out = 1 + 0.07 * end ** 4 * low * low;
    return [x * out, y + high * v * (0.42 + 0.58 * v) + lift * end ** 3 * low * low + up, z * out];
  };
  const slope = (side: number): Face[] => Array.from({ length: ribs }, (_, i) => {
    const bump = (k: number, v: number) => (k % 2 ? far * 0.05 * (1 - v * 0.8) : 0), at = (k: number, v: number, down = 0): P => on(side, k / ribs, v, bump(k, v) - down), inner = (k: number): P => { const [x, , z] = mixed(corners[side], corners[next(side)], k / ribs); return [x * 0.62, y + thick, z * 0.62]; };
    return [
      ...rows.slice(1).map((v, r): Face => ({ corners: [at(i, rows[r]), at(i + 1, rows[r]), at(i + 1, v), at(i, v)], material: r < band ? edge : field, solid: true })),
      { corners: [at(i, 0, thick), at(i + 1, 0, thick), at(i + 1, 0), at(i, 0)], material: 'Bronze', solid: true } as Face, { corners: [at(i + 1, 0, thick), at(i, 0, thick), inner(i), inner(i + 1)], material: 'Lacquer', solid: true } as Face,
    ];
  }).flat();
  const hip = (side: number): Face[] => {
    const line = [1, 0.6, 0.32, 0.12, 0].map((v) => on(side, 0, v, far * 0.045)), [before, end] = line.slice(-2), out = minus(end, before);
    return tube([...line, plus(plus(end, out, 0.5), [0, far * 0.13, 0])], [0.04, 0.045, 0.05, 0.055, 0.05, 0.012].map((t) => t * far), 4, 'Bronze');
  };
  const top = y + high, crest = ridge ? [...tube([[-ridge * 1.16, top + far * 0.2, 0], [-ridge * 0.94, top + far * 0.05, 0], [ridge * 0.94, top + far * 0.05, 0], [ridge * 1.16, top + far * 0.2, 0]], [0.015, 0.075, 0.075, 0.015].map((t) => t * far), 4, 'Bronze')] : placed(lathe(6, [[0.09, -0.06], [0.1, 0.06], [0.05, 0.1], [0.1, 0.2], [0.05, 0.29], [0.03, 0.34], [0, 0.52]], 'Bronze'), { at: [0, top, 0], size: far });
  return [...corners.flatMap((_, i) => [...slope(i), ...hip(i)]), ...crest];
}

const at = (x: number, y: number, z: number, faces: Face[], turn = 0): Face[] => placed(faces, { at: [x, y, z], turn });
const pair = (x: number, faces: (side: number) => Face[]): Face[] => [-1, 1].flatMap((s) => at(s * x, 0, 0, faces(s)));

/** One floor with posts of lacquer and windows of paper. */
function storey(wide: number, deep: number, high: number, y: number, { windows = 3, wall = 'Paper', door = false } = {}): Face[] {
  const post = 0.05, side = (length: number, off: number, turn: number, open: boolean): Face[] => placed([
    ...Array.from({ length: windows + 1 }, (_, i) => block([-length + (2 * length * i) / windows, y, off], [post, high, post], 'Lacquer')).flat(),
    ...block([0, y + high * 0.42, off], [length * 2, 0.025, post * 0.7], 'Lacquer'), ...block([0, y, off], [length * 2, high * 0.2, post * 0.7], 'Lacquer'),
    // The paper lies as far out as the posts, or their shade would put its light out.
    ...(wall === 'Dark' ? [] : Array.from({ length: windows }, (_, i) => (open && i === (windows - 1) / 2 ? [] : [[0.24, 0.41], [0.48, 0.88]].map(([from, to]): Face => { const cell = (length * 2) / windows, x = -length + cell * i, [l, r, z] = [x + 0.045, x + cell - 0.045, off + post * 0.52]; return { corners: [[l, y + high * from, z], [r, y + high * from, z], [r, y + high * to, z], [l, y + high * to, z]], material: 'Glow', solid: true }; }))).flat()),
    ...(open ? block([0, y, off + 0.005], [(length * 2) / windows, high * 0.8, post], 'Dark') : []),
  ], { turn });
  return [...block([0, y, 0], [wide * 2 - 0.03, high, deep * 2 - 0.03], wall), ...block([0, y + high - 0.05, 0], [wide * 2 + 0.07, 0.05, deep * 2 + 0.07], 'Lacquer'), ...[0, Math.PI].flatMap((t) => side(wide, deep, t, door && t === 0)), ...[1, -1].flatMap((s) => side(deep, wide, (s * Math.PI) / 2, false))];
}

const frame = (wide: number, deep: number, y: number): Face[] => [-1, 1].flatMap((s) => [...block([0, y, s * deep * 0.955], [wide * 2, 0.09, deep * 0.09], 'Slab'), ...block([s * wide * 0.955, y, 0], [wide * 0.09, 0.09, deep * 1.82], 'Slab')]);
/** Raked gravel in a frame of stone. Its rows keep the shade of the frame at the frame. */
function court(wide = 0.97, deep = wide, y = 0): Face[] {
  const lines = 16, rows = [0.91, 0.8, 0, -0.8, -0.91], at = (i: number, z: number): P => [-wide * 0.91 + (wide * 1.82 * i) / lines, y + 0.05 + (i % 2) * 0.022, z * deep];
  return [...Array.from({ length: lines }, (_, i) => rows.slice(1).map((z, r): Face => ({ corners: [at(i, rows[r]), at(i + 1, rows[r]), at(i + 1, z), at(i, z)], material: 'Gravel', solid: true }))).flat(), ...frame(wide, deep, y)];
}
/** Gravel that was raked in circles. */
const raked = (radius: number, rings = 8): Face[] => Array.from({ length: rings }, (_, i) => { const r = (k: number) => ring(20, radius * (1 - k / rings) + 0.001, 0.05 + (k % 2) * 0.025); return belt(r(i), r(i + 1), 'Gravel', true); }).flat();

const stairs = (wide: number, count: number, high: number, run: number, z: number, y = 0): Face[] => Array.from({ length: count }, (_, i) => block([0, y, z - (run * (i + 0.5)) / count], [wide, (high * (i + 1)) / count, run / count], i % 2 ? 'Slab' : 'Stair')).flat();

/** A lantern of paper that hangs from its middle. */
const lantern = (size: number, paper = 'Cloth'): Face[] => scaled([...lathe(8, [[0.12, -0.92], [0.3, -0.84], [0.38, -0.66]], paper), ...lathe(8, [[0.38, -0.66], [0.4, -0.55], [0.38, -0.44]], 'Glow'), ...lathe(8, [[0.38, -0.44], [0.3, -0.26], [0.12, -0.18]], paper), ...lathe(6, [[0.15, -0.2], [0.15, -0.12], [0, -0.1]], 'Bronze'), ...lathe(6, [[0, -1.02], [0.15, -0.98], [0.15, -0.9]], 'Bronze'), ...tube([[0, -0.98, 0], [0, -1.3, 0]], [0.05, 0.02], 4, 'Bronze'), ...tube([[0, -0.12, 0], [0, 0, 0]], [0.02, 0.02], 3, 'Lacquer')], size);
const post = (x: number, z: number, high: number, size = 0.34, reach = 0.16): Face[] => [...block([x, 0, z], [0.06, high, 0.06], 'Lacquer'), ...block([x + reach / 2, high - 0.02, z], [Math.abs(reach) + 0.12, 0.05, 0.06], 'Lacquer'), ...at(x + reach, high - 0.02, z, lantern(size))];

/** A bell of bronze as wide as it is high, which hangs from its middle. */
const bell = (size: number): Face[] => scaled([
  ...lathe(12, [[0.42, -1.02], [0.5, -1.02], [0.5, -0.92], [0.45, -0.88], [0.43, -0.62]], 'Bronze'), ...lathe(12, [[0.43, -0.62], [0.46, -0.6], [0.46, -0.52], [0.42, -0.5]], 'Gold'), ...lathe(12, [[0.42, -0.5], [0.4, -0.28], [0.3, -0.13], [0.12, -0.08], [0, -0.07]], 'Bronze'),
  ...circle(8, () => lump([0, -0.38, 0.41], [0.045, 0.045, 0.045], 'Gold', 4)), ...lid([...ring(12, 0.42, -1)].reverse(), [0, -0.9, 0], 'Dark', true), ...tube([[-0.1, -0.09, 0], [-0.09, 0.03, 0], [0.09, 0.03, 0], [0.1, -0.09, 0]], [0.035, 0.035, 0.035, 0.035], 4, 'Gold'),
], size);

const banner = (x: number, z: number, high: number, wide = 0.26, turn = 0): Face[] => at(x, 0, z, [...block([0, 0, 0], [0.05, high, 0.05], 'Lacquer'), ...block([wide / 2, high - 0.06, 0], [wide + 0.1, 0.04, 0.04], 'Lacquer'), { corners: [[0.04, high * 0.28, 0.03], [wide + 0.03, high * 0.28, 0.03], [wide + 0.03, high - 0.05, 0.02], [0.04, high - 0.05, 0.02]], material: 'Cloth' }, ...block([wide / 2 + 0.03, high * 0.26, 0.03], [wide + 0.02, 0.05, 0.03], 'Bronze')], turn);

/** A leaf that one sees from both sides. */
const leaf = (from: P, to: P, wide: number, material = 'Herb'): Face => { const mid = mixed(from, to, 0.55), along = minus(to, from), l = Math.hypot(along[0], along[2]) || 1, off: P = [(-along[2] / l) * wide, 0, (along[0] / l) * wide]; return { corners: [from, plus(plus(mid, off), [0, 0.02, 0]), to, plus(mid, off, -1)], material }; };
const herb = (x: number, y: number, z: number, size: number, bloom?: string): Face[] => at(x, y, z, [
  ...circle(6, (i) => [leaf([0, 0, 0], [0, 0.75 - (i % 2) * 0.3, 0.55 + (i % 2) * 0.2], 0.2, i % 2 ? 'Herb' : 'Sprout')]), ...(bloom ? lump([0, 0.78, 0], [0.2, 0.17, 0.2], bloom, 5) : []),
].map((f) => ({ ...f, corners: f.corners.map(([a, b, c]): P => [a * size, b * size, c * size]) })), x * 5 + z * 3);
const bed = (x: number, z: number, wide: number, deep: number, count: number, bloom?: string): Face[] => [...block([x, 0.05, z], [wide, 0.08, deep], 'Lacquer'), ...block([x, 0.05, z], [wide - 0.06, 0.1, deep - 0.06], 'Dark'), ...Array.from({ length: count }, (_, i) => herb(x + (i / (count - 1) - 0.5) * (wide - 0.18), 0.14, z, 0.2, bloom)).flat()];

/** A round wall from one foot over the top to the other. */
function arch(radius: number, wide: number, deep: number, face: string, back: string, open = 0.62): Face[] {
  const count = 16, rings = Array.from({ length: count + 1 }, (_, i) => { const a = Math.PI * (open + ((2 - 2 * open) * i) / count) + Math.PI, p = (r: number, z: number): P => [Math.sin(a + Math.PI) * -r, Math.cos(a + Math.PI) * -r, z]; return [p(radius, -deep), p(radius, deep), p(radius - wide, deep), p(radius - wide, -deep)]; });
  return rings.slice(1).flatMap((b, i) => belt(rings[i], b, face, true).map((f, k) => (k === 0 ? { ...f, material: back } : f)));
}
const hoop = (radius: number, thick: number, material: string, count = 14): Face[] => { const line = Array.from({ length: count + 1 }, (_, i): P => { const a = (i / count) * Math.PI * 2; return [Math.sin(a) * radius, Math.cos(a) * radius, 0]; }); return tube(line, line.map(() => thick), 4, material); };
/** A flat ring with a hole in its middle: a disc to throw, or a coin. */
const disc = (radius: number, hole: number, thick: number, material: string, count = 12): Face[] => { const at = (r: number, y: number) => ring(count, r, y); return [...belt(at(radius, 0), at(radius, thick), material, true), ...belt(at(radius, thick), at(hole, thick), material, true), ...belt(at(hole, thick), at(hole, 0), material, true), ...belt(at(hole, 0), at(radius, 0), material, true)]; };
const coins = (x: number, y: number, z: number, count: number, r = 0.09): Face[] => Array.from({ length: count }, (_, i) => at(x + Math.sin(i * 2.3) * 0.012, y + i * 0.035, z + Math.cos(i * 1.7) * 0.012, disc(r, r * 0.35, 0.028, i % 2 ? 'Bronze' : 'Gold', 8))).flat();
const teapot = (size: number): Face[] => scaled([...lathe(10, [[0.24, 0], [0.4, 0.12], [0.44, 0.28], [0.36, 0.44], [0.18, 0.5]], 'Bronze'), ...lathe(8, [[0.2, 0.49], [0.14, 0.56], [0.04, 0.58], [0.07, 0.65], [0, 0.7]], 'Gold'), ...tube([[0.36, 0.18, 0], [0.56, 0.26, 0], [0.66, 0.5, 0]], [0.1, 0.07, 0.045], 5, 'Bronze'), ...tube([[-0.3, 0.42, 0], [-0.32, 0.78, 0], [0, 0.92, 0], [0.32, 0.78, 0], [0.3, 0.42, 0]], [0.035, 0.035, 0.035, 0.035, 0.035], 4, 'Lacquer')], size);
/** A hat of straw as a cone, with a ribbon in the colour of the team, or with its whole point in it. */
const strawhat = (wide: number, high: number, cap = 0.5): Face[] => {
  const r = (share: number, y: number) => around(16, (a, i) => [Math.sin(a) * wide * share, y + (i % 2) * 0.03, Math.cos(a) * wide * share]), rim = r(1, 0), middle = r(cap, high * (1 - cap) * 0.86);
  return [...belt(rim, middle, 'Straw', true), ...belt(middle, r(cap * 0.92, high * (1 - cap) * 0.86 + 0.07), 'Bronze', true), ...lid(r(cap * 0.92, high * (1 - cap) * 0.86 + 0.07), [0, high, 0], 'Cloth', true), ...lid([...rim].reverse(), [0, high * 0.35, 0], 'Lacquer', true)];
};
const rocket = (size: number): Face[] => scaled([...tube([[0, 0, 0], [0, 0.6, 0]], [0.035, 0.035], 4, 'Lacquer'), ...lathe(6, [[0, 0.44], [0.13, 0.46], [0.13, 0.98]], 'Cloth'), ...lathe(6, [[0.17, 0.96], [0.1, 1.12], [0, 1.32]], 'Gold'), ...lathe(6, [[0.15, 0.56], [0.15, 0.66]], 'Glow')], size);
const runner = (wide: number, count: number, high: number, run: number, z: number, y = 0): Face[] => Array.from({ length: count }, (_, i) => block([0, y + (high * i) / count, z - (run * (i + 0.5)) / count + 0.008], [wide, high / count + 0.014, run / count + 0.012], 'Cloth')).flat();
const gourd = (size: number): Face[] => scaled([...lathe(9, [[0.16, 0], [0.36, 0.12], [0.4, 0.32], [0.26, 0.54], [0.16, 0.62]], 'Straw'), ...lathe(9, [[0.17, 0.58], [0.19, 0.64], [0.17, 0.7]], 'Cloth'), ...lathe(9, [[0.16, 0.66], [0.25, 0.8], [0.22, 0.96], [0.08, 1.06]], 'Straw'), ...lathe(6, [[0.07, 1.04], [0.08, 1.16], [0, 1.18]], 'Lacquer')], size);
/** A forked bolt from above. */
const bolt = (size: number): Face[] => placed(plate([[0.1, 0.5], [-0.24, -0.08], [-0.05, -0.08], [-0.2, -0.6], [0.24, 0.1], [0.07, 0.1], [0.26, 0.5]], 0.08, 'Spark'), { at: [0, size / 2, 0], size });
const boulder = (x: number, z: number, size: number, seed: number): Face[] => [...lump([x, 0.02 + size * 0.75, z], [size, size * 0.9, size * 0.8], 'Slab', 7, seed), ...lump([x, 0.02 + size * 1.45, z], [size * 0.6, size * 0.34, size * 0.5], 'Herb', 6, seed)];
/** A pine that was cut into clouds for a hundred years. */
const pine = (x: number, z: number, size: number): Face[] => at(x, 0.05, z, scaled([...tube([[0, 0, 0], [0.16, 0.34, 0.04], [-0.04, 0.68, 0], [0.06, 1.0, 0]], [0.1, 0.075, 0.06, 0.03], 6, 'Lacquer'), ...tube([[0.12, 0.4, 0], [0.42, 0.56, 0.06]], [0.045, 0.03], 4, 'Lacquer'), ...tube([[0, 0.62, 0], [-0.34, 0.76, 0.06]], [0.045, 0.03], 4, 'Lacquer'), ...[[0.46, 0.62, 0.08, 0.3], [-0.38, 0.84, 0.06, 0.32], [0.08, 1.1, 0, 0.34], [0.05, 0.84, 0.24, 0.2]].flatMap(([a, b, c, r], i) => lump([a, b, c], [r, r * 0.42, r * 0.85], i % 2 ? 'Sprout' : 'Herb', 9, i + 1))], size));
/** A low wall with tiles on it. */
const wall = (x: number, z: number, length: number, turn = 0, high = 0.36): Face[] => at(x, 0, z, [...block([0, 0, 0], [length, high, 0.1], 'Paper'), ...block([0, 0, 0], [length + 0.02, 0.1, 0.13], 'Slab'), ...pagoda({ wide: length / 2 + 0.05, deep: 0.15, high: 0.13, ridge: length / 2 - 0.06, y: high, lift: 0.05, ribs: 8, field: 'Cloth' })], turn);

const COSTUME: Record<string, Face[]> = {
  /** From the waist to the feet, around the hips. */
  robe: (() => { const at = (r: number, y: number, long: number) => around(14, (a, i): P => [Math.sin(a) * r * (i % 2 ? 0.93 : 1), y, Math.cos(a) * r * long * (i % 2 ? 0.93 : 1)]); return [...belt(at(0.43, 0.12, 0.98), at(0.39, 0.3, 0.86), 'Sash', true), ...belt(at(0.39, 0.3, 0.86), at(0.36, 0.82, 0.76), 'Cloth', true), ...belt(at(0.58, -0.3, 1.08), at(0.43, 0.12, 0.98), 'Cloth'), ...belt(at(0.64, -0.62, 1.06), at(0.58, -0.3, 1.08), 'Cloth'), ...belt(at(0.66, -0.7, 1.06), at(0.64, -0.62, 1.06), 'Sash')]; })(),
  /** Cloth over both shoulders. */
  mantle: (() => { const at = (r: number, y: number, long: number, dip = 0) => around(14, (a, i): P => [Math.sin(a) * r * (i % 2 ? 0.95 : 1), y - Math.cos(a) * dip, Math.cos(a) * r * long]); return [...belt(at(0.84, -0.06, 0.82), at(0.8, 0.02, 0.82), 'Sash'), ...belt(at(0.8, 0.02, 0.82), at(0.62, 0.36, 0.78), 'Cloth'), ...belt(at(0.62, 0.36, 0.78), at(0.28, 0.54, 0.9), 'Cloth')]; })(),
  /** A wide sleeve, along the lower arm. */
  sleeve: (() => { const at = (r: number, y: number) => ring(8, r, y); return [...belt(at(0.3, 0.33), at(0.27, 0.26), 'Sash'), ...belt(at(0.27, 0.26), at(0.15, -0.12), 'Cloth')]; })(),
  bun: [...lump([0, 1.12, -0.12], [0.26, 0.24, 0.26], 'Hair', 7), ...lathe(8, [[0.2, 0.98], [0.24, 1.0], [0.2, 1.06]], 'Cloth'), ...tube([[-0.42, 1.2, -0.12], [0.42, 1.14, -0.12]], [0.03, 0.03], 4, 'Gold')],
  /** Cut herbs, tied and carried across the back. */
  sheaf: placed([
    ...tube([[-0.62, 0, 0], [0.5, 0, 0]], [0.12, 0.15], 6, 'Sprout'), ...tube([[-0.12, 0, 0], [0.08, 0, 0]], [0.2, 0.2], 7, 'Cloth'), ...circle(7, (i) => [leaf([0, 0, 0.05], [0, 0.72 - (i % 2) * 0.15, 0.42], 0.17, i % 2 ? 'Herb' : 'Sprout')]).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [y + 0.35, x, z]) })),
    ...circle(3, () => lump([0, 0.85, 0.2], [0.12, 0.12, 0.12], 'Petal', 5)).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [y + 0.35, -x, z]) })),
  ], { at: [-0.1, 0.28, -0.48], roll: 0.35 }),
  /** Two baskets on a pole across the shoulders. */
  yoke: [...tube([[-1.05, 0.5, -0.06], [0, 0.62, -0.1], [1.05, 0.5, -0.06]], [0.05, 0.07, 0.05], 5, 'Wood'), ...[-1, 1].flatMap((s) => [...tube([[s * 0.98, 0.5, -0.06], [s * 0.98, 0.1, -0.06]], [0.02, 0.02], 3, 'Straw'), ...at(s * 0.98, -0.38, -0.06, [...lathe(8, [[0.22, 0], [0.32, 0.22], [0.34, 0.42]], 'Straw'), ...lathe(8, [[0.36, 0.38], [0.36, 0.48], [0.28, 0.48]], 'Bronze'), ...lump([0, 0.5, 0], [0.3, 0.22, 0.3], 'Sprout', 7, 2), ...lump([0.08, 0.7, 0.05], [0.12, 0.1, 0.12], 'Petal', 5)])])],
  sprig: at(0, 0.12, 0, [...tube([[0, -0.2, 0], [0, 0.4, 0]], [0.04, 0.03], 4, 'Sprout'), ...circle(5, (i) => [leaf([0, 0.1 + i * 0.05, 0], [0, 0.55 + i * 0.05, 0.3], 0.12)]), ...lump([0, 0.62, 0], [0.12, 0.13, 0.12], 'Petal', 5)]),
  /** On the head of the healer, and flat on the back of the abbot. */
  strawhat: at(0, 0.62, 0, strawhat(1.02, 0.72)),
  backhat: placed(strawhat(1.0, 0.44, 0.42), { at: [0, 0.42, -0.52], tip: -1.05 }),
  /** Tall, full of leaves and blossoms. */
  basket: at(0, -0.32, -0.56, [
    ...lathe(8, [[0.24, 0], [0.31, 0.3], [0.33, 0.4]], 'Lacquer'), ...lathe(8, [[0.33, 0.4], [0.37, 0.48], [0.37, 0.62], [0.38, 0.8]], 'Straw'), ...lathe(8, [[0.41, 0.76], [0.42, 0.86], [0.34, 0.86]], 'Bronze'), ...lid(ring(8, 0.36, 0.8), [0, 0.86, 0], 'Dark', true),
    ...[[0.05, -0.05, 0.62], [-0.2, 0.05, 0.5], [0.2, 0.08, 0.5]].flatMap(([x, z, s], i) => at(x, 0.8, z, scaled(herb(0, 0, 0, 1, i ? 'Petal' : 'Gold'), s), i)),
  ]),
  /** Along the arm, so that it stands when the arm hangs. */
  staff: placed([...tube([[0, -1.95, 0], [0, 1.0, 0]], [0.08, 0.08], 6, 'Wood'), ...[-1.95, -0.8, 0.72].flatMap((y) => tube([[0, y, 0], [0, y + 0.28, 0]], [0.12, 0.12], 6, 'Bronze'))], { at: [0.04, 0.12, 0.06], tip: -0.34 }),
  topknot: [...lathe(12, [[0.52, 0.42], [0.54, 0.5], [0.52, 0.62]], 'Cloth'), ...[-1, 1].flatMap((s): Face[] => [{ corners: [[s * 0.03, 0.6, -0.5], [s * 0.05, 0.4, -0.5], [s * 0.42, 0.28, -1.05], [s * 0.34, 0.62, -1.0]], material: 'Cloth' }])],
  beads: placed(circle(13, (i) => lump([0, 0, 0.6], i === 0 ? [0.2, 0.2, 0.2] : [0.14, 0.14, 0.14], i === 0 ? 'Gold' : 'Bronze', 6, i)), { at: [0, 0.34, 0.04], tip: 0.22 }),
  /** A fist of bronze, along the lower arm. */
  /** A band with a plate, for a head without hair looks like nobody's from above. */
  headband: [...lathe(12, [[0.54, 0.44], [0.57, 0.54], [0.54, 0.66]], 'Bronze'), ...placed(plate([[-0.2, -0.16], [0.2, -0.16], [0.24, 0.08], [0, 0.26], [-0.24, 0.08]], 0.1, 'Gold'), { at: [0, 0.6, 0.55], tip: -0.2 }), ...circle(3, () => lump([0, 0.98, 0.16], [0.06, 0.04, 0.06], 'Cloth', 5)), ...horn([[0, 0.5, -0.5], [0, 0.9, -0.75], [0, 0.5, -1.15]], 0.11, 0.01, 'Cloth', 4, 5)],
  gauntlet: [...lathe(8, [[0.13, -0.34], [0.24, -0.3], [0.2, -0.05]], 'Bronze'), ...lathe(8, [[0.21, -0.06], [0.23, 0], [0.21, 0.06]], 'Cloth'), ...lump([0, 0.24, 0], [0.27, 0.25, 0.27], 'Bronze', 7), ...circle(4, () => lump([0, 0.3, 0.24], [0.07, 0.07, 0.07], 'Gold', 5))],
  shoulders: [-1, 1].flatMap((s) => [...placed(lathe(9, [[0.36, 0], [0.33, 0.12], [0.2, 0.22], [0, 0.26]], 'Bronze'), { at: [s * 0.5, 0.3, -0.02], roll: -s * 0.5 }), ...placed(lathe(9, [[0.42, -0.06], [0.42, 0.02], [0.36, 0.04]], 'Cloth'), { at: [s * 0.5, 0.3, -0.02], roll: -s * 0.5 })]),
  belly: [...lump([0, 0.12, 0.2], [0.62, 0.5, 0.56], 'Flesh', 11, 3), ...lathe(12, [[0.6, -0.2], [0.63, -0.1], [0.58, 0.0]], 'Bronze').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y, z * 0.95 + 0.12]) }))],
  /** An open coat that leaves the belly free. */
  coat: (() => { const at = (r: number, y: number, long: number) => Array.from({ length: 13 }, (_, i): P => { const a = 0.62 + ((Math.PI * 2 - 1.24) * i) / 12, k = r * (i % 2 ? 0.96 : 1); return [Math.sin(a) * k, y, Math.cos(a) * k * long]; }), rows = [at(0.95, -1.12, 0.95), at(0.92, -1.02, 0.95), at(0.8, -0.5, 0.95), at(0.76, 0.05, 0.92), at(0.68, 0.36, 0.8), at(0.3, 0.55, 0.9)]; return rows.slice(1).flatMap((high, r) => high.slice(1).map((p, i): Face => ({ corners: [rows[r][i], rows[r][i + 1], p, high[i]], material: r ? 'Cloth' : 'Sash' }))); })(),
  /** With eyes that are closed, for he seems to be asleep. */
  beard: [-0.24, -0.12, 0, 0.12, 0.24].flatMap((x) => horn([[x, 0.12, 0.46], [x * 1.3, -0.2, 0.66], [x * 0.5, -0.62 + Math.abs(x), 0.62]], 0.13, 0.01, 'Hair', 4, 5)).concat([-1, 1].flatMap((s) => horn([[s * 0.05, 0.6, 0.5], [s * 0.26, 0.64, 0.54], [s * 0.5, 0.42, 0.5]], 0.07, 0.01, 'Hair', 4, 4)), [-1, 1].flatMap((s) => tube([[s * 0.1, 0.4, 0.5], [s * 0.19, 0.35, 0.51], [s * 0.29, 0.4, 0.49]], [0.022, 0.026, 0.022], 4, 'Dark'))),
  ringstaff: placed([...tube([[0, -2.0, 0], [0, 0.95, 0]], [0.06, 0.06], 6, 'Lacquer'), ...placed(hoop(0.4, 0.06, 'Gold', 12), { at: [0, -2.35, 0], turn: Math.PI / 2 }), ...[-1, 1].flatMap((s) => placed(hoop(0.15, 0.035, 'Bronze', 8), { at: [0, -2.05, s * 0.45], turn: Math.PI / 2 })), ...lump([0, -2.35, 0], [0.15, 0.17, 0.15], 'Glow', 6), ...tube([[0, -1.85, 0], [0, -1.65, 0]], [0.1, 0.1], 6, 'Cloth')], { at: [0.05, 0.1, 0.08], tip: 0.26 }),
  gourd: placed(gourd(0.62), { at: [-0.62, -0.5, 0.05], roll: 0.2 }),
  /** Long ends of cloth that fly behind, as if he had just been somewhere else. */
  scarf: [...belt(ring(12, 0.52, 0.34), ring(12, 0.36, 0.62), 'Cloth'), ...[-1, 1].flatMap((s): Face[] => { const line: [P, number][] = [[[s * 0.16, 0.5, -0.36], 0.14], [[s * 0.42, 0.6, -0.8], 0.2], [[s * 0.52, 0.48, -1.3], 0.22], [[s * 0.8, 0.62, -1.75], 0.18], [[s * 0.86, 0.5, -2.1], 0.02]]; return line.slice(1).map(([p, w], i): Face => { const [q, v] = line[i]; return { corners: [plus(q, [-v, 0, 0]), plus(q, [v, 0.05, 0]), plus(p, [w, 0.05, 0]), plus(p, [-w, 0, 0])], material: 'Cloth' }; }); })],
  hood: [...lathe(10, [[0.55, 0.3], [0.6, 0.58], [0.56, 0.82], [0.4, 1.02], [0.16, 1.1], [0, 1.12]], 'Night'), ...lathe(10, [[0.6, 0.54], [0.64, 0.62], [0.6, 0.72]], 'Cloth'), ...lump([0, 1.14, -0.1], [0.2, 0.15, 0.2], 'Bronze', 7)],
  /** What is left of a sound: rings that grow. They lie around the feet. */
  rings: [...[[0.75, 0.06], [1.12, 0.05], [1.45, 0.035]].flatMap(([r, t], i) => placed(hoop(r, t, i === 1 ? 'Cloth' : 'Glow', 18), { at: [0, -0.62 + i * 0.03, 0], tip: Math.PI / 2 })), ...lathe(10, [[0.68, -0.66], [0.58, -0.2], [0.44, 0.3], [0.38, 0.95]], 'Pale')],
  mask: [...lathe(10, [[0.55, 0.3], [0.6, 0.58], [0.56, 0.82], [0.4, 1.02], [0.16, 1.1], [0, 1.12]], 'Pale'), ...lathe(10, [[0.6, 0.54], [0.64, 0.62], [0.6, 0.72]], 'Glow'), ...lump([0, 1.14, -0.1], [0.2, 0.15, 0.2], 'Pale', 7), ...lump([0, 0.42, 0.42], [0.22, 0.25, 0.12], 'Glow', 6)],
  /** A great bell on a frame for the back. Lengths fit the smaller people. */
  backbell: scaled([...placed(bell(1.55), { at: [0, 1.62, -1.02], tip: 0.42 }), ...[-1, 1].flatMap((s) => [...tube([[s * 0.42, -0.5, -0.42], [s * 0.42, 1.78, -0.52]], [0.07, 0.07], 4, 'Lacquer'), ...tube([[s * 0.42, 1.66, -0.5], [s * 0.3, 1.74, -1.2]], [0.07, 0.06], 4, 'Lacquer')]), ...tube([[-0.62, 1.7, -0.9], [0.62, 1.7, -0.9]], [0.09, 0.09], 5, 'Lacquer')], 0.42),
  handbell: at(0, 0.1, 0.02, placed(bell(0.34), { roll: Math.PI })),
  sash: scaled((() => { const at = (r: number, y: number, long: number) => ring(12, r, y, long); return [...belt(at(0.92, -0.25, 0.85), at(0.7, 0.3, 0.8), 'Cloth'), ...belt(at(0.7, 0.3, 0.8), at(0.34, 0.52, 0.9), 'Cloth'), ...belt(at(0.94, -0.34, 0.86), at(0.92, -0.25, 0.85), 'Sash')]; })(), 0.42),
  pad: scaled([...lathe(10, [[0.8, 0.5], [0.94, 0.64], [0.86, 0.84], [0.66, 0.98]], 'Cloth'), ...lathe(10, [[0.66, 0.98], [0.4, 1.16], [0, 1.2]], 'Cloth')], 0.42),
  /** As wide as a table and nearly flat. */
  flathat: at(0, 0.58, 0, [...belt(ring(18, 1.3, 0), ring(18, 1.28, 0.06), 'Bronze', true), ...belt(ring(18, 1.28, 0.06), ring(18, 0.86, 0.14), 'Cloth', true), ...belt(ring(18, 0.86, 0.14), ring(18, 0.8, 0.17), 'Gold', true), ...belt(ring(18, 0.8, 0.17), ring(18, 0.46, 0.24), 'Straw', true), ...lathe(12, [[0.46, 0.22], [0.46, 0.42], [0.3, 0.54], [0, 0.6]], 'Lacquer'), ...lid([...ring(18, 1.3, 0)].reverse(), [0, 0.1, 0], 'Lacquer', true), ...[-1, 1].flatMap((s) => tube([[s * 1.12, 0.02, 0.3], [s * 1.12, -0.5, 0.3]], [0.03, 0.06], 4, 'Gold'))]),
  /** It lies flat when he throws it. */
  disc: placed([...disc(0.52, 0.2, 0.06, 'Gold', 14), ...at(0, 0.045, 0, disc(0.42, 0.3, 0.05, 'Glow', 14))], { at: [0, 0.5, -0.02], tip: Math.PI / 2 }),
  /** Its middle is the middle of the paper, about which it sways. */
  balloon: [
    ...Array.from({ length: 12 }, (_, i): Face[] => { const rows: [number, number][] = [[0.24, -0.5], [0.44, -0.38], [0.57, -0.15], [0.585, -0.08], [0.585, 0.08], [0.57, 0.15], [0.44, 0.38], [0.24, 0.5]], p = (k: number, r: number): P => { const a = (k / 12) * Math.PI * 2, out = rows[r][0] * (k % 2 ? 0.95 : 1); return [Math.sin(a) * out, rows[r][1], Math.cos(a) * out]; }; return rows.slice(1).map((_, r) => ({ corners: [p(i, r), p(i + 1, r), p(i + 1, r + 1), p(i, r + 1)], material: r === 3 ? 'Glow' : 'Cloth', solid: true })); }).flat(),
    ...[-0.16, 0.16].flatMap((y) => lathe(12, [[0.555, y - 0.018], [0.59, y], [0.555, y + 0.018]], 'Bronze')), ...lathe(10, [[0, -0.52], [0.2, -0.56], [0.26, -0.5]], 'Lacquer'), ...pagoda({ wide: 0.46, high: 0.26, y: 0.46, sides: 6, ribs: 4 }),
    ...block([0, -1.04, 0], [0.34, 0.2, 0.34], 'Straw'), ...block([0, -0.86, 0], [0.4, 0.05, 0.4], 'Lacquer'), ...circle(4, () => tube([[0, -0.84, 0.25], [0, -0.5, 0.2]], [0.014, 0.014], 3, 'Lacquer'), Math.PI / 4), ...circle(3, () => tube([[0, -0.42, 0.3], [0, -0.36, 0.72]], [0.03, 0.025], 4, 'Lacquer')),
  ],
  hung: lantern(0.4),
};

const BUILDINGS: Record<string, Face[]> = {
  castle: [
    ...court(2.1), ...block([0, 0.05, -0.35], [3.7, 0.3, 3.1], 'Slab'), ...block([0, 0.35, -0.5], [2.6, 0.1, 2.3], 'Stair'), ...stairs(1.1, 6, 0.4, 0.75, 1.85), ...runner(0.55, 6, 0.4, 0.75, 1.85),
    ...at(0, 0, -0.5, [
      ...storey(1.02, 0.86, 0.95, 0.45, { windows: 5, door: true }), ...pagoda({ wide: 1.5, deep: 1.3, high: 0.66, y: 1.38, ridge: 0.2, ribs: 14 }), ...storey(0.7, 0.6, 0.84, 1.7), ...pagoda({ wide: 1.12, deep: 0.98, high: 0.56, y: 2.52, ridge: 0.14, ribs: 12 }), ...storey(0.42, 0.38, 0.78, 2.8), ...pagoda({ wide: 0.78, high: 0.8, y: 3.56, ribs: 10, field: 'Cloth' }),
      ...pair(0.7, () => at(0, 1.28, 1.02, bell(0.42))),
    ]),
    ...pair(1.52, (s) => [
      ...at(0, 0, 0.42, [...storey(0.62, 0.3, 0.55, 0.35), ...pagoda({ wide: 0.88, deep: 0.54, high: 0.4, ridge: 0.44, y: 0.9, ribs: 10 })], (s * Math.PI) / 2), ...at(-s * 0.02, 0, -1.5, [...storey(0.3, 0.3, 1.1, 0.35, { windows: 2 }), ...pagoda({ wide: 0.56, high: 0.55, y: 1.44, ribs: 8 })]),
      ...at(s * 0.3, 0, 1.75, post(0, 0, 1.15, 0.5, -s * 0.24)), ...at(-s * 0.62, 0, 1.78, banner(0, 0, 1.5, 0.34)),
    ]),
  ],
  treasury: [
    ...court(0.8), ...block([0, 0.05, 0.12], [0.98, 0.1, 0.66], 'Slab'), ...block([0, 0.15, 0.12], [0.86, 0.4, 0.54], 'Lacquer'), ...[-0.4, 0.4].flatMap((x) => [-0.12, 0.36].flatMap((z) => block([x, 0.14, z], [0.1, 0.44, 0.1], 'Bronze'))), ...block([0, 0.24, 0.395], [0.42, 0.2, 0.02], 'Cloth'), ...block([0, 0.55, 0.12], [0.7, 0.012, 0.4], 'Dark'), ...[-0.24, -0.08, 0.08, 0.24].flatMap((x) => block([x, 0.55, 0.12], [0.07, 0.05, 0.42], 'Lacquer')), ...[-0.07, 0.31].flatMap((z) => block([0, 0.55, z], [0.9, 0.06, 0.06], 'Bronze')),
    ...coins(-0.16, 0.57, 0.14, 4, 0.13), ...coins(0.14, 0.57, 0.08, 6, 0.13), ...coins(0.5, 0.05, 0.6, 6, 0.12), ...coins(0.26, 0.05, 0.66, 3, 0.12), ...coins(-0.44, 0.05, 0.64, 5, 0.12), ...coins(-0.62, 0.05, 0.42, 9, 0.11), ...placed(disc(0.13, 0.045, 0.03, 'Gold', 8), { at: [0.02, 0.18, 0.62], tip: 1.1 }),
    ...pair(0.62, (s) => post(0, -0.45, 1.05, 0.42, s * -0.06)), ...at(0, 0, -0.5, [...block([0, 0, 0], [1.24, 0.72, 0.08], 'Paper'), ...pagoda({ wide: 0.76, deep: 0.26, high: 0.24, ridge: 0.54, y: 0.72, ribs: 10, lift: 0.13 })]), 
  ],
  garden: [
    ...court(), ...at(-0.3, 0, -0.38, [...storey(0.46, 0.36, 0.56, 0.09, { door: true }), ...pagoda({ wide: 0.68, deep: 0.58, high: 0.46, ridge: 0.18, y: 0.64, ribs: 10 })]), ...bed(-0.36, 0.34, 0.86, 0.26, 4, 'Petal'), ...bed(-0.36, 0.7, 0.86, 0.26, 4), ...bed(0.58, 0.48, 0.5, 0.62, 3, 'Gold'), ...herb(0.45, 0.14, 0.68, 0.22), ...herb(0.7, 0.14, 0.3, 0.22, 'Petal'), ...post(0.42, -0.02, 0.92, 0.42, 0.16),
  ],
  teahouse: [
    ...court(), ...at(0, 0, -0.14, [...belt(ring(6, 0.8, 0.05), ring(6, 0.78, 0.2), 'Slab', true), ...lid(ring(6, 0.78, 0.2), [0, 0.2, 0], 'Stair', true), ...circle(6, () => [...block([0, 0.2, 0.62], [0.07, 0.62, 0.07], 'Lacquer')]), ...circle(6, (i) => (i === 0 || i === 5 ? [] : block([0, 0.2, 0.54], [0.6, 0.2, 0.04], 'Paper')), Math.PI / 6), ...block([0, 0.2, -0.1], [0.4, 0.2, 0.4], 'Bronze'), ...pagoda({ wide: 0.92, high: 0.6, y: 0.8, sides: 6, ribs: 6 }), ...belt(ring(6, 0.3, 1.1), ring(6, 0.3, 1.36), 'Paper', true), ...pagoda({ wide: 0.52, high: 0.42, y: 1.34, sides: 6, ribs: 4, field: 'Cloth' })]),
    ...block([0.5, 0.05, 0.7], [0.56, 0.12, 0.34], 'Lacquer'), ...at(0.44, 0.17, 0.7, teapot(0.4)), ...lathe(7, [[0.05, 0.17], [0.075, 0.26]], 'Paper').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x + 0.7, y, z + 0.78]) })), ...pair(0.78, () => at(0, 0.78, 0.2, lantern(0.36))), ...bed(-0.55, 0.76, 0.6, 0.2, 3),
  ],
  yard: [
    ...court(), ...at(0, 0, -0.62, [...[-0.7, 0, 0.7].flatMap((x) => block([x, 0, -0.12], [0.07, 0.78, 0.07], 'Lacquer')), ...[-0.7, 0.7].flatMap((x) => block([x, 0, 0.14], [0.07, 0.74, 0.07], 'Lacquer')), ...block([0, 0, -0.16], [1.4, 0.7, 0.04], 'Paper'), ...pagoda({ wide: 0.95, deep: 0.38, high: 0.34, ridge: 0.6, y: 0.76, ribs: 12 })]),
    ...at(0.5, 0, -0.08, [...[-0.28, 0.28].flatMap((x) => block([x, 0, 0], [0.05, 0.42, 0.05], 'Lacquer')), ...block([0, 0.38, 0], [0.66, 0.05, 0.05], 'Lacquer'), ...[-0.22, -0.11, 0, 0.11, 0.22].flatMap((x, i) => [...tube([[x, 0.05, 0.2], [x, 0.92, -0.16]], [0.02, 0.02], 4, 'Straw'), ...tube([[x, 0.8, -0.11], [x, 0.94, -0.17]], [0.03, 0.03], 4, i % 2 ? 'Cloth' : 'Bronze')])]),
    // Posts of many heights, to learn to stand on.
    ...[[0.2, 0.42, 0.3], [0.5, 0.34, 0.42], [0.76, 0.56, 0.26], [0.34, 0.74, 0.2], [0.64, 0.8, 0.36]].flatMap(([x, z, h]) => at(x, 0.05, z, [...lathe(7, [[0.085, 0], [0.08, h]], 'Lacquer'), ...lathe(7, [[0.09, h - 0.02], [0.09, h + 0.03], [0, h + 0.035]], 'Cloth')])),
    // A figure of wood, to strike at.
    ...at(-0.42, 0, 0.32, [...lathe(8, [[0.2, 0.05], [0.2, 0.1], [0.12, 0.14], [0.12, 0.62], [0.09, 0.66]], 'Lacquer'), ...lump([0, 0.8, 0], [0.13, 0.15, 0.13], 'Straw', 7), ...lathe(8, [[0.135, 0.4], [0.14, 0.5], [0.135, 0.6]], 'Cloth'), ...tube([[-0.36, 0.58, 0.08], [0.36, 0.5, 0.08]], [0.035, 0.035], 5, 'Straw'), ...tube([[0.05, 0.36, 0], [0.1, 0.34, 0.34]], [0.035, 0.035], 5, 'Straw')], 0.35), ...banner(-0.82, 0.02, 1.15, 0.28),
  ],
  steps: [
    ...court(), ...block([0, 0.05, -0.5], [1.76, 0.42, 0.8], 'Slab'), ...block([0, 0.47, -0.52], [1.36, 0.5, 0.72], 'Stair'), ...stairs(0.66, 11, 0.92, 1.05, 0.9, 0.05), ...runner(0.3, 11, 0.92, 1.05, 0.9, 0.05), ...pair(0.4, () => [0, 1, 2, 3].flatMap((i) => block([0, 0.05, 0.76 - i * 0.27], [0.14, 0.22 + i * 0.23, 0.27], 'Slab'))),
    ...at(0, 0.97, -0.52, [...[-0.36, 0.36].flatMap((x) => [-0.2, 0.2].flatMap((z) => block([x, 0, z], [0.08, 0.5, 0.08], 'Lacquer'))), ...block([0, 0, -0.18], [0.7, 0.46, 0.04], 'Paper'), ...pagoda({ wide: 0.66, deep: 0.5, high: 0.42, ridge: 0.2, y: 0.48, ribs: 10 })]), ...pair(0.72, (s) => [...post(0, 0.62, 0.72, 0.36, -s * 0.1), ...at(0, 0.47, -0.2, boulder(0, 0, 0.1, 3))]),
  ],
  stair: [
    ...court(), ...block([0, 0.05, -0.34], [1.78, 0.5, 1.12], 'Slab'), ...block([0, 0.55, -0.52], [1.4, 0.56, 0.76], 'Stair'), ...stairs(0.72, 5, 0.5, 0.62, 0.84, 0.05), ...runner(0.36, 5, 0.5, 0.62, 0.84, 0.05), ...stairs(0.56, 6, 0.56, 0.44, 0.3, 0.55), ...runner(0.3, 6, 0.56, 0.44, 0.3, 0.55), ...pair(0.42, () => [...block([0, 0.05, 0.42], [0.13, 0.36, 0.34], 'Slab'), ...block([0, 0.05, 0.68], [0.13, 0.2, 0.2], 'Slab')]),
    ...at(0, 1.11, -0.54, [...storey(0.4, 0.26, 0.46, 0, { door: true }), ...pagoda({ wide: 0.76, deep: 0.56, high: 0.44, ridge: 0.14, y: 0.46, ribs: 10 }), ...storey(0.26, 0.18, 0.34, 0.72, { windows: 2 }), ...pagoda({ wide: 0.52, deep: 0.42, high: 0.46, y: 1.05, ribs: 8, field: 'Cloth' })]),
    ...at(-0.64, 0.55, 0.08, gourd(0.46), 0.4), ...placed(strawhat(0.32, 0.2, 0.42), { at: [0.62, 0.72, 0.1], tip: 0.75, turn: -0.3 }), ...pair(0.76, (s) => post(0, 0.68, 0.8, 0.4, -s * 0.12)),
  ],
  echoes: [
    // Three gates, each greater than the one before it, as rings on water.
    ...court(), ...[[0.4, 0.5, 0.1], [0.58, 0.02, 0.12], [0.78, -0.5, 0.15]].flatMap(([r, z, w], i) => [...placed(arch(r, w, 0.09, i === 1 ? 'Stair' : 'Paper', 'Cloth', 0.17), { at: [0, r * 0.95 + 0.09, z] }), ...block([0, 0, z], [r * 1.9, 0.12, 0.26], 'Slab')]),
    ...[0.8, 0.27, -0.24, -0.8].flatMap((z) => at(0, 0.05, z, lathe(9, [[0.15, 0], [0.14, 0.05], [0, 0.055]], 'Stair'))), ...at(0, 0, -0.5, pagoda({ wide: 0.56, deep: 0.26, high: 0.26, ridge: 0.34, y: 1.62, ribs: 8, lift: 0.12 })), ...pair(0.76, (s) => post(0, 0.72, 0.74, 0.34, -s * 0.1)),
  ],
  bells: [
    ...court(), ...pair(0.62, () => [...block([0, 0.05, 0], [0.24, 0.1, 0.8], 'Slab'), ...[-1, 1].flatMap((s) => tube([[0, 0.12, s * 0.34], [0, 1.52, s * 0.12]], [0.065, 0.055], 5, 'Lacquer')), ...tube([[0, 0.7, -0.3], [0, 0.7, 0.3]], [0.04, 0.04], 4, 'Lacquer')]), ...tube([[-0.8, 1.44, 0], [0.8, 1.44, 0]], [0.075, 0.075], 6, 'Lacquer'), ...at(0, 1.38, 0, bell(1.0)), ...pagoda({ wide: 0.92, deep: 0.34, high: 0.34, ridge: 0.6, y: 1.52, ribs: 12, lift: 0.2 }),
    ...at(-0.7, 0.48, 0.72, bell(0.4)), ...at(0.7, 0.48, 0.72, bell(0.4)), ...at(0.3, 0.41, 0.8, bell(0.32)), ...tube([[-0.45, 0.14, 0.66], [0.12, 0.14, 0.78]], [0.06, 0.06], 6, 'Straw'),
  ],
  dock: [
    ...frame(0.97, 0.97, 0), ...Array.from({ length: 9 }, (_, i) => block([0, 0.03, -0.8 + i * 0.2], [1.8, 0.09 + (i % 2) * 0.015, 0.19], i % 2 ? 'Lacquer' : 'Wood')).flat(),
    ...block([-0.5, 0.1, -0.5], [0.12, 1.62, 0.12], 'Lacquer'), ...tube([[-0.86, 1.4, -0.5], [0.8, 1.52, -0.5]], [0.05, 0.045], 5, 'Lacquer'), ...tube([[-0.46, 0.9, -0.5], [0.2, 1.46, -0.5]], [0.035, 0.035], 4, 'Lacquer'), ...at(-0.5, 0, -0.5, pagoda({ wide: 0.36, high: 0.34, y: 1.68, ribs: 6 })), ...at(-0.84, 1.38, -0.5, lantern(0.4)), ...at(0.76, 1.5, -0.5, lantern(0.46)),
    // The next balloon waits for its fire.
    ...at(0.28, 1.56, 0.2, [...lantern(1.12), ...pagoda({ wide: 0.32, high: 0.2, y: -0.16, sides: 6, ribs: 4 })]), ...circle(4, () => tube([[0, 0.1, 0.54], [0, 0.76, 0.36]], [0.03, 0.03], 4, 'Bronze'), Math.PI / 4).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x + 0.28, y, z + 0.2]) })), ...block([-0.6, 0.12, 0.6], [0.36, 0.24, 0.36], 'Straw'), ...block([-0.6, 0.34, 0.6], [0.42, 0.05, 0.42], 'Lacquer'), ...at(-0.6, 0.72, 0.6, lantern(0.36)), ...post(-0.84, 0.1, 0.8, 0.3, 0.12),
  ],
  quiet: [
    ...frame(0.97, 0.97, 0), ...block([0, 0, 0], [1.86, 0.04, 1.86], 'Slab'), ...raked(0.93), ...boulder(-0.18, 0.06, 0.2, 2), ...boulder(0.12, -0.06, 0.13, 5), ...boulder(-0.02, 0.26, 0.09, 7), ...wall(0, -0.82, 1.74), ...wall(-0.82, -0.02, 1.4, Math.PI / 2), ...pine(-0.42, -0.42, 0.92),
    ...block([0.44, 0.06, 0.5], [0.44, 0.05, 0.44], 'Cloth'), ...lathe(10, [[0.15, 0.11], [0.17, 0.16], [0.14, 0.21], [0, 0.22]], 'Bronze').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x + 0.44, y, z + 0.5]) })),
    ...at(0.5, 0, -0.44, [...block([0, 0.05, 0], [0.5, 0.14, 0.22], 'Lacquer'), ...placed([...disc(0.36, 0.13, 0.06, 'Gold', 16), ...at(0, 0.02, 0, disc(0.27, 0.2, 0.06, 'Glow', 16))], { at: [0, 0.5, 0], tip: Math.PI / 2 - 0.15 })]),
  ],
  fireworks: [
    ...court(), ...block([0, 0.05, -0.1], [1.3, 0.14, 1.3], 'Slab'), ...at(0, 0, -0.1, [...storey(0.46, 0.46, 0.72, 0.19, { door: true }), ...pagoda({ wide: 0.8, high: 0.5, y: 0.9, ribs: 10 }), ...storey(0.3, 0.3, 0.5, 1.12, { windows: 2 }), ...block([0, 1.6, 0], [0.86, 0.07, 0.86], 'Lacquer'), ...circle(4, () => [...block([0, 1.67, 0.4], [0.84, 0.14, 0.04], 'Paper'), ...block([0, 1.8, 0.4], [0.88, 0.04, 0.06], 'Lacquer')]), ...at(0, 1.62, 0, rocket(0.8)), ...circle(6, () => placed(rocket(0.62), { at: [0, 1.64, 0.16], tip: 0.5 }))]),
    ...pair(0.76, (s) => [...block([0, 0.05, 0.62], [0.3, 0.16, 0.34], 'Lacquer'), ...[-0.07, 0.07].flatMap((x) => [0.54, 0.7].flatMap((z) => placed(rocket(0.4), { at: [x, 0.1, z], roll: -s * 0.12, tip: 0.1 })))]),
  ],
  silent: [
    ...court(), ...block([0, 0.05, -0.08], [1.66, 0.12, 1.5], 'Slab'), ...block([0, 0.17, -0.1], [1.46, 0.1, 1.3], 'Stair'), ...storey(0.6, 0.5, 0.5, 0.27, { wall: 'Dark', windows: 4 }), ...pagoda({ wide: 0.96, deep: 0.88, high: 0.76, ridge: 0.34, y: 0.76, ribs: 14, lift: 0.2, field: 'Pine' }),
    // A seal over the only door, and an empty circle.
    ...[-0.5, 0.5].flatMap((r) => placed(block([0, -0.26, 0], [0.1, 0.52, 0.02], 'Cloth'), { at: [0, 0.5, 0.55], roll: r })), ...at(0, 0.17, 0.76, [...block([0, 0, 0], [0.5, 0.06, 0.2], 'Lacquer'), ...placed([...block([0, -0.21, -0.02], [0.42, 0.42, 0.04], 'Paper'), ...arch(0.16, 0.05, 0.035, 'Dark', 'Dark', 0.12)], { at: [0, 0.27, 0], tip: -0.35 })]), ...pair(0.74, () => boulder(0, 0.72, 0.14, 4)),
  ],
  gong: [
    ...court(), ...lathe(8, [[0.86, 0.05], [0.84, 0.18], [0.7, 0.18], [0.68, 0.3], [0, 0.3]], 'Slab'), ...lathe(8, [[0.75, 0.17], [0.72, 0.315], [0.5, 0.32]], 'Cloth'), ...pair(0.7, () => [...block([0, 0.2, 0], [0.12, 1.42, 0.12], 'Lacquer'), ...block([0, 0.2, 0], [0.18, 0.14, 0.5], 'Lacquer')]), ...block([0, 1.5, 0], [1.6, 0.1, 0.12], 'Lacquer'), ...pagoda({ wide: 0.94, deep: 0.25, high: 0.26, ridge: 0.7, y: 1.6, ribs: 12, lift: 0.16 }),
    ...placed([...lathe(18, [[0.52, -0.06], [0.56, 0], [0.52, 0.07], [0.42, 0.05]], 'Gold'), ...lathe(18, [[0.42, 0.05], [0.24, 0.07], [0.2, 0.12]], 'Bronze'), ...lathe(18, [[0.2, 0.12], [0.12, 0.17], [0, 0.18]], 'Gold'), ...lid([...ring(18, 0.52, -0.06)].reverse(), [0, -0.05, 0], 'Bronze', true)], { at: [0, 0.9, 0.16], tip: Math.PI / 2 - 0.42 }), ...[-0.34, 0.34].flatMap((x) => tube([[x, 1.5, 0.02], [x * 0.95, 1.3, 0.1]], [0.03, 0.03], 4, 'Cloth')),
    ...pair(0.7, (s) => placed(bolt(0.8), { at: [s * 0.05, 0.4, 0.42], roll: -s * 0.1 })), ...tube([[0.1, 0.3, 0.72], [0.5, 0.42, 0.52]], [0.03, 0.03], 5, 'Straw'), ...lump([0.06, 0.38, 0.74], [0.13, 0.12, 0.13], 'Cloth', 7),
  ],
  kiln: [
    ...court(), ...lathe(8, [[0.92, 0.05], [0.9, 0.2], [0, 0.2]], 'Slab'), ...lathe(14, [[0.68, 0.2], [0.66, 0.5], [0.52, 0.86]], 'Clay'), ...pagoda({ wide: 0.96, high: 0.62, y: 0.66, sides: 8, ribs: 4, lift: 0.18, band: 1 }), ...lathe(14, [[0.6, 0.86], [0.56, 1.12], [0.44, 1.36], [0.32, 1.5]], 'Clay'), ...lathe(14, [[0.58, 1.02], [0.62, 1.07], [0.56, 1.14]], 'Bronze'), ...lathe(12, [[0.34, 1.46], [0.4, 1.52], [0.36, 1.62], [0.26, 1.62], [0.22, 1.5]], 'Bronze'), ...lid(ring(12, 0.25, 1.54), [0, 1.56, 0], 'Ember', true),
    ...at(0, 0, 0.62, [...block([0, 0.2, 0.05], [0.44, 0.44, 0.22], 'Clay'), ...block([0, 0.2, 0.1], [0.26, 0.3, 0.14], 'Ember'), ...block([0, 0.64, 0.05], [0.52, 0.07, 0.3], 'Bronze')]),
    // The comet, held by three prongs until it may leave.
    ...circle(3, () => horn([[0, 1.56, 0.32], [0, 1.78, 0.4], [0, 2.02, 0.26]], 0.05, 0.02, 'Bronze', 4, 4)), ...lump([0, 2.02, 0], [0.28, 0.28, 0.28], 'Glow', 9, 4), ...[[-0.72, 2.56, 0, 0.2], [-0.44, 2.72, 0.04, 0.17], [-0.8, 2.24, 0.05, 0.16], [-0.6, 2.4, 0.26, 0.15], [-0.6, 2.4, -0.26, 0.15]].flatMap(([x, y, z, thick]) => horn([[-0.08, 2.08, z * 0.4], [x * 0.55, (y + 2.02) / 2 + 0.03, z], [x, y, z]], thick, 0, 'Ember', 4, 5)),
    ...pair(0.78, (s) => post(0, 0.72, 0.8, 0.36, -s * 0.1)),
  ],
};

/** What we drew ourselves for this faction alone. */
export const PARTS: Record<string, Face[]> = { ...COSTUME, ...BUILDINGS };
