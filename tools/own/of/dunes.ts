/** Sun-bleached plaster, terracotta domes and flat awnings, and what the people and beasts of the Dunes wear. Lengths are in cells for buildings, and in the size of the model, from the bone that carries it, for what is worn. */
import { around, belt, bent, block, circle, type Face, horn, lathe, lid, lump, type P, placed, plate, ring, starOf, thinning, tube } from '../shapes';

const both = (part: (side: number) => Face[]): Face[] => [-1, 1].flatMap(part);
const range = (count: number): number[] => Array.from({ length: count }, (_, i) => i);
const at = (x: number, y: number, z: number, faces: Face[], turn = 0): Face[] => placed(faces, { at: [x, y, z], turn });
/** The same on the front and on the back, for the buildings of the right side are turned around. */
const facing = (part: Face[]): Face[] => [...part, ...placed(part, { turn: Math.PI })];
const rough = (i: number, seed: number) => 0.9 + 0.2 * Math.abs(Math.sin(i * 12.9 + seed * 37.7));

// ---- Domes, walls and cloth, of which every building is made

/** A dome that swells before it closes to a point, in two shades of tile. */
const onion = (r: number, sides = 12): Face[] => {
  const rings = [[0.84, 0], [1, 0.3], [0.98, 0.56], [0.78, 0.92], [0.46, 1.2], [0.18, 1.44], [0.05, 1.72]].map(([wide, y]) => ring(sides, wide * r, y * r));
  return [
    ...rings.slice(1).flatMap((high, i) => belt(rings[i], high, 'Clay', true).map((f, k) => (k % 2 ? { ...f, material: 'Tile' } : f))),
    ...lathe(sides, [[0.9 * r, -0.12 * r], [0.95 * r, -0.04 * r], [0.84 * r, 0.03 * r]], 'Plaster'), ...lump([0, 1.72 * r, 0], [0.13 * r, 0.13 * r, 0.13 * r], 'Gold', 6), ...horn([[0, 1.8 * r, 0], [0, 1.95 * r, 0], [0, 2.15 * r, 0]], 0.06 * r, 0, 'Gold', 1, 5),
  ];
};

/** A wall of clay bricks under plaster: wider below, with a worn edge and a painted foot. */
const adobe = ([x, y, z]: P, [w, h, d]: P, { material = 'Plaster', lean = 0.06, foot = 'Sand' } = {}): Face[] => {
  const level = (up: number, by: number): P[] => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, k]) => [x + i * (w / 2 - by), y + up, z + k * (d / 2 - by)]), low = Math.min(0.16, h * 0.3);
  const rings = [level(0, -0.02), level(low, lean * 0.2), level(h - 0.04, lean), level(h, lean + 0.04)];
  return [...belt(rings[0], rings[1], foot, true), ...belt(rings[1], rings[2], material, true), ...belt(rings[2], rings[3], material, true), { corners: rings[3], material, solid: true }];
};
const cornice = (x: number, y: number, z: number, w: number, d: number): Face[] => block([x, y, z], [w, 0.07, d], 'Clay');
/** Teeth with a point along the edge of a flat roof. */
const tooth = (size: number): Face[] => plate([[-0.5, 0], [0.5, 0], [0.5, 0.5], [0, 1.05], [-0.5, 0.5]].map(([x, y]) => [x * size, y * size]), size * 0.5, 'Plaster');
const teeth = (y: number, w: number, d: number, count: number, size: number): Face[] => facing([...range(count).flatMap((i) => at(((i + 0.5) / count - 0.5) * w, y, d / 2 - size * 0.3, tooth(size))), ...range(count - 2).flatMap((i) => at(w / 2 - size * 0.3, y, ((i + 1.5) / count - 0.5) * d, tooth(size), Math.PI / 2))]);

const arched = (w: number, h: number): [number, number][] => [[-0.5, 0], [0.5, 0], [0.56, 0.55], [0.36, 0.82], [0, 1], [-0.36, 0.82], [-0.56, 0.55]].map(([x, y]) => [x * w, y * h]);
/** A door or window with a frame of tiles. It leans like the wall. */
const opening = (w: number, h: number): Face[] => placed([...plate(arched(w * 1.4, h * 1.18), 0.06, 'Clay'), ...plate(arched(w, h), 0.1, 'Shade')], { tip: -0.04 });
/** Beams that stick out of a wall below its roof. */
const beams = (w: number, count: number): Face[] => range(count).flatMap((i) => block([((i + 0.5) / count - 0.5) * w, 0, 0.03], [0.05, 0.05, 0.16], 'Pole'));

const tower = (r: number, h: number, sides = 8): Face[] => [
  ...lathe(sides, [[r * 1.16, 0], [r * 1.08, 0.16]], 'Sand'), ...lathe(sides, [[r * 1.08, 0.16], [r * 0.9, h * 0.8]], 'Plaster'), ...lathe(sides, [[r * 0.96, h * 0.8], [r * 1.02, h * 0.86]], 'Clay'), ...lathe(sides, [[r * 0.94, h * 0.86], [r * 0.94, h]], 'Plaster'), ...lid(ring(sides, r * 0.94, h), [0, h, 0], 'Sand', true),
];

/** Flat striped cloth on four poles, a little slack, with a scalloped edge in front and behind. Never a pointed tent: those belong to others. */
const awning = (w: number, d: number, h: number, { fall = 0.12, stripes = 5, posts = true } = {}): Face[] => {
  const spot = (i: number, k: number): P => { const u = i / stripes, v = k / 2; return [(u - 0.5) * w, h - fall * v - (k === 1 ? 0.05 : 0) - 0.03 * Math.sin(u * Math.PI), (v - 0.5) * d]; }, dye = (i: number) => (i % 2 ? 'Hem' : 'Cloth');
  return [
    ...range(stripes).flatMap((i): Face[] => [
      ...[0, 1].map((k) => ({ corners: [spot(i, k), spot(i + 1, k), spot(i + 1, k + 1), spot(i, k + 1)], material: dye(i) })),
      ...[0, 2].map((k) => { const [a, b] = [spot(i, k), spot(i + 1, k)], out = (k - 1) * 0.03; return { corners: [a, b, [b[0], b[1] - 0.1, b[2] + out], [(a[0] + b[0]) / 2, a[1] - 0.17, a[2] + out], [a[0], a[1] - 0.1, a[2] + out]] as P[], material: dye(i) }; }),
    ]),
    ...(posts ? both((s) => [0, 2].flatMap((k) => { const z = (k / 2 - 0.5) * (d - 0.08), top = h - (fall * k) / 2; return tube([[s * (w / 2 - 0.05), 0, z], [s * (w / 2 - 0.05), top + 0.06, z]], [0.032, 0.028], 5, 'Pole'); })) : []),
  ];
};
/** A long cloth with two tails that hangs down a wall or from a pole. */
const hanging = (w: number, h: number): Face[] => [
  { corners: [[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, -h * 0.8, 0.02], [-w / 2, -h * 0.8, 0.02]], material: 'Cloth' }, ...both((s): Face[] => [{ corners: [[0, -h * 0.8, 0.02], [(s * w) / 2, -h * 0.8, 0.02], [(s * w) / 2, -h, 0.04]], material: 'Cloth' }]),
  ...plate([[-w * 0.14, -h * 0.42], [0, -h * 0.55], [w * 0.14, -h * 0.42], [0, -h * 0.29]], 0.05, 'Gold').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => (y === 0 ? [0, -h * 0.42, z] : [x, y, z])) })), ...block([0, -0.03, 0], [w * 1.12, 0.05, 0.06], 'Pole'),
];
const banner = (x: number, z: number, h: number, w = 0.36): Face[] => at(x, 0, z, [...tube([[0, 0, 0], [0, h, 0]], [0.035, 0.03], 5, 'Pole'), ...lump([0, h + 0.03, 0], [0.06, 0.06, 0.06], 'Gold', 5), ...facing(at(0, h - 0.08, 0.05, hanging(w, h * 0.62)))]);

/** Sand with ripples of the wind, on which a building stands. */
const ground = (r = 0.975, seed = 1): Face[] => {
  const edge = (wide: number, y: number) => around(16, (a, i) => [Math.sin(a) * wide * (0.93 + 0.07 * Math.abs(Math.sin(i * 7.3 + seed))), y, Math.cos(a) * wide * (0.93 + 0.07 * Math.abs(Math.sin(i * 7.3 + seed)))]), ripple = (z: number, wide: number) => tube(range(7).map((i): P => { const x = (i / 6 - 0.5) * 2 * wide; return [x, 0.055, z + 0.07 * Math.sin(x * 4 + z * 5)]; }), [0.005, 0.03, 0.035, 0.035, 0.035, 0.03, 0.005], 4, 'Ripple');
  return [...belt(edge(r, 0), edge(r * 0.96, 0.06), 'Sand', true), ...lid(edge(r * 0.96, 0.06), [0, 0.06, 0], 'Sand', true), ...[-0.72, -0.44, 0.44, 0.72].flatMap((z) => ripple(z * r, Math.sqrt(1 - z * z) * r * 0.86))];
};

/** Sandstone in layers, as wind leaves it. */
const crag = (layers: [r: number, h: number, dx?: number, dz?: number][], seed: number, sides = 9): Face[] => {
  let y = 0;
  return layers.flatMap(([r, h, dx = 0, dz = 0], i) => {
    const level = (up: number, wide: number): P[] => around(sides, (a, k) => [Math.sin(a) * r * wide * rough(k, seed) + dx, up, Math.cos(a) * r * wide * rough(k, seed) + dz]), rings = [level(y, 0.95), level(y + h * 0.55, 1), level(y + h, 0.9)], material = ['Rock', 'Sand', 'Clay'][i % 3];
    y += h;
    return [...belt(rings[0], rings[1], material, true), ...belt(rings[1], rings[2], material, true), ...lid(rings[2], [dx, y, dz], material, true)];
  });
};
const heap = (x: number, z: number, [w, h, d]: P, material = 'Sand', seed = 1): Face[] => lump([x, 0, z], [w, h, d], material, 9, seed).filter((f) => f.corners.some(([, y]) => y > 0)).map((f) => ({ ...f, corners: f.corners.map(([a, y, b]): P => [a, Math.max(0, y), b]) }));

const nest = (r: number): Face[] => [
  ...[[1, 0], [1.08, 0.3], [0.94, 0.55]].flatMap(([wide, y], k) => { const loop = (k * 0.7 + 1) % 1; return tube(range(11).map((i): P => { const a = (i / 10 + loop) * Math.PI * 2; return [Math.sin(a) * r * wide, (y + 0.12 * Math.sin(i * 2.3 + k)) * r, Math.cos(a) * r * wide]; }), Array(11).fill(r * 0.24), 4, k % 2 ? 'Straw' : 'Pole'); }), ...lid(ring(9, r, r * 0.2), [0, r * 0.12, 0], 'Pole', true),
  ...circle(9, (i) => horn([[0, r * 0.3, r], [0.05, r * 0.55, r * 1.25], [0.12 * (i % 2 ? 1 : -1), r * (0.6 + (i % 3) * 0.14), r * 1.45]], r * 0.07, 0, 'Straw', 1, 3)),
  ...circle(3, (i) => lump([0, r * 0.42, r * 0.4], [r * 0.25, r * 0.36, r * 0.25], 'Egg', 7, i)),
];
const jar = (x: number, z: number, h: number, lidded = 'Cloth'): Face[] => at(x, 0.04, z, [...lathe(8, [[0.22, 0], [0.4, 0.36], [0.38, 0.6]].map(([r, y]) => [r * h, y * h] as [number, number]), 'Clay'), ...lathe(8, [[0.38, 0.6], [0.2, 0.84], [0.25, 0.96]].map(([r, y]) => [r * h, y * h] as [number, number]), 'Tile'), ...lid(ring(8, 0.27 * h, 0.94 * h), [0, 1.08 * h, 0], lidded, true)]);
const sack = (x: number, z: number, h: number, seed = 1): Face[] => at(x, 0.04, z, [...lathe(8, [[0.36, 0], [0.46, 0.22], [0.4, 0.5], [0.15, 0.76], [0.26, 0.96]].map(([r, y], i) => [r * h * (i < 3 ? rough(i, seed) : 1), y * h] as [number, number]), 'Straw'), ...lid(ring(8, 0.25 * h, 0.95 * h), [0, 0.86 * h, 0], 'Rock', true), ...lathe(6, [[0.18, 0.71], [0.2, 0.76], [0.18, 0.81]].map(([r, y]) => [r * h, y * h] as [number, number]), 'Clay')]);
const sunDisc = (r: number, rays = 12): Face[] => [...plate(starOf(rays, r, r * 0.62), r * 0.1, 'Gold'), ...plate(starOf(12, r * 0.52, r * 0.5), r * 0.2, 'Glow', r * 0.08)];
/** A small hawk that sits, or spreads its wings. */
const hawk = (size: number, spread: number): Face[] => placed([
  ...lump([0, 0.5, 0], [0.24, 0.38, 0.26], 'Feather', 7), ...lump([0, 0.98, 0.1], [0.19, 0.18, 0.2], 'Egg', 7, 2), ...horn([[0, 0.98, 0.26], [0, 0.98, 0.42], [0, 0.84, 0.46]], 0.08, 0, 'Gold', 2, 4), ...placed(plate([[-0.12, 0], [0.12, 0], [0.2, 0.62], [-0.2, 0.62]], 0.05, 'Quill'), { at: [0, 0.3, -0.12], tip: -2 }),
  ...both((s): Face[] => range(4).map((i) => { const near: P = [s * 0.18, 0.72 - i * 0.09, 0.14 - i * 0.12], long = spread * (1.5 - i * 0.24), up = spread * 0.55, end: P = [near[0] + s * long, near[1] + up - i * 0.12, near[2] - 0.12 - i * 0.16]; return { corners: [near, [near[0] + s * long * 0.6, near[1] + up * 0.9, near[2] + 0.06], end, [near[0] + s * long * 0.5, near[1] + up * 0.4 - 0.1, near[2] - 0.26 - i * 0.04]], material: i % 2 ? 'Quill' : 'Feather' }; })),
], { size });

/** Coils that climb around something, as sand in a whirlwind. */
const whirl = (turns: number, high: number, low: number, top: number, thick: number, from = 0, material = 'Ripple'): Face[] => { const count = Math.round(turns * 11); return tube(range(count + 1).map((i): P => { const t = i / count, a = from + t * turns * Math.PI * 2, r = low + (top - low) * t; return [Math.sin(a) * r, t * high, Math.cos(a) * r]; }), range(count + 1).map((i) => thick * Math.min(1, (i + 0.4) / 4, (count - i + 0.4) / 4)), 5, material); };

// ---- What both the units and their houses need

const thorns = (from: P, to: P, thick: number, lean = 0.3): Face[] => horn([from, [from[0] * 0.45 + to[0] * 0.55, from[1] * 0.4 + to[1] * 0.6, from[2] * (0.5 + lean) + to[2] * (0.5 - lean)], to], thick, 0, 'Spine', 3, 5);
/** Cloth over a back: `arc` in radians to each side, along points of [z, radius, height of the middle]. */
const draped = (rows: [z: number, r: number, y: number][], arc: number, cells = 6): Face[] => rows.slice(1).flatMap(([z, r, y], k) => range(cells).map((i): Face => {
  const [q, s, h] = rows[k], spot = (c: number, wide: number, up: number, deep: number): P => { const a = (c / cells) * 2 * arc - arc; return [Math.sin(a) * wide, up + Math.cos(a) * wide, deep]; };
  return { corners: [spot(i, s, h, q), spot(i + 1, s, h, q), spot(i + 1, r, y, z), spot(i, r, y, z)], material: i === 0 || i === cells - 1 ? 'Hem' : 'Cloth' };
}));

/** What makes a camel: the hump, and the cloth around it. */
const hump: Face[] = [
  ...lathe(10, [[0.62, 0.3], [0.6, 0.75], [0.5, 1.2], [0.36, 1.58], [0.17, 1.86], [0, 1.94]], 'Fur').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x * 0.92, y, z * 1.25 - 0.42 - y * 0.06]) })),
  ...draped([[-1.4, 0.68, 0.08], [-1.1, 0.72, 0.12], [-0.85, 0.74, 0.3], [-0.42, 0.74, 0.48]], 1.75, 8), ...draped([[-0.42, 0.74, 0.48], [0.0, 0.74, 0.3], [0.3, 0.72, 0.12], [0.85, 0.66, 0.08]], 1.75, 8), ...[-1.4, 0.85].flatMap((z) => both((s) => [...lump([s * 0.68, -0.08, z], [0.08, 0.13, 0.08], 'Gold', 5)])),
];

// ---- Buildings

const castle: Face[] = [
  ...placed(ground(1, 4), { size: 2.12 }),
  ...facing([...adobe([0, 0.08, 1.55], [2.7, 0.85, 0.3]), ...both((s) => range(3).flatMap((i) => at(s * (0.68 + i * 0.22), 0.93, 1.6, tooth(0.15)))), ...adobe([1.6, 0.08, 0], [0.3, 0.85, 2.5]), ...range(8).flatMap((i) => at(1.66, 0.93, -0.88 + i * 0.25, tooth(0.15), Math.PI / 2))]),
  ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].flatMap(([x, z]) => at(x * 1.58, 0.05, z * 1.5, [...tower(0.46, 1.75, 10), ...at(0, 1.8, 0, onion(0.47, 10)), ...at(0, 0.75, z * 0.41, opening(0.16, 0.36), z > 0 ? 0 : Math.PI), ...at(x * 0.41, 0.75, 0, opening(0.16, 0.36), (x * Math.PI) / 2)])),
  ...adobe([0, 0.05, 0], [2.15, 1.75, 1.95], { lean: 0.12 }), ...cornice(0, 1.72, 0, 1.98, 1.78), ...teeth(1.79, 1.95, 1.75, 8, 0.17),
  ...adobe([0, 1.78, 0], [1.42, 1.15, 1.3], { lean: 0.08, foot: 'Clay' }), ...cornice(0, 2.86, 0, 1.36, 1.24), ...teeth(2.93, 1.32, 1.2, 6, 0.15),
  ...lathe(12, [[0.6, 2.9], [0.56, 3.3], [0.66, 3.34], [0.66, 3.42]], 'Plaster'), ...circle(8, () => at(0, 2.98, 0.57, opening(0.13, 0.26))), ...at(0, 3.46, 0, onion(0.8, 14)),
  ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].flatMap(([x, z]) => at(x * 0.82, 1.75, z * 0.72, [...tower(0.15, 0.6, 8), ...at(0, 0.62, 0, onion(0.19, 8))])),
  ...facing([
    ...adobe([0, 0.05, 1.45], [1.05, 1.15, 0.75]), ...cornice(0, 1.17, 1.45, 1.0, 0.7), ...at(0, 0.08, 1.83, opening(0.5, 0.82)), ...at(0, 0, 1.74, awning(1.75, 0.72, 1.46, { fall: 0.26, stripes: 7 })), ...at(1.3, 0, 0, awning(0.95, 0.52, 1.25, { fall: 0.18, stripes: 5 }), Math.PI / 2),
    ...at(0, 1.62, 0.93, hanging(0.42, 0.75)), ...both((s) => [...at(s * 0.66, 1.62, 0.93, hanging(0.34, 1.0)), ...at(s * 0.36, 0.85, 0.93, opening(0.14, 0.32))]), ...at(0, 2.8, 0.62, hanging(0.5, 0.95)), ...both((s) => at(s * 0.42, 2.1, 0.63, opening(0.16, 0.42))), ...at(1.02, 1.6, 0, hanging(0.5, 0.95), Math.PI / 2), ...at(0.7, 2.78, 0, hanging(0.42, 0.8), Math.PI / 2),
  ]),
];

const lizardHill = (grown: boolean): Face[] => [
  ...ground(0.975, 2), ...heap(0, 0, [0.72, grown ? 0.92 : 0.74, 0.62], 'Rock', 5), ...heap(-0.42, 0.1, [0.42, 0.5, 0.5], 'Sand', 3), ...heap(0.45, -0.08, [0.4, 0.55, 0.5], 'Clay', 8), ...heap(0.1, -0.05, [0.5, grown ? 1.12 : 0.9, 0.4], 'Sand', 6),
  ...facing([...at(0, 0.05, 0.6, opening(0.42, 0.5)), ...at(0, 0, 0.72, awning(0.95, 0.42, 0.78, { fall: 0.1, stripes: 5 }))]),
  ...(grown
    ? [...range(7).flatMap((i) => both((s) => { const x = -0.6 + i * 0.2, up = 0.62 + 0.4 * Math.cos(x * 1.9); return horn([[x, up, s * 0.12], [x * 1.25, up + 0.5, s * 0.22], [x * 1.5, up + 0.75 + (i % 2) * 0.22, s * 0.36]], 0.075, 0, 'Spine', 3, 5); })), ...circle(8, () => horn([[0, 0.05, 0.72], [0, 0.35, 0.86], [0, 0.68, 0.84]], 0.07, 0, 'Spine', 3, 5), 0.39)]
    : circle(10, (i) => horn([[0, 0.04, 0.68], [0, 0.2, 0.82], [0, 0.4 + (i % 2) * 0.12, 0.86]], 0.055, 0, 'Spine', 2, 4), 0.31)),
  ...both((s) => banner(s * 0.7, -s * 0.5, grown ? 1.35 : 1.15, 0.3)),
];

const bowRack = (x: number, z: number): Face[] => at(x, 0.05, z, [...both((s) => tube([[s * 0.24, 0, 0], [s * 0.24, 0.5, 0]], [0.025, 0.025], 4, 'Pole')), ...tube([[-0.28, 0.42, 0], [0.28, 0.42, 0]], [0.022, 0.022], 4, 'Pole'), ...[-0.12, 0.1].flatMap((a) => tube(bent([[a, 0.02, 0.1], [a + 0.09, 0.32, 0.06], [a, 0.62, 0.02]], 4), [0.012, 0.024, 0.028, 0.024, 0.012], 4, 'Clay'))]);
const target = (x: number, z: number, turn: number): Face[] => at(x, 0.05, z, [...both((s) => tube([[s * 0.16, 0, -0.05], [0, 0.55, 0]], [0.02, 0.02], 4, 'Pole')), ...placed([...plate(starOf(8, 0.2, 0.2), 0.05, 'Hem'), ...plate(starOf(8, 0.13, 0.13), 0.08, 'Cloth'), ...plate(starOf(6, 0.05, 0.05), 0.11, 'Gold')], { at: [0, 0.38, 0.04], tip: -0.35 })], turn);
const perch = (x: number, z: number, h: number, turn: number): Face[] => at(x, 0, z, [...tube([[0, 0, 0], [0, h, 0]], [0.03, 0.025], 5, 'Pole'), ...tube([[-0.14, h, 0], [0.14, h, 0]], [0.022, 0.022], 4, 'Pole'), ...at(0, h - 0.06, 0, hawk(0.46, 0.62))], turn);
const huntersTent: Face[] = [...ground(0.975, 3), ...adobe([0, 0.04, 0], [1.25, 0.42, 0.14]), ...at(0, 0, 0.02, awning(1.6, 1.2, 1.05, { fall: 0.1, stripes: 7 })), ...facing([...bowRack(-0.4, 0.38), ...perch(0.62, 0.7, 0.8, 0.5)]), ...target(0.42, 0.36, 0.3), ...target(-0.42, -0.36, 3.4)];
/** The sun stands over the higher of two roofs, and arrows as long as spears point at the sky. */
const sunTent: Face[] = [
  ...ground(0.975, 6), ...adobe([0, 0.04, 0], [1.0, 0.95, 0.8]), ...cornice(0, 0.94, 0, 0.96, 0.76), ...facing([...at(0, 0.06, 0.4, opening(0.3, 0.55)), ...at(0, 0, 0.62, awning(1.7, 0.6, 0.98, { fall: 0.16, stripes: 7 }))]), ...at(0, 1.0, 0, awning(0.95, 0.74, 0.55, { fall: 0, stripes: 5 })),
  ...at(0, 1.55, 0, [...tube([[0, 0, 0], [0, 0.4, 0]], [0.05, 0.04], 5, 'Gold'), ...placed(sunDisc(0.36, 12), { at: [0, 0.62, 0] })]),
  ...both((s) => at(s * 0.8, 0, -s * 0.05, [...lathe(7, [[0.13, 0.04], [0.16, 0.42]], 'Clay'), ...[[-0.05, 0.04], [0.06, 0.02], [0, -0.07]].flatMap(([x, z]) => [...tube([[x, 0.1, z], [x * 2.4, 1.2, z * 2.4]], [0.018, 0.018], 4, 'Pole'), ...horn([[x * 2.4, 1.18, z * 2.4], [x * 2.5, 1.27, z * 2.5], [x * 2.7, 1.42, z * 2.7]], 0.05, 0, 'Gold', 1, 4)])])),
];

const vultureCrag: Face[] = [...ground(0.975, 5), ...crag([[0.78, 0.3], [0.62, 0.32, 0.02], [0.66, 0.24, 0.05, -0.02], [0.46, 0.34, 0.06, -0.03], [0.5, 0.2, 0.08, -0.02]], 2), ...at(0.08, 1.38, -0.02, nest(0.42)), ...both((s) => banner(-s * 0.66, s * 0.6, 1.5, 0.36)), ...at(-0.52, 0.6, 0.12, hawk(0.42, 0.5), 0.4), ...at(0.6, 0.6, -0.2, hawk(0.42, 0.5), 2.6), ...at(0, 0.02, 0, both((s) => heap(s * 0.6, s * 0.55, [0.22, 0.2, 0.2], 'Clay', s + 3)))];
/** Two rocks with bands of paint, and cloth strung between them. */
const paintedCrag: Face[] = (() => {
  const rock = (x: number, z: number, layers: [number, number][], seed: number): Face[] => at(x, 0, z, crag(layers, seed).map((f) => (f.material === 'Sand' ? { ...f, material: 'Cloth' } : f.material === 'Clay' ? { ...f, material: 'Hem' } : f))), high = 1.98, low = 1.18;
  return [
    ...ground(0.975, 8), ...rock(0.4, -0.22, [[0.52, 0.34], [0.46, 0.17], [0.42, 0.17], [0.44, 0.4], [0.37, 0.17], [0.35, 0.17], [0.4, 0.4], [0.32, 0.16]], 3), ...rock(-0.46, 0.26, [[0.46, 0.32], [0.4, 0.16], [0.36, 0.16], [0.4, 0.38], [0.32, 0.16]], 7),
    ...at(0.4, high, -0.22, nest(0.36)), ...at(-0.46, low, 0.26, nest(0.32)),
    ...range(6).flatMap((i): Face[] => { const t = (i + 0.5) / 6, x = 0.3 - 0.62 * t, z = -0.16 + 0.34 * t, y = high - 0.1 + (low - high) * t - 0.34 * Math.sin(Math.PI * t); return [{ corners: [[x - 0.07, y, z + 0.04], [x + 0.07, y + 0.05, z - 0.04], [x, y - 0.3, z]], material: i % 2 ? 'Hem' : 'Cloth' }]; }),
  ];
})();
/** An arch of rock, with the noon sun standing in a throne of a nest. */
const noonCrag: Face[] = [
  ...ground(0.975, 9), ...both((s) => at(s * 0.62, 0, 0, crag([[0.38, 0.36], [0.33, 0.3, -s * 0.02], [0.35, 0.3, -s * 0.05], [0.31, 0.3, -s * 0.09], [0.36, 0.26, -s * 0.18]], s + 4))),
  ...at(0, 1.44, 0, crag([[0.7, 0.24], [0.8, 0.16]], 6, 11).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x * 1.05, y, z * 0.62]) }))), ...at(0, 1.84, 0, nest(0.4)),
  ...facing([...at(0, 1.72, 0.47, hanging(0.5, 1.05)), ...both((s) => at(s * 0.62, 1.7, 0.42, hanging(0.32, 0.85)))]),
  ...at(0, 2.02, 0, [...tube([[0, 0, 0], [0, 0.5, 0]], [0.09, 0.06], 6, 'Gold'), ...placed(sunDisc(0.62, 16), { at: [0, 0.78, 0] })]), ...circle(4, () => [...at(0, 0, 0.82, [...lathe(6, [[0.12, 0.04], [0.06, 0.2], [0.16, 0.42], [0.18, 0.46]], 'Gold'), ...lump([0, 0.52, 0], [0.12, 0.14, 0.12], 'Glow', 6)])], Math.PI * 0.25),
];

/** The house of the weavers: only its dome looks out of the sand. */
const weaversDune: Face[] = [
  ...ground(0.975, 7), ...heap(-0.3, -0.1, [0.72, 0.42, 0.66], 'Sand', 2), ...heap(0.38, 0.16, [0.6, 0.34, 0.58], 'Ripple', 4), ...lathe(10, [[0.6, 0], [0.54, 0.72], [0.6, 0.76], [0.6, 0.84]], 'Plaster'), ...at(0, 0.88, 0, onion(0.6, 12)),
  ...facing([...at(0, 0.1, 0.56, opening(0.3, 0.5)), ...at(0, 0, 0.72, awning(0.86, 0.42, 0.86, { fall: 0.1, stripes: 5 }))]), ...both((s) => at(s * 0.76, 0, -s * 0.12, loom(0.42), s * 0.5)),
];
/** Two poles with a half-woven cloth. */
function loom(w: number): Face[] { return [...both((s) => tube([[(s * w) / 2, 0, 0], [(s * w) / 2, 1.0, 0]], [0.028, 0.024], 4, 'Pole')), ...tube([[-w * 0.62, 0.96, 0], [w * 0.62, 0.96, 0]], [0.03, 0.03], 5, 'Pole'), ...range(4).map((i): Face => ({ corners: [[-w * 0.42, 0.94 - i * 0.18, 0.02], [w * 0.42, 0.94 - i * 0.18, 0.02], [w * 0.42, 0.76 - i * 0.18, 0.02], [-w * 0.42, 0.76 - i * 0.18, 0.02]], material: i % 2 ? 'Hem' : 'Cloth' }))]; }
const stormDune: Face[] = [
  ...ground(0.975, 1), ...lathe(12, [[0.62, 0], [0.54, 0.85], [0.62, 0.9], [0.62, 0.98]], 'Plaster'), ...circle(6, () => at(0, 0.42, 0.55, opening(0.14, 0.3)), 0.5), ...at(0, 1.02, 0, onion(0.62, 12)), ...both((s) => at(s * 0.66, 0, s * 0.3, [...tower(0.24, 0.62), ...at(0, 0.66, 0, onion(0.25, 8))])),
  ...at(0, 0.16, 0, whirl(2.6, 2.1, 0.86, 0.36, 0.085)), ...at(0, 0.1, 0, whirl(2.2, 1.5, 0.9, 0.62, 0.05, 2.6, 'Dust')), ...facing([...at(0, 0.08, 0.6, opening(0.28, 0.5)), ...at(-0.05, 0, 0.74, awning(0.9, 0.42, 0.84, { fall: 0.1, stripes: 5 }))]), ...both((s) => banner(-s * 0.76, s * 0.34, 1.3, 0.3)),
];

/** Where the camel stands in its yard, and how much smaller than its model. */
const YARD = { x: 0.02, z: 0.12, size: 0.27 };
const trunk = (from: P, to: P, r: number): Face[] => [...tube([from, to], [r, r * 0.94], 8, 'Log'), ...[0.12, 0.88].flatMap((t) => { const spot = (u: number): P => [0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * u) as P; return tube([spot(t - 0.025), spot(t + 0.025)], [r * 1.12, r * 1.12], 8, 'Gold'); })];
const caravanYard: Face[] = [
  ...ground(0.975, 3), ...facing([...adobe([0.86, 0.04, 0.34], [0.16, 0.4, 0.86]), ...at(0.86, 0, 0.82, [...tower(0.13, 0.62, 8), ...at(0, 0.64, 0, onion(0.15, 8))])]), ...at(-0.86, 0, 0.7, [...tower(0.13, 0.62, 8), ...at(0, 0.64, 0, onion(0.15, 8))]),
  ...at(-0.22, 0, -0.62, awning(1.15, 0.52, 0.95, { fall: 0.1, stripes: 5 })), ...sack(-0.46, -0.6, 0.36, 3), ...sack(-0.16, -0.66, 0.4, 6), ...sack(0.12, -0.58, 0.34, 1), ...at(-0.1, 0, 0.72, [...both((s) => both((k) => tube([[s * 0.36, 0.04, k * 0.12], [s * 0.36, 0.26, -k * 0.08]], [0.03, 0.03], 4, 'Pole'))), ...trunk([-0.6, 0.28, 0], [0.5, 0.28, 0], 0.09), ...lump([0.52, 0.28, 0], [0.1, 0.13, 0.13], 'Clay', 7)]), ...banner(0.68, -0.55, 1.35, 0.34),
  // The camel itself is a model that stands in the middle; this is its hump and its cloth.
  ...placed(hump, { at: [YARD.x - 0.335 * YARD.size, 0.04 + 2.28 * YARD.size, YARD.z], turn: Math.PI / 2, size: YARD.size }),
];

/** A funnel of sand that something has dug from below. */
const basiliskPit: Face[] = [
  ...ground(0.975, 6), ...[[0.94, 0.05, 0.84, 0.4, 'Sand'], [0.84, 0.4, 0.72, 0.42, 'Ripple'], [0.72, 0.42, 0.6, 0.26, 'Sand'], [0.6, 0.26, 0.48, 0.18, 'Rock'], [0.48, 0.18, 0.34, 0.09, 'Clay']].flatMap(([r, y, q, h, material]) => belt(around(14, (a, i) => [Math.sin(a) * +r * rough(i, 3), +y, Math.cos(a) * +r * rough(i, 3)]), around(14, (a, i) => [Math.sin(a) * +q * rough(i, 3), +h, Math.cos(a) * +q * rough(i, 3)]), material as string, true)), ...lid(ring(12, 0.36, 0.1), [0, 0.08, 0], 'Shade', true),
  ...circle(6, () => [...tube([[0, 0.3, 0.78], [0, 0.98, 0.84]], [0.04, 0.03], 5, 'Pole'), ...lump([0, 1.0, 0.84], [0.055, 0.055, 0.055], 'Gold', 5)], Math.PI / 6), ...circle(6, () => { const [a, b] = [-1, 1].map((s): P => [Math.sin((s * Math.PI) / 6) * 0.83, 0.93, Math.cos((s * Math.PI) / 6) * 0.83]); return range(4).map((i): Face => { const spot = (t: number, drop: number): P => [a[0] + (b[0] - a[0]) * t, 0.93 - 0.14 * Math.sin(Math.PI * t) - drop, a[2] + drop * 0.12]; return { corners: [spot(i / 4, 0), spot((i + 1) / 4, 0), spot((i + 1) / 4, 0.24), spot((i + 0.5) / 4, 0.32), spot(i / 4, 0.24)], material: i % 2 ? 'Hem' : 'Cloth' }; }); }),
  ...jar(0.7, 0.62, 0.32), ...jar(-0.72, -0.58, 0.32),
];

/** The bow lies across the roof, and the bolt points at whoever comes from the other side. */
const boltTower: Face[] = [
  ...ground(0.96, 8), ...adobe([0, 0.04, 0], [1.3, 0.75, 1.3]), ...cornice(0, 0.76, 0, 1.22, 1.22), ...adobe([0, 0.8, 0], [1.02, 1.05, 1.02], { foot: 'Clay' }), ...cornice(0, 1.82, 0, 1.06, 1.06), ...teeth(1.89, 1.06, 1.06, 5, 0.17), ...facing([...at(0, 0.08, 0.64, opening(0.3, 0.5)), ...at(0, 1.76, 0.51, hanging(0.42, 0.95)), ...at(0.51, 1.76, 0, hanging(0.42, 0.95), Math.PI / 2), ...at(0, 0.72, 0.54, beams(1.0, 4)), ...at(0, 0, 0.74, awning(0.74, 0.36, 0.74, { fall: 0.1, stripes: 5 }))]),
  ...placed([
    ...lathe(8, [[0.2, 0], [0.13, 0.22]], 'Pole'), ...block([0, 0.2, -0.1], [0.16, 0.12, 1.3], 'Log'), ...both((s) => tube(bent([[0, 0.3, 0.45], [s * 0.55, 0.32, 0.42], [s * 0.98, 0.34, -0.05]], 6), thinning(6, 0.075, 0.03), 5, 'Clay')), ...both((s) => tube([[s * 0.98, 0.34, -0.05], [0, 0.34, -0.5]], [0.014, 0.014], 3, 'Hem')),
    ...tube([[0, 0.36, -0.52], [0, 0.36, 0.92]], [0.035, 0.035], 5, 'Pole'), ...horn([[0, 0.36, 0.88], [0, 0.36, 1.0], [0, 0.36, 1.2]], 0.09, 0, 'Gold', 1, 5), ...both((s): Face[] => [{ corners: [[0, 0.36, -0.5], [s * 0.13, 0.42, -0.6], [s * 0.13, 0.42, -0.34], [0, 0.36, -0.22]], material: 'Cloth' }]),
  ], { at: [0, 1.95, 0], turn: Math.PI / 2, tip: -0.12, size: 0.95 }),
];

const figure = (robe: string, face: string): Face[] => [...lathe(8, [[0.2, 0], [0.13, 0.36], [0.17, 0.5], [0.08, 0.6]], robe), ...lump([0, 0.7, 0], [0.12, 0.13, 0.12], face, 7), ...lathe(8, [[0.15, 0.72], [0.16, 0.8], [0.05, 0.9]], robe)];
/** Who looks into the glass meets somebody on the other side. */
const mirageBasin: Face[] = [
  ...ground(0.975, 2), ...lathe(14, [[0.88, 0.04], [0.86, 0.3], [0.76, 0.32], [0.72, 0.2]], 'Plaster'), ...lathe(14, [[0.9, 0.1], [0.9, 0.18], [0.86, 0.2]], 'Clay'), ...lid(ring(14, 0.76, 0.22), [0, 0.22, 0], 'Water', true), ...[0.6, 0.36].flatMap((r) => belt(ring(14, r, 0.228), ring(14, r - 0.05, 0.228), 'Shine', true)),
  ...facing([...placed([...plate(starOf(8, 0.5, 0.5).map(([x, y]) => [x * 0.86, y * 1.3]), 0.1, 'Gold'), ...plate(starOf(8, 0.41, 0.41).map(([x, y]) => [x * 0.86, y * 1.3]), 0.16, 'Shine', 0.02)], { at: [0, 0.96, 0], turn: 0.5 })]), ...at(0, 1.6, 0, sunDisc(0.17, 8), 0.5), ...block([0, 0.2, 0], [0.4, 0.12, 0.3], 'Plaster'),
  ...at(0.22, 0.22, 0.44, figure('Cloth', 'Egg')), ...at(-0.22, 0.22, -0.44, figure('Sash', 'Shine')), ...circle(4, () => [...at(0, 0, 0.88, [...tower(0.1, 0.5, 6), ...at(0, 0.52, 0, onion(0.12, 6))]), ...at(0.5, 0.42, 0.68, hanging(0.34, 0.34), 0.62)], Math.PI / 4),
];

const coolOasis: Face[] = [
  ...ground(0.975, 4), ...[[0.8, 0.05, 0.72, 0.17, 'Ripple'], [0.72, 0.17, 0.62, 0.1, 'Sand']].flatMap(([r, y, q, h, material]) => { const edge = (wide: number, up: number) => around(14, (a, i) => [Math.sin(a) * wide * rough(i, 5) * 1.02 + 0.05, up, Math.cos(a) * wide * rough(i, 5) * 0.8 + 0.12]); return belt(edge(+r, +y), edge(+q, +h), material as string, true); }),
  ...lid(around(14, (a, i) => [Math.sin(a) * 0.68 * rough(i, 5) * 1.02 + 0.05, 0.12, Math.cos(a) * 0.68 * rough(i, 5) * 0.8 + 0.12]), [0.05, 0.12, 0.12], 'Water', true), ...[[-0.12, 0.3, 0.2], [0.3, 0.02, 0.14]].flatMap(([x, z, r]) => at(x, 0.128, z, belt(ring(9, r, 0), ring(9, r * 0.8, 0), 'Shine', true))),
  ...at(-0.25, 0, -0.52, [...awning(1.1, 0.6, 0.82, { fall: 0.1, stripes: 5 }), ...both((s) => lump([s * 0.26, 0.13, 0.02], [0.17, 0.09, 0.13], s > 0 ? 'Cloth' : 'Clay', 7)), ...jar(0, -0.08, 0.3, 'Water')]), ...at(0.76, 0.02, 0.6, heap(0, 0, [0.16, 0.18, 0.14], 'Clay', 3)), ...at(-0.72, 0.02, 0.62, heap(0, 0, [0.2, 0.22, 0.16], 'Rock', 5)), ...jar(-0.55, 0.78, 0.26), ...range(5).flatMap((i) => horn([[0.62 + i * 0.05, 0.05, 0.34 - i * 0.07], [0.64 + i * 0.06, 0.3, 0.34 - i * 0.07], [0.6 + i * 0.1, 0.5 + (i % 2) * 0.1, 0.3 - i * 0.06]], 0.03, 0, 'Leaf', 2, 3)),
];

/** A breaker of sand, higher in the middle, that is about to fall on a small town. */
const wallOfSand: Face[] = (() => {
  const cut: [z: number, y: number, material: string][] = [[-0.92, 0.04, 'Sand'], [-0.68, 0.36, 'Ripple'], [-0.56, 0.72, 'Rock'], [-0.42, 0.9, 'Sand'], [-0.3, 1.35, 'Rock'], [-0.18, 1.55, 'Ripple'], [-0.02, 1.95, 'Dust'], [0.28, 2.12, 'Dust'], [0.52, 1.92, 'Dust'], [0.58, 1.68, 'Rock'], [0.4, 1.72, 'Rock'], [0.16, 1.5, 'Clay'], [0.02, 1.05, 'Rock'], [0.06, 0.5, 'Sand'], [0.3, 0.05, 'Sand']], cells = 12;
  const spot = (i: number, k: number): P => { const u = (i / cells) * 2 - 1, tall = 0.5 + 0.5 * Math.cos(u * 1.75) + 0.07 * Math.sin(i * 2.4), [z, y] = cut[k]; return [u * 0.95, 0.04 + (y - 0.04) * tall, z * (0.72 + 0.28 * tall) * (1 - 0.5 * u * u) + 0.1 * Math.sin(i * 1.3) * Math.min(1, y) - 0.12 * u * u]; };
  return [
    ...ground(0.975, 5), ...range(cells).flatMap((i) => cut.slice(1).map(([, , material], k): Face => ({ corners: [spot(i, k), spot(i, k + 1), spot(i + 1, k + 1), spot(i + 1, k)], material, solid: true }))), ...both((s) => { const i = s < 0 ? 0 : cells, edge = cut.map((_, k) => spot(i, k)); return lid(s < 0 ? [...edge].reverse() : edge, [s * 0.95, 0.3, -0.2], 'Sand', true); }),
    ...range(9).flatMap((i) => { const [x, y, z] = spot(i + 2, 8), far = 0.3 + (i % 3) * 0.1; return horn([[x, y, z - 0.12], [x + 0.03, y - 0.06, z + 0.14], [x + 0.05, y - far, z + 0.1]], 0.12, 0.005, i % 2 ? 'Ripple' : 'Dust', 4, 5); }), ...at(-0.42, 0.02, 0.62, [...tower(0.2, 0.5), ...at(0, 0.52, 0, onion(0.21, 8))]), ...at(0.36, 0.02, 0.6, [...adobe([0, 0, 0], [0.42, 0.4, 0.34]), ...cornice(0, 0.38, 0, 0.38, 0.3), ...at(0, 0.04, 0.15, opening(0.12, 0.22))]),
    ...banner(-0.05, 0.78, 1.25, 0.42), ...banner(0.78, 0.5, 1.3, 0.38), ...banner(-0.8, 0.42, 1.3, 0.38), ...both((s) => banner(s * 0.36, -0.86, 1.25, 0.42)), ...banner(-0.72, -0.62, 1.2, 0.36), ...banner(0.72, -0.62, 1.2, 0.36),
  ];
})();

const treasury: Face[] = [
  ...ground(0.975, 9), ...facing([...adobe([-0.3, 0.04, 0.0], [1.2, 0.5, 0.16]), ...adobe([0.78, 0.04, 0.2], [0.16, 0.5, 0.6])]), ...at(-0.1, 0, 0, awning(1.45, 0.95, 1.12, { fall: 0.12, stripes: 7 })),
  ...facing([...sack(0.7, 0.42, 0.36, 2), ...sack(-0.78, 0.34, 0.32, 5), ...jar(-0.62, 0.66, 0.52), ...jar(-0.26, 0.78, 0.4), ...jar(0.12, 0.62, 0.46, 'Gold'), ...at(0.4, 0, 0.78, [...heap(0, 0, [0.22, 0.2, 0.2], 'Gold', 4), ...circle(5, (i) => at(0, 0.05, 0.25, lathe(6, [[0.05, 0], [0.05, 0.03]], i % 2 ? 'Glow' : 'Gold')))])]),
];

// ---- Units

const lizardBack: Face[] = [...draped([[-2.1, 0.9, -0.1], [-0.9, 1.05, -0.08], [0.4, 1.08, -0.05], [1.3, 0.95, 0.15]], 1.35), ...range(6).flatMap((i) => { const z = -2.3 + i * 0.76; return [...thorns([0, 0.75, z], [0, 2.5 - Math.abs(i - 2.5) * 0.16, z - 0.7], 0.24), ...both((s) => thorns([s * 0.62, 0.5, z + 0.3], [s * 1.75, 1.7, z - 0.4], 0.2))]; })];
const lizardTail: Face[] = range(4).flatMap((i) => { const z = 0.2 - i * 0.95; return thorns([-0.51, 0.15 + i * 0.22, z], [-0.51, 1.45 - i * 0.1, z - 0.7], 0.2 - i * 0.03); });
const lizardNeck: Face[] = [...range(3).flatMap((i) => thorns([0.1, 0.25 + i * 0.25, -0.2 + i * 0.4], [0.1, 1.5 + i * 0.15, -0.9 + i * 0.4], 0.2)), ...both((s) => thorns([0.1 + s * 0.35, 0.5, 0.3], [0.1 + s * 1.15, 1.15, -0.5], 0.17))];

const dragonSpears: Face[] = range(6).flatMap((i) => { const z = -4.4 + i * 1.35; return both((s) => [...thorns([s * 0.9, 1.0, z], [s * (3.4 - Math.abs(i - 2.5) * 0.25), 4.6 - Math.abs(i - 2.5) * 0.4, z - 1.6], 0.36), ...thorns([s * 1.4, 0.2, z + 0.6], [s * 4.3, 2.0, z - 0.8], 0.34)]); });
/** Kites of cloth-bright skin between the spears, larger than the plates that the animal has itself. */
const dragonPlates: Face[] = range(5).flatMap((i) => both((s) => placed(plate([[0, -0.9], [1.15, 0.7], [0.5, 2.5], [-0.75, 1.6], [-1.0, 0.3]].map(([x, y]) => [x * (1.15 - Math.abs(i - 2) * 0.14), y * (1.15 - Math.abs(i - 2) * 0.14)]), 0.16, 'Cloth', 0.12), { at: [s * 0.75, 2.6 - Math.abs(i - 1.8) * 0.42, -3.6 + i * 1.45], turn: Math.PI / 2, roll: 0, tip: 0 }).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x + s * (y - 1.4) * 0.42, y, z]) }))));
const dragonTail: Face[] = range(4).flatMap((i) => both((s) => thorns([-1.01 + s * 0.4, 0.4 - i * 0.55, 0.6 - i * 1.6], [-1.01 + s * (2.5 - i * 0.2), 2.7 - i * 0.6, -0.9 - i * 1.6], 0.3 - i * 0.03)));

/** Cloth over the head and down the neck, held by a cord. */
const headcloth: Face[] = (() => {
  const rows = [[1.06, 0.26, 0.62], [0.94, 0.52, 0.62], [0.64, 0.62, 0.62], [0.3, 0.64, 0.7], [-0.04, 0.7, 0.95], [-0.42, 0.82, 1.25]], sides = 12, spot = (r: number, i: number): P => { const [y, wide, open] = rows[r], a = open + (i / sides) * (Math.PI * 2 - open * 2); return [Math.sin(a) * wide, y + (r === 5 && i % 2 ? 0.1 : 0), Math.cos(a) * wide * (r > 3 && Math.cos(a) < 0 ? 1.15 : 1)]; };
  return [...lid(range(sides + 1).map((i) => spot(0, i)), [0, 1.1, 0], 'Cloth'), ...[0, 1].map((r): Face => ({ corners: [spot(r, sides), spot(r, 0), spot(r + 1, 0), spot(r + 1, sides)], material: 'Cloth' })), ...rows.slice(1).flatMap((_, r) => range(sides).map((i): Face => ({ corners: [spot(r, i), spot(r, i + 1), spot(r + 1, i + 1), spot(r + 1, i)], material: r === 4 ? 'Hem' : 'Cloth' }))), ...tube(range(13).map((i): P => [Math.sin((i / 12) * Math.PI * 2) * 0.6, 0.68, Math.cos((i / 12) * Math.PI * 2) * 0.6]), Array(13).fill(0.06), 4, 'Gold')];
})();
const wound = (y: number, r: number, thick: number, tilt: number, material: string): Face[] => tube(range(13).map((i): P => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * r, y + tilt * Math.sin(a + 0.6), Math.cos(a) * r]; }), Array(13).fill(thick), 5, material);
/** Cloth wound around the head, with a jewel in front and an end that hangs down. */
const turban = (size: number, layers: number): Face[] => [
  ...range(layers).flatMap((i) => wound(0.6 + i * 0.24 * size, (0.56 - i * 0.07) * size, 0.21 * size, i % 2 ? -0.08 : 0.08, i % 2 ? 'Sash' : 'Cloth')), ...lump([0, 0.62 + layers * 0.24 * size, 0], [0.48 * size, 0.28 * size, 0.48 * size], 'Cloth', 9), ...lump([0, 0.72, 0.76 * size], [0.13, 0.15, 0.08], 'Gold', 6),
  ...[[-0.5, 0.62, -0.72, -0.2], [-0.72, -0.2, -0.8, -0.95]].map(([z, y, q, h], i): Face => ({ corners: [[-0.2, y, z], [0.2, y, z], [0.24, h, q], [-0.24, h, q]], material: i ? 'Hem' : 'Cloth' })),
];
const plume: Face[] = [{ corners: [[-0.03, 0.8, 0.62], [0.03, 0.8, 0.62], [0.2, 1.55, 0.5], [0, 1.95, 0.15], [-0.2, 1.55, 0.5]], material: 'Hem' }];
/** It leans back, so that one sees it from above. */
const backSun: Face[] = placed([...sunDisc(0.95, 12)], { at: [0, 0.75, -0.62], tip: -0.75 });
/** A bow with ends that bend forwards, in the hand of somebody who points at the target. */
const bow = (long: number, thick: number): Face[] => [...both((s) => tube([[s * 0.02, 0, 0.16], [s * 0.45, 0, 0.1], [s * 0.85, 0, -0.2], [s * 1.02, 0, -0.18], [s * 1.12, 0, -0.02]].map(([x, y, z]): P => [x * long, y, z * long]), [thick * 1.2, thick, thick * 0.9, thick * 0.7, thick * 0.4], 5, 'Clay')), ...tube([[-1.02 * long, 0, -0.18 * long], [1.02 * long, 0, -0.18 * long]], [0.015, 0.015], 3, 'Hem'), ...tube([[-0.12 * long, 0, 0.16 * long], [0.12 * long, 0, 0.16 * long]], [thick * 1.5, thick * 1.5], 6, 'Gold')];
/** Woven in stripes, for all of it in one colour hides the arms. */
const poncho = (r: number, low: number): Face[] => { const hem = (wide: number, y: number): P[] => ring(12, wide, y, 0.92).map(([x, up, z], i) => [x, up + (i % 2 ? 0.1 : 0), z]); return [...belt(ring(12, r * 0.62, 0.22, 0.9), ring(12, 0.24, 0.5), 'Hem'), ...belt(hem(r * 0.92, low + 0.22), ring(12, r * 0.62, 0.22, 0.9), 'Cloth').map((f, i) => (i % 3 === 0 ? { ...f, material: 'Hem' } : f)), ...belt(hem(r, low), hem(r * 0.92, low + 0.22), 'Hem')]; };
/** Dust that runs around somebody: arms of a whirl that wind outwards and rise. */
const dustRing = (r: number, y: number, tilt: number, wide: number, from: number): Face[] => range(3).flatMap((arm) => {
  const count = 11, start = from + (arm * Math.PI * 2) / 3, spot = (i: number, out: number): P => { const t = i / count, a = start + t * Math.PI * 0.95, far = r * (0.62 + 0.46 * t) + out * wide * Math.sin(Math.PI * t ** 0.8); return [Math.sin(a) * far, y + tilt * Math.sin(a) + 0.34 * t + out * 0.14, Math.cos(a) * far]; };
  return range(count).map((i): Face => ({ corners: [spot(i, 0), spot(i, 1), spot(i + 1, 1), spot(i + 1, 0)], material: arm % 2 ? 'Ripple' : 'Dust' }));
});

const feather = (from: P, to: P, wide: number, material: string): Face[] => { const mid = (t: number, s: number): P => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t + s * wide]; return [{ corners: [mid(0, -0.8), mid(0, 0.8), mid(0.7, 1), mid(1, 0), mid(0.7, -1)], material }]; };
/** Fingers at the end of a wing. The wing runs outwards along x and backwards along z. */
const fingers = (s: number, long: number, material: string, tip: string): Face[] => range(5).flatMap((i) => { const a = -0.25 + i * 0.42, end: P = [s * Math.cos(a) * long, 0.12 - i * 0.03, -Math.sin(a) * long * 1.1], half: P = [end[0] * 0.55, end[1] * 0.55, end[2] * 0.55]; return [...feather([0, 0, 0], half, 0.12, material), ...feather([half[0] * 0.8, half[1] * 0.8 + 0.01, half[2] * 0.8], end, 0.11, tip)]; });
/** A bare bent neck out of a white ruff, with the head of an old man. It covers the face of the model. */
const vultureNeck = (skin: string, ruff: string, body: string, crest: boolean): Face[] => [
  ...lump([0, -0.14, 0.34], [0.5, 0.44, 0.44], body, 9, 3), 
  ...placed(circle(12, (i) => horn([[0, 0, 0.28], [0, -0.02, 0.56], [0, -0.2, 0.78 + (i % 2) * 0.1]], 0.17, 0.02, ruff, 2, 4)), { at: [0, 0.18, 0.42], tip: 1.05 }), ...placed(lathe(10, [[0.6, -0.12], [0.5, 0.05], [0.3, 0.14]], ruff), { at: [0, 0.18, 0.42], tip: 1.05 }),
  ...tube([[0, 0.2, 0.4], [0, 0.42, 0.78], [0, 0.78, 0.98], [0, 0.92, 1.24]], [0.24, 0.17, 0.15, 0.15], 7, skin), ...lump([0, 0.94, 1.36], [0.24, 0.22, 0.29], skin, 8, 2), ...horn([[0, 0.93, 1.55], [0, 0.95, 1.9], [0, 0.62, 2.0]], 0.15, 0.01, 'Gold', 4, 6), ...both((s) => [...lump([s * 0.2, 1.0, 1.46], [0.07, 0.08, 0.08], 'Shade', 5), ...lump([s * 0.16, 1.1, 1.44], [0.12, 0.05, 0.14], skin, 5)]),
  ...(crest ? range(5).flatMap((i) => horn([[0, 1.08, 1.4 - i * 0.12], [(i % 2 ? 0.1 : -0.1), 1.36, 1.22 - i * 0.16], [(i % 2 ? 0.2 : -0.2), 1.6 - i * 0.05, 0.9 - i * 0.18]], 0.07, 0, 'Cloth', 2, 4)) : []),
];
const tailFan = (long: number, spread: number, dyes: string[]): Face[] => range(5).flatMap((i) => { const a = (i - 2) * spread; return feather([Math.sin(a) * 0.2, 0, -0.55], [Math.sin(a) * long, -0.05, -0.55 - Math.cos(a) * long], 0.04, dyes[i % dyes.length]).map((f) => ({ ...f, corners: f.corners.map((p, k): P => [p[0] + [-0.12, 0.12, 0.15, 0, -0.15][k], p[1], p[2]]) })); });
/** Bars of paint over the whole skin of a wing. */
const wingPaint = (s: number): Face[] => range(6).map((i): Face => { const edge = (k: number, back: number): P => [s * (k * 0.2 - 0.12), 0.13 + k * 0.045 - back * 0.12, 0.05 - k * 0.05 - back * (0.62 + (k === 6 ? -0.4 : 0.06 * Math.sin(k * 2.6)))]; return { corners: [edge(i, 0), edge(i + 1, 0), edge(i + 1, 1), edge(i, 1)], material: i % 2 ? 'Hem' : 'Cloth' }; });

/** The robe, the arms, the mask and the rays of the queen. The creature below only gives her its wings. */
const queen: Face[] = placed([
  ...(() => { const rows: [number, number, string][] = [[-1.2, 1.3, 'Hem'], [-0.92, 1.24, 'Cloth'], [-0.2, 1.1, 'Cloth'], [0.4, 0.88, 'Cloth'], [0.75, 0.42, 'Gold'], [0.86, 0.36, 'Egg'], [1.25, 0.42, 'Egg'], [1.48, 0.3, 'Gold'], [1.56, 0.14, 'Skin'], [1.76, 0.13, 'Skin']], level = (k: number) => around(14, (a, i) => { const [y, r] = rows[k], fold = k < 4 && i % 2 ? 0.9 : 1; return [Math.sin(a) * r * fold, y + (k === 0 && i % 2 ? 0.26 : 0), Math.cos(a) * r * fold * 0.96]; }); return rows.slice(1).flatMap((_, k) => belt(level(k), level(k + 1), k > 0 && k < 3 ? 'Cloth' : rows[k][2], true).map((f, i) => (k > 0 && k < 3 && i % 7 === 0 ? { ...f, material: 'Gold' } : f))); })(),
  ...lump([0, 2.02, 0.02], [0.3, 0.35, 0.3], 'Skin', 9), ...lump([0, 2.0, 0.14], [0.26, 0.31, 0.25], 'Gold', 9, 4), ...both((s) => lump([s * 0.11, 2.05, 0.38], [0.06, 0.035, 0.04], 'Shade', 5)), ...lump([0, 2.16, -0.12], [0.35, 0.3, 0.32], 'Hair', 9, 2), ...both((s) => horn([[s * 0.2, 2.1, -0.2], [s * 0.42, 1.6, -0.36], [s * 0.36, 0.9, -0.5]], 0.15, 0.04, 'Hair', 4, 5)),
  ...both((s) => [...tube(bent([[s * 0.36, 1.38, 0], [s * 0.74, 1.12, 0.3], [s * 0.98, 1.5, 0.62]], 4), [0.13, 0.1, 0.09, 0.08, 0.07], 6, 'Skin'), ...lump([s * 1.0, 1.7, 0.66], [0.17, 0.17, 0.17], 'Glow', 7), ...lump([s * 0.42, 1.42, 0], [0.2, 0.14, 0.2], 'Gold', 7)]),
  ...placed([...plate(starOf(16, 1.15, 0.66), 0.07, 'Gold'), ...plate(starOf(16, 0.74, 0.62), 0.12, 'Glow')], { at: [0, 2.2, -0.34], tip: -0.55 }), ...circle(7, (i) => horn([[0, 2.36, 0.24], [0, 2.56, 0.32], [0, 2.72 + (i % 2) * 0.14, 0.36]], 0.06, 0, 'Gold', 1, 4)),
  ...[-0.55, 0, 0.55].flatMap((x, i) => { const line = [[x * 0.6, 0.5, -0.45], [x * 1.1, 0.15, -1.15], [x * 1.5, 0.2, -1.85], [x * 1.9, -0.1, -2.5], [x * 2.1, 0.02, -3.1 + Math.abs(x)]], half = [0.12, 0.26, 0.3, 0.24, 0.04]; return line.slice(1).map((_, k): Face => ({ corners: [[line[k][0] - half[k], line[k][1], line[k][2]], [line[k][0] + half[k], line[k][1], line[k][2]], [line[k + 1][0] + half[k + 1], line[k + 1][1], line[k + 1][2]], [line[k + 1][0] - half[k + 1], line[k + 1][1], line[k + 1][2]]], material: i === 1 ? 'Hem' : 'Cloth' })); }),
], { at: [0, 0.16, -0.08], size: 1.12 });

/** Long feathers of light around the small wings that the queen has from the creature below. */
const queenWing = (s: number): Face[] => range(8).flatMap((i) => { const a = -0.5 + i * 0.27, long = 2.3 - Math.abs(i - 2) * 0.17, end: P = [s * Math.cos(a) * long, 0.5 - i * 0.09, -Math.sin(a) * long], half: P = [end[0] * 0.62, end[1] * 0.75, end[2] * 0.62]; return [...feather([s * -0.35, i * -0.015, 0.1], half, 0.2, 'Gold'), ...feather([half[0] * 0.85, half[1] * 0.85 + 0.02, half[2] * 0.85], end, 0.18, 'Glow')]; });

/** Tongues of heat behind the wings of a shade, and the claws in front. */
const shadeFire: Face[] = [
  ...both((s) => range(4).flatMap((i) => horn([[s * (0.7 + i * 0.7), 0.1, -1.0 + i * 0.12], [s * (1.0 + i * 0.85), 0.35, -2.6 + i * 0.2], [s * (0.9 + i * 1.05), 0.7, -4.3 + i * 0.45]], 0.42 - i * 0.04, 0, i % 2 ? 'Glow' : 'Cloth', 3, 4))),
  ...both((s) => range(3).flatMap((i) => horn([[s * (0.6 + i * 0.4), -0.1, 1.6 - i * 0.15], [s * (0.95 + i * 0.5), 0.15, 2.8 - i * 0.2], [s * (0.75 + i * 0.45), -0.4, 3.9 - i * 0.35]], 0.22, 0, 'Spine', 3, 4))), ...draped([[-2.4, 0.5, -0.3], [-0.6, 1.5, -1.05], [0.9, 1.3, -0.85], [1.9, 0.7, -0.35]], 0.8, 4).map((f) => ({ ...f, material: 'Cloth' })),
];

const ram: Face[] = [
  ...both((s) => [...tube([[s * 0.86, -0.32, -1.5], [s * 0.86, -0.32, 2.2], [s * 0.42, -0.32, 2.75]], [0.17, 0.18, 0.18], 7, 'Log'), ...[-1.1, 0.5].flatMap((z) => tube([[s * 0.86, -0.32, z - 0.08], [s * 0.86, -0.32, z + 0.08]], [0.225, 0.225], 7, 'Gold'))]), ...[-0.95, 0.62].flatMap((z) => tube(bent([[-0.86, -0.3, z], [0, 1.02, z], [0.86, -0.3, z]], 8), Array(9).fill(0.05), 4, 'Gold')),
  ...tube([[0, -0.32, 2.2], [0, -0.32, 3.0], [0, -0.32, 3.5]], [0.42, 0.44, 0.34], 8, 'Clay'), ...lump([0, -0.34, 3.5], [0.34, 0.34, 0.24], 'Gold', 8), ...both((s) => tube([[s * 0.36, -0.1, 3.0], [s * 0.78, 0.14, 2.75], [s * 0.98, -0.18, 2.9], [s * 0.86, -0.5, 3.2], [s * 0.62, -0.36, 3.42]], [0.17, 0.16, 0.13, 0.09, 0.02], 6, 'Spine')),
];
/** The bridle, and a tuft between the ears. The snout is longer than that of the animal below. */
const bridle: Face[] = [...lump([0.08, -0.02, 0.92], [0.19, 0.19, 0.3], 'Fur', 7), ...[0.62, 0.95].flatMap((z) => tube(range(9).map((i): P => [0.08 + Math.sin((i / 8) * Math.PI * 2) * 0.23, 0.02 + Math.cos((i / 8) * Math.PI * 2) * 0.23, z]), Array(9).fill(0.035), 4, 'Cloth')), ...lump([0.08, 0.5, 0.2], [0.17, 0.2, 0.2], 'Cloth', 7), ...draped([[-0.3, 0.33, 0.12], [0.18, 0.33, 0.14]], 2, 6).map((f) => ({ ...f, material: 'Cloth', corners: f.corners.map(([x, y, z]): P => [x + 0.08, y, z]) }))];

/** A collar of skin that opens when it is angry, on spines. It is a wide cone, so that one sees it from every side. */
const frill: Face[] = placed([
  ...circle(14, (i) => { const wide = Math.PI / 14, spot = (a: number, r: number, z: number): P => [Math.sin(a) * r, z, Math.cos(a) * r], far = i % 2 ? 1.16 : 1.36; return [{ corners: [spot(-wide, 0.34, 0.12), spot(wide, 0.34, 0.12), spot(wide, 0.86, -0.12), spot(-wide, 0.86, -0.12)], material: 'Cloth' }, { corners: [spot(-wide, 0.86, -0.12), spot(wide, 0.86, -0.12), spot(wide * 0.9, 1.1, -0.26), spot(0, far, -0.42), spot(-wide * 0.9, 1.1, -0.26)], material: i % 2 ? 'Hem' : 'Cloth' }]; }),
  ...circle(7, () => tube([[0, 0.16, 0.3], [0, -0.06, 0.88], [0, -0.44, 1.5]], [0.05, 0.05, 0.01], 4, 'Spine')),
], { at: [0.06, 0.52, 0.12], tip: 1.05 });
const crestSpines: Face[] = range(4).flatMap((i) => thorns([0.06, 1.05 - i * 0.06, 0.5 - i * 0.18], [0.06, 1.75 - i * 0.12, 0.05 - i * 0.24], 0.1));

export const PARTS: Record<string, Face[]> = {
  castle, treasury, lizardBurrow: lizardHill(false), spineBurrow: lizardHill(true), huntersTent, sunTent, vultureCrag, paintedCrag, noonCrag, weaversDune, stormDune, caravanYard, basiliskPit, boltTower, mirageBasin, coolOasis, wallOfSand,
  lizardBack, lizardTail, lizardNeck, dragonSpears: [...dragonSpears, ...dragonPlates], dragonTail, headcloth, turban: turban(1, 2), highTurban: [...turban(1.12, 3), ...plume], sunTurban: [...turban(1.05, 2), ...plume], backSun, shoulderHawk: hawk(0.85, 0.75), bow: bow(0.8, 0.055), longbow: bow(1.05, 0.07), poncho: poncho(0.72, -0.5), stormCloak: poncho(0.95, -0.85),
  dustRing: dustRing(1.1, -0.2, 0.1, 0.3, 0.4), stormRing: [...dustRing(1.35, -0.35, 0.12, 0.36, 0.4), ...dustRing(1.15, 0.75, -0.15, 0.3, 1.4)],
  cragFingersL: fingers(1, 0.75, 'Cloth', 'Quill'), cragFingersR: fingers(-1, 0.75, 'Cloth', 'Quill'), cragNeck: [...vultureNeck('Skin', 'Egg', 'Feather', false), ...at(0, -0.1, 0, tailFan(0.75, 0.32, ['Quill', 'Feather']))], paintL: wingPaint(1), paintR: wingPaint(-1), paintedNeck: [...vultureNeck('Clay', 'Hem', 'Clay', true), ...at(0, -0.1, 0, tailFan(1.35, 0.17, ['Cloth', 'Hem']))],
  queen, queenWingL: queenWing(1), queenWingR: queenWing(-1), shadeFire, hump, ram, bridle, frill, crestSpines,
};
