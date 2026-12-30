import { around, belt, bent, circle, type Face, gem, horn, lathe, lid, lump, type P, placed, plate, plus, ring, thinning, tube } from '../shapes';

/** All of the Blight is grown: soft caps, steps of fungus, wet roots. Nothing stands straight, so most of it goes through `leaning`. */
const TURN = Math.PI * 2;
const bend = (faces: Face[], to: (p: P) => P): Face[] => faces.map((f) => ({ ...f, corners: f.corners.map(to) }));
const leaning = (faces: Face[], x: number, z = 0): Face[] => bend(faces, ([a, y, c]) => [a + x * y, y, c + z * y]);
const pair = (faces: (side: 1 | -1) => Face[]): Face[] => ([1, -1] as const).flatMap(faces);

/** The cap of a fungus, with a yellow rim and pale gills below. */
const cap = (r: number, high: number, top = 'Cloth', sides = 10): Face[] => [
  ...lathe(sides, [[r * 0.2, high * 0.22], [r * 0.94, -high * 0.04]], 'Fungus'), ...lathe(sides, [[r * 0.94, -high * 0.04], [r, high * 0.12]], 'Sulphur'),
  ...lathe(sides, [[r, high * 0.12], [r * 0.88, high * 0.5], [r * 0.52, high * 0.86]], top), ...lid(ring(sides, r * 0.52, high * 0.86), [0, high, 0], top, true),
];
/** A cap on a bent stem that leans to where `lean` says. */
const toadstool = ([x, y, z]: P, high: number, r: number, lean: [number, number], { top = 'Cloth', stem = 'Fungus', flat = 0.62 } = {}): Face[] => [
  ...tube(bent([[x, y, z], [x + lean[0] * 0.3, y + high * 0.5, z + lean[1] * 0.3], [x + lean[0], y + high, z + lean[1]]], 4), thinning(4, r * 0.34, r * 0.2), 6, stem),
  ...placed(cap(r, r * flat, top), { at: [x + lean[0], y + high - r * 0.1, z + lean[1]], tip: (lean[1] / high) * 0.8, roll: (-lean[0] / high) * 0.8 }),
];
/** A step of fungus that grows out of a trunk to the front. */
const shelf = (r: number, top = 'Cloth'): Face[] => {
  const edge = (far: number, y: number): P[] => Array.from({ length: 8 }, (_, i) => { const a = -Math.PI / 2 + (i / 7) * Math.PI, wave = i % 2 ? 1 : 0.92; return [Math.sin(a) * r * far * wave, y * r, Math.cos(a) * r * far * wave]; }), low = edge(0.9, -0.1), high = edge(1, 0.06);
  return [...lid(high, [0, r * 0.34, r * 0.1], top, true), ...belt(low, high, 'Sulphur', true), ...lid([...low].reverse(), [0, -r * 0.34, 0], 'Fungus', true)];
};
/** Steps of fungus that wind up around something. */
const stairs = (count: number, from: [turn: number, y: number, far: number], step: [turn: number, y: number, far: number], size: (i: number) => number, top: (i: number) => string = () => 'Cloth'): Face[] =>
  Array.from({ length: count }, (_, i) => placed(placed(shelf(size(i), top(i)), { at: [0, from[1] + step[1] * i, from[2] + step[2] * i], tip: -0.12 }), { turn: from[0] + step[0] * i })).flat();

const wound = (turns: number, count: number, at: (t: number) => [far: number, y: number], from = 0): P[] => Array.from({ length: count + 1 }, (_, i): P => { const t = i / count, [far, y] = at(t), a = from + t * turns * TURN; return [Math.sin(a) * far, y, Math.cos(a) * far]; });
/** A creeper with thorns that point away from the middle. */
const vine = (line: P[], thick: number, thorn: number, material = 'Sap', tips = 'Fungus'): Face[] => [
  ...tube(line, line.map((_, i) => thick * (i === 0 || i === line.length - 1 ? 0.35 : 1)), 5, material),
  ...line.slice(1, -1).flatMap(([x, y, z], i): Face[] => { const far = Math.hypot(x, z) || 1, up = i % 2 ? 0.75 : -0.05, tip: P = [x + (x / far) * thorn, y + thorn * up, z + (z / far) * thorn]; return tube([[x, y, z], tip], [thick * 0.85, 0], 4, tips); }),
];
/** A root that creeps away over the ground. */
const root = (turn: number, far: number, thick: number, high = 0.35, material = 'Sap'): Face[] => placed(horn([[0, high, thick * 0.5], [0.05, high * 0.4, far * 0.5], [-0.06, 0.02, far]], thick, thick * 0.15, material, 5, 5), { turn });
const drop = (at: P, size: number, material: string): Face[] => gem(at, plus(at, [0, -size * 2.6, 0]), size, material, 5, 0.75);
const ball = ([x, y, z]: P, r: number, material: string, sides = 8): Face[] => placed([...lathe(sides, [[r * 0.6, -r * 0.8], [r * 0.95, -r * 0.3], [r * 0.95, r * 0.3], [r * 0.6, r * 0.8]], material), ...lid(ring(sides, r * 0.6, r * 0.8), [0, r, 0], material, true), ...lid(ring(sides, r * 0.6, -r * 0.8).reverse(), [0, -r, 0], material, true)], { at: [x, y, z] });

/** Where the land has gone bad: a dark puddle with lobes and yellow threads. It reaches as far on all four sides, so that it stays in the middle. */
const stain = (r: number, seed = 1, threads = 7): Face[] => {
  const edge = (far: number, y: number): P[] => around(20, (a, i) => { const wave = i % 5 === 0 ? 1 : 0.84 + 0.13 * Math.sin(i * 2.3 + seed * 1.9); return [Math.sin(a) * r * far * wave, y, Math.cos(a) * r * far * wave]; });
  return [
    ...belt(edge(1, 0), edge(0.93, 0.05), 'Stain', true), ...belt(edge(0.93, 0.05), edge(0.72, 0.07), 'Stain', true), ...lid(edge(0.72, 0.07), [0, 0.08, 0], 'Sap', true),
    ...Array.from({ length: threads }, (_, i) => placed(tube([[0, 0.07, r * 0.35], [r * 0.09, 0.08, r * 0.56], [-r * 0.05, 0.075, r * 0.74], [r * 0.03, 0.045, r * 0.92]], [0.022, 0.03, 0.024, 0.008].map((t) => t * (0.6 + r * 0.6)), 4, 'Sulphur'), { turn: seed + (i / threads) * TURN })).flat(),
  ];
};
const SPOTS = [[0.55, 0.13], [2.4, 0.11], [4.1, 0.15], [5.2, 0.1]];
/** Small ones that come up at the edge of a stain. */
const sprouts = (r: number, seed = 0, top = 'Cloth'): Face[] => SPOTS.flatMap(([a, size], i) => { const t = a + seed, far = r * (0.78 + (i % 2) * 0.08); return toadstool([Math.sin(t) * far, 0.04, Math.cos(t) * far], size * 1.7, size, [Math.sin(t) * size * 0.5, Math.cos(t) * size * 0.5], { top: i % 2 ? 'Sulphur' : top }); });

/** One side's wings of a moth, from the shoulder to the side, almost flat. The outlines go around from the root. */
function mothwing(side: 1 | -1, size: number, eyes: boolean): Face[] {
  const fore: [number, number][] = [[0, 0.16], [0.7, 0.62], [1.35, 0.86], [1.62, 0.72], [1.4, 0.3], [1.16, 0.06], [0.6, -0.1], [0, -0.12]], hind: [number, number][] = eyes ? [[0, 0], [0.75, 0.05], [1.12, -0.3], [0.98, -0.72], [0.82, -0.98], [0.86, -1.5], [0.62, -1.02], [0.3, -0.72]] : [[0, 0], [0.75, 0.05], [1.08, -0.3], [0.98, -0.72], [0.72, -0.62], [0.55, -0.9], [0.24, -0.62]];
  /** The rim is a wider outline just below, and the colour lies on it. */
  const wing = (line: [number, number][], y: number): Face[] => {
    const mid: [number, number] = [line.reduce((s, [x]) => s + x, 0) / line.length, line.reduce((s, [, z]) => s + z, 0) / line.length], at = (k: number, up: number): P[] => line.map(([x, z]) => [side * (mid[0] + (x - mid[0]) * k) * size, (y + up + x * 0.16) * size, (mid[1] + (z - mid[1]) * k) * size]);
    const top = at(1, 0), inner = at(0.8, 0.035), core: P = [side * mid[0] * size, (y + 0.05 + mid[0] * 0.16) * size, mid[1] * size];
    return [...inner.flatMap((p, i): Face[] => { const n = (i + 1) % inner.length; return [{ corners: [top[i], top[n], inner[n], p], material: 'Fungus' }, { corners: [p, inner[n], core], material: 'Cloth' }]; })];
  };
  const spot = (x: number, z: number, y: number, r: number): Face[] => [['Sap', 1, 0], ['Sulphur', 0.72, 0.012], ['Sap', 0.34, 0.024]].map(([material, k, up]): Face => ({ corners: around(8, (a) => [(side * x + Math.sin(a) * r * (k as number)) * size, (y + x * 0.16 + side * Math.sin(a) * r * (k as number) * 0.16 + (up as number)) * size, (z + Math.cos(a) * r * (k as number)) * size]), material: material as string }));
  const vein = (to: [number, number]): Face[] => tube([[0, 0.05 * size, 0.02 * size], [side * to[0] * size, (0.075 + to[0] * 0.16) * size, to[1] * size]], [0.035 * size, 0.012 * size], 4, 'Sap');
  return [...wing(hind, -0.05), ...wing(fore, 0.04), ...vein([1.3, 0.7]), ...vein([1.1, 0.2]), ...(eyes ? [...spot(1.05, 0.45, 0.12, 0.2), ...spot(0.72, -0.4, 0.03, 0.2)] : spot(1.02, 0.42, 0.12, 0.12))];
}
/** Antennae like feathers. */
const feelers = (size: number): Face[] => pair((s) => { const line = bent([[s * 0.2, 0.4, 0.42], [s * 0.42, 0.72, 0.82], [s * 0.86, 0.62, 1.12]], 5); return [...tube(line, thinning(5, 0.05, 0.02), 4, 'Sap'), ...line.slice(1).flatMap((p, i) => pair((k) => tube([p, plus(p, [s * 0.1 - k * 0.14, 0.02, 0.06 + k * 0.17], 1.1 - i * 0.12)], [0.035, 0], 3, 'Fungus')))]; }).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x * size, y * size, z * size]) }));
/** The long end of a moth, in rings. */
const abdomen = (length: number, light: string, dark: string): Face[] => [0, 1, 2, 3].flatMap((i) => lump([0, 0.5 - i * 0.05, -0.5 - i * length * 0.3], [0.5 - i * 0.09, 0.42 - i * 0.08, length * 0.24], i % 2 ? dark : light, 8, i));
const collar = (r: number, y: number, count: number, out: number, material: string): Face[] => circle(count, (i) => tube([[0, y, r * 0.75], [0, y + (i % 2 ? 0.1 : -0.02), r + out]], [r * 0.32, 0], 4, material));

/** A cloak in rags over a round body, open in front. */
const shroud = (rows: [far: number, y: number, back: number][], open: number, cells: number): Face[] => {
  const at = (r: number, c: number): P => { const [far, y, back] = rows[r], a = open + ((TURN - 2 * open) * c) / cells, torn = r === rows.length - 1 ? (c % 2 ? 0.2 : -0.06) : 0, fold = c % 2 ? 1.05 : 0.97; return [Math.sin(a) * far * fold, y + torn, Math.cos(a) * far * fold - back]; };
  return rows.slice(1).flatMap((_, r) => Array.from({ length: cells }, (_, c): Face => ({ corners: [at(r, c), at(r, c + 1), at(r + 1, c + 1), at(r + 1, c)], material: 'Cloth' })));
};

/** A dead trunk that leans, with stumps of branches. */
const snag = ([x, z]: [number, number], high: number, thick: number, lean: [number, number], material = 'Plum'): Face[] => {
  const line = bent([[x, 0, z], [x + lean[0] * 0.25, high * 0.5, z + lean[1] * 0.25], [x + lean[0], high, z + lean[1]]], 5);
  return [...tube(line, [1.5, 1, 0.85, 0.75, 0.62, 0.4].map((t) => t * thick), 7, material), ...[[2, 1.1], [3, 3.4], [4, 5.3], [5, 0.2], [5, 2.4]].flatMap(([i, a]) => { const from = line[i], out = high * 0.24; return horn([from, plus(from, [Math.sin(a) * out * 0.8, out * 0.25, Math.cos(a) * out * 0.8]), plus(from, [Math.sin(a) * out, out * 1.15, Math.cos(a) * out])], thick * 0.42, 0.01, material, 3, 4); })];
};
/** An opening into the dark with light in its depth, on the front and on the back, since the houses of the right side are turned around. */
const mouth = (wide: number, high: number, front: number, back: number, y = 0.05): Face[] => [[1, front], [-1, back]].flatMap(([s, z]) => placed([
  ...plate([[-wide, 0], [wide, 0], [wide * 0.92, high * 0.6], [wide * 0.2, high], [-wide * 0.7, high * 0.8]], 0.08, 'Tar'), ...plate([[-wide * 0.55, 0], [wide * 0.55, 0], [wide * 0.4, high * 0.5], [-wide * 0.2, high * 0.62]], 0.1, 'Glow'),
  ...tube([[-wide, 0, 0.03], [-wide * 0.95, high * 0.5, 0.05], [-wide * 0.7, high * 0.82, 0.05], [wide * 0.2, high * 1.02, 0.05], [wide * 0.94, high * 0.62, 0.05], [wide, 0, 0.03]], Array(6).fill(wide * 0.17), 5, 'Violet'),
], { at: [0, y, z], turn: s > 0 ? 0 : Math.PI }));
const eyeball = (r: number): Face[] => [
  ...lathe(12, [[r * 0.5, -r * 0.86], [r * 0.92, -r * 0.4], [r, 0.05 * r], [r * 0.88, r * 0.46], [r * 0.6, r * 0.79]], 'Fungus'), ...belt(ring(12, r * 0.6, r * 0.79), ring(12, r * 0.3, r * 0.95), 'Sulphur', true), ...lid(ring(12, r * 0.3, r * 0.95), [0, r, 0], 'Tar', true), ...lid(ring(12, r * 0.5, -r * 0.86).reverse(), [0, -r, 0], 'Fungus', true),
];
const cocoon = (high: number, thick: number): Face[] => [
  ...lathe(9, [[0.02, 0], [thick * 0.55, high * 0.12], [thick, high * 0.36], [thick * 0.95, high * 0.58], [thick * 0.6, high * 0.82], [thick * 0.12, high]], 'Fungus', 0.12),
  ...tube(wound(3, 26, (t) => [thick * (0.42 + 0.64 * Math.sin(Math.PI * (0.1 + t * 0.78))), high * (0.1 + t * 0.76)]), thinning(26, 0.045, 0.035), 4, 'Cloth'),
];
/** A pool with a soft rim. */
const pool = (r: number, y: number, wet: string, rim: string): Face[] => [...belt(ring(14, r * 1.32, 0.03), ring(14, r * 1.18, y + 0.07), 'Plum', true), ...belt(ring(14, r * 1.18, y + 0.07), ring(14, r, y + 0.05), rim, true), ...belt(ring(14, r, y + 0.05), ring(14, r * 0.94, y), 'Plum', true), ...lid(ring(14, r * 0.94, y), [0, y, 0], wet, true)];
const bubbles = (list: [x: number, z: number, r: number][], y: number, material: string): Face[] => list.flatMap(([x, z, r]) => [...lathe(7, [[r, 0], [r * 0.85, r * 0.55]], material), ...lid(ring(7, r * 0.85, r * 0.55), [0, r * 0.9, 0], material, true)].map((f) => ({ ...f, corners: f.corners.map((p) => plus(p, [x, y, z])) })));
/** An arm out of the mud, whose tip has the team's colour. */
const arm = ([x, z]: [number, number], turn: number, high: number, thick: number, curl = 1): Face[] => {
  const line = Array.from({ length: 11 }, (_, i): P => { const t = i / 10, a = t * 2.6 * curl; return [0, high * (Math.sin(Math.min(a, 2.9)) * 0.62 + t * 0.38), high * 0.42 * (1 - Math.cos(a)) * t ** 0.5]; }), wide = thinning(10, thick, thick * 0.12);
  return placed([...tube(line.slice(0, 6), wide.slice(0, 6), 6, 'Violet'), ...tube(line.slice(5), wide.slice(5), 6, 'Cloth'), ...[1, 2, 3, 4].flatMap((i) => pair((s) => ball(plus(line[i], [s * wide[i] * 0.5, 0, wide[i] * 0.72]), wide[i] * 0.36, 'Fungus', 5)))], { at: [x, 0, z], turn });
};

/** An axle with two round slices of a rotten trunk. */
const wheels = (face: string): Face[] => [...tube([[-1.7, 0, 0], [1.7, 0, 0]], [0.09, 0.09], 5, 'Sap'), ...pair((s) => placed([...belt(ring(12, 0.62, -0.13), ring(12, 0.62, 0.13), 'Plum', true), ...lid(ring(12, 0.62, 0.13), [0, 0.18, 0], face, true), ...lid(ring(12, 0.62, -0.13).reverse(), [0, -0.18, 0], face, true), ...circle(5, () => tube([[0, 0.17, 0.16], [0, 0.15, 0.52]], [0.07, 0.05], 4, 'Violet')), ...ball([0, 0.13, 0], 0.17, 'Sulphur', 6)], { at: [s * 1.7, 0, 0], roll: -s * Math.PI / 2 }))];

const UNITS: Record<string, Face[]> = {
  /** For the head of Rotwood: one great cap that has slipped to the back, and steps down both sides. */
  rotcrown: [
    ...placed(cap(1.12, 0.62), { at: [0.12, 0.42, -0.3], tip: -0.5, roll: -0.2 }), ...toadstool([0.62, 0.3, 0.2], 0.42, 0.34, [0.24, 0.1], { top: 'Sulphur' }), ...horn([[-0.5, 0.4, 0.1], [-0.95, 0.8, 0.1], [-0.9, 1.4, 0.2]], 0.15, 0.01, 'Plum', 4, 5), ...horn([[-0.75, 0.62, 0.1], [-1.15, 0.72, 0.3], [-1.3, 1.0, 0.45]], 0.09, 0.01, 'Plum', 3, 4),
  ],
  rotsteps: pair((s) => [0, 1, 2].flatMap((i) => placed(placed(shelf(0.46 - i * 0.07, 'Sulphur'), { at: [0, 0.35 + i * 0.42, 0.72 - i * 0.05], roll: 0.1 * s }), { turn: s * (1.5 + i * 0.42) }))),
  thorns: [
    ...vine(wound(1, 12, (t) => [1.16, -0.05 + 0.35 * Math.sin(t * TURN)]), 0.1, 0.5), ...vine(wound(1, 12, (t) => [1.18, 0.4 + 0.4 * Math.sin(t * TURN + 2.5)], 0.6), 0.11, 0.55), ...vine(wound(1, 10, (t) => [0.92, 1.0 + 0.22 * Math.sin(t * TURN + 4.4)], 0.3), 0.1, 0.5),
  ],
  blooms: [2.0, 3.14, 4.28].flatMap((a, i) => placed(placed(blossom(i === 1 ? 0.95 : 0.8), { at: [0, i === 1 ? 0.8 : 0.5, i === 1 ? 0.85 : 1.05], tip: i === 1 ? 0.6 : 0.95 }), { turn: a })),
  /** Two lights on stalks that hang in front of the face, and the rags around the back. */
  gloomcloak: [...shroud([[0.1, 2.1, 0.3], [0.86, 1.78, 0.1], [1.14, 1.1, 0.08], [1.2, 0.3, 0.12]], 0.85, 14), ...pair((s) => { const line = bent([[s * 0.22, 1.85, 0.1], [s * 0.6, 2.62, 0.5], [s * 0.72, 2.2, 1.25]], 6); return [...tube(line, thinning(6, 0.09, 0.04), 5, 'Sap'), ...ball(line[6], 0.2, 'Glow', 7)]; })],
  /** A cloak, and a stiff collar like the leaves of a flower around the back of the head. */
  heraldhood: [...shroud([[0.34, 0.3, 0.25], [0.85, 0.1, 0.2], [1.12, -0.45, 0.25], [1.2, -0.95, 0.45]], 0.95, 12), ...[-1.3, -0.65, 0, 0.65, 1.3].flatMap((a, i) => placed(placed(plate([[0, 1.25 - Math.abs(a) * 0.2], [-0.26, 0.7], [-0.13, 0], [0.13, 0], [0.26, 0.7]], 0.06, i % 2 ? 'Violet' : 'Cloth', 0.04), { at: [0, 0.1, 0.42], tip: 0.5 }), { turn: Math.PI + a }))],
  /** Stands beside the hand and ends in a ball full of spores. */
  sporestaff: [
    ...tube([[0, -0.95, 0.1], [0.08, -0.2, 0], [-0.06, 0.6, 0.06], [0.06, 1.25, 0]], [0.06, 0.085, 0.08, 0.1], 6, 'Sap'), ...ball([0.06, 1.72, 0], 0.42, 'Glow', 9), ...circle(4, () => horn([[0, 1.1, 0.06], [0, 1.45, 0.62], [0, 2.12, 0.34]], 0.09, 0.01, 'Violet', 5, 5)).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x + 0.06, y, z]) })),
    ...[0.3, 2.2, 4.4].flatMap((a, i) => ball([0.06 + Math.sin(a) * 0.62, 2.1 + i * 0.16, Math.cos(a) * 0.62], 0.08, 'Sulphur', 5)),
  ],
  ashleft: mothwing(1, 1.45, false), ashright: mothwing(-1, 1.45, false), duskleft: mothwing(1, 1.5, true), duskright: mothwing(-1, 1.5, true),
  feelers: feelers(1), greatfeelers: feelers(1.3),
  ashbody: [...abdomen(1.5, 'Fungus', 'Plum'), ...collar(0.62, 0.72, 11, 0.3, 'Fungus')], duskbody: [...abdomen(1.9, 'Plum', 'Sulphur'), ...collar(0.66, 0.74, 13, 0.42, 'Sulphur')],
  wheels: wheels('Fungus'), greatwheels: wheels('Cloth'),
  backcaps: [...toadstool([0, 0, 0.1], 0.3, 0.62, [0.16, -0.12]), ...toadstool([0.3, -0.05, 0.62], 0.2, 0.3, [0.16, 0.06], { top: 'Sulphur' }), ...toadstool([-0.32, -0.05, 0.4], 0.2, 0.34, [-0.2, 0.06])],
  rumpcaps: [...toadstool([-0.06, 0, 0], 0.24, 0.5, [-0.14, -0.14]), ...toadstool([0.3, -0.06, 0.3], 0.16, 0.25, [0.14, 0], { top: 'Sulphur' })],
  /** Bark that has split along the flanks of a starved animal. */
  barkribs: [-0.55, -0.15, 0.25, 0.65].flatMap((z) => pair((s) => horn([[s * 0.12, 0.42, z], [s * 0.62, 0.05, z + 0.04], [s * 0.3, -0.52, z + 0.12]], 0.075, 0.03, 'Violet', 5, 4))),
  /** Its cap has rotted through, which no other hat has. */
  prophetcap: [...cap(1.42, 0.85, 'Cloth', 13), ...lathe(13, [[1.36, 0.02], [1.47, 0.12], [1.36, 0.26]], 'Sulphur'), ...[[0.5, 0.95, 0.2], [2.3, 0.85, 0.24], [3.9, 0.95, 0.18], [5.2, 0.7, 0.22]].flatMap(([a, r, size]) => [...lump([Math.sin(a) * r, 0.58, Math.cos(a) * r], [size * 1.35, size * 0.8, size * 1.35], 'Sulphur', 7), ...lump([Math.sin(a) * r * 1.04, 0.66, Math.cos(a) * r * 1.04], [size, size * 0.8, size], 'Plum', 7)]), ...lathe(8, [[0.62, -0.18], [0.5, 0.2]], 'Fungus'), ...circle(9, (i) => drop([0, 0.0, 1.28], 0.06 + (i % 3) * 0.02, 'Sulphur')), ...toadstool([-0.35, 0.74, -0.25], 0.3, 0.3, [-0.12, -0.1], { top: 'Sulphur' })],
  /** An open book whose pages glow, on the arm. */
  gospel: pair((s) => [...placed(plate([[-0.32, -0.42], [0.32, -0.42], [0.32, 0.42], [-0.32, 0.42]], 0.06, 'Sap'), { at: [s * 0.3, 0.04, 0], tip: -Math.PI / 2, roll: 0 }), ...placed(plate([[-0.27, -0.36], [0.27, -0.36], [0.27, 0.36], [-0.27, 0.36]], 0.07, 'Glow'), { at: [s * 0.3, 0.1, 0], tip: -Math.PI / 2 })]).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y + Math.abs(x) * 0.3, z]) })),
  prophetstole: shroud([[0.24, 0.16, 0.02], [0.64, -0.04, 0.05], [0.8, -0.62, 0.1]], 0.5, 12),
  /** A veil of mist that trails behind. */
  veil: [...shroud([[0.06, 1.42, 0.12], [0.56, 1.28, 0.16], [0.96, 0.8, 0.22], [1.1, 0.15, 0.36], [0.98, -0.4, 0.65]], 1.2, 12), ...[-0.7, -0.25, 0.25, 0.7].flatMap((x, i) => horn([[x, -0.1, -0.6], [x * 1.25, -0.6, -1.35], [x * 0.8, -0.35 + (i % 2) * 0.3, -2.3]], 0.3, 0.01, i % 2 ? 'Mist' : 'Fungus', 6, 6))],
  /** Two more arms and the mud that all three come out of. */
  mirearms: [...stain(4.4, 2, 5).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y * 6, z]) })), ...arm([2.3, 0.9], 0.5, 9, 1.5), ...arm([-2.2, -0.7], -0.4, 11.5, 1.6, 0.9)],
  armcaps: [...placed(shelf(2.7), { at: [0, 0, 0.4], turn: -1.2 }), ...placed(shelf(2.1, 'Sulphur'), { at: [0, -1.7, -0.3], turn: 1.4 }), ...placed(shelf(2.6), { at: [0, 1.5, -0.3], turn: 2.4 })],

  /** The heart of the oldest tree shines through a hole, on both sides because soldiers walk both ways. */
  hearthollow: [
    ...pair((s) => placed([...placed(plate([[0, 0.62], [-0.34, 0.3], [-0.3, -0.3], [0, -0.62], [0.32, -0.25], [0.3, 0.32]], 0.08, 'Amber', 0.1), { at: [0, 0.95, 1.14] }), ...tube(around(8, (a) => [Math.sin(a) * 0.4, 0.95 + Math.cos(a) * 0.72, 1.16]).concat([[0, 1.67, 1.16]]), Array(9).fill(0.12), 5, 'Sap')], { turn: s * 1.42 })),
    ...stairs(4, [2.4, 1.72, 0.92], [0.5, -0.36, 0.08], (i) => 0.6 + (i % 2) * 0.12), ...stairs(2, [-0.95, 1.3, 1.02], [-0.0, -0.5, 0.05], () => 0.42, () => 'Sulphur'), ...stairs(2, [0.95, 1.5, 1.0], [0.0, -0.55, 0.05], () => 0.42, () => 'Sulphur'),
  ],
  rootcrown: [
    ...[[0.5, 1.25, 1.5], [1.7, 1.45, 1.15], [2.9, 1.2, 1.6], [4.2, 1.5, 1.2], [5.4, 1.3, 1.5]].flatMap(([a, far, high], i) => placed([...horn([[0, 0.2, 0.35], [0.1, high * 0.35, far * 0.75], [0, high, far]], 0.24, 0.02, 'Sap', 5, 6), ...horn([[0.05, high * 0.34, far * 0.66], [0.4, high * 0.6, far * 0.9], [0.62, high * 1.05, far * 0.8]], 0.12, 0.01, 'Sap', 3, 4), ...(i % 2 ? drop([0, high * 0.3, far * 0.85], 0.12, 'Amber') : [])], { turn: a })),
    ...placed(cap(0.82, 0.55), { at: [0, 0.35, -0.1], tip: -0.25 }), ...toadstool([0.3, 0.6, -0.4], 0.35, 0.36, [0.2, -0.15], { top: 'Sulphur' }),
  ],
  roottrain: [2.2, 2.68, 3.14, 3.6, 4.08].flatMap((a, i) => root(a, 2.3 + (i % 2) * 0.55, 0.32, 0.55, i % 2 ? 'Plum' : 'Sap')).concat([2.45, 3.4, 3.85].flatMap((a, i) => toadstool([Math.sin(a) * (1.7 + i * 0.1), 0.1, Math.cos(a) * (1.7 + i * 0.1)], 0.35, 0.34 + (i % 2) * 0.08, [0, -0.1], { top: i === 1 ? 'Cloth' : 'Sulphur' }))),
};

/** A flower that smells of meat: fat petals around a yellow throat. */
function blossom(r: number): Face[] {
  return [
    ...circle(5, () => { const rows: [number, number, number][] = [[0.22, 0.05, 0.16], [0.6, 0.2, 0.42], [0.92, 0.12, 0.34], [1.06, -0.04, 0.08]], at = (k: number, s: number): P => [s * rows[k][2] * r, (rows[k][1] - s * s * 0.1) * r, rows[k][0] * r]; return [0, 1, 2].flatMap((k) => [-1, 0].map((s): Face => ({ corners: [at(k + 1, s), at(k + 1, s + 1), at(k, s + 1), at(k, s)], material: 'Cloth', solid: true }))); }),
    ...lathe(9, [[r * 0.36, 0], [r * 0.4, r * 0.2], [r * 0.26, r * 0.24]], 'Sulphur'), ...lid(ring(9, r * 0.26, r * 0.22), [0, r * 0.05, 0], 'Tar', true),
  ];
}

const CORNERS = [0.785, 2.356, 3.927, 5.498];
const BUILDINGS: Record<string, Face[]> = {
  castle: [
    ...stain(2.1, 1, 11),
    ...leaning([
      ...lathe(11, [[1.16, 0.02], [0.9, 0.4], [0.76, 1.0], [0.66, 1.9], [0.6, 2.7], [0.4, 3.6], [0.24, 4.6]], 'Plum', 0.1), ...[0, Math.PI].flatMap((from) => tube(wound(1.6, 26, (t) => [1.06 - t * 0.54, 0.25 + t * 3.1], from), thinning(26, 0.17, 0.07), 5, 'Violet')),
      ...mouth(0.48, 1.1, 0.95, -0.95), ...stairs(6, [0.9, 1.3, 0.64], [1.35, 0.2, -0.02], () => 0.46, (i) => (i % 2 ? 'Sulphur' : 'Cloth')),
      ...placed(cap(1.36, 0.6, 'Cloth', 14), { at: [0, 2.3, 0], roll: 0.14 }), ...circle(14, (i) => drop([0, 2.27, 1.24], 0.06 + (i % 3) * 0.03, i % 2 ? 'Sulphur' : 'Violet')), ...placed(cap(0.86, 0.5, 'Cloth', 12), { at: [-0.04, 3.55, 0], roll: -0.12 }), ...circle(9, (i) => drop([0, 3.52, 0.76], 0.05 + (i % 2) * 0.03, 'Sulphur')), ...placed(cap(0.5, 0.6, 'Cloth', 10), { at: [-0.06, 4.6, 0], roll: 0.3 }), ...circle(5, (i) => horn([[0, 3.95, 0.2], [0, 4.25, 0.78], [0, 4.85 + (i % 2) * 0.25, 0.74]], 0.09, 0.01, 'Sap', 5, 5)), ...ball([-0.26, 5.28, 0], 0.18, 'Glow'),
    ], 0.13, -0.02),
    ...CORNERS.flatMap((a) => root(a + 0.35, 1.75, 0.3, 0.7)), ...[0.2, 3.4].flatMap((a) => root(a + 0.5, 1.6, 0.2, 0.5, 'Violet')),
    ...toadstool([-1.35, 0, -0.95], 1.75, 0.66, [-0.3, -0.1], { stem: 'Violet' }), ...toadstool([1.35, 0, 1.15], 1.2, 0.56, [0.25, 0.15], { stem: 'Violet' }), ...toadstool([-0.75, 0, 1.6], 0.55, 0.36, [-0.12, 0.1], { top: 'Sulphur' }), ...toadstool([0.75, 0, -1.6], 0.6, 0.38, [0.12, -0.1], { top: 'Sulphur' }), ...toadstool([1.75, 0, 0.3], 0.5, 0.3, [0.1, 0]), ...toadstool([-1.75, 0, 0.1], 0.5, 0.3, [-0.1, 0]),
  ],
  /** A fallen hollow stump that holds amber. */
  hoard: [
    ...stain(0.9, 3, 5), ...leaning([...belt(ring(9, 0.7, 0.04), ring(9, 0.56, 0.52), 'Plum', true), ...belt(ring(9, 0.56, 0.52), ring(9, 0.44, 0.55), 'Fungus', true), ...belt(ring(9, 0.44, 0.55), ring(9, 0.4, 0.34), 'Sap', true), ...lid(ring(9, 0.41, 0.4), [0, 0.5, 0], 'Amber', true)], 0.12),
    ...circle(6, (i) => gem([0.05, 0.4, 0.16], [0.05, 0.72 + (i % 3) * 0.14, 0.32], 0.13, i % 2 ? 'Glow' : 'Amber', 5)), ...gem([0.06, 0.4, 0], [0.12, 1.1, 0], 0.17, 'Amber', 6), ...stairs(4, [0.6, 0.3, 0.56], [1.57, 0.05, 0], () => 0.36), ...CORNERS.flatMap((a) => root(a, 0.85, 0.12, 0.2)), ...gem([0.5, 0.1, 0.66], [0.78, 0.24, 0.5], 0.09, 'Amber', 5), ...gem([-0.6, 0.1, -0.5], [-0.44, 0.32, -0.7], 0.09, 'Amber', 5),
  ],
  grove: [
    ...stain(0.97, 1), ...snag([-0.35, -0.3], 1.7, 0.17, [-0.35, -0.05]), ...snag([0.42, -0.1], 1.25, 0.15, [0.4, -0.12], 'Sap'), ...snag([-0.05, 0.48], 0.85, 0.13, [0.1, 0.25]),
    ...placed(stairs(4, [0.4, 0.42, 0.13], [1.5, 0.24, -0.01], (i) => 0.34 - i * 0.02, (i) => (i % 2 ? 'Sulphur' : 'Cloth')), { at: [-0.42, 0, -0.3] }), ...placed(stairs(3, [1.2, 0.35, 0.12], [2.1, 0.22, 0], () => 0.3, (i) => (i % 2 ? 'Sulphur' : 'Cloth')), { at: [0.5, 0, -0.13] }),
    ...toadstool([-0.62, 0.04, 0.5], 0.42, 0.3, [-0.08, 0.08]), ...toadstool([0.62, 0.04, 0.5], 0.3, 0.22, [0.08, 0.06]), ...toadstool([0.15, 0.04, -0.68], 0.36, 0.26, [0.05, -0.1]), ...sprouts(0.97, 1),
  ],
  choked: [
    ...stain(0.97, 2), ...leaning([...lathe(8, [[0.42, 0.02], [0.28, 0.35], [0.24, 0.9], [0.3, 1.25]], 'Plum', 0.15), ...circle(4, (i) => horn([[0, 1.1, 0.12], [0, 1.4, 0.42], [0, 1.85 + (i % 2) * 0.2, 0.5]], 0.13, 0.01, 'Plum', 4, 5), 0.4),
      ...vine(wound(2.6, 26, (t) => [0.66 - t * 0.26, 0.14 + t * 1.3]), 0.075, 0.26), ...vine(wound(2.2, 22, (t) => [0.6 - t * 0.2, 0.2 + t * 1.2], 2.6), 0.065, 0.24, 'Violet'),
      ...[0.3, 1.9, 3.44, 5.0].flatMap((a, i) => placed(placed(blossom(0.44), { at: [0, 0.72 + (i % 2) * 0.42, 0.46], tip: 0.7 }), { turn: a })), ...placed(blossom(0.52), { at: [0, 1.42, 0], tip: 0.1 })], 0.14, 0.03),
    ...[0.5, 2.5, 3.7, 5.6].flatMap((a) => placed(vine([[0, 0.05, 0.4], [0.05, 0.32, 0.55], [0, 0.36, 0.72], [-0.06, 0.05, 0.86]], 0.07, 0.2), { turn: a })), ...sprouts(0.97, 1.4),
  ],
  hollow: [
    ...stain(0.97, 4, 9), ...leaning([
      ...lathe(10, [[0.72, 0.02], [0.52, 0.35], [0.46, 0.85], [0.52, 1.3], [0.36, 1.55]], 'Plum', 0.1), ...pair((s) => placed([...placed(plate([[0, 0.5], [-0.26, 0.24], [-0.24, -0.3], [0, -0.44], [0.26, -0.26], [0.22, 0.26]], 0.1, 'Tar'), { at: [0, 0.72, 0.5] }), ...placed(gem([0, -0.3, 0], [0, 0.36, 0], 0.2, 'Amber', 6, 0.55), { at: [0, 0.7, 0.52] }), ...gem([-0.02, 0.62, 0.62], [0, 0.86, 0.64], 0.08, 'Glow', 5, 0.5), ...tube(around(8, (a) => [Math.sin(a) * 0.32, 0.74 + Math.cos(a) * 0.52, 0.53]).concat([[0, 1.26, 0.53]]), Array(9).fill(0.08), 5, 'Violet')], { turn: s > 0 ? 0 : Math.PI })),
      ...[0.6, 1.6, 2.5, 3.75, 4.7, 5.7].flatMap((a, i) => placed([...horn([[0, 1.35, 0.2], [0.05, 1.6, 0.62], [0, 2.1 + (i % 2) * 0.25, 0.76]], 0.15, 0.015, 'Sap', 5, 5), ...horn([[0.02, 1.62, 0.56], [0.22, 1.8, 0.68], [0.34, 2.12, 0.62]], 0.07, 0.01, 'Sap', 3, 4)], { turn: a })),
      ...placed(cap(0.56, 0.42), { at: [0, 1.5, 0] }), ...ball([0, 2.0, 0], 0.13, 'Glow'), ...stairs(4, [1.1, 0.95, 0.44], [1.57, 0.02, 0], (i) => 0.42 - (i % 2) * 0.06), ...stairs(4, [1.75, 0.5, 0.48], [1.57, 0.04, 0], () => 0.27, () => 'Sulphur'),
    ], 0.12, -0.02), ...[0.6, 1.5, 2.5, 3.7, 4.7, 5.7].flatMap((a) => root(a, 0.92, 0.17, 0.38)),
  ],
  door: doorway(1.35, 0.4, 1),
  /** Taller than the dim one, under a crown of tendrils that hold lights. */
  greatdoor: [...doorway(1.6, 0.44, 2), ...[-2, -1, 0, 1, 2].flatMap((k) => { const s = k % 2 ? 1 : -1, high = 2.45 - Math.abs(k) * 0.26, line = bent([[k * 0.22, 1.5 - Math.abs(k) * 0.16, 0], [k * 0.4, 1.95 - Math.abs(k) * 0.1, s * 0.12], [k * 0.36, high, s * 0.3]], 6); return [...tube(line, thinning(6, 0.12, 0.03), 6, k % 2 ? 'Sap' : 'Violet'), ...(k % 2 ? [] : ball(plus(line[6], [0, -0.05, s * 0.06]), 0.14, 'Glow', 7))]; })],
  nursery: [
    ...stain(0.97, 2), ...pair((s) => tube(bent([[s * 0.72, 0.02, -0.12], [s * 0.82, 0.95, -0.05], [s * 0.1, 1.62, 0]], 7), thinning(7, 0.17, 0.08), 6, 'Sap')), ...tube([[0, 1.62, 0], [0.02, 1.4, 0.02]], [0.06, 0.05], 5, 'Fungus'),
    ...placed(cocoon(1.18, 0.36), { at: [0.12, 0.26, 0.04], roll: 0.1 }), ...placed(cocoon(0.55, 0.17), { at: [-0.6, 0.05, 0.5], roll: 0.25 }), ...placed(cocoon(0.5, 0.16), { at: [0.6, 0.05, -0.5], roll: -0.25 }),
    ...placed([...pair((s) => mothwing(s, 0.42, false)), ...lump([0, 0.05, 0], [0.09, 0.08, 0.26], 'Plum', 6)], { at: [0.03, 1.68, 0.02], turn: 0.25, tip: 0.1 }), ...sprouts(0.97, 0.3),
  ],
  hatchery: [
    ...stain(0.97, 5), ...[0.5, 2.1, 3.6, 5.2].flatMap((a) => placed(horn([[0, 0.02, 0.82], [0, 0.62, 0.86], [0, 1.0, 0.3]], 0.15, 0.06, 'Sap', 6, 6), { turn: a })),
    ...leaning([...lathe(11, [[0.2, 0.12], [0.44, 0.35], [0.54, 0.75], [0.46, 1.1], [0.36, 1.28]], 'Fungus', 0.1), ...circle(6, (i) => tube([[0, 1.2, 0.36], [0, 1.52 + (i % 2) * 0.14, 0.52]], [0.17, 0], 4, 'Fungus')), ...lid(ring(11, 0.36, 1.27), [0, 1.2, 0], 'Tar', true), ...tube(wound(2.4, 26, (t) => [0.38 + 0.2 * Math.sin(Math.PI * (0.1 + t * 0.8)), 0.25 + t * 0.85]), thinning(26, 0.06, 0.05), 4, 'Cloth')], 0.06),
    ...placed([...pair((s) => mothwing(s, 0.68, true)), ...lump([0, 0.06, 0.05], [0.15, 0.15, 0.36], 'Plum', 7), ...collar(0.14, 0.1, 9, 0.12, 'Sulphur'), ...placed(feelers(0.36), { at: [0, 0, 0.1] })], { at: [0.1, 1.55, 0.05], tip: -0.12 }), ...placed(cocoon(0.62, 0.19), { at: [-0.62, 0.05, 0.52], roll: 0.2 }), ...placed(cocoon(0.62, 0.19), { at: [0.62, 0.05, -0.52], roll: -0.2 }), ...sprouts(0.97, 2.2),
  ],
  tarpit: [...stain(0.97, 3), ...placed(pool(0.5, 0.2, 'Tar', 'Cloth'), { at: [-0.12, 0, -0.05] }), ...placed(bubbles([[0.1, 0.12, 0.13], [-0.22, 0.08, 0.09], [-0.02, -0.25, 0.1], [0.28, -0.12, 0.07]], 0.19, 'Violet'), { at: [-0.12, 0, -0.05] }), ...[0.4, 1.7, 3.0, 4.3, 5.5].flatMap((a, i) => placed(horn([[0, 0.05, 0.68], [0, 0.5, 0.82], [0, 0.8 + (i % 2) * 0.2, 0.52]], 0.12, 0.01, i % 2 ? 'Violet' : 'Sap', 5, 5), { at: [-0.12, 0, -0.05], turn: a })), ...sprouts(0.97, 0.8)],
  boiler: [
    ...stain(0.97, 6), ...pool(0.62, 0.22, 'Amber', 'Cloth'), ...circle(7, (i) => gem([0, 0.18, 0.5], [0, 0.42 + (i % 2) * 0.14, 0.46], 0.1, i % 2 ? 'Glow' : 'Amber', 5)),
    ...pair((s) => { const line = bent([[s * 0.72, 0.03, s * -0.5], [s * 0.98, 0.7, s * -0.56], [s * 0.74, 1.45, s * -0.5]], 6); return [...tube(line, [0.24, 0.2, 0.17, 0.15, 0.14, 0.15, 0.19], 7, 'Violet'), ...lathe(7, [[0.2, 0], [0.27, 0.1], [0.13, 0.12]], 'Cloth').map((f) => ({ ...f, corners: f.corners.map((p) => plus(p, line[6])) })), ...[[0.0, 0.32, 0.15], [0.1, 0.58, 0.2], [0.02, 0.92, 0.13]].flatMap(([x, y, r]) => lump(plus(line[6], [x * s, y, 0]), [r, r * 0.9, r], 'Mist', 6, r * 10))]; }), ...sprouts(0.97, 1.2),
  ],
  kennel: [
    ...stain(0.97, 2, 5),
    ...placed([...Array.from({ length: 8 }, (_, i): Face => { const at = (k: number, z: number, r: number): P => { const a = -Math.PI / 2 + (k / 8) * Math.PI; return [Math.sin(a) * r, Math.cos(a) * r * 1.1 + 0.05, z]; }; return { corners: [at(i, 0.58, 0.46), at(i + 1, 0.58, 0.46), at(i + 1, -0.58, 0.5), at(i, -0.58, 0.5)], material: 'Plum' }; }), ...pair((s) => placed([...lid(around(12, (a) => [Math.sin(a) * 0.4, Math.max(0, Math.cos(a) * 0.45) + 0.05, 0]), [0, 0.2, 0], 'Tar'), ...tube(Array.from({ length: 9 }, (_, i): P => { const a = -Math.PI / 2 + (i / 8) * Math.PI; return [Math.sin(a) * 0.45, Math.cos(a) * 0.49 + 0.05, 0.03]; }), Array(9).fill(0.07), 4, 'Fungus')], { at: [0, 0, s * 0.57], turn: s > 0 ? 0 : Math.PI })), ...placed(cap(0.56, 0.36), { at: [0.05, 0.6, 0.05], roll: 0.15 }), ...placed(cap(0.34, 0.24, 'Sulphur'), { at: [-0.25, 0.62, -0.42], roll: 0.35 })], { at: [-0.12, 0, -0.1], turn: 0.35 }),
    ...[0.35, 0.95, 1.55, 2.2, 2.85, 3.5, 4.2, 4.8, 5.4].flatMap((a, i) => gnawed([Math.sin(a) * 0.84, Math.cos(a) * 0.84], 0.55 + (i % 3) * 0.16, [Math.sin(a + 0.9) * 0.14, Math.cos(a + 0.9) * 0.14])),
  ],
  chapel: [
    ...stain(0.97, 4), ...leaning([
      ...lathe(9, [[0.62, 0.03], [0.48, 0.3], [0.4, 0.85], [0.3, 1.25]], 'Fungus', 0.12), ...mouth(0.27, 0.78, 0.52, -0.52), ...pair((s) => ball([s * 0.42, 0.72, 0.12], 0.1, 'Glow', 6)), ...pair((s) => ball([s * 0.42, 0.72, -0.12], 0.1, 'Glow', 6)),
      ...lathe(12, [[0.22, 1.2], [0.6, 1.06]], 'Fungus'), ...lathe(12, [[0.6, 1.06], [0.67, 1.14]], 'Sulphur'), ...lathe(12, [[0.67, 1.14], [0.55, 1.4], [0.36, 1.62], [0.24, 1.84], [0.14, 2.05]], 'Cloth', 0.14), ...lathe(12, [[0.14, 2.05], [0.2, 2.09], [0.08, 2.18]], 'Sulphur'), ...horn([[0, 2.1, 0], [0.02, 2.35, 0], [0.2, 2.5, 0]], 0.09, 0.02, 'Violet', 4, 6), ...ball([0.23, 2.4, 0], 0.09, 'Glow', 6), ...circle(10, (i) => drop([0, 1.08, 0.6], 0.035 + (i % 2) * 0.015, 'Violet')),
    ], -0.12, 0.02), ...toadstool([0.68, 0.03, 0.3], 0.62, 0.34, [0.1, 0.08], { stem: 'Violet' }), ...toadstool([-0.7, 0.03, -0.35], 0.5, 0.3, [-0.06, -0.08], { stem: 'Violet' }), ...toadstool([-0.55, 0.03, 0.62], 0.25, 0.2, [-0.05, 0.05], { top: 'Sulphur' }), ...toadstool([0.55, 0.03, -0.64], 0.25, 0.2, [0.05, -0.05], { top: 'Sulphur' }), ...CORNERS.flatMap((a) => root(a, 0.88, 0.12, 0.22)),
  ],
  eye: [
    ...stain(0.97, 1), ...[0, 2.1, 4.2].flatMap((from) => tube(wound(0.75, 12, (t) => [0.62 - 0.46 * Math.sin(t * Math.PI * 0.62), 0.03 + t * 1.25], from), thinning(12, 0.17, 0.1), 6, from ? 'Violet' : 'Sap')),
    ...placed([...eyeball(0.6), ...circle(7, (i) => petal(0.62, i)), ...circle(5, () => [...tube([[0, 0.38, 0.5], [0.02, 0.0, 0.63], [0, -0.45, 0.52]], [0.05, 0.085, 0.02], 5, 'Glow')], 0.45)], { at: [0.03, 1.72, 0], roll: 0.14 }), ...[0.5, 1.9, 3.4, 5.1].flatMap((a) => drop([Math.sin(a) * 0.42, 1.0 - (a % 1) * 0.4, Math.cos(a) * 0.42], 0.07, 'Glow')), ...circle(3, () => bubbles([[0, 0.55, 0.12]], 0.06, 'Glow'), 0.7), ...sprouts(0.97, 0.9),
  ],
  grief: [
    ...stain(0.97, 5), ...pool(0.6, 0.08, 'Sulphur', 'Plum'), ...leaning([
      ...lathe(8, [[0.5, 0.02], [0.56, 0.35], [0.46, 0.85], [0.28, 1.3], [0.1, 1.68]], 'Sap', 0.2), ...lid(around(8, (a) => [Math.sin(a + 0.8) * 0.1, 1.68, Math.cos(a + 0.8) * 0.1]), [0.02, 1.86, 0], 'Sap', true), ...tube(wound(1.2, 16, (t) => [0.6 - t * 0.38, 0.2 + t * 1.2]), thinning(16, 0.05, 0.03), 4, 'Violet'),
      ...pair((s) => placed(pair((k) => [...placed(gem([-0.15, 0.04 * k, 0], [0.15, -0.04 * k, 0], 0.075, 'Glow', 6, 0.5), { at: [k * 0.18, 0.86, 0.41] }), ...tube([[k * 0.18, 0.84, 0.46], [k * 0.21, 0.5, 0.56], [k * 0.2, 0.12, 0.6]], [0.035, 0.055, 0.07], 5, 'Sulphur')]).concat(tube([[-0.13, 0.5, 0.52], [0, 0.57, 0.53], [0.13, 0.5, 0.52]], [0.02, 0.05, 0.02], 4, 'Tar')), { turn: s > 0 ? 0 : Math.PI })),
      ...placed(cap(0.42, 0.32), { at: [0, 1.3, 0], roll: 0.15 }), ...pair((s) => placed(placed(shelf(0.34), { at: [0, 0.75, 0.46] }), { turn: s * Math.PI / 2 })),
    ], 0.16, 0.0), ...[0.8, 2.3, 3.9, 5.4].flatMap((a) => placed(blossom(0.27), { at: [Math.sin(a) * 0.76, 0.1, Math.cos(a) * 0.76] })),
  ],
  mire: [...stain(0.97, 3, 5), ...pool(0.6, 0.1, 'Tar', 'Violet'), ...arm([0, 0], 0.6, 1.8, 0.27), ...arm([0.42, 0.18], 1.6, 1.15, 0.2), ...arm([-0.4, 0.26], -0.9, 1.3, 0.21), ...arm([-0.24, -0.42], 3.5, 1.2, 0.2), ...arm([0.34, -0.38], 2.5, 1.0, 0.19), ...bubbles([[0.12, 0.38, 0.1], [-0.42, -0.08, 0.08], [0.08, -0.4, 0.09]], 0.09, 'Sulphur'), ...sprouts(0.97, 1.1)],
  spreading: [
    ...stain(0.97, 2, 12), ...circle(6, (i) => horn([[0, 0.1, 0.35], [0.05, 0.62, 0.72], [0, 0.03, 0.92]], 0.09, 0.05, i % 2 ? 'Violet' : 'Sap', 7, 5), 0.3),
    ...lathe(10, [[0.72, 0.05], [0.56, 0.24], [0.4, 0.5], [0.42, 0.72]], 'Plum', 0.15), ...placed(blossom(0.98), { at: [0, 0.68, 0] }), ...placed(blossom(0.62), { at: [0, 0.92, 0], turn: 0.63 }),
    ...circle(5, (i) => { const line = bent([[0, 0.75, 0.16], [0, 1.45, 0.3], [0, 1.62 + (i % 2) * 0.25, 0.66]], 5); return [...tube(line, thinning(5, 0.06, 0.03), 5, 'Sap'), ...ball(line[5], 0.12, 'Glow', 7)]; }, 0.3), ...gem([0, 0.9, 0], [0.05, 2.2, 0], 0.17, 'Glow', 7, 0.4), ...tube(wound(2, 16, (t) => [0.2 - t * 0.12, 0.95 + t * 0.95]), thinning(16, 0.05, 0.02), 4, 'Violet'),
  ],
};

/** The lid of an eye, seen as one of several leaves around it. */
function petal(r: number, i: number): Face[] {
  const rows: [number, number, number][] = [[0.9, -0.55, 0.34], [1.12, -0.05, 0.42], [1.02, 0.5, 0.3], [0.92 + (i % 2) * 0.2, 0.86, 0.02]], at = (k: number, s: number): P => [s * rows[k][2] * r, rows[k][1] * r, (rows[k][0] - s * s * 0.06) * r];
  return [0, 1, 2].flatMap((k) => [-1, 0].map((s): Face => ({ corners: [at(k, s), at(k, s + 1), at(k + 1, s + 1), at(k + 1, s)], material: 'Cloth' })));
}
/** A stake that something has chewed to a point. */
function gnawed([x, z]: [number, number], high: number, lean: [number, number]): Face[] {
  const at = (t: number): P => [x + lean[0] * t, high * t, z + lean[1] * t];
  return [...tube([at(0), at(0.62)], [0.1, 0.085], 6, 'Plum'), ...tube([at(0.6), at(0.72), at(1)], [0.085, 0.045, 0.005], 6, 'Fungus')];
}
/** Two growths that lean on each other and leave a dark opening between them, the same from both sides. */
function doorway(high: number, wide: number, seed: number): Face[] {
  const side = (s: 1 | -1) => bent([[s * wide * 1.35, 0.02, s * 0.12], [s * wide * 1.5, high * 0.62, s * -0.05], [s * wide * -0.35, high * 1.12, s * 0.08]], 8);
  return [
    ...stain(0.97, seed), ...pair((s) => tube(side(s), [0.26, 0.21, 0.19, 0.17, 0.15, 0.13, 0.11, 0.08, 0.02], 7, s > 0 ? 'Violet' : 'Plum')),
    ...plate([[-wide * 1.2, 0.04], [wide * 1.2, 0.04], [wide * 1.3, high * 0.55], [wide * 0.6, high * 0.92], [-wide * 0.6, high * 0.92], [-wide * 1.3, high * 0.55]], 0.05, 'Tar'),
    ...pair((s) => placed([0.86, 0.56, 0.26].flatMap((k, i) => plate(around(9, (a) => [Math.sin(a + i) * wide * k, Math.cos(a + i) * high * 0.4 * k, 0]).map(([x, y]) => [x, y] as [number, number]).reverse(), 0.02, ['Plum', 'Tar', 'Glow'][i]).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y, z + i * 0.012]) }))), { at: [0, high * 0.48, s * 0.05], turn: s > 0 ? 0 : Math.PI })),
    ...pair((s) => placed(Array.from({ length: 6 }, (_, i): Face => { const x = (k: number) => -wide * 1.12 + (k / 6) * wide * 2.24, y = (k: number) => high * (0.98 - 0.4 * Math.abs(k / 3 - 1) ** 2.2); return { corners: [[x(i), y(i), 0.12], [x(i + 1), y(i + 1), 0.12], [x(i + 1), y(i + 1) - high * (i % 2 ? 0.2 : 0.36), 0.2], [x(i), y(i) - high * (i % 2 ? 0.36 : 0.2), 0.2]], material: 'Cloth' }; }), { turn: s > 0 ? 0 : Math.PI })),
    ...pair((s) => placed(stairs(3, [0, high * 0.34, 0.12], [1.3 * s, high * 0.2, -0.01], (i) => 0.34 - i * 0.04, (i) => (i === 1 ? 'Sulphur' : 'Cloth')), { at: [s * wide * 1.42, 0, 0], turn: s * Math.PI / 2 })), ...sprouts(0.97, seed), ...toadstool([-0.55, 0.04, 0.55], 0.32, 0.24, [-0.06, 0.06]), ...toadstool([0.55, 0.04, -0.55], 0.32, 0.24, [0.06, -0.06]),
  ];
}

/** What we drew ourselves for this faction alone. What is worn has its origin at the bone, the houses stand on the ground. */
export const PARTS: Record<string, Face[]> = { ...UNITS, ...BUILDINGS };
