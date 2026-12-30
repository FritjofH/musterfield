import { belt, bent, block, circle, type Face, gem, horn, lathe, lid, lump, type P, placed, plate, plus, ring, starOf, thinning, tube } from '../shapes';

const TURN = Math.PI * 2, HALF = Math.PI / 2;
const at = (x: number, y: number, z: number, faces: Face[], turn = 0, size = 1): Face[] => placed(faces, { at: [x, y, z], turn, size });
const four = (x: number, z: number): [number, number][] => [[-x, z], [x, z], [-x, -z], [x, -z]];
/** A flat ring that lies on the ground, and a round bar bent to a circle that stands and faces +z. */
const inlay = (far: number, near: number, y: number, material: string, count = 12): Face[] => belt(ring(count, far, y), ring(count, near, y), material, true);
/** With corners away from the rim, for the shade of a corner spreads over all that it touches. */
const disc = (radius: number, y: number, material: string, count = 12): Face[] => [...inlay(radius, radius * 0.86, y, material, count), ...inlay(radius * 0.86, radius * 0.45, y, material, count), ...lid(ring(count, radius * 0.45, y), [0, y, 0], material, true)];
const hoop = (radius: number, thick: number, material: string, count = 16, sides = 5): Face[] => tube(Array.from({ length: count + 1 }, (_, i): P => [Math.sin((i / count) * TURN) * radius, Math.cos((i / count) * TURN) * radius, 0]), Array(count + 1).fill(thick), sides, material);
/** Cloth or hair around the back, open to the front: height, radius, half the opening, and how far back. From below. */
function shell(rows: [number, number, number, number?][], material: string | ((row: number) => string), solid = true, count = 12): Face[] {
  const point = ([y, r, open, back = 0]: [number, number, number, number?], k: number): P => { const a = open + ((TURN - 2 * open) * k) / count; return [Math.sin(a) * r, y, Math.cos(a) * r - back]; };
  return rows.slice(1).flatMap((high, i) => Array.from({ length: count }, (_, k): Face => ({ corners: [point(rows[i], k), point(rows[i], k + 1), point(high, k + 1), point(high, k)], material: typeof material === 'string' ? material : material(i), solid })));
}
/** A leaf or petal that stands in front of +z: distance, height and half its width, from below. */
function leaf(rows: [number, number, number][], material: string | ((row: number) => string), solid = true): Face[] {
  const point = ([r, y, w]: [number, number, number], s: number): P => [s * w, y, r - Math.abs(s) * w * 0.35];
  return rows.slice(1).flatMap((high, i) => [-1, 0].map((s): Face => ({ corners: [point(rows[i], s), point(rows[i], s + 1), point(high, s + 1), point(high, s)], material: typeof material === 'string' ? material : material(i), solid })));
}

// Buildings, in cells.

/** A dome of glass like a flower that is about to open. */
const bud = (size: number): Face[] => at(0, 0, 0, [
  ...lathe(8, [[0.3, 0], [0.42, 0.22], [0.42, 0.52], [0.24, 0.86], [0, 1]], 'Glass'),
  ...circle(6, (i) => leaf([[0.3, 0, 0.17], [0.51, 0.24, 0.29], [0.52, 0.54, 0.29], [0.35, 0.9, 0.17], [0.3, 1.18, 0.01]], i % 2 ? 'Glass' : 'Cloth')),
  ...circle(6, () => leaf([[0.36, -0.03, 0.16], [0.57, 0.14, 0.17], [0.66, 0.36, 0.01]], 'Gold', false), Math.PI / 6), ...lathe(10, [[0.3, -0.1], [0.42, -0.04], [0.36, 0.06]], 'Gold'), ...gem([0, 0.9, 0], [0, 1.36, 0], 0.1, 'Glow', 5, 0.5),
], 0, size);
const pane = (high: number, wide = 0.1): Face[] => [...plate([[-wide / 2, 0], [wide / 2, 0], [wide / 2, high * 0.7], [0, high], [-wide / 2, high * 0.7]], 0.03, 'Shade')];
/** A tower like the stem of a flower, wider again at the top, to carry a bud. */
const stem = (high: number, r: number, windows = 1): Face[] => [
  ...lathe(8, [[r * 1.45, 0], [r * 1.12, high * 0.12], [r * 0.86, high * 0.5], [r * 0.86, high * 0.76], [r * 1.36, high * 0.94], [r * 1.42, high]], 'Ivory'), ...disc(r * 1.42, high, 'Ivory', 8),
  ...lathe(8, [[r * 1.0, high * 0.48], [r * 1.0, high * 0.52]], 'Gold'), ...lathe(8, [[r * 1.44, high * 0.95], [r * 1.5, high * 0.985], [r * 1.36, high * 1.005]], 'Gold'),
  ...Array.from({ length: windows }, (_, k) => circle(4, () => at(0, high * (0.2 + k * 0.36), r * 0.93, pane(high * 0.2, r * 0.42)), Math.PI / 8)).flat(),
];
const tower = (x: number, z: number, high: number, r: number, flower = r * 2.5, windows = 1): Face[] => at(x, 0, z, [...stem(high, r, windows), ...at(0, high + flower * 0.08, 0, bud(flower))]);
const arch = (wide: number, high: number, thick: number, material = 'Ivory'): Face[] => tube([[-0.5, 0], [-0.5, 0.56], [-0.42, 0.78], [-0.22, 0.93], [0, 1], [0.22, 0.93], [0.42, 0.78], [0.5, 0.56], [0.5, 0]].map(([x, y]): P => [x * wide, y * high, 0]), Array(9).fill(thick), 6, material);
const column = (x: number, z: number, high: number, r = 0.07, y = 0.1, material = 'Ivory'): Face[] => at(x, y, z, [...lathe(8, [[r * 1.6, 0], [r, 0.08], [r * 0.85, high - 0.12], [r * 1.7, high]], material), ...disc(r * 1.7, high, 'Gold', 8)]);
/** Pale paving, a little raised, with an inlay of gold. */
const paving = (r: number, count = 12, y = 0.1): Face[] => [...lathe(count, [[r, 0], [r, y * 0.6], [r * 0.96, y]], 'Pave'), ...disc(r * 0.96, y, 'Pave', count), ...inlay(r * 0.9, r * 0.85, y + 0.006, 'Gold', count)];
/** A clipped tree of two balls in a pot. */
const clipped = (x: number, z: number, size = 1, y = 0.1): Face[] => at(x, y, z, [...lathe(6, [[0.07, 0], [0.11, 0.13], [0.09, 0.13]], 'Ivory'), ...tube([[0, 0.1, 0], [0, 0.4, 0]], [0.025, 0.025], 4, 'Gold'), ...lump([0, 0.29, 0], [0.15, 0.13, 0.15], 'Sage', 7), ...lump([0, 0.52, 0], [0.1, 0.1, 0.1], 'Sage', 6, 3)], 0, size);
const sword = (high: number): Face[] => [...plate([[0, -0.5], [0.05, -0.36], [0.06, 0.24], [-0.06, 0.24], [-0.05, -0.36]], 0.025, 'Silver', 0.025), ...horn([[-0.2, 0.36, 0], [0, 0.25, 0], [0.2, 0.36, 0]], 0.03, 0.015, 'Gold', 4, 5), ...tube([[0, 0.25, 0], [0, 0.46, 0]], [0.026, 0.026], 5, 'Cloth'), ...lump([0, 0.48, 0], [0.04, 0.04, 0.04], 'Gold', 5)].map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x * high, (y + 0.5) * high, z * high]) }));
const star = (far: number, material = 'Glow', points = 5): Face[] => plate(starOf(points, far, far * 0.42), far * 0.18, material, far * 0.2);
/** A bow that stands upright and faces +x. */
const greatbow = (high: number, thick = 0.05): Face[] => [
  ...tube([[-0.24, 0], [-0.1, 0.06], [0.05, 0.22], [0.1, 0.4], [0.03, 0.5], [0.1, 0.6], [0.05, 0.78], [-0.1, 0.94], [-0.24, 1]].map(([x, y]): P => [x * high, y * high, 0]), [0.35, 0.7, 1, 1.05, 1.1, 1.05, 1, 0.7, 0.35].map((v) => v * thick), 5, 'Gold'), ...tube([[-0.21 * high, 0.02 * high, 0], [-0.21 * high, 0.98 * high, 0]], [0.012, 0.012], 3, 'Silver'), ...at(0.03 * high, 0.5 * high, 0, lump([0, 0, 0], [thick * 1.5, thick * 2.4, thick * 1.5], 'Cloth', 6)),
];
const arrow = (long: number, thick: number): Face[] => [...tube([[0, 0, 0], [0, long * 0.86, 0]], [thick, thick], 5, 'Ivory'), ...gem([0, long * 0.8, 0], [0, long, 0], thick * 2.6, 'Gold', 4, 0.35), ...[0, HALF].flatMap((turn) => placed(plate([[-thick * 3.4, 0], [thick * 3.4, 0], [thick * 3.4, long * 0.16], [0, long * 0.24], [-thick * 3.4, long * 0.16]], thick * 0.6, 'Cloth'), { at: [0, 0.01, 0], turn }))];

const target = (r: number): Face[] => [[1, 'Ivory', 0], [0.76, 'Cloth', 0.02], [0.5, 'Ivory', 0.04], [0.26, 'Gold', 0.06]].flatMap(([k, material, z]) => placed([...lathe(14, [[r * (k as number), 0], [r * (k as number), 0.05]], material as string), ...disc(r * (k as number), 0.05, material as string, 14)], { at: [0, 0, z as number], tip: HALF }));

/** A telescope of ivory and gold that looks up to +x. */
const telescope = (long: number, thick: number): Face[] => placed([...lathe(10, [[thick * 0.6, 0], [thick * 0.6, long * 0.3], [thick * 0.8, long * 0.32], [thick * 0.8, long * 0.66], [thick, long * 0.68], [thick * 1.1, long]], 'Ivory'), ...disc(thick * 1.0, long * 0.985, 'Glass', 10), ...[0.3, 0.66, 0.97].flatMap((k, i) => lathe(10, [[thick * (0.72 + i * 0.2), long * k - 0.03], [thick * (0.72 + i * 0.2), long * k + 0.03]], 'Gold'))], { roll: -0.75 });

const swan = (size: number): Face[] => at(0, 0, 0, [
  ...hull([[0.62, 0.4, 0.1, 0.1], [0.5, 0.36, 0.26, 0.26], [0.2, 0.3, 0.36, 0.3], [-0.2, 0.3, 0.32, 0.26], [-0.55, 0.42, 0.16, 0.12], [-0.8, 0.56, 0.02, 0.02]], 'Feather'),
  ...tube(SWAN_NECK.map(([y, z]): P => [0, y * 0.21 + 0.24, z * 0.21 - 0.36]), [0.2, 0.15, 0.12, 0.1, 0.09, 0.1], 7, 'Feather'), ...beaked(0.13, [0, 1.62, 0.7]),
  ...[-1, 1].flatMap((s) => Array.from({ length: 5 }, (_, i) => placed(leaf([[0, 0, 0.09], [0.03, 0.3, 0.13], [-0.02, 0.62 - i * 0.06, 0.01]], (row) => (row ? 'Cloth' : 'Feather'), false), { at: [s * (0.3 + i * 0.012), 0.36, 0.3 - i * 0.13], tip: -0.35 - i * 0.24, turn: s * 0.5 })).flat()),
], 0, size);

// The swan that flies, in the size of the model that it hides.

/** A body along z from cuts through it: place, height, half its width and half its height. From the front. */
function hull(rows: [number, number, number, number][], material: string, count = 10): Face[] {
  const rings = rows.map(([z, y, w, h]) => Array.from({ length: count }, (_, i): P => [Math.sin((i / count) * TURN) * w, y + Math.cos((i / count) * TURN) * h, z]));
  return rings.slice(1).flatMap((next, i) => belt(rings[i], next, material, true));
}
const SWAN_NECK: [number, number][] = [[0.6, 3.5], [1.8, 5.0], [3.4, 5.2], [5.0, 4.4], [6.3, 4.3], [6.8, 5.2]];
const beaked = (r: number, [x, y, z]: P): Face[] => [...lump([x, y, z], [r, r, r * 1.25], 'Feather', 8), ...horn([[x, y - r * 0.1, z + r * 0.9], [x, y - r * 0.25, z + r * 1.9], [x, y - r * 0.6, z + r * 2.9]], r * 0.55, r * 0.12, 'Beak', 3, 6), ...lump([x, y + r * 0.25, z + r * 1.05], [r * 0.5, r * 0.4, r * 0.45], 'Dark', 6)];

/** A wing to the left, from the shoulder: a strong arm, short feathers over long ones, and tips in the colour of the team. */
function wing(side: 1 | -1): Face[] {
  const arm = (t: number): P => [side * (0.2 + t * 4.4), 0.25 + Math.sin(t * 2.4) * 0.7, 0.9 * Math.sin(t * 3) - t * 0.7];
  const feather = (t: number, long: number, wide: number, lift: number, tip: 'Cloth' | 'Feather'): Face[] => {
    const from = plus(arm(t), [0, lift, 0]), out = 0.12 + t * t * 1.15, way: P = [side * Math.sin(out), 0.05, -Math.cos(out)], across: P = [side * Math.cos(out) * wide, 0, Math.sin(out) * wide], cut = (k: number, w: number, s: number): P => plus(plus(from, way, long * k), across, s * w);
    return [[0, 0.75, 0.58, 1, 'Feather'], [0.58, 1, 0.86, 0.85, tip], [0.86, 0.85, 1, 0.1, tip]].map(([a, u, b, v, material]) => ({ corners: [cut(a as number, u as number, -1), cut(a as number, u as number, 1), cut(b as number, v as number, 1), cut(b as number, v as number, -1)], material: material as string }));
  };
  return [...Array.from({ length: 10 }, (_, i) => feather(0.04 + i * 0.106, 3.3 + i * 0.14, 0.4, -0.02 * i, 'Cloth')).flat(), ...Array.from({ length: 7 }, (_, i) => feather(0.05 + i * 0.14, 1.7, 0.45, 0.14, 'Feather')).flat(), ...tube(Array.from({ length: 6 }, (_, i) => arm(i / 5)), [0.45, 0.36, 0.3, 0.24, 0.18, 0.06], 6, 'Feather')];
}

// What people wear, in the size of their model, from the bone that carries it.

const cloak = (length: number, wide: number, drag: number, away = 0): Face[] => {
  const rows: P[] = [[0.42, -0.06, 0.26], [0.32, -0.34, 0.42], [-0.2, -0.46 - away * 0.6, 0.5], [-0.8, -0.62 - away, 0.62], [-length, -0.62 - drag * 0.7, 0.78], [-length - 0.04, -0.72 - drag * 0.7, 0.81]], cells = 6;
  const point = (r: number, c: number): P => { const [y, z, w] = rows[r], s = (c / cells) * 2 - 1; return [s * w * wide, y - 0.05 * Math.abs(s), z + s * s * (r > 0 ? 0.26 : 0.1) + (c % 2 ? 0.05 : 0)]; };
  return rows.slice(1).flatMap((_, r) => Array.from({ length: cells }, (_, c): Face => ({ corners: [point(r, c), point(r, c + 1), point(r + 1, c + 1), point(r + 1, c)], material: r === rows.length - 2 ? 'Gold' : 'Cloth' })));
};
const robe = (material: string, wide = 1, hem = 'Gold'): Face[] => {
  const rows = [[0.31, 0.42], [0.35, 0.12], [0.48, -0.3], [0.56 * wide, -0.82], [0.58 * wide, -0.9]].map(([r, y], i) => ring(12, r, y, i > 1 ? 1.22 : 1.12));
  return rows.slice(1).flatMap((low, i) => belt(low, rows[i], i === 3 ? hem : i === 0 ? 'Gold' : material, true));
};
const EARS = [-1, 1].flatMap((s) => horn([[s * 0.34, 0.36, 0.05], [s * 0.56, 0.5, -0.04], [s * 0.82, 0.72, -0.2]], 0.1, 0.008, 'Skin', 3, 4));
/** Long smooth hair behind pointed ears. */
const hair = (length: number, wide = 1): Face[] => [...EARS, ...shell([[0.02, 0.38 * wide, 1.5, 0.06], [0.3, 0.45, 1.15, 0.03], [0.55, 0.44, 0.7, 0.02], [0.74, 0.35, 0.12, 0.02], [0.86, 0.19, 0, 0.03], [0.9, 0.01, 0, 0.05]], 'Hair', true, 9), ...tube(bent([[0, 0.3, -0.3], [0, -0.15 * length, -0.56], [0, -length, -0.66]], 5), [0.3, 0.3, 0.25, 0.21, 0.14, 0.02], 7, 'Hair'), ...at(0, -length * 0.42, -0.6, lathe(7, [[0.24, -0.05], [0.24, 0.05]], 'Gold'))];
const circlet = (high = 0.2, material = 'Gold'): Face[] => [...belt(ring(12, 0.465, 0.5), ring(12, 0.45, 0.58), material), ...placed(leaf([[0.46, 0, 0.1], [0.5, high * 0.5, 0.1], [0.52, high, 0.005]], material, false), { at: [0, 0.52, 0] }), ...gem([0, 0.5, 0.48], [0, 0.68, 0.5], 0.06, 'Cloth', 4)];
const FEATHER = (long: number, wide: number, up: number): Face[] => leaf([[0.34, 0, wide * 0.6], [0.34 + long * 0.45, up * 0.6, wide], [0.34 + long * 0.8, up, wide * 0.85], [0.34 + long, up * 1.05, 0.01]], (row) => (row === 0 ? 'Feather' : row === 1 ? 'Feather' : 'Cloth'), false);
/** Bows lie in the right hand, which points them forwards when it shoots: the limbs along x, the string behind. */
const bow = (long: number, thick: number, wings: boolean): Face[] => [
  ...tube([[-1, -0.3], [-0.86, -0.12], [-0.5, 0.1], [-0.14, 0], [0.14, 0], [0.5, 0.1], [0.86, -0.12], [1, -0.3]].map(([x, y]): P => [x * long, y * long, 0]), [0.3, 0.7, 1, 1.1, 1.1, 1, 0.7, 0.3].map((v) => v * thick), 5, wings ? 'Gold' : 'Silver'), ...tube([[-0.98 * long, -0.29 * long, 0], [0.98 * long, -0.29 * long, 0]], [0.012, 0.012], 3, 'Ivory'),
  ...(wings ? [-1, 1].flatMap((s) => [0.3, 0.52, 0.72].flatMap((x, i) => horn([[s * x * long, 0.07 * long, 0], [s * (x + 0.12) * long, 0.17 * long, 0], [s * (x + 0.3) * long, (0.2 - i * 0.05) * long, 0]], thick * 0.9, 0.005, 'Cloth', 3, 4))) : []),
];
/** Blades point along -x in the right hand and along +x in the left one. */
const saber = (long: number, side: 1 | -1, curve = 0): Face[] => {
  const line = Array.from({ length: 6 }, (_, i): [number, number] => { const t = i / 5; return [side * (0.12 + t * long), -curve * t * t]; }), wide = [0.055, 0.07, 0.075, 0.075, 0.06, 0];
  return [...[1, -1].flatMap((s) => line.slice(1).map(([x, y], i): Face => ({ corners: [[line[i][0], line[i][1] - wide[i], 0], [x, y - wide[i + 1], 0], [x, y + wide[i + 1], 0.022 * s], [line[i][0], line[i][1] + wide[i], 0.022 * s]], material: 'Silver' }))), ...tube([[side * 0.1, -0.2, 0], [side * 0.1, 0.2, 0]], [0.04, 0.04], 5, 'Gold'), ...tube([[side * -0.2, 0, 0], [side * 0.1, 0, 0]], [0.04, 0.04], 5, 'Cloth')];
};
const staff = (material: string, long = 1.25): Face[] => tube([[1, 0, 0], [-long, 0, 0]], [0.045, 0.055], 6, material);

const ORBIT = 1.2;
const flat = (faces: Face[], y: number): Face[] => placed(faces, { at: [0, y, 0], tip: HALF });

export const PARTS: Record<string, Face[]> = {
  tresses: [...hair(0.95), ...circlet()],
  silvertresses: [...hair(0.55, 1.05), ...circlet(0.34)],
  longcloak: cloak(1.28, 1, 0.6),
  robe: robe('Ivory'),
  sagerobe: robe('Sage', 0.95),
  bell: [...robe('Ivory', 1.3), ...[[0.52, -0.3], [0.65, -0.62]].flatMap(([r, y]) => belt(ring(12, r, y - 0.05, 1.24), ring(12, r - 0.02, y + 0.03, 1.24), 'Gold', true))],
  silverbow: bow(1.15, 0.065, false),
  heartbow: bow(1.35, 0.065, true),
  /** A hood like a leaf, with its point far behind the head. */
  hood: [...EARS, ...shell([[-0.12, 0.5, 0.9, 0], [0.2, 0.5, 0.85], [0.5, 0.5, 0.7], [0.76, 0.4, 0.5, 0.06], [0.94, 0.2, 0.2, 0.18]], 'Cloth', false), ...lid(shell([[0.94, 0.2, 0, 0.18], [0.95, 0.2, 0, 0.18]], 'Cloth').map((f) => f.corners[0]), [0, 1.06, -0.3], 'Cloth', true), ...horn([[0, 0.72, -0.25], [0, 0.88, -0.7], [0, 0.74, -1.2]], 0.34, 0.01, 'Cloth', 5, 6), ...tube(bent([[-0.4, 0, 0.34], [0, 0.86, 0.42], [0.4, 0, 0.34]], 8), Array(9).fill(0.045), 4, 'Gold')],
  /** Layers of leaves over the shoulders and the back. */
  leafcape: [[0.62, -0.95, 7], [0.5, -0.45, 6], [0.4, 0, 5]].flatMap(([r, low, count], row) => Array.from({ length: count }, (_, i) => placed(leaf([[r * 0.62, 0.36 - row * 0.02, 0.13], [r, low + 0.45, 0.24], [r + 0.22, low, 0.01]], row ? 'Cloth' : 'Leafy', false), { turn: Math.PI + ((i - (count - 1) / 2) / count) * 3.9 })).flat()),
  quiver: [...placed(lathe(8, [[0.13, -0.6], [0.17, 0.25], [0.2, 0.3]], 'Gold'), { at: [0, 0.1, -0.55] }), ...[-2, -1, 0, 1, 2].flatMap((i) => placed([...tube([[0, 0, 0], [0, 0.95, 0]], [0.022, 0.022], 4, 'Ivory'), ...plate([[-0.15, 0.62], [0, 0.54], [0.15, 0.62], [0.15, 1.12], [0, 1.02], [-0.15, 1.12]], 0.03, 'Feather')], { at: [i * 0.07, 0.2, -0.62], roll: -i * 0.42, tip: -0.75 }))],

  /** A narrow helmet with a fin, and hair that flies behind it. */
  finhelm: [...EARS, ...shell([[0.02, 0.47, 1.2], [0.4, 0.48, 0.95], [0.66, 0.42, 0.3], [0.84, 0.24, 0, 0.04], [0.9, 0.02, 0, 0.08]], 'Ivory'), ...tube(bent([[-0.42, 0.1, 0.2], [0, 0.72, 0.44], [0.42, 0.1, 0.2]], 8), Array(9).fill(0.04), 4, 'Gold'),
    ...placed(plate([[-0.42, 0.52], [0.3, 0.8], [0.62, 1.12], [1.3, 1.34], [0.95, 0.9], [0.5, 0.5], [0.1, 0.2]].reverse().map(([x, y]) => [x - 0.35, y - 0.75]), 0.09, 'Cloth', 0.04), { at: [0, 0.75, -0.35], turn: HALF }), ...horn([[0, 0.2, -0.4], [0, 0.1, -0.9], [0, -0.5, -1.15]], 0.16, 0.02, 'Hair', 5, 6)],
  /** Short cloth over one shoulder, and a sash with two long ends. */
  sash: [...Array.from({ length: 5 }, (_, i) => placed(leaf([[0.2, 0.46, 0.12], [0.56, 0.3, 0.26], [0.72, -0.3, 0.32], [0.86, -0.62, 0.34], [0.88, -0.68, 0.34]], (row) => (row === 3 ? 'Gold' : 'Cloth'), false), { turn: 0.75 + i * 0.55 })).flat(), ...tube(bent([[0.4, 0.4, 0.05], [0.05, 0.02, 0.42], [-0.36, -0.3, 0.1]], 5), Array(6).fill(0.07), 4, 'Gold')],
  tails: [...robe('Cloth', 0.95), ...[-1, 1].flatMap((s) => [[0.2, -0.3, 0.12], [-0.1, -0.7, 0.18], [-0.35, -1.2, 0.2], [-0.62, -1.55, 0.02]].slice(1).map(([y, z, w], i, all): Face => { const [a, b, c] = i ? all[i - 1] : [0.2, -0.3, 0.12], x = s * (0.16 + i * 0.13), n = x + s * 0.13; return { corners: [[x - c, a, b], [x + c, a, b], [n + w, y, z], [n - w, y, z]], material: i === 2 ? 'Gold' : 'Cloth' }; }))],
  saberRight: saber(1.15, -1), saberLeft: saber(1.15, 1),
  longRight: saber(1.5, -1, 0.3), longLeft: saber(1.5, 1, 0.3),
  /** A ruff of swan feathers that is highest behind the head. */
  ruff: Array.from({ length: 13 }, (_, i) => { const back = Math.abs(i - 6) / 6; return placed(FEATHER(0.95 - back * 0.42, 0.19, 0.52 - back * 0.34), { at: [0, 0.34, 0], turn: Math.PI + (i - 6) * 0.42 }); }).flat(),
  wingedhelm: [...EARS, ...shell([[0.02, 0.47, 1.2], [0.4, 0.49, 0.95], [0.66, 0.43, 0.3], [0.86, 0.24, 0, 0.04], [0.98, 0.02, 0, 0.08]], 'Gold'), ...[-1, 1].flatMap((s) => [0, 1, 2].flatMap((i) => placed(leaf([[0, 0, 0.1], [0.05, 0.4, 0.13], [-0.05, 0.85 - i * 0.18, 0.005]], i === 1 ? 'Cloth' : 'Feather', false), { at: [s * 0.44, 0.42, -0.02 - i * 0.12], turn: s * HALF, roll: s * (0.55 + i * 0.32) }))), ...gem([0, 0.55, 0.46], [0, 0.85, 0.44], 0.09, 'Cloth', 4)],

  /** A star with seven points over the shoulders. */
  starmantle: [[1.42, 'Gold', 0], [1.26, 'Cloth', 0.06]].flatMap(([far, material, up]) => lid(Array.from({ length: 14 }, (_, i): P => { const a = (i / 14) * TURN, r = i % 2 ? (far as number) * 0.6 : (far as number); return [Math.sin(a) * r, (up as number) + (i % 2 ? 0.24 : -0.08), Math.cos(a) * r]; }), [0, 0.5 + (up as number), 0], material as string)),
  starstaff: [...staff('Ivory'), ...placed(star(0.44, 'Glow'), { at: [-1.55, 0, 0], tip: HALF }), ...placed(star(0.44, 'Glow'), { at: [-1.55, 0, 0] }), ...placed(hoop(0.5, 0.035, 'Gold', 14, 4), { at: [-1.55, 0, 0], tip: HALF })],

  /** Seven stars that circle around the shoulders of their reader. */
  orbit: placed([...flat(hoop(ORBIT, 0.035, 'Gold', 28, 4), 0), ...circle(7, (i) => at(0, 0, ORBIT, [...gem([0, -0.26, 0], [0, 0.26, 0], 0.13, 'Glow', 4, 0.5), ...placed(star(i % 2 ? 0.24 : 0.3), { tip: -HALF * 0.55 })], 0), 0.2)], { at: [0, 0.3, 0], tip: 0.24, roll: 0.16 }),
  startrain: [...cloak(1.24, 1.3, 1.25, 0.3), ...[[0, -0.42, -0.66, 0.14], [-0.34, -0.86, -0.92, 0.13], [0.34, -0.86, -0.92, 0.13], [0, -1.06, -1.2, 0.15]].flatMap(([x, y, z, r]) => placed(star(r), { at: [x, y + 0.13, z - 0.1], tip: -0.95 })), ...[-1, 1].flatMap((s) => placed(leaf([[0.2, 0.32, 0.2], [0.62, 0.42, 0.26], [0.95, 0.72, 0.01]], 'Gold', false), { turn: s * 1.75 }))],
  /** A tall crown, open at the top, with a star in it. */
  starcrown: [...hair(0.7), ...belt(ring(10, 0.48, 0.52), ring(10, 0.5, 0.64), 'Gold'), ...circle(5, (i) => leaf([[0.47, 0.6, 0.27], [0.5, 1.0, 0.27], [0.4, 1.5 + (i === 0 ? 0.12 : 0), 0.01]], i === 0 ? 'Gold' : 'Cloth', false)), ...circle(5, () => leaf([[0.5, 0.62, 0.05], [0.56, 0.95, 0.05], [0.58, 1.2, 0.005]], 'Gold', false), TURN / 10), ...gem([0, 0.9, 0], [0, 1.85, 0], 0.2, 'Glow', 5, 0.6),
    ...[-0.16, 0, 0.16].flatMap((x) => horn([[x, 0.14, 0.4], [x * 1.1, -0.2, 0.52], [x * 0.4, -0.72 + Math.abs(x), 0.5]], 0.12, 0.01, 'Hair', 4, 5))],
  skystaff: [...staff('Gold', 1.35), ...lump([-1.72, 0, 0], [0.22, 0.22, 0.22], 'Cloth', 8), ...[0, 1.05, 2.1].flatMap((turn) => at(-1.72, 0, 0, hoop(0.38, 0.03, 'Gold', 14, 4), turn)), ...gem([-2.02, 0, 0], [-2.4, 0, 0], 0.1, 'Glow', 4)],

  /** Thin cloth from the crown of the head over the back. */
  veil: [...EARS, ...shell([[0.02, 0.36, 1.4], [0.5, 0.41, 0.8], [0.8, 0.2, 0.1]], 'Hair'), ...shell([[-0.92, 1.0, 1.25, 0.25], [-0.85, 0.97, 1.25, 0.24], [-0.3, 0.72, 1.3, 0.12], [0.2, 0.58, 1.3, 0.04], [0.52, 0.53, 1.0, 0.02], [0.76, 0.4, 0.3, 0.02], [0.92, 0.2, 0, 0.03], [0.97, 0.01, 0, 0.04]], (row) => (row === 0 ? 'Gold' : 'Cloth'), false), ...circlet(0.26)],
  /** It lies flat in the hand, so that one sees from above that it is a ring. */
  chakram: at(-0.72, 0, 0, [...flat(hoop(0.56, 0.055, 'Gold', 18, 5), 0), ...circle(6, () => leaf([[0.56, 0, 0.11], [0.68, 0, 0.1], [0.8, 0.0, 0.005]], 'Gold', false)), ...flat(hoop(0.42, 0.03, 'Glow', 16, 4), 0)], 0, 1.25),

  swanbody: [
    ...hull([[4.75, 0.5, 0.3, 0.3], [4.3, 0.35, 1.1, 1.0], [3, 0.25, 1.7, 1.3], [1, 0.25, 1.85, 1.35], [-0.8, 0.3, 1.6, 1.15], [-2.2, 0.3, 0.9, 0.6]], 'Feather', 12),
    ...tube(SWAN_NECK.map(([y, z]): P => [0, y, z]), [1, 0.66, 0.48, 0.42, 0.4, 0.46], 8, 'Feather'), ...beaked(0.62, [0, 6.8, 5.4]), ...tube([[0, 2.4, 5.6], [0, 2.4, 1.6]], [0.05, 0.05], 3, 'Gold'), ...at(0, 2.4, 5.1, lathe(8, [[0.66, -0.18], [0.66, 0.18]], 'Gold')),
  ],
  /** The end of the body and the tail sit on the bones that beat up and down. */
  swanrump: hull([[1.5, 0.2, 1.5, 1.05], [0.4, 0.2, 1.4, 0.98], [-0.8, 0.1, 1.0, 0.72], [-1.9, -0.05, 0.62, 0.45]], 'Feather', 12),
  swantail: [...hull([[1.0, 0.1, 0.8, 0.55], [0, 0.1, 0.62, 0.42], [-1.0, 0.15, 0.3, 0.2]], 'Feather'),
    ...[-3, -2, -1, 0, 1, 2, 3].flatMap((i) => placed(leaf([[0, 0, 0.42], [1.5, 0.12, 0.5], [2.3, 0.2, 0.3], [2.6, 0.22, 0.02]], (row) => (row ? 'Cloth' : 'Feather'), false), { at: [i * 0.14, 0.42 - Math.abs(i) * 0.05, 0.2], turn: Math.PI + i * 0.2 })),
  ],
  wingLeft: placed(wing(1), { roll: 0.42 }), wingRight: placed(wing(-1), { roll: -0.42 }),
  /** She sits on the back of the swan and covers what sticks out of it. */
  rider: [
    ...lathe(10, [[1.7, 1.0], [1.45, 1.7], [0.95, 2.5], [0.62, 3.3], [0.72, 3.7], [0.35, 4.05]], 'Cloth').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x * 0.9, y, z * 1.15 - (y < 2 ? 0.35 : 0)]) })), ...lathe(10, [[0.9, 2.45], [0.9, 2.65]], 'Gold'),
    ...[-1, 1].flatMap((s) => tube([[s * 0.66, 3.6, 0.1], [s * 0.95, 2.9, 0.6], [s * 0.4, 3.0, 1.5]], [0.28, 0.24, 0.17], 5, 'Ivory')), ...lump([0, 4.75, 0.1], [0.74, 0.86, 0.76], 'Skin', 9),
    ...placed(hair(1.4), { at: [0, 3.95, 0.1], size: 1.8 }), ...placed(circlet(0.3), { at: [0, 3.95, 0.1], size: 1.8 }), ...placed(tube([[-0.9, 0, 0], [2.9, 0, 0]], [0.07, 0.07], 5, 'Gold'), { at: [0.55, 3.0, 1.1], turn: -HALF, roll: 0.12 }), ...placed(gem([2.8, 0, 0], [3.9, 0, 0], 0.22, 'Glow', 4, 0.3), { at: [0.55, 3.0, 1.1], turn: -HALF, roll: 0.12 }),
  ],

  /** A bolt as long as a tree on a slim cradle, with a bow twice as wide as a man is tall. */
  lance: [
    ...at(0, 0.1, 0, [
      ...hull([[0.78, 0.36, 0.02, 0.03], [0.55, 0.32, 0.075, 0.06], [0.1, 0.27, 0.1, 0.07], [-0.4, 0.25, 0.1, 0.07], [-0.75, 0.3, 0.07, 0.05], [-0.92, 0.46, 0.02, 0.03]], 'Ivory', 8), ...tube(bent([[0, 0.3, -0.8], [0, 0.62, -0.98], [0, 0.72, -0.78]], 5), thinning(5, 0.05, 0.02), 5, 'Gold'),
      ...tube([[0, 0.42, -0.62], [0, 0.42, 0.98]], [0.035, 0.035], 6, 'Glow'), ...gem([0, 0.42, 0.92], [0, 0.42, 1.36], 0.09, 'Silver', 4, 0.3), ...[0, 1, 2].flatMap((i) => placed(plate([[-0.13, -0.16], [0.13, -0.16], [0.13, 0.12], [0, 0.2], [-0.13, 0.12]], 0.02, 'Cloth'), { at: [0, 0.44, -0.55], tip: HALF, roll: i * 1.05 })),
      ...[-1, 1].flatMap((s) => [...tube([[0, 0.36, 0.5], [s * 0.26, 0.38, 0.56], [s * 0.5, 0.4, 0.4], [s * 0.7, 0.43, 0.12], [s * 0.76, 0.46, -0.12]], [0.07, 0.065, 0.055, 0.04, 0.015], 6, 'Gold'), ...tube([[s * 0.75, 0.45, -0.1], [0, 0.42, -0.42]], [0.012, 0.012], 3, 'Silver'),
        ...[0, 1, 2].flatMap((i) => placed(leaf([[0, 0, 0.09], [0.2, 0.02, 0.1], [0.36 - i * 0.05, 0.0, 0.005]], 'Cloth', false), { at: [s * (0.3 + i * 0.15), 0.42, 0.5 - i * 0.13], turn: s * (1.0 + i * 0.3) }))]),
    ]),
    ...lathe(10, [[0.34, 0.03], [0.37, 0.14], [0.35, 0.32], [0.28, 0.46], [0.02, 0.5]], 'Ivory'), ...circle(5, () => leaf([[0.3, 0.04, 0.16], [0.42, 0.18, 0.2], [0.37, 0.4, 0.01]], 'Cloth', false), 0.3), ...tube([[-0.5, 0.19, 0], [0.5, 0.19, 0]], [0.03, 0.03], 5, 'Gold'),
  ],
  wheel: placed([...hoop(0.19, 0.026, 'Ivory', 14, 5), ...[0, 1, 2].flatMap((i) => placed(tube([[-0.18, 0, 0], [0.18, 0, 0]], [0.014, 0.014], 4, 'Gold'), { roll: i * 1.05 })), ...lump([0, 0, 0], [0.05, 0.05, 0.05], 'Gold', 6)], { turn: HALF }),

  castle: [
    ...paving(2.08, 16, 0.14), ...at(0, 0.14, -0.15, [...lathe(12, [[1.62, 0], [1.58, 0.16]], 'Ivory'), ...disc(1.58, 0.16, 'Pave'), ...inlay(1.5, 1.42, 0.17, 'Gold')]),
    ...at(0, 0.3, -0.3, [
      ...lathe(12, [[1.02, 0], [0.96, 0.1], [0.96, 0.82], [1.08, 0.92]], 'Ivory'), ...circle(12, () => at(0, 0.12, 0.94, pane(0.62, 0.24)), TURN / 24), ...circle(12, () => column(0, 1.02, 0.86, 0.045, 0), 0), ...lathe(12, [[1.1, 0.9], [1.14, 0.97], [1.04, 1.0]], 'Gold'),
      ...circle(12, (i) => leaf([[1.04, 0.98, 0.27], [0.86, 1.2, 0.225], [0.62, 1.34, 0.165]], i % 2 ? 'Glass' : 'Cloth'), TURN / 24),
      ...stem(3.0, 0.52, 2), ...circle(8, () => leaf([[0.44, 1.62, 0.17], [0.66, 1.78, 0.2], [0.82, 2.08, 0.01]], 'Gold', false)), ...at(0, 3.12, 0, bud(1.3)),
    ]),
    ...four(1.32, 0.98).flatMap(([x, z]) => at(x * (z < 0 ? 0.95 : 1), 0.12, z < 0 ? -1.12 : z, [...stem(z < 0 ? 2.15 : 1.3, 0.25, z < 0 ? 2 : 1), ...at(0, z < 0 ? 2.2 : 1.35, 0, bud(0.62))])),
    ...four(1, 1).flatMap(([x, z]) => tube(bent([[x * 1.22, z < 0 ? 1.7 : 1.05, z < 0 ? -1.08 : 0.9], [x * 0.85, z < 0 ? 2.05 : 1.65, z < 0 ? -0.8 : 0.4], [x * 0.42, z < 0 ? 2.6 : 2.3, z < 0 ? -0.5 : -0.05]], 6), Array(7).fill(0.055), 6, 'Ivory')),
    ...at(0, 0.3, 0.72, [...block([0, 0, -0.1], [0.92, 0.95, 0.4], 'Ivory'), ...at(0, 0, 0.13, arch(0.86, 1.28, 0.085)), ...at(0, 0, 0.12, arch(0.6, 0.94, 0.05, 'Gold')), ...at(0, 0, 0.11, plate([[-0.28, 0], [0.28, 0], [0.28, 0.6], [0.16, 0.84], [0, 0.92], [-0.16, 0.84], [-0.28, 0.6]], 0.04, 'Shade')), ...at(0, 1.38, 0.13, star(0.17))]),
    ...[0, 1, 2].flatMap((i) => block([0, 0.13, 1.13 + i * 0.13], [0.86 + i * 0.12, 0.17 - i * 0.05, 0.16], 'Ivory')),
    ...at(0, 0.14, 1.72, [...lathe(10, [[0.32, 0], [0.34, 0.12], [0.28, 0.12]], 'Ivory'), ...disc(0.29, 0.1, 'Water', 10), ...lathe(6, [[0.05, 0.1], [0.04, 0.26], [0.13, 0.32]], 'Gold'), ...disc(0.12, 0.31, 'Water', 6), ...gem([0, 0.3, 0], [0, 0.6, 0], 0.05, 'Glow', 5)]),
    ...[-1, 1].flatMap((s) => [...clipped(s * 0.72, 1.55, 1.05, 0.14), ...clipped(s * 1.78, 0.2, 1.15, 0.14)]),
  ],
  /** A tree of gold in a basin full of what it sheds. */
  treasury: [
    ...paving(0.975), ...lathe(10, [[0.66, 0.1], [0.7, 0.3], [0.6, 0.3], [0.58, 0.2]], 'Ivory'), ...lathe(10, [[0.72, 0.27], [0.74, 0.34], [0.58, 0.33]], 'Cloth'), ...lump([0, 0.2, 0], [0.56, 0.14, 0.56], 'Coin', 10, 2),
    ...tube([[0, 0.2, 0], [0.07, 0.55, 0], [-0.06, 0.95, 0], [0.03, 1.4, 0]], [0.17, 0.1, 0.085, 0.07], 7, 'Gold'), ...circle(5, (i) => horn([[0.03, 0.85 + (i % 2) * 0.14, 0], [0.3, 1.1, 0], [0.5, 1.4 + (i % 2) * 0.12, 0]], 0.055, 0.02, 'Gold', 4, 5)), ...circle(5, () => horn([[0.08, 0.42, 0], [0.26, 0.3, 0], [0.42, 0.2, 0]], 0.07, 0.02, 'Gold', 3, 4), 0.4),
    ...circle(5, (i) => lump([0, 1.46 + (i % 2) * 0.16, 0.5], [0.24, 0.14, 0.23], i % 2 ? 'Coin' : 'Gold', 8, i), HALF), ...lump([0, 1.8, 0], [0.33, 0.2, 0.32], 'Coin', 8, 4),
    ...circle(10, (i) => at(0, i % 2 ? 1.28 : 1.72, i % 2 ? 0.6 : 0.42, gem([0, -0.14, 0], [0, 0.14, 0], 0.09, 'Cloth', 6, 0.45))), ...circle(7, (i) => at(0, 0.1, 0.8, lathe(7, [[0.075, 0], [0.075, 0.04 + (i % 3) * 0.04]], 'Coin').concat(disc(0.075, 0.04 + (i % 3) * 0.04, 'Glow', 7))), 0.3),
  ],
  silverRange: [
    ...paving(0.975), ...tower(-0.42, -0.38, 1.25, 0.23, 0.58), ...at(0.38, 0.104, 0.12, placed(plate([[-0.17, -0.6], [0.17, -0.6], [0.17, 0.5], [-0.17, 0.5]], 0.01, 'Cloth'), { tip: HALF })),
    ...at(0.38, 0.1, -0.42, [...tube([[-0.22, 0, 0.12], [0, 0.55, -0.02], [0, 0.72, -0.05]], [0.03, 0.03, 0.03], 5, 'Gold'), ...tube([[0.22, 0, 0.12], [0, 0.55, -0.02]], [0.03, 0.03], 5, 'Gold'), ...placed(target(0.36), { at: [0, 0.48, 0.04], tip: -0.3 }), ...placed(arrow(0.5, 0.014), { at: [0.08, 0.72, 0.5], tip: -1.9 })]),
    ...at(-0.3, 0.1, 0.4, [...block([-0.02, 0, 0], [0.4, 0.09, 0.26], 'Ivory'), ...at(0, 0.08, 0, greatbow(1.05, 0.055))]), ...clipped(-0.78, 0.3), ...clipped(0.78, -0.1),
  ],
  silverTower: [
    ...paving(0.975), ...at(0, 0.1, -0.15, [...lathe(8, [[0.62, 0], [0.56, 0.34], [0.62, 0.42]], 'Ivory'), ...circle(8, (i) => leaf([[0.62, 0.42, 0.26], [0.46, 0.56, 0.19], [0.28, 0.66, 0.12]], i % 2 ? 'Glass' : 'Cloth'), Math.PI / 8), ...stem(2.0, 0.27, 2), ...at(0, 2.07, 0, bud(0.72)), ...circle(8, () => leaf([[0.24, 1.0, 0.09], [0.38, 1.1, 0.1], [0.46, 1.28, 0.005]], 'Gold', false)), ...at(0, 0.02, 0.58, pane(0.36, 0.2))]),
    ...[-1, 1].flatMap((s) => at(s * 0.66, 0.1, 0.4, [...lathe(8, [[0.17, 0], [0.13, 0.12]], 'Ivory'), ...disc(0.13, 0.12, 'Gold', 8), ...placed(greatbow(1.2, 0.065), { at: [0, 0.1, 0], turn: s > 0 ? 0 : Math.PI }), ...at(-s * 0.02, 0.58, 0, placed(arrow(0.62, 0.018), { at: [-s * 0.32, 0, 0], roll: -s * HALF }))])),
    ...clipped(-0.68, -0.5), ...clipped(0.68, -0.5),
  ],
  /** A round floor to fence on, between slim arches. */
  fencingCourt: [
    ...paving(0.975), ...inlay(0.74, 0.3, 0.112, 'Cloth'), ...inlay(0.3, 0.25, 0.116, 'Gold'), ...disc(0.25, 0.112, 'Ivory'),
    ...[-2, -1, 0, 1, 2].flatMap((i) => placed([...arch(0.44, 0.92, 0.045), ...at(0, 0.98, 0, gem([0, -0.06, 0], [0, 0.16, 0], 0.05, 'Gold', 5))], { at: [Math.sin(i * 0.56) * 0.8, 0.1, -Math.cos(i * 0.56) * 0.8], turn: -i * 0.56 })),
    ...at(0, 0.1, 0.02, [-1, 1].flatMap((s) => placed(sword(1.5), { at: [s * 0.42, 0.02, s * 0.03], roll: s * 0.6 }))), ...clipped(-0.76, 0.46, 0.9), ...clipped(0.76, 0.46, 0.9),
  ],
  /** The same floor, raised, under an open crown of gold. */
  mastersCourt: [
    ...paving(0.975), ...lathe(12, [[0.78, 0.1], [0.76, 0.26]], 'Ivory'), ...disc(0.76, 0.26, 'Pave'), ...inlay(0.7, 0.26, 0.272, 'Cloth'), ...disc(0.26, 0.272, 'Gold'), ...[0, 1].flatMap((i) => block([0, 0, 0.76 + i * 0.1], [0.5, 0.19 - i * 0.06, 0.12], 'Ivory')),
    ...circle(6, () => [...column(0, 0.66, 0.92, 0.05, 0.26, 'Gold'), ...tube(bent([[0, 1.2, 0.66], [0, 1.52, 0.44], [0, 1.66, 0.12]], 5), thinning(5, 0.05, 0.035), 5, 'Ivory'), ...leaf([[0.68, 1.2, 0.1], [0.84, 1.36, 0.12], [0.88, 1.6, 0.005]], 'Cloth', false)], Math.PI / 6), ...at(0, 1.62, 0, bud(0.42)),
    ...[-1, 1].flatMap((s) => placed(sword(1.2), { at: [s * 0.34, 0.27, 0.12 + s * 0.03], roll: s * 0.58 })), ...[-1, 1].flatMap((s) => at(s * 0.76, 0.08, 0.5, sword(0.95), s * 0.6)),
  ],
  /** An open flower with a telescope in it. */
  starRoom: [
    ...paving(0.975), ...lathe(10, [[0.6, 0.1], [0.5, 0.24], [0.46, 0.72], [0.6, 0.92], [0.62, 1.0]], 'Ivory'), ...disc(0.62, 1.0, 'Pave', 10), ...lathe(10, [[0.63, 0.93], [0.67, 0.98], [0.6, 1.02]], 'Gold'), ...circle(5, () => at(0, 0.28, 0.47, pane(0.42, 0.16)), Math.PI / 5),
    ...[1, 2, 3, 4, 5].flatMap((i) => placed(leaf([[0.5, 1.0, 0.24], [0.72, 1.22, 0.33], [0.72, 1.5, 0.27], [0.62, 1.84, 0.01]], i % 2 ? 'Cloth' : 'Glass', false), { turn: (i * TURN) / 7 + 0.9 * (TURN / 7) + 0.35 })),
    ...at(0, 1.0, 0, [...lathe(6, [[0.16, 0], [0.07, 0.1], [0.06, 0.26]], 'Gold'), ...at(-0.3, 0.02, 0.06, telescope(0.95, 0.13))]), ...placed(star(0.15, 'Gold'), { at: [0, 0.84, 0.6], tip: 0.3 }), ...clipped(-0.76, 0.42), ...clipped(0.76, 0.42),
  ],
  /** Rings of the sky around a golden sun, with seven stars, over the hall of the one who counts them. */
  crownObservatory: [
    ...paving(0.975), ...lathe(12, [[0.8, 0.1], [0.72, 0.22], [0.68, 0.62], [0.78, 0.74]], 'Ivory'), ...lathe(12, [[0.79, 0.72], [0.84, 0.78], [0.74, 0.82]], 'Gold'), ...circle(12, (i) => leaf([[0.74, 0.8, 0.2], [0.54, 0.98, 0.145], [0.34, 1.06, 0.09]], i % 2 ? 'Glass' : 'Cloth'), TURN / 24), ...circle(6, () => at(0, 0.26, 0.68, pane(0.36, 0.16)), TURN / 12),
    ...lathe(8, [[0.34, 1.02], [0.16, 1.2], [0.13, 1.36], [0.26, 1.5]], 'Ivory'), ...disc(0.26, 1.5, 'Gold', 8), ...circle(4, () => horn([[0, 0.95, 0.5], [0, 1.45, 0.98], [0, 1.95, 0.88]], 0.055, 0.02, 'Ivory', 6, 6), Math.PI / 4),
    ...at(0, 2.12, 0, [...lump([0, 0, 0], [0.24, 0.24, 0.24], 'Coin', 9), ...circle(8, () => gem([0, 0, 0.22], [0, 0, 0.4], 0.05, 'Glow', 4)), ...placed(hoop(0.78, 0.035, 'Gold', 24), { roll: 0.3, tip: 0.35 }), ...placed(hoop(0.66, 0.05, 'Cloth', 24), { turn: 0.55, tip: -0.35 }), ...placed([...hoop(0.86, 0.05, 'Gold', 28), ...Array.from({ length: 7 }, (_, i) => placed(at(0, 0.86, 0, placed(star(0.19), { tip: -0.7 })), { roll: (i * TURN) / 7 })).flat()], { tip: 1.12, roll: 0.12 })]),
  ],
  /** Rings to throw between round hedges. */
  ringGarden: [
    ...paving(0.975), ...[[0.74, 0.56], [0.36, 0.2]].flatMap(([far, near]) => [...belt(ring(16, far, 0.1), ring(16, far, 0.27), 'Sage', true), ...inlay(far, near, 0.27, 'Sage', 16), ...belt([...ring(16, near, 0.1)].reverse(), [...ring(16, near, 0.27)].reverse(), 'Sage', true)]), ...inlay(0.56, 0.36, 0.112, 'Cloth', 16), ...block([0, 0.1, 0.62], [0.3, 0.185, 0.42], 'Pave'),
    ...[[-0.55, -0.2, 0.4], [0.55, -0.2, 0.4], [0, -0.42, 0.56]].flatMap(([x, z, r]) => at(x, 0.1, z, [...lathe(6, [[0.12, 0], [0.05, 0.24], [0.08, 0.3]], 'Ivory'), ...at(0, 0.28 + r, 0, [...hoop(r, 0.045, 'Gold', 20), ...hoop(r * 0.74, 0.02, 'Glow', 16, 4), ...[0, 1, 2, 3, 4, 5].flatMap((i) => placed(plate([[-0.07, 0], [0.07, 0], [0.04, 0.12], [0, 0.17]], 0.03, 'Gold'), { at: [Math.sin((i * TURN) / 6) * r, Math.cos((i * TURN) / 6) * r, 0], roll: (-i * TURN) / 6 }))])])),
    ...at(0, 0.24, 0.02, bud(0.4)), ...four(0.72, 0.62).slice(0, 2).flatMap(([x, z]) => clipped(x, z, 0.85)),
  ],
  /** A pool on a terrace, with a swan of stone about to rise, and one that sleeps. */
  swanTerrace: [
    ...paving(0.975), ...lathe(12, [[0.84, 0.1], [0.82, 0.3], [0.7, 0.32], [0.68, 0.22]], 'Ivory'), ...inlay(0.82, 0.71, 0.325, 'Cloth'), ...disc(0.7, 0.24, 'Water'), ...inlay(0.5, 0.46, 0.246, 'Glow'),
    ...at(0.02, 0.24, 0.0, swan(1.02), HALF * 0.85), ...four(0.72, 0.62).flatMap(([x, z]) => [...column(x, z, z < 0 ? 0.85 : 0.5, 0.055), ...at(x, z < 0 ? 0.98 : 0.63, z, bud(0.24))]),
    ...at(0, 0.1, 0.86, block([0, 0, 0], [0.4, 0.12, 0.16], 'Ivory')),
  ],
  /** A long hall of arches under glass, from which the next lance sticks out. */
  lanceWorks: [
    ...block([0, 0, 0], [1.95, 0.08, 1.8], 'Pave'), ...block([0, 0.08, -0.12], [1.72, 0.07, 1.3], 'Ivory'), ...block([0, 0.14, -0.3], [1.3, 0.5, 0.6], 'Shade'),
    ...[-0.72, -0.24, 0.24, 0.72].flatMap((x) => at(x, 0.15, -0.3, arch(0.86, 1.0, 0.05), HALF)), ...[-0.48, 0, 0.48].flatMap((x) => [0.13, -0.73].flatMap((z) => at(x, 0.15, z, arch(0.44, 0.52, 0.035)))),
    ...Array.from({ length: 8 }, (_, i) => { const a = (k: number) => -HALF * 0.92 + (k / 8) * HALF * 1.84, p = (k: number, x: number): P => [x, 0.62 + Math.cos(a(k)) * 0.52, -0.3 - Math.sin(a(k)) * 0.46]; return [-0.72, -0.24, 0.24].flatMap((x, j) => [[0, 0.09], [0.09, 0.39], [0.39, 0.48]].map(([from, to]): Face => ({ corners: [p(i, x + from), p(i, x + to), p(i + 1, x + to), p(i + 1, x + from)], material: (i + j) % 2 ? 'Cloth' : 'Glass', solid: true }))); }).flat(),
    ...tube([[-0.78, 1.14, -0.3], [0.78, 1.14, -0.3]], [0.04, 0.04], 6, 'Gold'), ...[-1, 1].flatMap((s) => at(s * 0.78, 1.14, -0.3, gem([0, -0.08, 0], [0, 0.26, 0], 0.07, 'Glow', 5))),
    ...[-0.5, 0.42].flatMap((x) => at(x, 0.08, 0.6, [...lathe(6, [[0.13, 0], [0.07, 0.1], [0.07, 0.28]], 'Ivory'), ...horn([[-0.0, 0.42, -0.14], [0, 0.28, 0], [0, 0.42, 0.14]], 0.04, 0.03, 'Gold', 4, 5)])), ...placed(arrow(1.85, 0.05), { at: [-0.92, 0.46, 0.6], roll: -HALF }),
  ],
  /** A prism held by three claws, and light that leaves it to four sides. */
  prismTower: [
    ...paving(0.8), ...at(0, 0.08, 0, stem(1.3, 0.28, 2)), ...circle(4, () => leaf([[0.42, 0.1, 0.19], [0.58, 0.26, 0.2], [0.66, 0.6, 0.005]], 'Gold', false), Math.PI / 4), ...circle(8, (i) => leaf([[0.38, 1.3, 0.17], [0.62, 1.4, 0.21], [0.8, 1.56, 0.005]], i % 2 ? 'Glass' : 'Cloth', false)),
    ...lathe(8, [[0.3, 1.38], [0.16, 1.5], [0.1, 1.62]], 'Gold'), ...at(0, 1.6, 0, [...[[0, 0.36, 0.42, 0.42], [0.36, 0.7, 0.42, 0.42], [0.7, 1.04, 0.42, 0.42], [1.04, 1.4, 0.42, 0.42]].flatMap(([low, high, near, far], row) => belt(ring(3, row === 0 ? 0.03 : near, low), ring(3, row === 3 ? 0.03 : far, high), 'Prism', true).map((f, side) => ({ ...f, material: ['Prism', 'Glow', 'Cloth'][side] }))), ...lump([0, 0.02, 0], [0.09, 0.09, 0.09], 'Gold', 6), ...lump([0, 1.4, 0], [0.07, 0.07, 0.07], 'Gold', 6)]),
    ...circle(4, (i) => gem([0, 2.25, 0.3], [0, 2.25, 0.86], 0.075, i % 2 ? 'Cloth' : 'Glow', 4, 0.25), Math.PI / 4),
  ],
  /** A mirror with the ears of a hare, and the hare that somebody was before. */
  hareMirror: [
    ...paving(0.9), ...inlay(0.75, 0.52, 0.108, 'Cloth'), ...lathe(10, [[0.52, 0.1], [0.48, 0.24]], 'Ivory'), ...disc(0.48, 0.24, 'Cloth', 10),
    ...placed([...at(0, 0.62, 0, [...hoop(0.58, 0.075, 'Gold', 22, 6), ...placed([...lathe(18, [[0.56, -0.03], [0.56, 0.03]], 'Silver'), ...disc(0.56, 0.03, 'Silver', 18)], { tip: HALF }), ...placed(disc(0.56, 0.035, 'Cloth', 18), { tip: -HALF }), ...[[-0.12, 0.09, 0.62], [0.08, 0.04, 0.5]].flatMap(([x, w, high]) => placed(plate([[-w / 2, -high / 2], [w / 2, -high / 2], [w / 2, high / 2], [-w / 2, high / 2]], 0.012, 'Water'), { at: [x, 0.02, 0.045], roll: -0.75 }))]),
      ...[-1, 1].flatMap((s) => placed([...leaf([[0, 0, 0.12], [0.05, 0.34, 0.19], [0.02, 0.66, 0.13], [-0.06, 0.92, 0.01]], 'Feather', false), ...at(0, 0.08, 0.05, leaf([[0, 0, 0.05], [0.05, 0.27, 0.1], [0.02, 0.62, 0.01]], 'Cloth', false))], { at: [s * 0.24, 1.18, 0], roll: -s * 0.24 }))], { at: [0, 0.22, -0.2], tip: -0.22 }),
    ...[-1, 1].flatMap((s) => horn([[s * 0.4, 0.2, -0.2], [s * 0.76, 0.5, -0.2], [s * 0.62, 0.95, -0.3]], 0.08, 0.03, 'Ivory', 5, 6)), ...at(0.12, 0.1, 0.62, hare(), 0.9), ...clipped(-0.68, 0.36, 0.8), ...clipped(0.7, 0.1, 0.8),
  ],
  /** A lens that gathers the light of the day into one beam. */
  clearLight: [
    ...paving(0.9), ...inlay(0.62, 0.4, 0.108, 'Cloth'), ...disc(0.4, 0.106, 'Ivory'), ...circle(8, () => placed(plate([[-0.05, 0], [0.05, 0], [0, 0.2]], 0.02, 'Gold'), { at: [0, 0.115, 0.42], tip: HALF })), ...circle(3, () => [...horn([[0, 0.1, 0.72], [0, 0.8, 0.86], [0, 1.36, 0.6]], 0.085, 0.045, 'Ivory', 7, 6), ...at(0, 1.36, 0.6, lump([0, 0, 0], [0.075, 0.075, 0.075], 'Gold', 6))], Math.PI),
    ...at(0, 1.4, 0, placed([...flat(hoop(0.56, 0.06, 'Gold', 20, 6), 0), ...lathe(16, [[0.02, -0.16], [0.34, -0.1], [0.52, 0], [0.46, 0.06], [0.34, 0.13], [0.2, 0.18]], 'Water'), ...disc(0.2, 0.18, 'Glow', 16), ...lathe(20, [[0.62, -0.05], [0.7, 0], [0.62, 0.05]], 'Cloth')], { tip: 0.28 })),
    ...lathe(8, [[0.05, 0.12], [0.2, 0.9], [0.34, 1.34]], 'Glow'), ...at(0, 0.12, 0, circle(6, () => gem([0, 0, 0], [0, 0.12, 0.4], 0.06, 'Glow', 4, 0.4))), ...lathe(8, [[0.13, 1.5], [0.11, 2.3], [0.1, 2.75]], 'Glow'), ...at(0, 2.86, 0, placed(star(0.32, 'Glow', 6), { tip: -0.6 })),
  ],
  /** An old white tree over a spring, in flower for the second time. */
  secondSpring: [
    ...paving(0.975), ...lathe(12, [[0.86, 0.1], [0.84, 0.26], [0.74, 0.28], [0.72, 0.16]], 'Ivory'), ...inlay(0.84, 0.75, 0.285, 'Cloth'), ...disc(0.74, 0.2, 'Water'), ...inlay(0.62, 0.58, 0.206, 'Glow'), ...lump([0, 0.22, -0.05], [0.4, 0.16, 0.36], 'Sage', 9, 2),
    ...tube([[0, 0.2, 0], [0.09, 0.55, 0], [-0.07, 0.95, 0.02], [0.05, 1.45, 0]], [0.24, 0.15, 0.13, 0.12], 8, 'Ivory'), ...circle(6, (i) => horn([[0.08, 0.42, 0], [0.26, 0.32, 0.03], [0.44 + (i % 2) * 0.08, 0.14, 0]], 0.1, 0.025, 'Ivory', 4, 5)), ...circle(5, (i) => horn([[0.03, 0.95 + (i % 2) * 0.12, 0], [0.34, 1.25, 0], [0.6, 1.55 + (i % 2) * 0.1, 0]], 0.08, 0.03, 'Ivory', 4, 5), 0.3),
    ...circle(6, (i) => lump([0, 1.5 + (i % 2) * 0.2, 0.62], [0.31, 0.17, 0.27], 'Blossom', 8, i)), ...circle(4, (i) => lump([0, 1.94 + (i % 2) * 0.1, 0.32], [0.3, 0.18, 0.27], 'Blossom', 8, i + 3), 0.3), ...lump([0.03, 2.26, 0], [0.27, 0.18, 0.26], 'Blossom', 8, 7),
    ...circle(12, (i) => at(0, 1.5, 0.74 + (i % 2) * 0.06, leaf([[0, 0.1, 0.06], [0.06, -0.2, 0.085], [0.03, -0.5 - (i % 3) * 0.14, 0.005]], i % 3 ? 'Blossom' : 'Cloth', false)), 0.13),
    ...[[12, 1.6, 0.82], [8, 1.84, 0.6], [6, 2.08, 0.42], [4, 2.42, 0.12]].flatMap(([count, y, far], row) => circle(count, (i) => at(0, y + (i % 2) * 0.05, far, lump([0, 0, 0], [0.085, 0.075, 0.085], (i + row) % 4 ? 'Cloth' : 'Gold', 6, i)), row * 0.4)),
  ],
};

function hare(): Face[] {
  return [...lump([0, 0.15, -0.05], [0.13, 0.14, 0.18], 'Feather', 8), ...lump([0, 0.32, 0.12], [0.085, 0.085, 0.1], 'Feather', 7, 2), ...lump([0, 0.16, -0.24], [0.06, 0.06, 0.06], 'Feather', 6), ...[-1, 1].flatMap((s) => [...placed(leaf([[0, 0, 0.025], [0, 0.14, 0.045], [0, 0.28, 0.005]], 'Feather', false), { at: [s * 0.04, 0.37, 0.08], tip: -0.5, roll: -s * 0.18 }), ...lump([s * 0.07, 0.05, 0.1], [0.04, 0.05, 0.08], 'Feather', 5)])];
}
