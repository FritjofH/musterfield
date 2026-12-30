import { around, belt, bent, block, circle, type Face, gem, horn, lathe, lid, lump, type P, placed, plate, ring, thinning, tube } from '../shapes';

const { sin, cos, PI } = Math;
/** The same as what is given, mirrored to the left and the right. */
const both = (faces: (side: 1 | -1) => Face[]): Face[] => [...faces(-1), ...faces(1)];
const disc = (count: number, radius: number, y: number, material: string, at: [number, number] = [0, 0]): Face[] => placed(lid(ring(count, radius, 0), [0, 0, 0], material, true), { at: [at[0], y, at[1]] });
const pearl = (at: P, radius: number, material = 'Pearl'): Face[] => lump(at, [radius, radius, radius], material, 8, 0);
/** A surface from a net of points, seen from both sides. */
const net = (rows: number, columns: number, at: (r: number, c: number) => P, material: (r: number, c: number) => string): Face[] => Array.from({ length: rows * columns }, (_, i) => { const r = Math.floor(i / columns), c = i % columns; return { corners: [at(r, c), at(r, c + 1), at(r + 1, c + 1), at(r + 1, c)], material: material(r, c) }; });

/** One half of a scallop that stands on its hinge, hollow towards +z, 1 high. */
function shell(material: string, { ribs = 7, spread = 1.25, deep = 0.3, rim = 'Pearl', hinge = 0.42 } = {}): Face[] {
  const rows = [0.08, 0.34, 0.62, 0.86, 1], columns = ribs * 2;
  const at = (r: number, c: number): P => { const side = (c / columns) * 2 - 1, a = side * spread, far = rows[r], ridge = c % 2 ? 1 : -1, long = far * (1 - 0.14 * side * side) * (1 + ridge * 0.03 * far); return [sin(a) * long, cos(a) * long + 0.05, -deep * sin(far * PI * 0.8) * cos(a * 0.6) - ridge * 0.045 * far]; };
  return [...net(rows.length - 1, columns, at, (r) => (r === rows.length - 2 ? rim : material)), ...block([0, -0.02, 0], [hinge, hinge / 3, 0.12], rim)];
}

/** A tall pointed shell that winds upwards, with the colour of the team on the upper side of every turn. */
function spire(high: number, thick: number, turns = 6): Face[] {
  const size = (i: number) => (1 - i / turns) ** 0.85, round = (r: number, y: number): P[] => around(10, (a) => [sin(a) * r, y + cos(a + 0.6) * r * 0.22, cos(a) * r]);
  return [...Array.from({ length: turns }, (_, i): Face[] => { const low = (high * i) / turns, step = high / turns, r = thick * size(i), next = thick * size(i + 1); return [...belt(round(i ? r * 0.86 : r, low), round(r * 1.06, low + step * 0.42), 'Pearl', true), ...belt(round(r * 1.06, low + step * 0.42), round(next * 0.86, low + step), 'Cloth', true)]; }).flat(), ...gem([0, high - 0.12, 0], [0, high + 0.22, 0], 0.06, 'Pearl', 5)];
}

/** Coral that branches in one plane, 1 high. */
function fan(material: string, seed = 1, levels = 3, thick = 0.085): Face[] {
  const grow = (from: P, angle: number, long: number, thick: number, level: number, k: number): Face[] => {
    const lean = 0.12 * sin(seed * 7 + k * 3.1 + level), to: P = [from[0] + sin(angle) * long, from[1] + cos(angle) * long, from[2] + lean * long], mid: P = [(from[0] + to[0]) / 2 - cos(angle) * long * 0.06, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], end: P = [to[0] + sin(angle) * thick * 0.6, to[1] + cos(angle) * thick * 0.6, to[2]];
    const branches = level === 0 ? [] : level === levels ? [-0.72, 0, 0.72] : [-0.42, 0.42];
    return [...tube([from, mid, to, end], [thick, thick * 0.85, thick * 0.9, thick * 0.5], 5, material), ...branches.flatMap((by, i) => grow(to, angle * 0.75 + by + 0.1 * sin(seed + i * 5), long * (0.8 + 0.12 * sin(seed * 3 + i * 2 + k)), thick * 0.74, level - 1, k * 3 + i))];
  };
  return grow([0, 0, 0], 0, 0.32, thick, levels, 1);
}

/** Coral of pipes that are open above. */
const pipes = (material: string, inside: string, count = 6, seed = 1): Face[] => Array.from({ length: count }, (_, i): Face[] => {
  const a = i * 2.4 + seed, far = i === 0 ? 0 : 0.2 + 0.05 * i, high = 0.62 - far * 0.7 + 0.14 * sin(i * 4 + seed), thick = 0.13 - 0.008 * i;
  return placed([...lathe(7, [[thick * 0.8, 0], [thick * 0.75, high * 0.6], [thick * 1.15, high], [thick * 0.75, high]], material), ...disc(7, thick * 0.78, high - 0.015, inside)], { at: [sin(a) * far * 0.8, 0, cos(a) * far * 0.8], turn: a, tip: far * 0.7 });
}).flat();

/** Weed that stands in the water. */
const kelp = (high: number, seed = 1, material = 'Weed'): Face[] => circle(3, (k) => net(5, 1, (r, c) => { const t = r / 5; return [(c - 0.5) * 0.13 * (1 - t * t) + 0.09 * sin(t * 7 + seed + k), t * high * (1 - k * 0.16), 0.08 + 0.12 * t + 0.03 * cos(t * 6 + k)]; }, () => material), seed);

const shore = (count: number, radius: number, y: number, seed: number): P[] => around(count, (a, i) => { const r = radius * (0.93 + 0.07 * sin(i * 2.4 + seed)); return [sin(a) * r, y, cos(a) * r]; });
/** A shallow pool with a rim, on which everything of the Deep stands. */
function pool(radius = 0.98, { seed = 1, rim = 'Sand', water = 'Water', shallow = 'Shallow', count = 14, high = 0.12 } = {}): Face[] {
  const at = (share: number, y: number) => shore(count, radius * share, y, seed);
  return [...belt(at(1, 0), at(0.96, high), rim, true), ...belt(at(0.96, high), at(0.85, high * 1.05), rim, true), ...belt(at(0.85, high * 1.05), at(0.8, high * 0.5), rim, true), ...belt(at(0.8, high * 0.5), at(0.75, high * 0.52), 'Foam', true), ...belt(at(0.75, high * 0.52), at(0.55, high * 0.5), shallow, true), ...lid(at(0.55, high * 0.5), [0, high * 0.5, 0], water, true)];
}
const pebbles = (count: number, far: number, from = 0, material = 'Rock'): Face[] => circle(count, (i) => lump([0, 0.07, far], [0.1 + 0.05 * sin(i * 3) ** 2, 0.09, 0.09], material, 6, i), from);
const bubbles = (count: number, far: number, y: number, material: string): Face[] => Array.from({ length: count }, (_, i) => { const a = i * 2.4, r = far * Math.sqrt((i + 0.5) / count), s = 0.05 + 0.035 * sin(i * 5) ** 2; return lump([sin(a) * r, y, cos(a) * r], [s, s, s], material, 6, 0); }).flat();
const pad = (x: number, z: number, radius: number, turn: number, material = 'Cloth'): Face[] => { const edge = Array.from({ length: 10 }, (_, i): P => { const a = turn + 0.35 + (i / 9) * (PI * 2 - 0.7); return [x + sin(a) * radius, 0.1, z + cos(a) * radius]; }); return edge.slice(1).map((p, i): Face => ({ corners: [edge[i], p, [x, 0.085, z]], material })); };

/** Water that falls from the top of a rock. */
const falls = (wide: number, high: number, seed = 0): Face[] => {
  const line = [[-0.3, high], [-0.04, high + 0.02], [0.1, high * 0.88], [0.17, high * 0.5], [0.2, 0.05]], columns = 6;
  return [...net(line.length - 1, columns, (r, c) => [(c / columns - 0.5) * wide * (1 + r * 0.06), line[r][1], line[r][0] + (c % 2 ? 0.035 : 0)], (_, c) => ((c + seed) % 3 === 1 ? 'Foam' : 'Shallow')), ...Array.from({ length: 5 }, (_, i) => lump([(i / 4 - 0.5) * wide * 1.1, 0.06, 0.24 + 0.05 * (i % 2)], [0.13, 0.09, 0.11], 'Foam', 6, i)).flat()];
};
/** A pillar of worn rock. */
const crag = (x: number, z: number, high: number, wide: number, seed: number): Face[] => placed([...lump([0, high * 0.22, 0], [wide, high * 0.36, wide * 0.9], 'Rock', 8, seed), ...lump([wide * 0.1, high * 0.52, 0], [wide * 0.82, high * 0.32, wide * 0.76], 'Rock', 7, seed + 3), ...lump([-wide * 0.08, high * 0.8, 0], [wide * 0.62, high * 0.2, wide * 0.6], 'Moss', 7, seed + 6)], { at: [x, 0, z], turn: seed });

const trident = (high: number, shaft = 'Drift', material = 'Gold'): Face[] => [...tube([[0, 0, 0], [0, high * 0.72, 0]], [0.035, 0.03], 5, shaft), ...block([0, high * 0.7, 0], [0.36, 0.07, 0.07], material), ...[-0.15, 0, 0.15].flatMap((x) => gem([x, high * 0.72, 0], [x * 1.25, high * (x ? 0.95 : 1.05), 0], 0.045, material, 4, 0.75))];

/** A head with jaws wide open and a frill behind it, on a neck that runs through three points. It looks towards +z. */
function maw(neck: [P, P, P], size: number, { turn = 0, tip = 0, thick = 0.5 } = {}): Face[] {
  const jaw = (up: 1 | -1): Face[] => placed([...tube([[0, 0, -0.42], [0, up * 0.06, -0.05], [0, up * 0.05, 0.4], [0, 0, 0.72]], [0.3, 0.42, 0.32, 0.14], 7, 'Hide'), ...both((s) => [0.12, 0.38, 0.62].flatMap((z) => gem([s * (0.32 - z * 0.26), -up * 0.14, z], [s * (0.3 - z * 0.26), -up * 0.4, z + 0.05], 0.07, 'Pearl', 4, 0.2)))], { at: [0, up * 0.2, 0], tip: up * -0.36 });
  return [
    ...tube(bent(neck, 6), thinning(6, thick * size, 0.34 * size), 7, 'Hide'),
    ...placed([...jaw(1), ...jaw(-1), ...lump([0, 0, 0.02], [0.28, 0.24, 0.36], 'Throat', 6, 1), ...both((s) => lump([s * 0.32, 0.52, 0.12], [0.13, 0.13, 0.13], 'Glow', 6, 0)), ...placed(shell('Cloth', { ribs: 5, spread: 1.5, deep: -0.2 }), { at: [0, 0.1, -0.3], tip: -0.75, size: 0.95 })], { at: neck[2], size, turn, tip }),
  ];
}

/** A shell that winds around itself and ends in a wide mouth. */
function conch(): Face[] {
  const steps = 38, turns = 3.3, grown = (i: number) => 0.07 * (1 / 0.07) ** (i / steps), spot = (i: number, out: number): P => { const g = grown(i), a = (i / steps) * turns * PI * 2; return [sin(a) * out * g, (1 - g) * 1.5, cos(a) * out * g]; };
  const line = Array.from({ length: steps + 1 }, (_, i) => spot(i, 0.42)), thick = line.map((_, i) => 0.4 * grown(i)), end = line[steps], before = line[steps - 1], along: P = [end[0] - before[0], end[1] - before[1], end[2] - before[2]], on = (n: number): P => [end[0] + along[0] * n, end[1] + along[1] * n, end[2] + along[2] * n];
  return [
    ...tube([...line, on(1.2), on(2.2)], [...thick, 0.5, 0.64], 9, 'Pearl').slice(0, -9), ...tube([on(2.2), on(0.8), on(-1)], [0.6, 0.36, 0.16], 9, 'Coral').map((f) => ({ ...f, corners: [...f.corners].reverse() })),
    ...tube(line.slice(4).map((_, i) => spot(i + 4, 0.72)), line.slice(4).map((_, i) => 0.15 * grown(i + 4)), 5, 'Cloth'),
    ...[26, 29, 32, 35].flatMap((i) => gem(spot(i, 0.7), spot(i, 1.08), 0.09 * grown(i), 'Coral', 5, 0.3)),
  ];
}

/** A wave that curls inwards, along a part of a circle, and is highest at a third of its way. */
const wave = (radius: number, high: number, from: number, to: number, curl: 1 | -1 = 1): Face[] => {
  const cut = [[-0.2, 0], [-0.05, 0.14], [0, 0.4], [-0.01, 0.7], [-0.09, 0.92], [-0.2, 1], [-0.27, 0.9]], columns = 16;
  return net(cut.length - 1, columns, (r, c) => { const t = c / columns, a = from + (to - from) * t, tall = high * (0.12 + 0.88 * sin(PI * t ** 0.65)), far = radius + curl * cut[r][0] * tall + (r > 4 ? 0.05 * (c % 2) : 0); return [sin(a) * far, cut[r][1] * tall, cos(a) * far]; }, (r) => ['Shallow', 'Water', 'Water', 'Shallow', 'Foam', 'Foam'][r]);
};

const well = (high: number, wide: number, inside: string): Face[] => [...belt(shore(12, wide, 0, 2), shore(12, wide * 0.94, high * 0.55, 5), 'Rock', true), ...belt(shore(12, wide * 0.94, high * 0.55, 5), ring(12, wide * 0.92, high), 'Rock', true), ...belt(ring(12, wide * 0.95, high), ring(12, wide * 0.68, high * 1.08), 'Cloth', true), ...belt(ring(12, wide * 0.68, high * 1.08), ring(12, wide * 0.62, high * 0.7), 'Pearl', true), ...disc(12, wide * 0.63, high * 0.75, inside)];
const at = (faces: Face[], x: number, z: number, size = 1, turn = 0, y = 0.05, tip = 0): Face[] => placed(faces, { at: [x, y, z], size, turn, tip });

const BUILDINGS: Record<string, Face[]> = {
  castle: [
    ...pool(2.1, { count: 22, seed: 3, high: 0.16 }), ...both((s) => crag(s * 1.5, -1.15, 1.2, 0.5, 3 + s)),
    ...both((s) => at(fan('Coral', 4 + s), s * 1.3, -1.45, 3.1, s * -0.2, 0.1)), ...at(fan('Coral', 3), 0, -1.75, 4, 0, 0.1),
    ...at(shell('Cloth', { ribs: 11, spread: 1.3, deep: 0.34, hinge: 0.25 }), 0, 0, 2.75, 0, 0.35, -0.1),
    ...at(shell('Pearl', { ribs: 9, spread: 1.35, deep: 0.16, rim: 'Coral' }), 0, 0.1, 1.45, 0, 0.42, PI / 2 + 0.22),
    ...pearl([0, 0.78, 0.66], 0.4, 'Glow'), ...circle(4, (i) => pearl([0, 0.2, 1.7], 0.1 + (i % 2) * 0.04), -0.6).filter((f) => f.corners[0][2] > 0),
    ...both((s) => [...at(spire(3.8, 0.46, 8), s * 1.5, -0.45), ...at(spire(2.2, 0.35, 6), s * 1.38, 1.0), ...at(fan('Cloth', 5 + s), s * 1.72, 0.3, 0.85, s * 0.5), ...at(pipes('Coral', 'Plum', 5, 2 + s), s * 0.8, 1.42, 0.75), ...at(kelp(0.9, 2 + s), s * 0.95, 0.55)]),
  ],
  treasury: [
    ...pool(0.95, { seed: 4 }), ...at(shell('Cloth', { ribs: 7, deep: 0.34 }), 0, -0.2, 1.1, 0, 0.1, -0.4), ...at(shell('Pearl', { ribs: 7, deep: 0.2, rim: 'Coral' }), 0, -0.2, 0.95, 0, 0.16, PI / 2 + 0.1),
    ...lump([0, 0.2, 0.2], [0.42, 0.2, 0.3], 'Gold', 9, 4), ...Array.from({ length: 9 }, (_, i) => placed(lathe(8, [[0.09, 0], [0.09, 0.03], [0, 0.031]], 'Gold'), { at: [0.42 * sin(i * 2.4), 0.24 + 0.05 * (i % 3), 0.28 + 0.26 * cos(i * 2.4)], tip: 0.3 * sin(i * 3), roll: 0.4 * cos(i * 5) })).flat(),
    ...pearl([-0.16, 0.42, 0.18], 0.14), ...pearl([0.2, 0.4, 0.3], 0.11), ...pearl([0.02, 0.36, 0.46], 0.1), ...at(pipes('Coral', 'Plum', 4), -0.66, 0.3, 0.6), ...at(fan('Coral', 2), 0.66, 0.05, 0.6),
  ],
  skipperPond: [
    ...pool(0.98, { seed: 1, rim: 'Mud', water: 'Water' }), ...pad(-0.36, 0.3, 0.3, 0.4), ...pad(0.3, 0.42, 0.24, 2.6), ...pad(0.42, -0.12, 0.2, 4), ...pad(-0.1, -0.1, 0.17, 1.2),
    ...lump([-0.4, 0.05, -0.5], [0.42, 0.3, 0.32], 'Mud', 9, 3), ...lump([0.35, 0.04, -0.58], [0.3, 0.2, 0.24], 'Mud', 8, 5), ...bubbles(14, 0.16, 0.09, 'Glow').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x + 0.02, y, z + 0.62]) })),
    // Two pairs of eyes that look out of the water.
    ...[[-0.02, 0.2, 0], [0.62, 0.2, 0.5]].flatMap(([x, z, turn]) => at([...lump([0, 0, 0], [0.17, 0.12, 0.15], 'Skin', 8, 1), ...both((s) => [...pearl([s * 0.09, 0.13, 0.03], 0.065), ...pearl([s * 0.095, 0.14, 0.07], 0.035, 'Dark')])], x, z, 1, turn, 0.06)),
    ...at(fan('Cloth', 2), -0.45, -0.5, 0.95, 0.15, 0.25), ...at(kelp(0.75, 1), 0.42, -0.6), ...at(kelp(0.6, 3), 0.68, -0.35), ...at(fan('Coral', 6), 0.1, -0.68, 0.65),
  ],
  raiderLagoon: [
    ...pool(0.98, { seed: 6 }), ...crag(-0.62, -0.5, 0.62, 0.32, 1), ...crag(0.6, -0.55, 0.75, 0.34, 4), ...pebbles(6, 0.86, 0.4),
    // Fins that circle in the water.
    ...[[-0.32, 0.34, 0.25, 1.15], [0.34, 0.12, -0.35, 1.25], [0.26, 0.6, 0.15, 0.85]].flatMap(([x, z, turn, size]) => at([...plate([[-0.26, 0], [0.24, 0], [0.13, 0.12], [0.13, 0.28], [0.26, 0.5], [0, 0.4], [-0.16, 0.22]].reverse() as [number, number][], 0.07, 'Cloth', 0.03), ...lump([0.02, 0, 0], [0.38, 0.07, 0.13], 'Hide', 8, 2), ...both((s) => tube([[-0.38, 0, 0], [-0.1, 0.01, s * 0.13], [0.26, 0, s * 0.2]], [0.03, 0.025, 0.01], 4, 'Foam'))], x, z, size, turn, 0.07, -0.25)),
    // Clubs of coral lean against each other, ready to be taken.
    ...both((s) => placed([...tube([[0, 0, 0], [0, 0.85, 0]], [0.045, 0.06], 5, 'Drift'), ...lump([0, 0.95, 0], [0.16, 0.2, 0.16], 'Coral', 7, 2), ...circle(5, () => gem([0, 0.95, 0.1], [0, 1.0, 0.3], 0.05, 'Pearl', 4))], { at: [s * 0.1, 0.08, -0.42], roll: s * -0.5 })),
    ...at(shell('Cloth', { ribs: 5 }), 0, -0.6, 0.85, 0, 0.1, -0.2), ...at(pipes('Coral', 'Plum', 5, 3), -0.7, 0.12, 0.65), ...at(kelp(0.6, 5), 0.75, 0.1),
  ],
  brineWell: [
    ...pool(0.98, { seed: 2 }), ...at(well(0.42, 0.56, 'Plum'), 0, 0.05), ...at(bubbles(8, 0.26, 0, 'Lilac'), 0, 0.05, 1.2, 0, 0.4),
    ...both((s) => at(tube(Array.from({ length: 12 }, (_, i): P => { const t = i / 11, a = t * 5.2, r = 0.34 * (1 - t * 0.75); return t < 0.3 ? [0, t * 2.6, 0] : [r - r * cos(a - 1.5) + 0.02, 0.78 + r * sin(a - 1.5) * 1.1, 0]; }), thinning(11, 0.11, 0.045), 6, s > 0 ? 'Plum' : 'Coral'), s * 0.62, -0.42, 0.95, s > 0 ? PI : 0)),
    ...at(pipes('Coral', 'Plum', 6, 1), -0.68, 0.38, 0.6), ...at(fan('Cloth', 4), 0, -0.68, 1.0), ...lathe(8, [[0.12, 0.08], [0.17, 0.2], [0.09, 0.34], [0.12, 0.4], [0.08, 0.4]], 'Pearl').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x + 0.66, y, z + 0.46]) })), ...disc(8, 0.09, 0.39, 'Plum', [0.66, 0.46]),
  ],
  bottomlessWell: [
    ...pool(0.98, { seed: 5, rim: 'Rock' }), ...at(well(0.5, 0.74, 'Dark'), 0, 0.02), ...disc(12, 0.34, 0.44, 'Black', [0, 0.02]), ...bubbles(7, 0.42, 0.44, 'Lilac'),
    ...maw([[0, 0.3, -0.1], [-0.06, 1.0, -0.38], [0, 1.6, 0.02]], 0.36, { tip: 0.35 }), ...both((s) => [...maw([[s * 0.18, 0.3, 0], [s * 0.62, 0.72, -0.2], [s * 0.6, 1.12, 0.12]], 0.27, { turn: s * 0.5, tip: 0.35 }), ...maw([[s * 0.2, 0.3, 0.2], [s * 0.34, 0.64, 0.22], [s * 0.4, 0.68, 0.5]], 0.2, { turn: s * 0.35, tip: 0.5 })]),
    ...both((s) => [...at(fan('Coral', 3 + s), s * 0.66, -0.58, 1.05, -s * 0.3), ...at(pipes('Coral', 'Plum', 4, s), s * 0.78, 0.42, 0.5)]), ...circle(8, (i) => horn([[0, 0.1, 0.82], [0, 0.42, 0.92], [0, 0.62 + (i % 2) * 0.1, 0.74]], 0.07, 0.01, 'Pearl', 4, 5), 0.4),
  ],
  eelFalls: [
    ...pool(0.98, { seed: 3 }), ...crag(-0.56, -0.48, 1.35, 0.4, 2), ...crag(0.56, -0.5, 1.15, 0.4, 6), ...crag(0, -0.62, 1.2, 0.42, 9), ...at(shell('Cloth', { ribs: 9, deep: 0.2 }), 0, -0.88, 1.05, PI, 0.05, -0.2), ...at(falls(0.62, 1.12), 0, -0.22),
    // An eel of cloth that winds out of the water.
    ...eel(Array.from({ length: 9 }, (_, i): P => { const t = i / 8; return [-0.7 + 1.3 * t, 0.2 + 0.13 * sin(t * 11 - 1.2) + 0.45 * t ** 4, 0.42 + 0.2 * sin(t * PI)]; }), 0.095), ...at(fan('Coral', 4), -0.74, 0.05, 0.75, 0.4), ...at(kelp(0.6, 2), 0.78, -0.02), ...at(shell('Cloth', { ribs: 5 }), 0.62, -0.42, 0.5, -0.2, 1.05, -0.5), ...at(shell('Cloth', { ribs: 5 }), -0.6, -0.42, 0.55, 0.2, 1.22, -0.5),
  ],
  stormFalls: [
    ...pool(0.98, { seed: 8, rim: 'Rock' }), ...crag(-0.62, -0.42, 1.2, 0.36, 3), ...crag(0.62, -0.42, 1.2, 0.36, 7), ...crag(0, -0.58, 1.75, 0.44, 1), ...at(shell('Cloth', { ribs: 9, deep: 0.2 }), 0, -0.86, 1.3, PI, 0.05, -0.2), ...at(falls(0.5, 1.6, 1), 0, -0.18), ...both((s) => at(falls(0.3, 1.0), s * 0.58, -0.14, 1, s * 0.25)),
    ...both((s) => [...horn([[s * 0.78, 0.1, 0.35], [s * 0.86, 0.95, 0.3], [s * 0.42, 1.12, 0.5]], 0.07, 0.035, 'Hide', 7, 5), ...lump([s * 0.42, 1.0, 0.5], [0.15, 0.17, 0.15], 'Glow', 7, 0), ...at(shell('Cloth', { ribs: 5 }), s * 0.62, -0.42, 0.62, -s * 0.3, 1.1, -0.45)]),
    ...placed(plate([[0.1, 0.5], [-0.22, -0.04], [-0.02, -0.02], [-0.12, -0.5], [0.24, 0.1], [0.04, 0.08], [0.26, 0.5]], 0.07, 'Spark', 0.03), { at: [0, 2.1, -0.4], tip: -0.35 }), ...pebbles(5, 0.85, 0.6),
  ],
  coralGate: [
    ...pool(0.98, { seed: 7 }), ...both((s) => [...horn([[s * 0.6, 0, -0.1], [s * 0.74, 0.85, -0.1], [0, 1.3, -0.1]], 0.19, 0.13, 'Coral', 8, 7), ...[[0.72, 0.45, 0.55], [0.72, 0.85, 0.3], [0.45, 1.15, -0.05], [0.2, 1.24, -0.3]].flatMap(([x, y, lean], i) => horn([[s * x, y, -0.1], [s * (x + 0.12 + lean * 0.12), y + 0.16, -0.05], [s * (x + 0.1 + lean * 0.22), y + 0.4 - i * 0.02, i % 2 ? 0.08 : -0.24]], 0.09, 0.05, 'Coral', 3, 5)), ...placed(trident(1.25), { at: [s * 0.4, 0.05, 0.42], roll: s * 0.12 }), ...at(pipes('Coral', 'Plum', 4, s), s * 0.76, 0.42, 0.55)]),
    ...at(shell('Cloth', { ribs: 9, deep: 0.26 }), 0, 0.05, 0.85, 0, 0.98, -0.45), ...block([0, 0.02, 0.12], [0.72, 0.1, 1.1], 'Sand'), ...at(shell('Cloth', { ribs: 5, spread: 1.4 }), 0, -0.2, 0.62, 0, 0.1, -0.1), ...at(kelp(0.7, 3), -0.6, -0.6), ...at(kelp(0.6, 1), 0.6, -0.62),
  ],
  pearlGate: [
    ...pool(0.98, { seed: 4 }), ...both((s) => [...at(spire(1.75, 0.27, 6), s * 0.66, -0.12), ...placed(trident(1.15), { at: [s * 0.52, 0.05, 0.62], roll: s * -0.16 }), ...at(fan('Coral', 4 + s), s * 0.62, -0.62, 0.95), ...at(pipes('Coral', 'Plum', 4, s), s * 0.76, 0.48, 0.5)]),
    ...at(shell('Pearl', { ribs: 9, spread: 1.4, deep: 0.3, rim: 'Coral' }), 0, -0.3, 1.45, 0, 0.12, -0.25), ...lathe(10, [[0.3, 0.08], [0.24, 0.2], [0.16, 0.34], [0.26, 0.46], [0.2, 0.46]], 'Gold').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y, z + 0.12]) })), ...pearl([0, 0.68, 0.12], 0.29, 'Glow'), ...at(shell('Cloth', { ribs: 7, deep: 0.12 }), 0, 0.3, 0.6, 0, 0.13, PI / 2 + 0.06),
  ],
  turtleBeach: [
    ...pool(0.98, { seed: 9, water: 'Sand', shallow: 'Shallow' }), ...lump([0, 0, -0.06], [0.72, 0.2, 0.62], 'Sand', 11, 4), ...at(turtle(), -0.2, -0.28, 0.52, 0.4, 0.2),
    ...belt(ring(9, 0.27, 0.17), ring(9, 0.2, 0.26), 'Mud', true).concat(belt(ring(9, 0.2, 0.26), ring(9, 0.12, 0.17), 'Mud', true)).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x + 0.38, y, z + 0.22]) })), ...[[0.32, 0.18], [0.44, 0.18], [0.38, 0.3]].flatMap(([x, z]) => lump([x, 0.27, z], [0.08, 0.11, 0.08], 'Pearl', 7, 0)),
    ...[[-0.5, 0.2, 0.44, 0.17], [-0.24, 0.19, 0.5, 0.15], [-0.37, 0.42, 0.46, 0.15]].flatMap(([x, y, z, r], i) => lump([x, y, z], [r, r, r], 'Rock', 7, i + 2)), ...at(fan('Cloth', 5), 0.52, -0.42, 0.95, -0.25, 0.12), ...at(fan('Coral', 2), -0.76, 0.02, 0.6, 0.5), ...at(shell('Pearl', { ribs: 5, rim: 'Coral' }), 0.72, 0.42, 0.24, 0.5, 0.1, -0.8), ...at(shell('Coral', { ribs: 5 }), 0.1, 0.72, 0.22, -0.4, 0.1, -0.9),
  ],
  singingGrotto: [
    ...pool(0.98, { seed: 5 }), ...crag(-0.64, -0.38, 0.95, 0.38, 3), ...crag(0.64, -0.38, 0.95, 0.38, 8), ...crag(0, -0.72, 0.75, 0.5, 5),
    ...at(shell('Cloth', { ribs: 9, spread: 1.4, deep: 0.42 }), 0, -0.22, 1.3, 0, 0.15, -0.2), ...lathe(10, [[0.5, 0.04], [0.46, 0.16], [0, 0.17]], 'Pearl').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y, z + 0.28]) })),
    // A harp of coral with strings of pearl.
    ...placed([...tube(bent([[-0.26, 0, 0], [-0.36, 0.5, 0], [-0.2, 0.92, 0]], 6), thinning(6, 0.07, 0.055), 6, 'Coral'), ...tube(bent([[-0.2, 0.92, 0], [0.08, 0.78, 0], [0.36, 0.88, 0]], 6), thinning(6, 0.055, 0.04), 6, 'Coral'), ...tube([[-0.26, 0.02, 0], [0.34, 0.86, 0]], [0.06, 0.045], 6, 'Coral'), ...[0.12, 0.3, 0.48, 0.66, 0.84].flatMap((t) => tube([[-0.26 + 0.6 * t, 0.02 + 0.84 * t, 0], [-0.24 + 0.58 * t, 0.86, 0]], [0.022, 0.022], 3, 'Glow')), ...pearl([-0.2, 0.98, 0], 0.08), ...pearl([0.38, 0.92, 0], 0.07)], { at: [-0.02, 0.17, 0.3], turn: 0.15, size: 1.15, tip: -0.2 }),
    ...both((s) => [...at(fan('Coral', 4 + s), s * 0.78, 0.12, 0.72, -s * 0.4), ...pearl([s * 0.56, 0.14, 0.62], 0.11), ...pearl([s * 0.72, 0.13, 0.46], 0.08)]), ...pearl([0, 0.12, 0.84], 0.08),
  ],
  livingReef: [
    ...pool(0.98, { seed: 2 }), ...lump([0, 0.05, -0.05], [0.72, 0.52, 0.66], 'Rock', 10, 2), ...at(fan('Coral', 3), 0, -0.32, 1.65, 0.1, 0.35), ...at(fan('Cloth', 6), -0.42, -0.16, 1.15, 0.3, 0.3), ...at(fan('Cloth', 9), 0.44, -0.14, 1.1, -0.35, 0.3),
    ...at(pipes('Plum', 'Glow', 7, 2), 0.38, 0.32, 0.95, 0, 0.3), ...at(pipes('Coral', 'Glow', 6, 5), -0.42, 0.36, 0.85, 0, 0.28), ...both((s) => at(pipes('Pearl', 'Coral', 4, 3 + s), s * 0.72, 0.12, 0.6)),
    // An anemone whose arms sting.
    ...placed([...lathe(9, [[0.2, 0], [0.17, 0.2], [0.24, 0.32], [0.14, 0.34]], 'Hide'), ...disc(9, 0.15, 0.335, 'Throat'), ...circle(9, (i) => [...horn([[0, 0.3, 0.18], [0, 0.52, 0.3], [0, 0.6 + (i % 2) * 0.12, 0.44 - (i % 2) * 0.14]], 0.05, 0.035, 'Hide', 3, 5), ...lump([0, 0.62 + (i % 2) * 0.12, 0.44 - (i % 2) * 0.14], [0.055, 0.055, 0.055], 'Glow', 5, 0)])], { at: [0, 0.42, 0.24], size: 0.95 }),
  ],
  sunkenObelisk: [
    ...pool(0.98, { seed: 3, rim: 'Rock', shallow: 'Mud', water: 'Silt' }), ...[0.62, 0.42].flatMap((r) => { const swirl = Array.from({ length: 15 }, (_, i): P => { const a = i * 0.36 + r * 9, far = r + i * 0.006; return [sin(a) * far, 0.075, cos(a) * far]; }); return tube(swirl, swirl.map((_, i) => 0.035 * sin((PI * (i + 1)) / 16)), 5, 'Mud'); }),
    ...placed([...tapered(0.32, 0.2, 0, 1.75, 'Stone'), ...tapered(0.2, 0.001, 1.75, 2.08, 'Gold'), ...[0.55, 1.22].flatMap((y) => tapered(0.335 - y * 0.069, 0.325 - y * 0.069, y, y + 0.2, 'Cloth')), ...[0, 1, 2, 3].flatMap((k) => placed([...[0.9, 1.03].flatMap((y) => placed(plate([[-0.12, 0], [-0.06, 0.05], [0, 0], [0.06, 0.05], [0.12, 0], [0.06, -0.04], [0, -0.05], [-0.06, -0.04]].reverse() as [number, number][], 0.03, 'Glow'), { at: [0, y, 0.262] })), ...placed(plate([[0, 0.12], [-0.05, 0], [0, -0.12], [0.05, 0]], 0.03, 'Glow'), { at: [0, 1.57, 0.222] }), ...pearl([0, 0.36, 0.29], 0.05, 'Glow')], { turn: (k * PI) / 2 }))], { at: [-0.05, -0.12, -0.12], tip: -0.12, roll: -0.26, turn: 0.35 }),
    ...lump([-0.1, 0.02, -0.1], [0.46, 0.13, 0.42], 'Mud', 9, 2), ...at(fan('Cloth', 3), -0.62, -0.42, 0.85, 0.3), ...at(pipes('Coral', 'Plum', 5, 2), -0.64, 0.38, 0.62), ...at(fan('Coral', 7), 0.68, -0.3, 0.6, -0.4), ...pebbles(5, 0.86, 0.9),
  ],
  luringConch: [
    ...pool(0.98, { seed: 6 }), ...lump([0, 0.1, -0.1], [0.58, 0.62, 0.5], 'Rock', 9, 3), ...both((s) => horn([[s * 0.34, 0.1, 0.1], [s * 0.68, 0.55, 0.1], [s * 0.5, 1.05, 0.05]], 0.13, 0.05, 'Coral', 5, 6)), ...placed(conch(), { at: [0.3, 1.0, -0.3], roll: 0.95, turn: 3.2, tip: 0.1, size: 0.82 }),
    ...both((s) => [...at(fan('Cloth', 3 + s), s * 0.68, -0.48, 0.9, -s * 0.3), ...at(pipes('Coral', 'Plum', 4, s), s * 0.72, 0.42, 0.5)]), ...circle(3, () => pearl([0, 0.13, 0.76], 0.08), -0.4).concat(pearl([0, 0.13, 0.76], 0.1)),
  ],
  tideBell: [
    ...pool(0.98, { seed: 1, rim: 'Pearl' }), ...wave(0.95, 1.6, -PI * 0.42, -PI * 1.5), ...wave(0.66, 0.62, -1.15, 1.35, -1), ...[-0.55, 0, 0.55].flatMap((x) => at(shell('Cloth', { ribs: 7, deep: 0.2 }), x, -0.94 + Math.abs(x) * 0.35, 0.75, PI + x * 0.8, 0.05, -0.15)),
    ...both((s) => [...horn([[s * 0.62, 0.02, 0], [s * 0.8, 1.15, 0], [0, 2.0, 0]], 0.13, 0.09, 'Coral', 9, 7), ...horn([[s * 0.74, 1.0, 0], [s * 0.95, 1.25, 0], [s * 0.92, 1.6, 0]], 0.08, 0.02, 'Coral', 4, 5), ...at(pipes('Coral', 'Plum', 4, s), s * 0.62, 0.36, 0.5)]),
    ...lathe(12, [[0.52, 0.55], [0.47, 0.66]], 'Gold'), ...lathe(12, [[0.47, 0.66], [0.37, 0.88], [0.34, 1.18]], 'Glass'), ...lathe(12, [[0.355, 1.18], [0.345, 1.3]], 'Cloth'), ...lathe(12, [[0.34, 1.3], [0.24, 1.52], [0.08, 1.62], [0, 1.63]], 'Glass'), ...tube([[0, 1.55, 0], [0, 1.95, 0]], [0.05, 0.05], 5, 'Gold'), ...pearl([0, 0.5, 0], 0.17), ...at(shell('Cloth', { ribs: 7, deep: 0.24 }), 0, 0.1, 0.55, 0, 1.92, -0.5),
  ],
};

/** A square body that grows thinner. */
function tapered(from: number, to: number, low: number, high: number, material: string): Face[] {
  const square = (r: number, y: number): P[] => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, z]) => [x * r, y, z * r]);
  return [...belt(square(from, low), square(to, high), material, true), ...lid(square(to, high), [0, high, 0], material, true)];
}

/** A long body with a fin of cloth on its back, and a head at the end. */
function eel(points: P[], thick: number): Face[] {
  const last = points[points.length - 1];
  return [...tube(points, points.map((_, i) => thick * (0.4 + (0.6 * i) / (points.length - 1))), 6, 'Hide'), ...lump(last, [thick * 1.7, thick * 1.3, thick * 1.7], 'Hide', 7, 1), ...net(1, points.length - 1, (r, c) => [points[c][0], points[c][1] + r * thick * (2.6 + (c % 2) * 0.5), points[c][2] - r * thick * 1.2], () => 'Cloth'), ...both((s) => pearl([last[0] + thick * 0.8, last[1] + thick * 0.9, last[2] + s * thick], thick * 0.45, 'Glow'))];
}

/** The rocky back of a turtle, about 2 long, with plates of the team's colour. */
function turtle(): Face[] {
  const slab = (wide: number, y: number, z: number, tip: number): Face[] => placed(lathe(6, [[wide, 0], [wide * 0.72, 0.13], [0, 0.17]], 'Cloth'), { at: [0, y, z], tip });
  return [...both((s) => lump([s * 0.2, 0.86, s * 0.06], [0.3, 0.26, 0.28], 'Stone', 7, 4 + s)), ...lathe(12, [[0.8, -0.12], [1.02, 0], [0.98, 0.12], [0.8, 0.46], [0.45, 0.72], [0, 0.8]], 'Rock'), ...circle(6, () => slab(0.31, 0.44, 0.74, 0.85)), ...circle(12, (i) => lump([0, 0.03, 0.98], [0.2, 0.13, 0.14], 'Pearl', 5, i), PI / 12)];
}

/** A fin along the back, with spines that stick out of it. */
const sail = (long: number, high: number, cells = 6): Face[] => {
  const edge = (c: number, r: number): P => { const t = c / cells, up = high * (0.35 + 0.65 * sin(PI * (0.15 + 0.75 * t))); return [0, r * up * (c % 2 ? 0.82 : 1), long * (0.5 - t) - r * up * 0.35]; };
  return [...net(1, cells, (r, c) => edge(c, r), () => 'Cloth'), ...Array.from({ length: cells + 1 }, (_, c) => (c % 2 ? [] : tube([edge(c, -0.1), edge(c, 1.08)], [high * 0.07, high * 0.03], 4, 'Coral'))).flat()];
};
/** A long tail like a ribbon, that swims behind a fish. */
const ribbon = (long: number, wide: number, lamps = 0): Face[] => {
  const cells = 9, sway = (t: number): P => [0.28 * wide * sin(t * 7), 0.2 * wide * sin(t * 6 + 1), -t * long], half = (t: number) => wide * (0.5 - 0.35 * t) * (1 + 0.12 * cos(t * 28));
  const line = Array.from({ length: cells + 1 }, (_, i) => sway(i / cells));
  return [
    ...both((s) => net(1, cells, (r, c) => { const [x, y, z] = line[c]; return [x + s * r * half(c / cells), y + r * 0.12 * wide * (c % 2 ? 1 : -1), z - r * 0.1 * long]; }, () => 'Cloth')), ...tube(line, thinning(cells, wide * 0.15, wide * 0.04), 5, 'Hide'),
    ...Array.from({ length: lamps }, (_, i) => { const [x, y, z] = sway((i + 0.8) / lamps); return lump([x, y + wide * 0.16, z], [wide * 0.12, wide * 0.12, wide * 0.12], 'Glow', 6, 0); }).flat(),
  ];
};
/** Coral that grows on a head like hair. */
const hair = (): Face[] => [...circle(5, (i) => at(fan('Coral', i + 1, 2, 0.15), 0, 0.3, 0.8, 0, 0.5, 0.4), PI * 0.6).filter((f) => f.corners[0][2] < 0.45), ...at(fan('Coral', 8, 2, 0.16), 0, -0.05, 1, 0, 0.6, -0.1)];

/** What the soldiers wear and carry, in the size of the model that wears it. */
const GEAR: Record<string, Face[]> = {
  sail: sail(2.3, 0.95), bigsail: sail(2.4, 1.2, 8),
  club: [...tube([[0, -0.7, 0], [0, 0.9, 0]], [0.09, 0.13], 6, 'Drift'), ...lump([0, 1.15, 0], [0.38, 0.48, 0.38], 'Coral', 7, 2), ...circle(6, (i) => gem([0, 1.0 + (i % 2) * 0.3, 0.22], [0, 1.1 + (i % 2) * 0.34, 0.72], 0.12, 'Pearl', 4))],
  throat: [...lump([0, 0, 0], [0.62, 0.52, 0.5], 'Plum', 9, 0), ...Array.from({ length: 7 }, (_, i) => { const a = -1.1 + (i / 6) * 2.2, y = i % 2 ? 0.16 : -0.14; return lump([sin(a) * 0.55, y, cos(a) * 0.44], [0.11, 0.11, 0.09], 'Coral', 6, 0); }).flat()],
  mantle: placed(shell('Cloth', { ribs: 7, spread: 1.3, deep: -0.22 }), { tip: -0.6 }), shield: placed(shell('Cloth', { ribs: 7, spread: 1.45, deep: -0.28 }), { at: [0, -0.5, 0] }),
  necks: both((s) => [...maw([[s * 0.2, 0.2, -0.25], [s * 1.1, 0.75, -0.6], [s * 1.2, 1.65, 0.05]], 0.62, { turn: s * 0.35, tip: 0.2 }), ...maw([[s * 0.25, 0, -0.2], [s * 1.45, 0.0, -0.2], [s * 1.75, 0.55, 0.5]], 0.54, { turn: s * 0.5, tip: 0.25 })]),
  frill: placed(shell('Cloth', { ribs: 9, spread: 1.9, deep: -0.25 }), { tip: -0.65 }),
  slither: [...tube(Array.from({ length: 10 }, (_, i): P => { const t = i / 9; return [0.5 * sin(t * 6), -0.55 * sin(t * 1.6) + 0.12 * sin(t * 9), -t * 2.2]; }), thinning(9, 0.5, 0.06), 7, 'Hide'), ...placed(sail(1.5, 0.5, 4), { at: [0.25, 0.05, -0.75] })],
  ribbonA: ribbon(5.4, 3.4), ribbonB: ribbon(4.6, 3, 4),
  trident: placed(trident(3.4), { at: [0, -1.3, 0] }).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x * 2.2, y, z * 2.2]) })),
  shellcrown: [...belt(ring(10, 0.33, 0), ring(10, 0.37, 0.12), 'Gold'), ...circle(5, () => placed(shell('Pearl', { ribs: 5, rim: 'Coral', deep: 0.12 }), { at: [0, 0.08, 0.34], size: 0.34, tip: 0.25 }))],
  carapace: at(shell('Cloth', { ribs: 9, spread: 1.7, deep: -0.3 }), 0, 0.6, 1.25, 0, 0, -1.35),
  gills: both((s) => placed(shell('Cloth', { ribs: 5, spread: 1.15, deep: 0.12, rim: 'Coral' }), { at: [s * 0.35, 0.1, 0], roll: s * -1.05, tip: -0.35 })),
  pauldrons: both((s) => placed(shell('Cloth', { ribs: 5, spread: 1.4, deep: -0.3 }), { at: [s * 0.12, 0.2, 0], turn: s * PI / 2, tip: 1.0, size: 0.85 })),
  halo: placed(shell('Cloth', { ribs: 9, spread: 1.5, deep: 0.22 }), { tip: -0.4 }),
  turtlehead: [...lump([0, 0, 0], [0.7, 0.62, 0.95], 'Hide', 8, 1), ...lump([0, -0.12, 0.72], [0.42, 0.36, 0.42], 'Hide', 7, 2), ...both((s) => [...pearl([s * 0.46, 0.34, 0.36], 0.2), ...pearl([s * 0.54, 0.38, 0.45], 0.11, 'Black')]), ...tube([[0, -0.1, -1.6], [0, 0, -0.3]], [0.5, 0.5], 7, 'Hide')],
  turtle: turtle(), foot: lump([0, 0, 0], [1, 0.7, 1.15], 'Hide', 7, 2),
  hair: hair(), pearls: circle(11, () => pearl([0, 0, 0.4], 0.1)),
  tail: [...net(4, 6, (r, c) => { const s = (c / 6) * 2 - 1, [y, z, w] = [[0.3, -0.15, 0.5], [-0.3, -0.45, 0.68], [-0.7, -0.9, 0.6], [-0.84, -1.4, 0.45], [-0.86, -2, 1.1]][r]; return [s * w, y - s * s * 0.12 + (c % 2 ? 0.05 : 0), z + s * s * (r === 4 ? -0.35 : 0.3)]; }, (r) => (r === 3 ? 'Coral' : 'Cloth'))],
  claw: [...horn([[0, 0, 0], [0.34, 0.5, 0], [0.06, 1.15, 0]], 0.24, 0.03, 'Coral', 6, 6), ...horn([[-0.05, 0.05, 0], [-0.32, 0.5, 0], [-0.08, 0.95, 0]], 0.16, 0.03, 'Pearl', 5, 6), ...lump([0, 0, 0], [0.26, 0.24, 0.24], 'Coral', 7, 1)],
};

/** What lies in the ground is cut off, or the building would stand on it. */
const grounded = (faces: Face[]): Face[] => faces.filter((f) => f.corners.some(([, y]) => y > 0)).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, Math.max(0, y), z]) }));

export const PARTS: Record<string, Face[]> = { ...Object.fromEntries(Object.entries(BUILDINGS).map(([name, faces]) => [name, grounded(faces)])), ...GEAR };
