import { belt, bent, block, circle, type Face, gem, horn, lathe, lid, lump, type P, placed, plate, ring, starOf, tube } from '../shapes';

type Flat = [number, number];
const TURN = Math.PI * 2;
const both = (make: (side: 1 | -1) => Face[]): Face[] => [...make(1), ...make(-1)];
const face = (material: string, ...corners: P[]): Face => ({ corners, material });
/** The same on the front and on the back, for the buildings of the right side are seen from behind. */
const twice = (faces: Face[]): Face[] => [...faces, ...placed(faces, { turn: Math.PI })];
const spike = (from: P, to: P, thick: number, material = 'Iron', sides = 5): Face[] => tube([from, to], [thick, 0], sides, material);
const bar = (from: P, to: P, thick: number, material = 'Iron', sides = 5): Face[] => tube([from, to], [thick, thick], sides, material);
const ball = (at: P, r: number, material: string, count = 7): Face[] => placed(lathe(count, [[0, -1], [0.72, -0.7], [1, 0], [0.72, 0.7], [0, 1]], material), { at, size: r });
/** A flat body from an outline that need not lie around the middle. */
function board(outline: Flat[], thick: number, material: string, bulge = 0): Face[] {
  const [x, y] = [0, 1].map((k) => outline.reduce((sum, p) => sum + p[k], 0) / outline.length);
  return placed(plate(outline.map(([a, b]): Flat => [a - x, b - y]), thick, material, bulge), { at: [x, y, 0] });
}
/** A field of cloth in a frame. Its middle lies a little higher, or the shade of the frame would darken all of it. */
function field(a: P, b: P, c: P, d: P, up = 0.03): Face[] {
  const edge = [a, b, c, d], middle = [0, 1, 2].map((k) => (a[k] + b[k] + c[k] + d[k]) / 4) as P, inner = edge.map((p) => p.map((v, k) => v + (middle[k] - v) * 0.2 + (k === 1 ? up : 0)) as P);
  return [...edge.map((p, i) => face('Cloth', p, edge[(i + 1) % 4], inner[(i + 1) % 4], inner[i])), face('Cloth', ...inner)];
}
const disc = (count: number, radius: number, y: number, material: string): Face[] => lid(ring(count, radius, y), [0, y, 0], material, true);

/** A tongue of fire with a bright heart. */
const fire = (at: P, size: number, tongues = 4): Face[] => placed([
  ...circle(tongues, (i) => horn([[0, 0, 0.2], [0.05, 0.42, 0.34], [0, 0.85 + (i % 2) * 0.3, 0.1 + (i % 2) * 0.08]], 0.2, 0, 'Ember', 4, 5)), ...gem([0, -0.05, 0], [0, 1.4, 0], 0.27, 'Glow', 6, 0.32),
], { at, size });

/** Links stand crosswise by turns. */
function chain(from: P, to: P, sag = 0, thick = 0.045, links = 9): Face[] {
  const line = bent([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - sag, (from[2] + to[2]) / 2], to], links);
  return line.slice(1).flatMap((p, i) => { const q = line[i], flat = i % 2 ? 1 : 0.5; return tube([q, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], p], [thick * 0.5, thick * (1.5 - flat * 0.5), thick * 0.5], 4, 'Ash'); });
}

/** A line of light in the ground: wide ember with a brighter heart, thinner towards its end. */
const vein = (points: Flat[], wide: number, y: number): Face[] => points.slice(1).flatMap(([x, z], i) => {
  const [a, b] = points[i], l = Math.hypot(x - a, z - b), [nx, nz] = [(z - b) / l, (a - x) / l], w = (k: number) => wide * (1 - k / points.length);
  return ([[1, 'Ember', 0], [0.4, 'Glow', 0.012]] as const).map(([share, material, up]): Face => ({ solid: true, material, corners: [[a + nx * w(i) * share, y + up, b + nz * w(i) * share], [a - nx * w(i) * share, y + up, b - nz * w(i) * share], [x - nx * w(i + 1) * share, y + up, z - nz * w(i + 1) * share], [x + nx * w(i + 1) * share, y + up, z + nz * w(i + 1) * share]] }));
});

/** The burnt ground under every building, with light in its cracks. */
function crust(radius: number, seed: number, cracks = 7, material = 'Crust'): Face[] {
  const count = 13, edge = (r: number, y: number): P[] => ring(count, r, y).map(([x, h, z], i): P => { const k = 0.9 + 0.1 * Math.sin(i * 4.7 + seed * 2.3); return [x * k, h, z * k]; });
  return [
    ...belt(edge(radius, 0), edge(radius * 0.95, 0.09), material, true), ...lid(edge(radius * 0.95, 0.09), [0, 0.11, 0], material, true),
    ...Array.from({ length: cracks }, (_, i) => { const a = seed + (i / cracks) * TURN, at = (r: number, by: number): Flat => [Math.sin(a + by) * r * radius, Math.cos(a + by) * r * radius]; return vein([at(0.4, 0), at(0.58, 0.14), at(0.72, -0.05), at(0.88, 0.06)], 0.05, 0.118); }).flat(),
  ];
}

/** A tower of iron: ribs around fields in the colour of the team, light in its slits, and claws around a flat roof. */
function tower(high: number, r: number, sides = 6, claws = 0.5): Face[] {
  return [
    ...lathe(sides, [[r * 1.3, 0], [r * 1.05, high * 0.12], [r * 0.86, high * 0.72], [r * 1.12, high * 0.88], [r * 1.12, high]], 'Basalt'),
    ...lathe(sides, [[r * 1.2, high * 0.9], [r * 1.2, high * 0.98]], 'Iron'), ...belt(ring(sides, r * 1.2, high * 0.98), ring(sides, r, high), 'Iron', true), ...lid(ring(sides, r * 1.04, high * 0.99), [0, high * 1.0 + r * 0.42, 0], 'Cloth', true),
    ...circle(sides, () => [...horn([[0, high * 0.85, r * 1.1], [0, high + r * 0.35, r * 1.55], [0, high + r * (0.6 + claws), r * 1.15]], r * 0.2, 0, 'Iron', 4, 5), ...tube([[0, 0, r * 1.33], [0, high * 0.14, r * 1.07], [0, high * 0.74, r * 0.88], [0, high * 0.9, r * 1.14]], [r * 0.13, r * 0.1, r * 0.1, r * 0.12], 4, 'Iron')]),
    ...circle(sides, () => [face('Ember', [-r * 0.1, high * 0.28, r * 0.89], [r * 0.1, high * 0.28, r * 0.89], [r * 0.07, high * 0.6, r * 0.8], [-r * 0.07, high * 0.6, r * 0.8])], Math.PI / sides),
  ];
}

/** A tall banner on one spike. */
const banner = (high: number, wide: number): Face[] => [
  ...spike([0, 0, 0], [0, high * 1.22, 0], 0.06), ...horn([[-wide * 0.62, high * 1.06, 0.04], [0, high * 0.94, 0.05], [wide * 0.62, high * 1.06, 0.04]], 0.04, 0.03, 'Iron', 4, 4),
  face('Cloth', [-wide / 2, high, 0.06], [0, high * 0.95, 0.09], [0, high * 0.3, 0.3], [-wide / 2, high * 0.45, 0.24]), face('Cloth', [0, high * 0.95, 0.09], [wide / 2, high, 0.06], [wide / 2, high * 0.45, 0.24], [0, high * 0.3, 0.3]),
];

type Mood = 'mirth' | 'grief' | 'still';
/** A mask that reaches around the head, for one sees soldiers from the side. About two high; it looks to +z. */
function mask(mood: Mood, metal: string): Face[] {
  const at = (a: number, v: number, out = 0): P => { const r = 0.84 * (1 - 0.42 * Math.max(0, -v) ** 1.7 - 0.16 * Math.max(0, v) ** 2.4) + out; return [Math.sin(a) * r, v * (0.98 - 0.1 * a * a), Math.cos(a) * r * 0.92]; };
  /** A line across the mask, with a middle and half a height for each place from -1 to 1. */
  const stroke = (from: number, to: number, line: (t: number) => Flat, material: string, out: number, count = 6): Face[] => Array.from({ length: count }, (_, i) => {
    const point = (k: number, up: number): P => { const t = (k / count) * 2 - 1, [mid, half] = line(t); return at(from + ((to - from) * k) / count, mid + up * half, out); };
    return face(material, point(i, -1), point(i + 1, -1), point(i + 1, 1), point(i, 1));
  });
  const WIDE = 1.3, columns = 8, rows = [-1, -0.7, -0.25, 0.25, 0.7, 1], round = (t: number) => Math.sqrt(Math.max(0, 1 - t * t));
  const skin = rows.slice(1).flatMap((v, r) => Array.from({ length: columns }, (_, c) => { const a = (k: number) => -WIDE + (2 * WIDE * k) / columns; return face(metal, at(a(c), rows[r]), at(a(c + 1), rows[r]), at(a(c + 1), v), at(a(c), v)); }));
  const rim = both((s) => tube(Array.from({ length: 7 }, (_, i) => at(s * WIDE, 1 - i / 3)), Array(7).fill(0.07), 4, 'Iron'));
  const brow = tube(Array.from({ length: 7 }, (_, i) => at(-WIDE + (2 * WIDE * i) / 6, 1)), Array(7).fill(0.07), 4, 'Iron'), nose = horn([at(0, 0.3, -0.02), at(0, 0, 0.12), at(0, -0.14, 0.16)], 0.07, 0.12, metal, 3, 4);
  const eyes: Record<Mood, (s: number) => Face[]> = {
    mirth: (s) => ([[0.17, 'Dark', 0.03], [0.1, 'Ember', 0.05]] as const).flatMap(([half, m, out]) => stroke(s * 0.22, s * 0.92, (t) => [0.42 - 0.24 * t * t, half * (0.35 + 0.65 * round(t))], m, out)),
    grief: (s) => ([[0.19, 'Dark', 0.03], [0.1, 'Ember', 0.05]] as const).flatMap(([half, m, out]) => stroke(s * 0.2, s * 0.95, (t) => [0.3 - 0.2 * t, half * (0.3 + 0.7 * round(t))], m, out)),
    still: (s) => stroke(s * 0.24, s * 0.84, (t) => [0.3, 0.2 * round(t)], 'Dark', 0.03),
  };
  const tears = (s: number): Face[] => [...[0.1, -0.35, -0.8].flatMap((v) => [face('Ember', at(s * 0.5, v, 0.04), at(s * 0.68, v, 0.04), at(s * 0.68, v - 0.46, 0.04), at(s * 0.5, v - 0.46, 0.04))]), ...gem(at(s * 0.59, -0.98, 0.05), at(s * 0.59, -1.55, 0.05), 0.12, 'Glow', 5, 0.7)];
  const mouth: Record<Mood, Face[]> = {
    mirth: ([[0.25, 'Dark', 0.03], [0.12, 'Ember', 0.05]] as const).flatMap(([half, m, out]) => stroke(-1.05, 1.05, (t) => [-0.52 + 0.55 * t * t, half * (0.12 + 0.88 * round(t))], m, out, 10)),
    grief: ([[0.19, 'Dark', 0.03]] as const).flatMap(([half, m, out]) => stroke(-0.8, 0.8, (t) => [-0.42 - 0.34 * t * t, half * (0.2 + 0.8 * round(t))], m, out, 8)),
    still: stroke(-0.26, 0.26, (t) => [-0.5, 0.09 * round(t)], 'Dark', 0.03),
  };
  return [...skin, ...rim, ...brow, ...nose, ...both((s) => eyes[mood](s)), ...mouth[mood], ...(mood === 'grief' ? both(tears) : [])];
}

/** The same fool's cap for both halves of the legend: up in laughter, and down in grief. */
function foolscap(up: boolean): Face[] {
  const line: [P, P, P] = up ? [[0, 0.85, 0.3], [0, 1.25, 1.02], [0, 1.95, 1.12]] : [[0, 0.95, 0.3], [0, 1.18, 0.98], [0, 0.18, 1.38]];
  return [
    ...lathe(9, [[0.74, 0.55], [0.76, 0.82], [0.55, 1.15], [0, 1.32]], 'Cloth'), ...belt(ring(9, 0.77, 0.52), ring(9, 0.79, 0.7), 'Iron'),
    ...[0.85, -0.85, 2.25, -2.25].flatMap((turn) => placed([...horn(line, 0.38, 0.09, 'Cloth', 6, 6), ...(up ? ball([0, 2.02, 1.12], 0.19, 'Gold') : gem([0, 0.3, 1.38], [0, -0.42, 1.4], 0.17, 'Ember', 5, 0.68))], { turn })),
  ];
}

const cloth = (rows: [y: number, z: number, half: number][], hem: string, bow = 0.25, cells = 6): Face[] => {
  const at = (r: number, c: number): P => { const [y, z, w] = rows[r], s = (c / cells) * 2 - 1; return [s * w, y - 0.05 * s * s, z + s * s * bow * (r > 0 ? 1 : 0.4) + (c % 2 ? 0.05 : 0)]; };
  return rows.slice(1).flatMap((_, r) => Array.from({ length: cells }, (_, c) => face(r === rows.length - 2 ? hem : 'Cloth', at(r, c), at(r, c + 1), at(r + 1, c + 1), at(r + 1, c))));
};

/** The wing of a bat: cloth between iron fingers. It lies almost flat. */
function batwing(s: 1 | -1, span: number, lift: number): Face[] {
  const root: P = [s * 0.1, 0, 0], wrist: P = [s * span * 0.45, lift, 0.2], tips: P[] = [[s * span, lift * 0.75, -0.1], [s * span * 0.82, lift * 0.45, -0.62], [s * span * 0.45, lift * 0.2, -0.85], [s * 0.12, -0.1, -0.6]];
  const between = (a: P, b: P): P => [((a[0] + b[0]) / 2) * 0.86 + wrist[0] * 0.14, (a[1] + b[1]) / 2, ((a[2] + b[2]) / 2) * 0.72 + wrist[2] * 0.28];
  return [
    ...tips.slice(1).flatMap((tip, i) => [face('Cloth', wrist, tips[i], between(tips[i], tip)), face('Cloth', wrist, between(tips[i], tip), tip)]), face('Cloth', root, wrist, tips[3]),
    ...tube([root, wrist, tips[0]], [0.09, 0.075, 0.01], 5, 'Iron'), ...tips.slice(1, 3).flatMap((tip) => spike(wrist, tip, 0.05, 'Iron', 4)), ...spike(wrist, [wrist[0], wrist[1] + 0.3, wrist[2] + 0.22], 0.06, 'Iron', 4),
  ];
}

const pauldron = (s: 1 | -1, r: number, thorns: number): Face[] => placed([
  ...lathe(7, [[r * 1.08, -0.08], [r * 1.08, 0.05]], 'Iron'), ...lathe(7, [[r, 0.02], [r * 0.82, r * 0.42], [0, r * 0.68]], 'Cloth'), ...Array.from({ length: thorns }, (_, i) => placed(spike([0, r * 0.1, r], [0, r * 0.55, r * 1.75], r * 0.2), { turn: s * Math.PI / 2 + (i - (thorns - 1) / 2) * 0.75 })).flat(),
], { roll: -s * 0.35 });

/** A grate with fire behind it. */
const grate = (wide: number, high: number, bars: number): Face[] => [
  ...board([[-wide / 2, 0], [wide / 2, 0], [wide / 2, high * 0.65], [0, high], [-wide / 2, high * 0.65]], 0.04, 'Ember'), ...placed(board([[-wide * 0.3, 0.04], [wide * 0.3, 0.04], [wide * 0.26, high * 0.5], [0, high * 0.74], [-wide * 0.26, high * 0.5]], 0.03, 'Glow'), { at: [0, 0, 0.03] }),
  ...Array.from({ length: bars }, (_, i) => { const x = wide * ((i + 0.5) / bars - 0.5); return bar([x, 0, 0.08], [x, high * (1 - Math.abs(x / wide) * 0.7), 0.08], wide * 0.045, 'Iron', 4); }).flat(), ...bar([-wide / 2, high * 0.38, 0.09], [wide / 2, high * 0.38, 0.09], wide * 0.045, 'Iron', 4),
];

/** Bars that bend together under a small roof, so that one sees from above who sits in the glow. */
const cage = (r: number, high: number, bars: number, thorns: boolean): Face[] => [
  ...lathe(10, [[r * 1.14, 0.08], [r * 1.14, 0.22], [r * 0.95, 0.24]], 'Iron'), ...disc(10, r * 0.96, 0.2, 'Ember'), ...circle(bars, () => tube([[0, 0.2, r], [0, high * 0.55, r * 1.1], [0, high * 0.9, r * 0.86], [0, high * 1.1, r * 0.5]], Array(4).fill(0.034), 4, 'Iron')),
  ...lathe(10, [[r * 0.64, high * 1.06], [r * 0.64, high * 1.06 + 0.08]], 'Iron'), ...belt(ring(10, r * 0.64, high * 1.06 + 0.08), ring(10, r * 0.34, high * 1.06 + 0.24), 'Cloth', true), ...lid(ring(10, r * 0.34, high * 1.06 + 0.24), [0, high * 1.06 + 0.32, 0], 'Cloth', true),
  ...circle(4, () => [...spike([0, 0.1, r * 1.26], [0, high * 0.95, r * 1.42], 0.07), ...chain([0, high * 0.8, r * 1.38], [0, high * 1.08, r * 0.62], 0.08, 0.05, 7), ...field([-0.17, high * 0.78, r * 1.42], [0.17, high * 0.78, r * 1.42], [0.17, high * 0.25, r * 1.62], [-0.17, high * 0.25, r * 1.62], 0)], Math.PI / 4),
  ...(thorns ? [...circle(bars, (i) => spike([0, high * (0.35 + (i % 2) * 0.3), r], [0, high * (0.5 + (i % 2) * 0.35), r * 1.5], 0.06, 'Ash')), ...circle(5, () => horn([[0, high * 1.05, r * 0.6], [0, high * 1.25, r * 0.95], [0, high * 1.65, r * 0.85]], 0.08, 0, 'Iron', 4, 5))] : []),
];

/** Stone that leans, for it was pushed up from below. */
const shard = (turn: number, far: number, high: number, wide: number, lean = 0.35, material = 'Basalt'): Face[] => placed(tube([[0, -0.05, far], [0, high * 0.55, far + lean * 0.4], [0, high, far + lean]], [wide, wide * 0.72, 0.02], 5, material), { turn });
const lava = (count: number, r: number, y: number): Face[] => [...disc(count, r, y, 'Ember'), ...disc(count, r * 0.55, y + 0.012, 'Glow')];
const steps = (count: number, radius: number, high: number, levels: number, material = 'Basalt', y = 0): Face[] => Array.from({ length: levels }, (_, i) => { const r = radius * (1 - i * 0.16), low = y + (high * i) / levels, top = y + (high * (i + 1)) / levels; return [...belt(ring(count, r, low), ring(count, r * 0.97, top), material, true), ...disc(count, r * 0.97, top, material)]; }).flat();

/** A great hall front with a glowing door between two horns. */
const portal = (wide: number, high: number): Face[] => [
  ...both((s) => [...horn([[s * wide * 0.62, 0, 0], [s * wide * 0.66, high * 0.75, 0.02], [s * wide * 0.12, high * 1.16, 0.06]], wide * 0.17, wide * 0.05, 'Iron', 7, 6)]),
  ...placed(grate(wide * 0.95, high, 4), { at: [0, 0, 0.02] }), ...ball([0, high * 1.16, 0.06], wide * 0.11, 'Ember', 6),
];

const gatehouse: () => Face[] = () => [...placed(portal(0.95, 1.05), { at: [0, 0.1, 1.05] }), ...placed(block([0, 0, 0], [1.1, 1.05, 0.5], 'Basalt'), { at: [0, 0.1, 0.76] }), ...placed(saddle(0.68, 0.32, 1.12, 1.5), { at: [0, 0.05, 0.78] })];

/** A roof of two flat fields in the colour of the team, with iron on its edges. */
const saddle = (wide: number, deep: number, low: number, high: number): Face[] => both((s) => [
  ...[-1, 0].flatMap((z) => field([s * wide, low, z * deep], [s * wide, low, (z + 1) * deep], [0, high, (z + 1) * deep], [0, high, z * deep], 0.06)),
  ...[-1, 0, 1].flatMap((z) => tube([[s * wide * 1.06, low - 0.04, z * deep], [0, high + 0.02, z * deep]], [0.055, 0.055], 4, 'Iron')), ...bar([s * wide * 1.03, low - 0.02, -deep], [s * wide * 1.03, low - 0.02, deep], 0.05, 'Iron', 4),
]);

const wheel = (r: number): Face[] => [
  ...Array.from({ length: 8 }, (_, i) => { const a = (k: number) => ((i + k) / 8) * TURN, at = (k: number, far: number, z: number): P => [Math.sin(a(k)) * far, Math.cos(a(k)) * far, z]; return [1, -1].map((s) => face(['Cloth', 'Dark', 'Cloth', 'Ash'][i % 4], at(0, r * 0.2, s * 0.06), at(0, r * 0.84, s * 0.06), at(0.5, r * 0.88, s * 0.06), at(1, r * 0.84, s * 0.06), at(1, r * 0.2, s * 0.06))); }).flat(),
  ...tube(Array.from({ length: 17 }, (_, i): P => [Math.sin((i / 16) * TURN) * r * 0.9, Math.cos((i / 16) * TURN) * r * 0.9, 0]), Array(17).fill(r * 0.085), 5, 'Iron'),
  ...Array.from({ length: 8 }, (_, i) => placed([...bar([0, r * 0.15, 0.06], [0, r * 0.9, 0.06], 0.03, 'Iron', 4), ...spike([0, r * 0.92, 0], [0, r * 1.24, 0], r * 0.1)], { roll: (i / 8) * TURN })).flat(),
  ...placed(plate(starOf(8, r * 0.3, r * 0.2), 0.2, 'Iron', 0.05), { at: [0, 0, 0] }), ...placed(ball([0, 0, 0], r * 0.15, 'Ember'), { at: [0, 0, 0.12] }),
];

const bell = (r: number): Face[] => [
  ...lathe(10, [[r * 1.08, 0], [r, r * 0.12], [r * 0.78, r * 0.5], [r * 0.66, r * 1.05], [r * 0.5, r * 1.4], [0, r * 1.62]], 'Iron'), ...belt(ring(10, r * 1.09, 0), ring(10, r * 0.75, 0.06), 'Dark'), ...lathe(10, [[r * 1.14, -0.02], [r * 1.14, r * 0.13], [r, r * 0.15]], 'Ash'), ...belt(ring(10, r * 0.76, r * 0.66), ring(10, r * 0.72, r * 0.92), 'Cloth'), ...ball([0, -r * 0.05, 0], r * 0.24, 'Ember'),
  ...twice(([[0.05, 1.02], [0.3, 0.92], [0.55, 0.8], [0.8, 0.76], [1.1, 0.68]] as Flat[]).slice(0, -1).map(([y, out], i, all): Face => { const [y2, out2] = all[i + 1] ?? [1.15, 0.67], x = (k: number) => (k % 2 ? 0.13 : -0.04) * r, w = (k: number) => 0.13 * r * (1 - k * 0.18); return face('Glow', [x(i) - w(i), y * r, out * r * 1.02], [x(i) + w(i), y * r, out * r * 1.02], [x(i + 1) + w(i + 1), y2 * r, out2 * r * 1.02], [x(i + 1) - w(i + 1), y2 * r, out2 * r * 1.02]); })),
];

/** In the fist of these people a stick runs on along the arm, and into the ground when the arm hangs. This leans it forwards, and turns the flat side half up. */
const gripped = (faces: Face[], turn = 0.7, roll = 0.47): Face[] => placed(placed(faces, { turn }), { tip: 1.04, roll });
/** Wide enough to cut two, with fire along its middle. */
const wideblade: Face[] = [...bar([0, -0.55, 0], [0, 0.45, 0], 0.07, 'Ash'), ...placed(block([0, 0, 0], [0.62, 0.12, 0.2], 'Ash'), { at: [0, 0.4, 0] }), ...board([[-0.2, 0.5], [0.2, 0.5], [0.36, 1.45], [0.3, 1.8], [0, 2.2], [-0.3, 1.8], [-0.36, 1.45]], 0.09, 'Iron', 0.03), ...board([[-0.07, 0.6], [0.07, 0.6], [0.17, 1.45], [0, 1.95], [-0.17, 1.45]], 0.17, 'Ember', 0.02), ...board([[-0.03, 0.75], [0.03, 0.75], [0.07, 1.4], [0, 1.7], [-0.07, 1.4]], 0.23, 'Glow', 0.01)];

/** What we drew ourselves for this faction alone. What is worn has its origin at its bone, in the size of the model; lengths of buildings are in cells. */
export const PARTS: Record<string, Face[]> = {
  flame: fire([0, 0, 0], 1),
  impwings: both((s) => batwing(s, 2.05, 0.8)),

  mirthmask: placed(mask('mirth', 'Gold'), { tip: -0.32 }), griefmask: placed(mask('grief', 'Silver'), { tip: -0.2 }), stillmask: placed([...mask('still', 'Ash'), ...both((s) => chain([s * 0.6, 0.6, 0], [s * 0.5, 1.7, -1.3], 0.2, 0.09, 6))], { tip: -0.3 }),
  capup: foolscap(true), capdown: foolscap(false),
  /** A wide ruff whose points carry bells. */
  ruff: circle(8, () => { const w = 0.44; return [face('Cloth', [-w * 0.42, 0.12, 0.42], [w * 0.42, 0.12, 0.42], [w, -0.14, 0.98], [-w, -0.14, 0.98]), face('Cloth', [-w, -0.14, 0.98], [w, -0.14, 0.98], [0, -0.42, 1.36]), ...bar([-w, -0.14, 0.99], [w, -0.14, 0.99], 0.045, 'Gold', 4), ...ball([0, -0.46, 1.38], 0.11, 'Gold', 5)]; }),
  coattails: circle(6, () => [face('Cloth', [-0.24, 0.22, 0.38], [0.24, 0.22, 0.38], [0.44, -0.36, 0.78], [-0.44, -0.36, 0.78]), face('Hem', [-0.44, -0.36, 0.78], [0.44, -0.36, 0.78], [0, -0.68, 0.95])]),
  griefcape: [...cloth([[0.3, 0.05, 0.62], [0.16, -0.42, 0.95], [-0.4, -0.7, 1.05], [-0.95, -1.15, 1.18], [-1.32, -1.95, 1.3], [-1.36, -2.15, 1.34]], 'Hem', 0.3), ...both((s) => placed([...lathe(6, [[0.46, -0.08], [0.46, 0.06], [0.3, 0.26], [0, 0.34]], 'Iron'), ...horn([[0, 0.15, 0], [s * 0.42, 0.2, 0], [s * 0.72, -0.3, 0]], 0.14, 0, 'Iron', 5, 5)], { at: [s * 0.62, 0.34, 0.05] }))],
  marotte: gripped([...bar([0, -0.7, 0], [0, 1.35, 0], 0.07), ...placed(mask('mirth', 'Gold'), { at: [0, 1.85, -0.08], size: 0.5 }), ...both((s) => [...horn([[0, 2.2, -0.1], [s * 0.5, 2.5, -0.1], [s * 0.8, 2.15, -0.1]], 0.2, 0.05, 'Cloth', 5, 5), ...ball([s * 0.82, 2.08, -0.1], 0.12, 'Gold', 5)])], 0, 0),
  /** A cleaver as long as its bearer. The edge still glows. */
  tearblade: gripped([...bar([0, -0.6, 0], [0, 0.55, 0], 0.075, 'Ash'), ...placed(block([0, 0, 0], [0.7, 0.14, 0.24], 'Iron'), { at: [-0.05, 0.5, 0] }), ...board([[-0.2, 0.6], [0.3, 0.6], [0.46, 2.0], [0.2, 2.75], [-0.3, 2.3]], 0.13, 'Iron', 0.05), ...board([[0.29, 0.66], [0.44, 0.7], [0.64, 2.0], [0.2, 2.95], [0.18, 2.68], [0.44, 2.0]], 0.08, 'Ember')]),
  axe: gripped([...bar([0, -0.7, 0], [0, 1.75, 0], 0.08, 'Ash'), ...both((s) => [...board((s > 0 ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0]).map((i) => ([[s * 0.06, 1.1], [s * 0.62, 0.78], [s * 0.8, 1.3], [s * 0.62, 1.82], [s * 0.06, 1.5]] as Flat[])[i]), 0.12, 'Iron', 0.04), ...bar([s * 0.63, 0.76, 0], [s * 0.82, 1.3, 0], 0.05, 'Ember', 4), ...bar([s * 0.82, 1.3, 0], [s * 0.63, 1.84, 0], 0.05, 'Ember', 4)]), ...spike([0, 1.7, 0], [0, 2.15, 0], 0.1)]),

  blade: wideblade, heldblade: gripped(wideblade),
  helm: [
    ...lathe(9, [[0.68, 0.0], [0.72, 0.5], [0.72, 0.62]], 'Iron'), ...lathe(9, [[0.72, 0.6], [0.66, 0.9], [0.4, 1.18], [0, 1.28]], 'Cloth'), ...tube(bent([[0, 0.6, 0.76], [0, 1.4, 0.05], [0, 0.55, -0.76]], 8), Array(9).fill(0.075), 4, 'Iron'),
    ...[-0.45, 0, 0.45].map((a) => face('Ember', ...([[-0.16, 0.24], [0.16, 0.24], [0.16, 0.42], [-0.16, 0.42]] as Flat[]).map(([b, y]): P => [Math.sin(a + b * 1.3) * 0.75, y, Math.cos(a + b * 1.3) * 0.75]))), ...both((s) => horn([[s * 0.62, 0.62, 0], [s * 1.2, 0.72, 0], [s * 1.28, 1.45, 0.12]], 0.19, 0, 'Ash', 6, 6)),
  ],
  shoulders: both((s) => placed(pauldron(s, 0.36, 1), { at: [s * 0.5, 0.28, 0] })),
  captain: [...both((s) => placed(pauldron(s, 0.62, 3), { at: [s * 0.66, 0.32, 0] })), ...placed(banner(2.6, 1.15), { at: [0, -0.5, -0.5], tip: -0.16, turn: Math.PI / 2 })],
  bullhorns: both((s) => [...horn([[s * 0.3, 0.6, 0], [s * 1.15, 0.72, -0.05], [s * 1.2, 1.35, 0.5]], 0.2, 0.07, 'Iron', 6, 6), ...spike([s * 1.2, 1.35, 0.5], [s * 1.08, 1.62, 0.78], 0.075, 'Ember')]),
  /** Black and crooked like a chimney that is about to fall, between two horns. */
  tallhat: [
    ...lathe(10, [[0.5, 0.8], [1.02, 0.72], [1.05, 0.8], [0.5, 0.94]], 'Basalt'), ...lathe(10, [[0.56, 0.9], [0.57, 1.14]], 'Cloth'), ...tube([[0, 1.1, 0], [0.04, 1.45, -0.04], [-0.12, 1.8, -0.16], [0.12, 2.15, -0.34], [0.05, 2.5, -0.3]], [0.52, 0.46, 0.5, 0.42, 0.5], 8, 'Basalt'), ...gem([0.05, 2.4, -0.3], [0.05, 2.95, -0.3], 0.3, 'Ember', 6, 0.35),
    ...both((s) => horn([[s * 0.6, 0.78, 0.1], [s * 1.25, 0.9, 0.1], [s * 1.3, 1.6, 0.25]], 0.19, 0, 'Ash', 6, 6)),
  ],
  coat: [...belt(ring(8, 0.4, 0.42), ring(8, 0.66, 0.08), 'Cloth'), ...belt(ring(8, 0.66, 0.08), ring(8, 0.8, -0.6), 'Cloth'), ...belt(ring(8, 0.8, -0.6), ring(8, 0.95, -1.05), 'Cloth'), ...belt(ring(8, 0.95, -1.05), ring(8, 0.99, -1.18), 'Iron'), ...belt(ring(8, 0.36, 0.4), ring(8, 0.62, 0.78), 'Iron').filter((f) => f.corners.some(([, , z]) => z < 0.2))],

  thornback: [...placed(lathe(8, [[1.0, -0.1], [1.0, 0.05]], 'Iron'), { tip: -1.0 }), ...placed(lathe(8, [[0.98, 0], [0.86, 0.36], [0.5, 0.62], [0, 0.72]], 'Cloth'), { tip: -1.0 }), ...placed([...circle(6, () => spike([0, 0.3, 0.78], [0, 0.95, 1.4], 0.17, 'Ash')), ...circle(3, () => spike([0, 0.55, 0.36], [0, 1.4, 0.62], 0.17, 'Ash'), 0.3)], { tip: -1.0 })],
  /** The long body that drags behind the head: plates, a tail with a blade, and two arms that are blades. */
  stalker: [
    ...[[0.45, 0.62, -0.75], [0.36, 0.52, -1.35], [0.28, 0.4, -1.9]].flatMap(([y, r, z], i) => [...lump([0, y, z], [r, r * 0.62, 0.42], 'Iron', 7, i + 2), ...placed(lathe(6, [[r * 1.12, 0], [r * 0.8, r * 0.4], [0, r * 0.62]], 'Cloth'), { at: [0, y + r * 0.28, z], tip: -0.28 }), ...spike([0, y + r * 0.7, z - 0.05], [0, y + r * 1.35, z - 0.4], 0.11, 'Ash', 4)]),
    ...horn([[0, 0.3, -2.1], [0, 0.42, -2.8], [0, 1.25, -3.05]], 0.2, 0.09, 'Iron', 6, 5), ...placed(board([[-0.16, -0.05], [0.16, -0.05], [0.3, 0.45], [0, 1.0], [-0.3, 0.45]], 0.07, 'Ash'), { at: [0, 1.2, -3.02], tip: 0.5, turn: Math.PI / 2 }),
    ...both((s) => [...tube([[s * 0.65, 0.5, -0.5], [s * 1.3, 1.1, -0.2], [s * 1.35, 0.75, 0.5]], [0.13, 0.12, 0.1], 5, 'Iron'), ...horn([[s * 1.35, 0.8, 0.4], [s * 1.35, 0.95, 1.25], [s * 1.05, 0.1, 1.95]], 0.17, 0, 'Ash', 6, 4)]), ...both((s) => [-1.0, -1.6].flatMap((z) => tube([[s * 0.35, 0.35, z], [s * 0.85, 0.5, z - 0.1], [s * 1.0, 0, z - 0.2]], [0.09, 0.08, 0.02], 4, 'Iron'))),
  ],
  /** A frill that stands up around the face when it screams. */
  frill: placed([
    ...Array.from({ length: 9 }, (_, i) => { const a = (k: number) => -2.2 + (4.4 * k) / 9, at = (k: number, r: number, z: number): P => [Math.sin(a(k)) * r, Math.cos(a(k)) * r, z]; return [face('Cloth', at(i, 0.6, 0.05), at(i + 1, 0.6, 0.05), at(i + 1, 1.72, 0.5), at(i + 0.5, 1.5, 0.36), at(i, 1.72, 0.5)), ...tube([at(i, 0.6, 0.05), at(i, 1.3, 0.3), at(i, 1.98, 0.68)], [0.08, 0.06, 0], 4, 'Iron')]; }).flat(),
    ...tube([[Math.sin(2.2) * 0.6, Math.cos(2.2) * 0.6, 0.05], [Math.sin(2.2) * 1.98, Math.cos(2.2) * 1.98, 0.68]], [0.08, 0], 4, 'Iron'),
  ], { tip: -0.35 }),
  /** Light that breaks out of the skin. */
  cracks: circle(6, (i) => tube([[0, 0.12, 0.79], [0.14, 0.35, 0.8], [-0.06, 0.6, 0.8], [0.1, 0.85 + (i % 2) * 0.12, 0.74]], [0.03, 0.075, 0.07, 0.01], 4, 'Ember'), 0.5).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y, z * 0.84]) })),
  grille: [...lathe(8, [[0.62, -0.42], [0.72, 0], [0.6, 0.4]], 'Iron'), ...placed(grate(0.78, 0.8, 4), { at: [0, -0.42, 0.68] }), ...[-0.35, 0, 0.35].map((x) => face('Ember', [x - 0.09, 0.35, -0.6], [x + 0.09, 0.35, -0.6], [x + 0.09, -0.25, -0.74], [x - 0.09, -0.25, -0.74]))],
  furnace: [
    ...placed([...lathe(9, [[0.72, -0.55], [0.86, 0], [0.74, 0.5]], 'Iron'), ...circle(9, () => ball([0, -0.42, 0.78], 0.06, 'Ash', 4)), ...circle(9, () => ball([0, 0.4, 0.78], 0.06, 'Ash', 4))], { at: [0, -0.22, 0.02] }), ...placed(grate(1.05, 0.95, 4), { at: [0, -0.68, 0.86], tip: -0.12 }),
    ...both((s) => placed(pauldron(s, 0.62, 3), { at: [s * 0.62, 0.62, -0.1] })), ...both((s) => horn([[s * 0.3, 0.55, -0.55], [s * 0.42, 1.1, -1.0], [s * 0.35, 1.7, -0.95]], 0.17, 0.02, 'Iron', 5, 5)),
  ],
  loincloth: both((s) => [face('Cloth', [-0.5, 0.12, s * 0.62], [0.5, 0.12, s * 0.62], [0.62, -0.42, s * 0.86], [0, -0.68, s * 0.92], [-0.62, -0.42, s * 0.86])]),

  castle: [
    ...crust(2.15, 3, 11), ...steps(8, 1.42, 0.3, 2),
    ...placed(tower(2.1, 0.86, 8, 0.5), { at: [0, 0.2, 0] }), ...placed(tower(1.45, 0.42, 6, 0.8), { at: [0, 2.25, 0] }), ...fire([0, 3.9, 0], 0.62),
    ...both((s) => [...placed(tower(1.65, 0.42), { at: [s * 1.5, 0.05, -1.05] }), ...placed(tower(1.2, 0.4), { at: [s * 1.5, 0.05, 0.95] }), ...horn([[s * 0.55, 2.35, -0.1], [s * 1.45, 2.75, 0.0], [s * 1.35, 4.25, 0.2]], 0.3, 0.01, 'Ash', 9, 7), ...tube([[s * 0.62, 2.38, -0.1], [s * 0.86, 2.46, -0.08]], [0.34, 0.33], 7, 'Iron'), ...placed(block([0, 0, 0], [0.26, 0.75, 1.5], 'Basalt'), { at: [s * 1.5, 0.05, -0.05] }), ...[-0.4, 0, 0.4].flatMap((z) => spike([s * 1.5, 0.78, z - 0.05], [s * 1.62, 1.2, z - 0.05], 0.09)), ...chain([s * 1.4, 1.45, 0.95], [s * 0.7, 2.05, 0.5], 0.25, 0.06, 10)]),
    ...placed(block([0, 0, 0], [2.6, 0.75, 0.26], 'Basalt'), { at: [0, 0.05, -0.95] }), ...twice([...gatehouse(), ...vein([[0, 1.15], [0.1, 1.45], [-0.08, 1.75], [0.05, 2.1]], 0.2, 0.13)]),
  ],
  pot: [
    ...crust(1, 2, 6), ...circle(3, () => horn([[0, 0.55, 0.62], [0, 0.35, 0.98], [0, 0.05, 0.86]], 0.12, 0.05, 'Iron', 5, 5), 0.5), ...circle(6, (i) => fire([0, 0.1, 0.32], 0.24 + (i % 2) * 0.05, 3)),
    ...lathe(11, [[0.3, 0.3], [0.66, 0.5], [0.76, 0.82], [0.66, 1.08]], 'Iron'), ...belt(ring(11, 0.8, 1.06), ring(11, 0.84, 1.18), 'Iron', true), ...belt(ring(11, 0.66, 1.06), ring(11, 0.8, 1.06), 'Iron', true), ...belt(ring(11, 0.84, 1.18), ring(11, 0.62, 1.2), 'Cloth', true), ...belt(ring(11, 0.62, 1.2), ring(11, 0.6, 1.02), 'Iron', true), ...disc(11, 0.61, 1.06, 'Coin'),
    ...([[0.2, 0.1, 0.4], [-0.22, 0.15, 1.2], [0.02, -0.25, 2.2]] as P[]).flatMap(([x, z, turn]) => placed(block([0, 0, 0], [0.34, 0.12, 0.17], 'Coin'), { at: [x, 1.06, z], turn, roll: 0.35 })), ...([[0.85, 0.5, 0.3], [0.62, 0.74, 1.3], [-0.78, 0.58, 2]] as P[]).flatMap(([x, z, turn]) => placed(block([0, 0, 0], [0.32, 0.12, 0.16], 'Coin'), { at: [x, 0.1, z], turn })), ...placed(block([0, 0, 0], [0.32, 0.12, 0.16], 'Coin'), { at: [0.74, 0.22, 0.62], turn: 0.7 }),
  ],
  impcage: [...crust(1, 1, 6), ...cage(0.62, 1.0, 12, false), ...spike([0, 1.34, 0], [0, 1.7, 0], 0.07), ...both((s) => [...shard(s * 2.2, 0.75, 0.75, 0.22, -0.1), ...fire([s * 0.78, 0.1, 0.5], 0.2, 3)])],
  barbcage: [...crust(1.02, 4, 7), ...cage(0.68, 1.15, 12, true), ...shard(2.6, 0.8, 0.9, 0.22, -0.08), ...shard(-2.6, 0.8, 0.75, 0.24, -0.08), ...circle(4, () => [...spike([0, 0.08, 0.86], [0, 0.55, 1.05], 0.08, 'Iron')], 0.4)],
  /** A stage for the two giant masks. */
  masks: [
    ...crust(1.1, 5, 6), ...placed(block([0, 0, 0], [1.9, 0.22, 1.5], 'Basalt'), { at: [0, 0.08, 0] }), ...placed(block([0, 0, 0], [1.75, 1.7, 0.14], 'Dark'), { at: [0, 0.3, 0] }),
    ...twice([
      ...placed(block([0, 0, 0], [1.4, 0.12, 0.2], 'Iron'), { at: [0, 0.08, 0.84] }), ...placed(mask('mirth', 'Gold'), { at: [-0.47, 0.98, 0.3], size: 0.57, tip: -0.42, turn: -0.12 }), ...placed(mask('grief', 'Silver'), { at: [0.47, 0.98, 0.3], size: 0.57, tip: -0.42, turn: 0.12 }),
      ...both((s) => [...placed(lathe(5, [[0.1, 0], [0.07, 0.8], [0.13, 1.55]], 'Cloth'), { at: [s * 0.93, 0.3, 0.2] }), ...field([s * 1.02, 1.92, 0.44], [0, 1.92, 0.44], [0, 2.26, 0], [s * 1.02, 2.26, 0], 0.08)]), ...bar([-1.06, 1.92, 0.44], [1.06, 1.92, 0.44], 0.055),
    ]),
    ...both((s) => placed(tube([[0, 0.3, 0], [0, 1.2, 0.02], [0, 2.25, 0]], [0.11, 0.09, 0.09], 6, 'Iron'), { at: [s * 1.02, 0, 0] })), ...bar([-1.06, 2.27, 0], [1.06, 2.27, 0], 0.06), ...fire([0, 2.24, 0], 0.34),
    // The roof wears the caps of the two: one point up, and one down.
    ...horn([[-0.6, 2.15, 0], [-1.0, 2.5, 0], [-0.92, 3.05, 0]], 0.22, 0.06, 'Cloth', 6, 6), ...ball([-0.92, 3.1, 0], 0.12, 'Gold'), ...horn([[0.6, 2.15, 0], [0.98, 2.72, 0], [1.12, 2.1, 0]], 0.22, 0.06, 'Cloth', 6, 6), ...gem([1.12, 2.15, 0], [1.12, 1.72, 0], 0.1, 'Ember', 5, 0.68),
  ],
  barracks: [
    ...crust(1.05, 2.5, 7), ...placed(block([0, 0, 0], [1.45, 0.75, 1.35], 'Basalt'), { at: [0, 0.08, -0.15] }), ...placed(saddle(0.86, 0.76, 0.78, 1.35), { at: [0, 0.02, -0.15] }), ...placed(portal(0.72, 0.86), { at: [0, 0.08, 0.6] }),
    ...both((s) => [...horn([[s * 0.72, 0.75, 0.5], [s * 1.12, 1.05, 0.55], [s * 1.0, 1.75, 0.62]], 0.15, 0, 'Ash', 6, 6), ...[-0.55, -0.1].map((z) => face('Ember', [s * 0.735, 0.32, z - 0.08], [s * 0.735, 0.32, z + 0.08], [s * 0.735, 0.6, z + 0.05], [s * 0.735, 0.6, z - 0.05]))]), ...spike([0, 1.35, 0.6], [0, 1.72, 0.72], 0.09), ...spike([0, 1.35, -0.9], [0, 1.72, -1.0], 0.09),
    ...placed([...grate(0.5, 0.55, 4), ...both((s) => [face('Cloth', [s * 0.66, 0.6, 0.12], [s * 0.36, 0.6, 0.12], [s * 0.36, 0.06, 0.26], [s * 0.66, 0.06, 0.26])])], { at: [0, 0.12, -0.83], turn: Math.PI }),
  ],
  bastion: [
    ...crust(1.08, 0.7, 8), ...placed(tower(1.5, 0.6, 6, 0.5), { at: [0, 0.05, -0.22] }), ...placed(twice(banner(1.15, 0.8)), { at: [0, 1.65, -0.24] }), ...placed(portal(0.62, 0.8), { at: [0, 0.08, 0.52] }), ...placed(block([0, 0, 0], [0.7, 0.72, 0.4], 'Basalt'), { at: [0, 0.08, 0.3] }),
    ...both((s) => [...placed(tower(0.8, 0.27, 6, 0.7), { at: [s * 0.78, 0.05, 0.32] }), ...horn([[s * 0.55, 1.2, 0.1], [s * 1.12, 1.35, 0.15], [s * 1.05, 2.15, 0.3]], 0.17, 0, 'Ash', 7, 6)]),
  ],
  altar: [
    ...crust(1.02, 1.7, 7), ...steps(6, 0.82, 0.3, 2, 'Basalt', 0.08), ...lathe(6, [[0.42, 0.36], [0.3, 0.5], [0.34, 0.72], [0.5, 0.8]], 'Iron'), ...disc(6, 0.5, 0.805, 'Cloth'), ...circle(6, () => [face('Cloth', [-0.24, 0.81, 0.44], [0.24, 0.81, 0.44], [0.2, 0.45, 0.6], [0, 0.32, 0.66], [-0.2, 0.45, 0.6])], Math.PI / 6),
    ...circle(4, () => [...horn([[0, 0.08, 0.86], [0, 1.25, 1.08], [0, 2.1, 0.3]], 0.13, 0.03, 'Iron', 7, 5), ...chain([0, 1.95, 0.42], [0, 1.5, 0.1], 0.02, 0.05, 5), ...fire([0, 0.1, 0.62], 0.16, 3)], Math.PI / 4),
    // It hears both sides.
    ...twice([...placed(mask('still', 'Ash'), { at: [0, 1.4, 0.08], size: 0.52, tip: -0.4 }), ...placed(plate(starOf(8, 0.16, 0.08), 0.03, 'Ember', 0.02), { at: [0, 1.76, 0.42], tip: -0.6 })]),
  ],
  /** Three plates around it, one for each of the shapes that come out. */
  pool: [
    ...crust(1.08, 2.2, 8), ...circle(9, (i) => lump([0, 0.12, 0.84], [0.26, 0.2 + (i % 3) * 0.07, 0.2], 'Basalt', 6, i + 1)), ...belt(ring(12, 0.74, 0.3), ring(12, 0.66, 0.2), 'Iron', true), ...lava(12, 0.7, 0.22), ...[[0.3, 0.25, 0.2, 1], [-0.32, 0.2, 0.24, 2], [0.05, -0.42, 0.22, 3], [-0.05, 0.5, 0.13, 4], [0.45, -0.12, 0.12, 5]].flatMap(([x, z, r, seed]) => lump([x, 0.22, z], [r, 0.045, r * 0.8], 'Crust', 6, seed)),
    ...circle(3, (i) => [...(i === 0 ? placed(board([[-0.36, 0], [0.36, 0], [0.42, 0.5], [0, 0.98], [-0.42, 0.5]], 0.07, 'Cloth'), { at: [0, 0.2, 0.86], tip: 0.3 }) : field([-0.32, 0.5, 0.66], [0.32, 0.5, 0.66], [0.42, 0.16, 1.14], [-0.42, 0.16, 1.14], 0.12)), ...both((s) => horn([[s * 0.4, 0.1, 0.92], [s * 0.54, 0.72, 1.08], [s * 0.2, 1.35, 1.02]], 0.09, 0, 'Iron', 6, 5))], Math.PI),
    // A horned back, a long blade and a frill, still half in the fire.
    ...lump([-0.32, 0.25, 0.18], [0.24, 0.26, 0.24], 'Iron', 7, 3), ...both((s) => horn([[-0.32 + s * 0.15, 0.42, 0.18], [-0.32 + s * 0.32, 0.55, 0.2], [-0.32 + s * 0.28, 0.8, 0.24]], 0.07, 0, 'Ash', 4, 5)), ...horn([[0.32, 0.2, 0.22], [0.42, 0.75, 0.3], [0.15, 1.05, 0.38]], 0.12, 0, 'Ash', 5, 4),
  ],
  nest: [
    ...crust(1.04, 3.4, 6), ...circle(7, (i) => shard(0, 0.5, 0.75 + (i % 3) * 0.2, 0.34, 0.16, i % 2 ? 'Basalt' : 'Iron')), ...lathe(8, [[0.6, 0], [0.55, 0.6]], 'Basalt'), ...circle(11, (i) => bar([-0.3, 0.72 + (i % 3) * 0.07, 0.56], [0.34, 0.8 - (i % 2) * 0.08, 0.6], 0.07, i % 2 ? 'Iron' : 'Basalt', 4)), ...lava(9, 0.56, 0.72),
    ...([[-0.2, 0.12, 0.2], [0.22, 0.05, 0.22], [0, -0.26, 0.19]] as P[]).flatMap(([x, z, r], i) => [...placed(lathe(7, [[0, -0.8], [0.75, -0.45], [1, 0.1], [0.7, 0.8], [0, 1.3]], i === 1 ? 'Crust' : 'Iron'), { at: [x, 0.88, z], size: r }), ...placed(lathe(7, [[1.03, 0.1], [0.95, 0.35]], 'Ember'), { at: [x, 0.88, z], size: r })]),
...both((s) => placed(batwing(s, 1.12, 0.1), { at: [s * 0.06, 0.95, -0.42], tip: 1.45 })), ...shard(Math.PI, 0.62, 1.5, 0.24, -0.02, 'Iron'),
  ],
  furnacegate: [
    ...crust(1.12, 0.4, 7), ...both((s) => [...placed(block([0, 0, 0], [0.5, 1.35, 0.95], 'Basalt'), { at: [s * 0.68, 0.06, 0] }), ...[1.38, 0.06].flatMap((y) => placed(block([0, 0, 0], [0.6, 0.13, 1.05], 'Iron'), { at: [s * 0.68, y, 0] })), ...[0.38, 0, -0.38].flatMap((z) => spike([s * 0.85, 1.45, z], [s * 1.0, 1.85, z], 0.1)), ...horn([[s * 0.55, 1.45, 0], [s * 0.8, 2.05, 0], [s * 0.24, 2.5, 0]], 0.19, 0, 'Ash', 6, 6)]),
    ...placed(block([0, 0, 0], [0.9, 1.25, 0.3], 'Dark'), { at: [0, 0.06, 0] }), ...bar([-0.5, 1.78, 0], [0.5, 1.78, 0], 0.07),
    ...twice([
      ...placed(grate(0.86, 1.2, 5), { at: [0, 0.08, 0.17] }), ...bar([-0.5, 1.4, 0.52], [0.5, 1.4, 0.52], 0.07), ...both((s) => [...field([s * 0.42, 1.46, 0.5], [0, 1.46, 0.5], [0, 1.82, 0], [s * 0.42, 1.82, 0], 0.07), face('Cloth', [s * 0.86, 1.22, 0.5], [s * 0.5, 1.22, 0.5], [s * 0.5, 0.4, 0.68], [s * 0.68, 0.24, 0.72], [s * 0.86, 0.4, 0.68])]),
      ...vein([[0, 0.25], [0.12, 0.55], [-0.06, 0.8], [0.04, 1.05]], 0.24, 0.125),
    ]),
  ],
  /** The slit of a cat's eye in a frame of thorns, upright and with fire around it. The round one that weeps belongs to the Blight. */
  eye: [
    ...crust(0.95, 2, 6), ...lathe(6, [[0.52, 0.06], [0.34, 0.3], [0.22, 0.85], [0.36, 1.05]], 'Basalt'), ...circle(4, () => [face('Cloth', [-0.17, 0.98, 0.38], [0.17, 0.98, 0.38], [0.25, 0.42, 0.6], [-0.25, 0.42, 0.6]), face('Cloth', [-0.25, 0.42, 0.6], [0.25, 0.42, 0.6], [0, 0.2, 0.7])]),
    ...both((s) => [...horn([[s * 0.1, 0.85, 0], [s * 1.5, 1.55, 0], [s * 0.12, 2.75, 0]].map(([x, y, z]): P => [x * 0.86, y, z]) as [P, P, P], 0.17, 0.02, 'Iron', 9, 6), ...spike([s * 0.6, 1.3, 0], [s * 0.95, 1.35, 0], 0.1), ...spike([s * 0.6, 1.95, 0], [s * 0.92, 2.3, 0], 0.1), ...placed(board([[-0.24, 0.5], [0.24, 0.5], [0.2, -0.3], [0, -0.55], [-0.2, -0.3]], 0.05, 'Cloth'), { at: [s * 0.62, 0.62, 0.3], tip: -0.35 }), ...placed(board([[-0.24, 0.5], [0.24, 0.5], [0.2, -0.3], [0, -0.55], [-0.2, -0.3]], 0.05, 'Cloth'), { at: [s * 0.62, 0.62, -0.3], tip: 0.35 })]),
    ...placed([...lathe(12, [[0, -0.36], [0.5, -0.3], [0.86, -0.12], [0.98, 0], [0.86, 0.12], [0.5, 0.3], [0, 0.36]], 'Ember')], { at: [0, 1.62, 0], tip: Math.PI / 2, size: 0.62 }),
    ...twice([...placed(board([[0, -0.52], [0.2, -0.2], [0.24, 0], [0.2, 0.2], [0, 0.52], [-0.2, 0.2], [-0.24, 0], [-0.2, -0.2]], 0.1, 'Glow'), { at: [0, 1.62, 0.17] }), ...placed(board([[0, -0.5], [0.1, 0], [0, 0.5], [-0.1, 0]], 0.12, 'Dark'), { at: [0, 1.62, 0.21] })]),
    ...[-0.3, 0, 0.3].flatMap((x, i) => horn([[x, 2.1, 0], [x * 1.1 + 0.06, 2.4, 0.02], [x * 0.9, 2.75 + (i % 2) * 0.3, 0]], 0.17, 0, i % 2 ? 'Glow' : 'Ember', 4, 5)),
  ],
  rift: [
    ...crust(1.12, 1.2, 5), ...vein([[-0.95, -0.3], [-0.55, -0.05], [-0.15, -0.18], [0.2, 0.14], [0.6, 0.02], [0.98, 0.3]], 0.34, 0.13), ...vein([[0.1, 0.05], [0.0, 0.42], [0.2, 0.85]], 0.24, 0.128), ...vein([[-0.1, -0.12], [0.08, -0.5], [-0.05, -0.9]], 0.24, 0.128),
    ...([[-0.62, -0.5, 0.95, 2.6], [0.55, -0.48, 1.25, -2.7], [-0.6, 0.45, 0.7, 0.8], [0.68, 0.62, 0.62, -0.6]] as const).flatMap(([x, z, high, turn]) => placed([...board([[-0.34, 0], [0.38, 0], [0.33, high * 0.42], [-0.12, high * 1.1], [-0.36, high * 0.36]], 0.16, 'Basalt'), ...placed(board([[-0.25, 0.04], [0.29, 0.04], [0.24, high * 0.38], [-0.1, high * 0.92], [-0.27, high * 0.34]], 0.24, 'Cloth'), { at: [0, 0, 0] }), ...spike([-0.12, high, 0], [-0.2, high * 1.35, -0.05], 0.07)], { at: [x, 0.05, z], tip: z < 0 ? -0.12 : 0.12, turn: turn * 0.12 })),
    ...fire([-0.12, 0.08, -0.15], 0.62, 5), ...fire([0.42, 0.08, 0.08], 0.38), ...fire([-0.62, 0.08, -0.08], 0.32), ...fire([0.08, 0.08, 0.5], 0.28, 3),
  ],
  wheel: [
    ...crust(1.04, 3, 6), ...placed(block([0, 0, 0], [1.75, 0.2, 0.8], 'Basalt'), { at: [0, 0.08, 0] }), ...placed(wheel(0.92), { at: [0, 1.36, 0] }), ...bar([-0.95, 0.3, 0.2], [0.95, 0.3, 0.2], 0.07), ...bar([-0.95, 0.3, -0.2], [0.95, 0.3, -0.2], 0.07),
    ...twice([...horn([[0, 0.2, 0.42], [0, 0.8, 0.34], [0, 1.36, 0.2]], 0.1, 0.05, 'Iron', 5, 5), ...both((s) => fire([s * 0.78, 0.26, 0.42], 0.24, 3)), ...ball([0, 1.36, 0.2], 0.16, 'Ember')]),
    ...spike([0, 2.95, 0], [0, 2.42, 0], 0.13, 'Glow'), ...ball([0, 2.98, 0], 0.14, 'Iron', 6), ...both((s) => horn([[s * 0.9, 0.25, 0], [s * 1.22, 1.9, 0], [0, 3.0, 0]], 0.1, 0.05, 'Iron', 9, 5)),
  ],
  basin: [
    ...crust(1.02, 5, 6), ...circle(4, () => horn([[0, 0.05, 0.9], [0, 0.5, 1.0], [0, 0.75, 0.62]], 0.15, 0.09, 'Iron', 6, 5)), ...lathe(12, [[0.2, 0.1], [0.24, 0.42], [0.6, 0.6], [0.86, 0.88]], 'Iron'), ...belt(ring(12, 0.86, 0.88), ring(12, 0.9, 1.0), 'Iron', true), ...belt(ring(12, 0.92, 0.99), ring(12, 0.64, 1.03), 'Cloth', true), ...belt(ring(12, 0.64, 1.03), ring(12, 0.58, 0.86), 'Iron', true), ...disc(12, 0.6, 0.93, 'Wine'), ...disc(9, 0.3, 0.94, 'Dark'),
    ...circle(4, () => [...horn([[0, 0.98, 0.86], [0, 1.6, 1.0], [0, 1.95, 0.42]], 0.11, 0.02, 'Iron', 7, 5), ...chain([0, 1.9, 0.48], [0, 1.45, 0.42], 0, 0.045, 4), ...gem([0, 1.45, 0.42], [0, 1.1, 0.42], 0.09, 'Wine', 5, 0.7)], Math.PI / 4), ...circle(6, () => ball([0, 0.93, 0.92], 0.06, 'Ember', 5), 0.26),
  ],
  gallows: [
    ...crust(1.12, 1, 8), ...steps(8, 0.98, 0.26, 2, 'Basalt', 0.06), ...both((s) => [...tube([[s * 0.88, 0.1, 0], [s * 0.82, 1.4, 0], [s * 0.86, 2.5, 0]], [0.15, 0.11, 0.13], 6, 'Iron'), ...horn([[s * 0.86, 2.4, 0], [s * 1.12, 2.75, 0], [s * 0.85, 3.15, 0]], 0.13, 0, 'Ash', 5, 5), ...bar([s * 0.83, 1.75, 0], [s * 0.4, 2.42, 0], 0.07), ...fire([s * 0.8, 0.12, 0.62], 0.26, 4)]),
    ...bar([-1.0, 2.46, 0], [1.0, 2.46, 0], 0.13, 'Iron', 6), ...both((s) => [-1, 1].map((z) => face('Cloth', [0, 2.8, 0.5 * z], [s * 0.82, 2.55, 0.5 * z], [s * 0.82, 2.72, 0], [0, 2.95, 0]))),
    ...placed(bell(0.62), { at: [0, 0.95, 0.0] }), ...chain([0, 2.42, 0], [0, 1.9, 0], 0, 0.07, 4), ...twice(both((s) => [face('Cloth', [s * 1.0, 2.36, 0.12], [s * 0.72, 2.36, 0.12], [s * 0.72, 1.3, 0.3], [s * 0.86, 1.1, 0.34], [s * 1.0, 1.3, 0.3])])),
  ],
};
