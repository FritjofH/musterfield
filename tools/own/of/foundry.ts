/** Steam and clockwork. Lengths are in cells for buildings, vehicles and the barge, and in the size of the model for what people and machines wear. Everything faces +z. */
import { around, belt, bent, block, circle, type Face, gem, horn, lathe, lid, lump, type P, placed, plate, ring, thinning, tube } from '../shapes';

type Outline = [number, number][];
const TURN = Math.PI * 2, SIDES = [-1, 1];
/** Cuts large faces into smaller ones, since the soft shade is looked up at corners only and would run across the whole face. */
const finer = (faces: Face[], most: number): Face[] => faces.flatMap((f) => {
  if (f.corners.length !== 4) return [f];
  const [a, b, c, d] = f.corners, long = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), across = Math.ceil(Math.max(long(a, b), long(c, d)) / most), up = Math.ceil(Math.max(long(b, c), long(d, a)) / most);
  const point = (u: number, v: number): P => [0, 1, 2].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v) as P;
  return Array.from({ length: across * up }, (_, i) => { const u = i % across, v = Math.floor(i / across); return { ...f, corners: [point(u / across, v / up), point((u + 1) / across, v / up), point((u + 1) / across, (v + 1) / up), point(u / across, (v + 1) / up)] }; });
});
const flat = (material: string, ...corners: P[]): Face => ({ corners, material, solid: true });
const round = (count: number, radius: number): Outline => Array.from({ length: count }, (_, i) => [Math.cos((i / count) * TURN) * radius, Math.sin((i / count) * TURN) * radius]);
const at = (x: number, y: number, z: number, faces: Face[], turn = 0, size = 1): Face[] => placed(faces, { at: [x, y, z], turn, size });
const forward = (faces: Face[]): Face[] => placed(faces, { tip: Math.PI / 2 }), sideways = (faces: Face[]): Face[] => placed(faces, { roll: -Math.PI / 2 });
/** Turned on a lathe, with a lid on both ends. */
function drum(count: number, profile: Outline, material: string, top = material): Face[] {
  const [low, high] = [profile[0], profile[profile.length - 1]];
  return [...lathe(count, profile, material), ...lid(ring(count, high[0], high[1]), [0, high[1], 0], top, true), ...lid([...ring(count, low[0], low[1])].reverse(), [0, low[1], 0], material, true)];
}
const hoop = (count: number, radius: number, y: number, high: number, material: string, out = 0.02): Face[] => lathe(count, [[radius - 0.01, y], [radius + out, y], [radius + out, y + high], [radius - 0.01, y + high]], material);
const rod = (from: P, to: P, thick: number, material: string, sides = 5): Face[] => tube([from, to], [thick, thick], sides, material);
const pipe = (points: [P, P, P], thick: number, material = 'Copper'): Face[] => tube(bent(points, 5), thinning(5, thick, thick), 6, material);
/** A stud with four sides that looks to +z. */
const stud = (x: number, y: number, z: number, size = 0.022, material = 'Gilt'): Face[] => lid(([[1, 0], [0, 1], [-1, 0], [0, -1]] as const).map(([i, k]): P => [x + i * size, y + k * size, z]), [x, y, z + size * 0.8], material, true);
const cone = (x: number, y: number, z: number, size: number, material = 'Gilt'): Face[] => at(x, y, z, lid(ring(4, size, 0), [0, size * 0.8, 0], material, true));

function gear(teeth: number, radius: number, thick: number, material = 'Brass', holes = 5): Face[] {
  const body = radius * 0.84, half = thick / 2, hole = plate(round(6, radius * 0.13), thick + 0.015, 'Soot'), tooth = (r: number, wide: number, y: number): P[] => [[-wide, y, body - 0.01], [-wide * 0.62, y, r], [wide * 0.62, y, r], [wide, y, body - 0.01]];
  return [
    ...forward([
      ...lathe(teeth, [[radius * 0.2, -half], [body * 0.72, -half], [body, -half], [body, half], [body * 0.72, half], [radius * 0.2, half]], material), ...circle(teeth, () => { const [low, high] = [-half, half].map((y) => tooth(radius, (body * Math.PI * 0.62) / teeth, y)); return [...belt(low, high, material, true), flat(material, ...high), flat(material, ...[...low].reverse())]; }),
    ]), ...plate(round(10, radius * 0.24), thick * 1.6, 'Iron'), ...plate(round(6, radius * 0.1), thick * 2, 'Gilt'), ...Array.from({ length: holes }, (_, i) => { const a = (i / holes) * TURN; return at(Math.cos(a) * radius * 0.52, Math.sin(a) * radius * 0.52, 0, hole); }).flat(),
  ];
}
const lying = (faces: Face[]): Face[] => placed(faces, { tip: -Math.PI / 2 });

/** A wheel with spokes on an axle that runs along x. */
const wheel = (radius: number, wide: number, spokes = 6): Face[] => sideways([
  ...lathe(14, [[radius, -wide / 2], [radius, wide / 2], [radius * 0.78, wide / 2], [radius * 0.78, -wide / 2], [radius, -wide / 2]], 'Iron'), ...lathe(14, [[radius * 0.8, -wide * 0.62], [radius * 0.88, -wide * 0.62], [radius * 0.88, wide * 0.62], [radius * 0.8, wide * 0.62]], 'Brass'),
  ...circle(spokes, () => rod([0, 0, radius * 0.1], [0, 0, radius * 0.8], radius * 0.075, 'Brass', 4)), ...drum(8, [[radius * 0.2, -wide * 0.7], [radius * 0.2, wide * 0.7]], 'Gilt'),
]);
const axle = (radius: number, wide: number, apart: number): Face[] => [...SIDES.flatMap((s) => at(s * apart, 0, 0, wheel(radius, wide))), ...sideways(drum(6, [[radius * 0.13, -apart], [radius * 0.13, apart]], 'Soot'))];
/** What carries a vehicle down to the ground when its wheels are parts of their own. It hides behind them. */
const keel = (apart: number, z: number, high: number): Face[] => SIDES.flatMap((s) => block([s * apart, 0, z], [0.02, high, 0.02], 'Soot'));

function chimney(radius: number, high: number, material = 'Brick', bands = 1): Face[] {
  const top = material === 'Brick' ? 'Stone' : 'Brass';
  return [
    ...lathe(8, [[radius * 1.35, 0], [radius * 1.35, high * 0.07], [radius * 1.05, high * 0.1], [radius * 0.78, high * 0.86]], material), ...lathe(8, [[radius * 0.78, high * 0.86], [radius * 1.08, high * 0.9], [radius * 1.08, high * 0.97], [radius * 0.92, high], [radius * 0.66, high], [radius * 0.6, high * 0.95]], top), ...lid(ring(8, radius * 0.62, high * 0.955), [0, high * 0.955, 0], 'Soot', true),
    ...Array.from({ length: bands }, (_, i) => { const share = 0.72 - i * 0.22; return hoop(8, radius * (1.05 - 0.27 * ((share - 0.1) / 0.76)), high * share, Math.min(0.16, high * 0.1), 'Cloth'); }).flat(),
  ];
}
const smoke = (size: number, lean = 1): Face[] => [[0, 0.5, 0.62], [0.35, 1.35, 0.85], [0.95, 2.2, 1.05]].flatMap(([x, y, r], i) => lump([x * size * lean, y * size, -x * size * 0.4], [r * size, r * size * 0.8, r * size], 'Smoke', 7, i + 2));
const flame = (size: number): Face[] => at(0, 0, 0, [...circle(4, (i) => horn([[0.2, 0, 0], [0.3, 0.4, 0.05], [0.08 + (i % 2) * 0.1, 0.8 + (i % 2) * 0.2, 0]], 0.18, 0, 'Fire', 3, 5)), ...gem([0, -0.05, 0], [0, 1.15, 0], 0.25, 'Glow', 5, 0.35)], 0, size);

const bomb = (size: number): Face[] => at(0, 0, 0, [...lathe(10, [[0, -1], [0.55, -0.83], [0.92, -0.38]], 'Soot'), ...lathe(10, [[0.92, -0.38], [1, -0.02], [0.96, 0.28]], 'Cloth'), ...lathe(10, [[0.96, 0.28], [0.7, 0.71], [0.3, 0.95]], 'Soot'), ...drum(6, [[0.3, 0.88], [0.3, 1.15]], 'Gilt'), ...horn([[0, 1.1, 0], [0.12, 1.4, 0], [0.42, 1.5, 0.1]], 0.07, 0.05, 'Rope', 3, 4)], 0, size);
const mine = (size: number): Face[] => at(0, 0, 0, [...lathe(10, [[0.85, 0], [1, 0.12], [1, 0.34]], 'Soot'), ...lathe(10, [[1, 0.34], [0.78, 0.5]], 'Cloth'), ...lathe(10, [[0.78, 0.5], [0.4, 0.58], [0.36, 0.72], [0, 0.78]], 'Brass'), ...circle(5, () => cone(0, 0.4, 0.86, 0.16))], 0, size);
const barrel = (size: number, material = 'Oak'): Face[] => at(0, 0, 0, [...lathe(9, [[0.72, 0], [0.92, 0.5], [0.96, 1], [0.92, 1.5], [0.72, 2]], material), ...lid(ring(9, 0.72, 1.96), [0, 1.96, 0], 'Oak', true), ...[0.3, 1.5].flatMap((y) => hoop(9, 0.88, y, 0.18, 'Iron', 0.1))], 0, size);
const rocket = (long: number, thick: number): Face[] => forward([...lathe(7, [[thick * 1.2, 0], [thick, long * 0.1], [thick, long * 0.62]], 'Brass'), ...hoop(7, thick, long * 0.32, long * 0.07, 'Soot', thick * 0.12), ...lathe(7, [[thick * 1.35, long * 0.62], [thick * 1.2, long * 0.72], [thick * 0.7, long * 0.88], [0, long]], 'Cloth'), ...lid([...ring(7, thick * 1.2, 0)].reverse(), [0, 0.02, 0], 'Soot', true), ...circle(3, () => block([0, -long * 0.06, thick * 1.3], [thick * 0.25, long * 0.26, thick * 1.1], 'Iron'))]);

/** A standing boiler with riveted bands and a round top. */
function boiler(radius: number, high: number, dome = 'Brass'): Face[] {
  const top = high - radius * 0.62;
  return [
    ...lathe(12, [[radius * 1.12, 0], [radius * 1.12, high * 0.07], [radius, high * 0.08], [radius, top]], 'Brass'), ...lathe(12, [[radius, top], [radius * 0.8, top + radius * 0.36], [radius * 0.4, high - radius * 0.06]], dome), ...lathe(12, [[radius * 0.4, high - radius * 0.06], [0, high]], 'Brass'), ...[0.12, 0.8].flatMap((s) => hoop(12, radius, top * s, radius * 0.17, 'Iron', radius * 0.07)),
    ...circle(12, () => stud(0, top * 0.8 + radius * 0.085, radius * 1.05, radius * 0.06)), ...drum(6, [[radius * 0.2, high - radius * 0.1], [radius * 0.2, high + radius * 0.16], [radius * 0.3, high + radius * 0.2]], 'Gilt'),
  ];
}
const gauge = (radius: number): Face[] => [...plate(round(10, radius), 0.05, 'Gilt'), ...plate(round(10, radius * 0.76), 0.06, 'Cream'), ...placed(block([0, 0, 0.03], [radius * 0.12, radius * 0.66, 0.01], 'Soot'), { roll: 0.7 })];

const arch = (wide: number, high: number): Outline => [[-wide / 2, 0], [wide / 2, 0], ...Array.from({ length: 7 }, (_, i): [number, number] => [Math.cos((i / 6) * Math.PI) * wide * 0.5, high - wide * 0.5 + Math.sin((i / 6) * Math.PI) * wide * 0.5])];
/** A round-topped opening in a frame of pale stone: a door, a window, or the mouth of a furnace. */
const opening = (wide: number, high: number, inside = 'Soot'): Face[] => [...plate(arch(wide * 1.3, high + wide * 0.15), 0.05, 'Stone'), ...at(0, 0.001, 0, plate(arch(wide, high), 0.075, inside))];
const window = (wide: number, high: number): Face[] => [...opening(wide, high, 'Glass'), ...block([0, 0, 0.04], [wide * 0.1, high * 0.96, 0.02], 'Soot'), ...block([0, high * 0.42, 0.04], [wide * 0.96, wide * 0.1, 0.02], 'Soot')];
const gate = (wide: number, high: number): Face[] => [...opening(wide, high, 'Iron'), ...block([0, 0, 0.04], [wide * 0.05, high * 0.98, 0.012], 'Soot'), ...[0.2, 0.6].flatMap((y) => block([0, high * y, 0.04], [wide * 0.94, high * 0.08, 0.02], 'Brass')), ...SIDES.flatMap((s) => [0.24, 0.64].flatMap((y) => stud(s * wide * 0.3, high * y, 0.06)))];

const chance = (seed: number): number => { const v = Math.sin(seed * 127.1) * 43758.5; return v - Math.floor(v); };
/** Single bricks that came out of the kiln darker or lighter than the rest. */
const bricks = (wide: number, high: number, count: number, seed: number): Face[] => Array.from({ length: count }, (_, i) => {
  const w = 0.12, h = 0.05, x = (chance(seed + i) - 0.5) * (wide - w), y = Math.round((chance(seed + i + 40) * (high - h)) / 0.06) * 0.06;
  return flat(i % 3 ? 'Clinker' : 'Clay', [x - w / 2, y, 0.004], [x + w / 2, y, 0.004], [x + w / 2, y + h, 0.004], [x - w / 2, y + h, 0.004]);
});
/** Brick walls with piers at the corners, on a foot of stone. */
function walls(wide: number, high: number, deep: number): Face[] {
  const many = (long: number) => Math.round(long * high * 14);
  return [
    ...block([0, 0, 0], [wide, high, deep], 'Brick'), ...block([0, 0, 0], [wide + 0.07, 0.09, deep + 0.07], 'Stone'), ...block([0, high - 0.05, 0], [wide + 0.06, 0.06, deep + 0.06], 'Stone'), ...SIDES.flatMap((i) => SIDES.flatMap((k) => block([i * wide * 0.5, 0, k * deep * 0.5], [0.1, high, 0.1], 'Clinker'))),
    ...[0, 2].flatMap((q) => placed(at(0, 0.1, deep / 2, bricks(wide * 0.9, high - 0.18, many(wide), q + wide * 7)), { turn: (q * Math.PI) / 2 })), ...[1, 3].flatMap((q) => placed(at(0, 0.1, wide / 2, bricks(deep * 0.9, high - 0.18, many(deep), q + deep * 5)), { turn: (q * Math.PI) / 2 })),
  ];
}
/** The roof of a factory: teeth of a saw, painted slopes on the left and glass on the right. */
function saw(wide: number, deep: number, high: number, teeth: number): Face[] {
  const w = (wide + 0.1) / teeth, z = deep / 2 + 0.05;
  return Array.from({ length: teeth }, (_, i) => i).flatMap((i) => {
    const a = -(wide + 0.1) / 2 + i * w, b = a + w, band = (from: number, to: number, material: string): Face => flat(material, [a, 0, from], [b, high, from], [b, high, to], [a, 0, to]), panes = Math.max(2, Math.round(deep / 0.3));
    return [
      band(z, z - 0.05, 'Hem'), band(z - 0.05, 0.02, 'Cloth'), band(0.02, -0.02, 'Hem'), band(-0.02, 0.05 - z, 'Cloth'), band(0.05 - z, -z, 'Hem'), flat('Brick', [a, 0, z], [b, 0, z], [b, high, z]), flat('Brick', [b, 0, -z], [a, 0, -z], [b, high, -z]), flat('Glass', [b, 0, z], [b, 0, -z], [b, high, -z], [b, high, z]),
      ...block([b - 0.01, high - 0.03, 0], [0.06, 0.06, deep + 0.14], 'Brass'), ...Array.from({ length: panes + 1 }, (_, k) => block([b, 0, -z + (k * 2 * z) / panes], [0.03, high, 0.025], 'Iron')).flat(),
    ];
  });
}
const hall = (wide: number, high: number, deep: number, teeth: number, tall = 0.36): Face[] => [...walls(wide, high, deep), ...at(0, high, 0, saw(wide, deep, tall, teeth))];
/** Four slopes that lean inwards. */
const box = (wide: number, deep: number, y: number): P[] => [[-wide / 2, y, deep / 2], [wide / 2, y, deep / 2], [wide / 2, y, -deep / 2], [-wide / 2, y, -deep / 2]];
const slopes = (low: [number, number], high: [number, number], from: number, to: number, material = 'Cloth'): Face[] => [...belt(box(...low, from), box(...high, to), material, true), flat(material, ...box(...high, to))];

/** The ground under a building: worn cobbles with oil on them, 0.1 high. */
function yard(half = 0.975, stains = 1): Face[] {
  const cut = half * 0.72, edge = (r: number, c: number, y: number): P[] => [[-c, y, r], [c, y, r], [r, y, c], [r, y, -c], [c, y, -r], [-c, y, -r], [-r, y, -c], [-r, y, c]], count = Math.round(half * half * 42);
  return [
    ...belt(edge(half, cut, 0), edge(half, cut, 0.07), 'Clinker', true), ...belt(edge(half, cut, 0.07), edge(half * 0.95, cut * 0.95, 0.1), 'Stone', true), ...lid(edge(half * 0.95, cut * 0.95, 0.1), [0, 0.1, 0], 'Cobble', true),
    ...Array.from({ length: count }, (_, i) => { const x = (chance(i + 3) - 0.5) * half * 1.7, z = (chance(i + 91) - 0.5) * half * 1.7; return Math.abs(x) + Math.abs(z) > half * 1.45 ? [] : at(x, 0.1, z, lid(ring(5, 0.05 + chance(i) * 0.03, 0.002), [0, 0.018, 0], i % 2 ? 'Stone' : 'Clinker', true), i); }).flat(),
    ...Array.from({ length: stains }, (_, i) => at((chance(i + 5) - 0.5) * half, 0.122, half * (0.5 + chance(i + 7) * 0.2), lid(around(9, (a, k) => [Math.sin(a) * 0.17 * (0.8 + chance(k) * 0.4), 0, Math.cos(a) * 0.11]), [0, 0, 0], 'Soot', true))).flat(),
  ];
}
const rails = (long: number, apart = 0.36): Face[] => [...Array.from({ length: Math.round(long / 0.16) }, (_, i) => block([0, 0.1, -long / 2 + 0.08 + i * 0.16], [apart * 1.6, 0.03, 0.07], 'Oak')).flat(), ...SIDES.flatMap((s) => block([(s * apart) / 2, 0.13, 0], [0.035, 0.035, long], 'Iron'))];
const flag = (high: number): Face[] => [...rod([0, 0, 0], [0, high, 0], 0.022, 'Brass'), ...cone(0, high, 0, 0.045), ...Array.from({ length: 3 }, (_, i): Face => { const x = 0.02 + i * 0.13, n = x + 0.13, wave = (v: number) => Math.sin(v * 12) * 0.03; return { corners: [[x, high - 0.32 + i * 0.03, wave(x)], [n, high - 0.29 + i * 0.03, wave(n)], [n, high - 0.05 - i * 0.02, wave(n)], [x, high - 0.03 - i * 0.02, wave(x)]], material: 'Cloth' }; })];

/** Blades that lie flat and lift. */
const rotor = (radius: number, blades: number, wide = 0.26): Face[] => [
  ...circle(blades, () => placed([...plate([[-wide * 0.22, radius * 0.1], [wide * 0.22, radius * 0.1], [wide * 0.5, radius * 0.8], [-wide * 0.5, radius * 0.8]].map(([x, y]): [number, number] => [x, y - radius * 0.5]), 0.03, 'Cloth'), ...at(0, radius * 0.39, 0, plate([[-wide * 0.5, -radius * 0.09], [wide * 0.5, -radius * 0.09], [wide * 0.34, radius * 0.1], [-wide * 0.34, radius * 0.1]], 0.035, 'Gilt'))], { at: [0, 0, radius * 0.5], tip: Math.PI / 2, roll: 0.22 })),
  ...drum(8, [[radius * 0.14, -0.05], [radius * 0.17, 0.03], [radius * 0.08, 0.12]], 'Brass'),
];
const propeller = (radius: number): Face[] => forward([...rotor(radius, 3, radius * 0.62), ...lathe(8, [[radius * 0.2, -0.04], [radius * 0.2, 0.04], [0, 0.2]], 'Gilt')]);

const coil = (radius: number, high: number, turns: number): Face[] => [...drum(10, [[radius * 0.7, 0], [radius * 0.7, high]], 'Soot'), ...Array.from({ length: turns }, (_, i) => hoop(10, radius * 0.72, (high * (i + 0.2)) / turns, (high * 0.6) / turns, 'Copper', radius * 0.28)).flat()];
const spark = (radius: number): Face[] => [...lathe(10, [[0, -radius], [radius * 0.7, -radius * 0.7], [radius, 0], [radius * 0.7, radius * 0.7], [0, radius]], 'Spark')];
const bolt = (points: P[], thick = 0.03): Face[] => tube(points, points.map((_, i) => (i === 0 || i === points.length - 1 ? 0.004 : thick)), 4, 'Spark');

// Vehicles. Their wheels are parts of their own, which `looks.ts` hangs on turning axles.
const shell = (low: [number, number], high: [number, number], from: number, to: number, material: string): Face[] => slopes(low, high, from, to, material);
const canopy = (wide: number, long: number, y: number): Face[] => [...Array.from({ length: 5 }, (_, i): Face => { const x = (k: number) => (k / 5 - 0.5) * wide, h = (k: number) => y + 0.1 * Math.cos((k / 5 - 0.5) * 2.6); return { corners: [[x(i), h(i), long / 2], [x(i + 1), h(i + 1), long / 2], [x(i + 1), h(i + 1), -long / 2], [x(i), h(i), -long / 2]], material: 'Cloth' }; }), ...SIDES.flatMap((s) => block([0, y + 0.02, (s * long) / 2], [wide, 0.045, 0.04], 'Brass'))];
const cannon = (long: number, thick: number): Face[] => forward([...lathe(9, [[0, -thick], [thick * 0.9, -thick * 0.5], [thick * 1.15, 0], [thick, long * 0.3], [thick * 0.72, long * 0.84]], 'Brass'), ...lathe(9, [[thick * 0.72, long * 0.84], [thick * 1.05, long * 0.88], [thick * 1.05, long], [thick * 0.6, long], [thick * 0.55, long * 0.93]], 'Gilt'), ...lid(ring(9, thick * 0.6, long * 0.95), [0, long * 0.95, 0], 'Soot', true), ...[0.12, 0.45].flatMap((s) => hoop(9, thick * (1.12 - s * 0.3), long * s, long * 0.07, 'Iron'))]);

const steamcart: Face[] = [
  ...keel(0.4, -0.3, 0.4), ...keel(0.33, 0.42, 0.2), ...block([0, 0.24, 0], [0.4, 0.09, 1.16], 'Soot'), ...shell([0.5, 0.56], [0.56, 0.6], 0.32, 0.62, 'Iron').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y, z - 0.36]) })), ...block([0, 0.6, -0.36], [0.6, 0.05, 0.64], 'Brass'),
  ...at(0, 0.54, -0.1, forward([...lathe(10, [[0.21, 0], [0.21, 0.62]], 'Brass'), ...lathe(10, [[0.225, 0.56], [0.225, 0.72], [0.12, 0.76], [0, 0.77]], 'Iron'), ...[0.14, 0.36].flatMap((y) => hoop(10, 0.21, y, 0.05, 'Iron')), ...circle(8, () => stud(0, 0.64, 0.222))])),
  ...SIDES.flatMap((s) => [-0.6, -0.12].flatMap((z) => rod([s * 0.27, 0.6, z], [s * 0.27, 1.0, z], 0.022, 'Brass'))), ...at(0, 0, -0.36, canopy(0.74, 0.72, 0.96)), ...at(0.17, 0.66, 0.47, chimney(0.075, 0.42, 'Iron', 0)), ...at(-0.1, 0.8, 0.02, drum(8, [[0.1, -0.1], [0.12, 0]], 'Iron')),
];
const chargecart: Face[] = [
  ...keel(0.36, -0.46, 0.3), ...keel(0.1, 0.52, 0.3), ...block([0, 0.3, -0.16], [0.44, 0.1, 1.12], 'Soot'), ...SIDES.flatMap((s) => [...block([s * 0.36, 0.25, 0.52], [0.05, 0.12, 0.12], 'Brass'), ...rod([s * 0.36, 0.32, 0.52], [s * 0.22, 0.38, 0.18], 0.035, 'Iron')]),
  ...at(0, 0.38, 0.14, boiler(0.2, 0.52)), ...at(0, 0.86, 0.14, chimney(0.085, 0.4, 'Iron', 0)),
  ...around(7, (_, i) => { const a = -0.5 + (i / 6) * 1.7; return [0, 0.31 + Math.cos(a) * 0.37, 0.52 + Math.sin(a) * 0.37]; }).slice(0, 6).flatMap((p, i, all) => (i === all.length - 1 ? [] : [{ corners: [[-0.33, p[1], p[2]], [0.33, p[1], p[2]], [0.33, all[i + 1][1], all[i + 1][2]], [-0.33, all[i + 1][1], all[i + 1][2]]] as P[], material: 'Cloth' }])),
  ...block([0, 0.4, -0.42], [0.62, 0.05, 0.62], 'Iron'), ...SIDES.flatMap((s) => block([s * 0.31, 0.42, -0.42], [0.04, 0.13, 0.64], 'Brass')), ...[[-0.14, -0.26], [0.14, -0.26], [-0.14, -0.56], [0.14, -0.56]].flatMap(([x, z]) => at(x, 0.45, z, mine(0.145))), ...at(0, 0.56, -0.41, mine(0.145)),
];
const roller: Face[] = sideways([...drum(14, [[0.24, -0.29], [0.3, -0.29], [0.3, 0.29], [0.24, 0.29]], 'Iron', 'Soot'), ...[-0.29, -0.03, 0.23].flatMap((y) => hoop(14, 0.3, y, 0.06, 'Brass', 0.015)), ...SIDES.flatMap((s) => circle(6, () => rod([0, s * 0.29, 0], [0, s * 0.29, 0.24], 0.022, 'Brass', 4)))]);
/** It sits on the tracks of a model that is longer than high, and drives towards -x like that one. */
const ironwagon: Face[] = placed([
  ...block([0, 0.2, 0], [0.86, 0.14, 1.66], 'Soot'), ...SIDES.flatMap((s) => [...block([s * 0.51, 0.34, -0.02], [0.32, 0.045, 1.78], 'Cloth'), ...block([s * 0.67, 0.3, -0.02], [0.03, 0.1, 1.8], 'Brass'), ...[-0.7, -0.35, 0, 0.35, 0.7].flatMap((z) => cone(s * 0.6, 0.385, z, 0.028))]),
  ...at(0, 0, -0.04, [...shell([0.8, 1.5], [0.62, 1.1], 0.34, 0.74, 'Plate'), ...shell([0.66, 1.14], [0.6, 1.08], 0.74, 0.78, 'Brass')]), ...SIDES.flatMap((s) => [-0.5, -0.17, 0.17, 0.5].flatMap((z) => at(s * 0.352, 0.56, z - 0.04, placed(stud(0, 0, 0, 0.04), { turn: (s * Math.PI) / 2 })))),
  ...at(0, 0.78, 0.12, [...drum(10, [[0.2, 0], [0.2, 0.1], [0.12, 0.17]], 'Cloth', 'Brass'), ...hoop(10, 0.2, 0, 0.04, 'Gilt')]), ...SIDES.flatMap((s) => at(s * 0.13, 0.74, -0.36, chimney(0.09, 0.6, 'Iron', 0))), ...at(0, 0.78, -0.12, forward(drum(8, [[0.09, -0.12], [0.09, 0.12]], 'Copper'))),
  ...at(0, 0.6, 0.5, cannon(0.72, 0.1)), ...[-2, -1, 0, 1, 2].flatMap((i) => horn([[i * 0.13, 0.42, 0.78], [i * 0.1, 0.24, 1.0], [i * 0.05, 0.12, 1.2 - Math.abs(i) * 0.05]], 0.05, 0.018, 'Brass', 3, 4)), ...block([0, 0.36, 0.78], [0.72, 0.09, 0.08], 'Iron'),
], { turn: -Math.PI / 2 });

const rack: Face[] = placed([...block([0, -0.06, -0.02], [0.66, 0.04, 0.74], 'Iron'), ...[0, 1].flatMap((row) => [-1.5, -0.5, 0.5, 1.5].flatMap((i) => at(i * 0.155, 0.05 + row * 0.16, -0.46 + row * 0.06, rocket(0.98, 0.066)))), ...[-0.3, 0.12].flatMap((z) => [...SIDES.flatMap((s) => block([s * 0.33, -0.06, z], [0.04, 0.36, 0.06], 'Brass')), ...block([0, 0.29, z], [0.7, 0.035, 0.06], 'Brass'), ...block([0, 0.11, z], [0.66, 0.03, 0.05], 'Iron')])], { tip: -0.42 });
const rocketbench: Face[] = [
  ...keel(0.42, 0.06, 0.34), ...SIDES.flatMap((s) => [...rod([s * 0.2, 0.36, 0.3], [s * 0.2, 0.06, -0.78], 0.04, 'Oak'), ...rod([s * 0.3, 0.3, 0.06], [s * 0.3, 0.72, 0.02], 0.045, 'Iron'), ...rod([s * 0.3, 0.3, 0.32], [s * 0.3, 0.7, 0.04], 0.03, 'Iron')]),
  ...block([0, 0.02, -0.8], [0.52, 0.07, 0.09], 'Iron'), ...block([0, 0.28, 0.06], [0.7, 0.08, 0.16], 'Iron'), ...at(0.14, 0.12, -0.48, barrel(0.095, 'Cloth')), ...at(-0.12, 0.14, -0.48, barrel(0.085)), ...block([0, 0.09, -0.48], [0.5, 0.04, 0.3], 'Oak'),
];

const GORES = 12;
/** The skin of a balloon that lies along z, in stripes. */
const balloon = (profile: Outline): Face[] => forward(profile.slice(1).flatMap(([r, y], k) => { const [a, b] = [ring(GORES, profile[k][0], profile[k][1]), ring(GORES, r, y)]; return belt(a, b, 'Cloth', true).map((f, i) => ({ ...f, material: i % 3 === 2 ? 'Cream' : 'Cloth' })); }));
const barge: Face[] = [
  ...at(0, 0.98, 0, [...balloon([[0, -1.02], [0.2, -0.94], [0.36, -0.66], [0.44, -0.2], [0.43, 0.28], [0.33, 0.66], [0.16, 0.92], [0.1, 0.98]]), ...forward([...hoop(12, 0.36, -0.68, 0.045, 'Brass', 0.025), ...hoop(12, 0.44, -0.08, 0.05, 'Brass'), ...hoop(12, 0.35, 0.58, 0.045, 'Brass', 0.03), ...lathe(8, [[0.17, 0.89], [0.12, 1.0], [0.03, 1.08], [0, 1.24]], 'Gilt')]),
    ...[0, 1, 2, 3].flatMap((q) => placed(plate([[-0.02, -0.02], [0.26, -0.16], [0.26, 0.12], [-0.02, 0.3]].map(([x, y]): [number, number] => [x, y]), 0.03, 'Cloth'), { tip: Math.PI / 2 }).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => { const a = (q * Math.PI) / 2, out = x + 0.24; return [out * Math.cos(a) - y * Math.sin(a), out * Math.sin(a) + y * Math.cos(a), z - 0.84]; }) })))]),
  ...slopes([0.2, 0.62], [0.36, 0.98], 0.14, 0.38, 'Iron'), ...block([0, 0.37, 0], [0.42, 0.045, 1.04], 'Brass'), ...horn([[0, 0.3, 0.46], [0, 0.32, 0.62], [0, 0.44, 0.74]], 0.09, 0.02, 'Brass', 3, 5), ...SIDES.flatMap((s) => [-0.36, 0.36].flatMap((z) => rod([s * 0.17, 0.4, z], [s * 0.24, 0.68, z], 0.018, 'Rope', 4))),
  ...at(0, 0.4, -0.18, sideways(drum(8, [[0.09, -0.13], [0.09, 0.13]], 'Copper'))), ...at(0.13, 0.42, 0.36, cannon(0.36, 0.045)), ...at(-0.13, 0.42, 0.36, cannon(0.36, 0.045)), ...SIDES.flatMap((s) => [...rod([s * 0.15, 0.36, -0.46], [s * 0.52, 0.5, -0.52], 0.028, 'Iron'), ...at(s * 0.52, 0.5, -0.5, forward(drum(8, [[0.05, -0.12], [0.085, -0.04], [0.085, 0.14], [0.05, 0.16]], 'Brass')))]),
  ...[-0.24, 0, 0.24].flatMap((z) => [...rod([0, 0.1, z], [0, 0.2, z], 0.02, 'Brass'), ...at(0, 0.02, z, bomb(0.095))]),
];

// What people wear. They are about 3 high.
const nozzle: Face[] = [...lathe(7, [[0.09, -0.2], [0.09, 0.35], [0.06, 0.38], [0.06, 0.78], [0.15, 0.92], [0.12, 0.93]], 'Brass'), ...hoop(7, 0.09, 0.05, 0.12, 'Iron', 0.03), ...at(0, 0.86, 0, flame(0.52))];
const helm: Face[] = [...lathe(12, [[0.62, 0.42], [0.86, 0.4], [0.88, 0.46], [0.64, 0.56]], 'Brass'), ...lathe(12, [[0.64, 0.54], [0.64, 0.76], [0.5, 1.0], [0.26, 1.14], [0, 1.18]], 'Cloth'), ...tube(Array.from({ length: 6 }, (_, i): P => { const a = -1.2 + i * 0.45; return [0, 0.58 + Math.cos(a) * 0.62, Math.sin(a) * 0.68]; }), [0.05, 0.08, 0.1, 0.1, 0.08, 0.05], 5, 'Brass'), ...at(0, 0.74, 0.6, [...forward(drum(8, [[0.15, 0], [0.19, 0.14]], 'Brass', 'Glow'))])];
const tanks: Face[] = [...SIDES.flatMap((s) => at(s * 0.25, -0.42, -0.5, [...drum(9, [[0.14, 0], [0.24, 0.1], [0.24, 0.9], [0.12, 1.06], [0.08, 1.2]], 'Brass'), ...hoop(9, 0.24, 0.24, 0.12, 'Iron'), ...hoop(9, 0.24, 0.56, 0.24, 'Cloth')])), ...pipe([[-0.25, 0.76, -0.5], [0, 0.98, -0.5], [0.25, 0.76, -0.5]], 0.05), ...pipe([[-0.3, -0.3, -0.5], [-0.62, -0.42, -0.2], [-0.5, -0.3, 0.12]], 0.05)];
const tophat: Face[] = [...lathe(12, [[0.6, 0.6], [0.84, 0.66], [0.84, 0.71], [0.56, 0.72]], 'Soot'), ...lathe(12, [[0.55, 0.7], [0.56, 0.92]], 'Cloth'), ...drum(12, [[0.55, 0.9], [0.5, 1.2], [0.6, 1.62], [0.5, 1.66]], 'Soot'), ...hoop(12, 0.55, 1.38, 0.08, 'Gilt', 0.03), ...SIDES.flatMap((s) => at(s * 0.23, 0.84, 0.54, forward(drum(8, [[0.2, 0], [0.2, 0.12], [0.15, 0.14]], 'Gilt', 'Glass'))))];
const coat: Face[] = [
  ...belt(ring(10, 0.98, -1.12, 0.96), ring(10, 0.62, -0.3, 0.86), 'Oak'), ...belt(ring(10, 0.62, -0.3, 0.86), ring(10, 0.5, 0.1, 0.8), 'Oak'), ...belt(ring(10, 1.0, -1.2, 0.96), ring(10, 0.98, -1.1, 0.96), 'Gilt'), ...hoop(10, 0.52, -0.02, 0.12, 'Soot', 0.04),
  ...belt(ring(10, 0.9, 0.42, 0.85), ring(10, 0.5, 0.62, 0.9), 'Cloth'), ...belt(ring(10, 0.95, 0.36, 0.85), ring(10, 0.9, 0.43, 0.85), 'Gilt'), ...[0.5, 0.2, -0.45, -0.8].flatMap((y, i) => stud(0.12, y, 0.56 + i * 0.12, 0.05)),
];
const burner: Face[] = [...at(0, -0.6, -0.72, boiler(0.36, 1.35)), ...at(0, 0.74, -0.72, chimney(0.17, 0.95, 'Iron', 0)), ...at(0, 0.2, -1.1, placed(gauge(0.16), { turn: Math.PI })), ...pipe([[-0.36, -0.2, -0.7], [-0.72, -0.3, -0.3], [-0.55, -0.2, 0.1]], 0.05)];
const flask: Face[] = [...lathe(8, [[0, 0], [0.3, 0.08], [0.34, 0.26], [0.16, 0.5], [0.1, 0.56], [0.1, 0.78]], 'Fog'), ...drum(6, [[0.12, 0.76], [0.13, 0.9]], 'Oak'), ...hoop(8, 0.1, 0.54, 0.06, 'Gilt', 0.04)];

// What machines wear.
const blast: Face[] = [...rotor(0.78, 4, 0.34), ...lathe(6, [[0.05, -0.2], [0.05, 0]], 'Iron')];
const gnat: Face[] = [...at(0, 0.06, -0.2, forward([...lathe(8, [[0.02, -0.78], [0.05, -0.6], [0.12, -0.42]], 'Gilt'), ...lathe(8, [[0.12, -0.42], [0.19, -0.26]], 'Cloth'), ...lathe(8, [[0.19, -0.26], [0.22, -0.12]], 'Brass'), ...lathe(8, [[0.22, -0.12], [0.2, 0.06]], 'Cloth')])), ...SIDES.flatMap((s) => at(s * 0.1, 0.17, 0.17, forward(drum(8, [[0.07, 0], [0.095, 0.07]], 'Gilt', 'Glow'))))];
const cask: Face[] = [...at(0, 0, 0, barrel(0.22, 'Cloth')), ...SIDES.flatMap((s) => at(s * 0.09, -0.02, 0.22, forward(drum(8, [[0.07, 0], [0.09, 0.07]], 'Gilt', 'Glow')))), ...at(0, 0.43, 0, [...drum(7, [[0.07, 0], [0.05, 0.05]], 'Gilt'), ...tube(bent([[0, 0.02, 0], [-0.02, 0.22, -0.06], [0.03, 0.34, -0.2]], 4), thinning(4, 0.022, 0.018), 4, 'Rope'), ...at(0.03, 0.31, -0.2, flame(0.2))])];
const key: Face[] = placed([...drum(8, [[0.16, 0], [0.16, 1.0]], 'Iron'), ...hoop(8, 0.16, 0.12, 0.14, 'Gilt', 0.08), ...at(0, 1.55, 0, [...SIDES.flatMap((s) => at(s * 0.52, 0, 0, placed(lathe(10, [[0.6, -0.1], [0.6, 0.1], [0.3, 0.1], [0.3, -0.1], [0.6, -0.1]], 'Gilt'), { tip: Math.PI / 2 }))), ...block([0, -0.55, 0], [0.34, 0.7, 0.22], 'Gilt')])], { tip: -Math.PI / 2 });
const pauldron = (size: number): Face[] => at(0, 0, 0, [...lathe(10, [[0.72, -0.3], [0.76, -0.2], [0.72, -0.12]], 'Gilt'), ...lathe(10, [[0.72, -0.14], [0.62, 0.22], [0.36, 0.46], [0, 0.54]], 'Cloth'), ...circle(6, () => stud(0, -0.2, 0.75, 0.07)), ...cone(0, 0.52, 0, 0.13)], 0, size);
const cuirass: Face[] = [...lathe(12, [[0.7, -0.75], [0.96, -0.4]], 'Brass'), ...lathe(12, [[0.96, -0.4], [1.04, 0.15], [0.98, 0.4]], 'Cloth'), ...lathe(12, [[0.98, 0.4], [0.9, 0.62], [0.5, 0.86]], 'Brass'), ...hoop(12, 0.99, -0.34, 0.14, 'Iron', 0.05), ...hoop(12, 0.93, 0.44, 0.12, 'Iron', 0.05), ...circle(12, () => stud(0, 0.5, 0.98, 0.05)), ...at(0, 0.06, 1.0, gauge(0.34))];
const visor: Face[] = [...lathe(10, [[0.62, -0.25], [0.66, 0.1], [0.62, 0.45], [0.4, 0.76], [0, 0.88]], 'Brass'), ...hoop(10, 0.64, 0.08, 0.2, 'Soot', 0.03), ...SIDES.flatMap((s) => at(s * 0.24, 0.18, 0.66, plate(round(8, 0.11), 0.06, 'Glow'))), ...hoop(10, 0.64, 0.32, 0.08, 'Gilt', 0.04), ...placed(plate([[-0.62, 0.3], [0.55, 0.42], [0.3, 0.95], [-0.2, 1.12], [-0.72, 0.86]], 0.16, 'Cloth'), { turn: Math.PI / 2 })];
const furnace: Face[] = [
  ...lathe(14, [[0.7, -1.2], [1.05, -0.95], [1.28, -0.2], [1.24, 0.65], [0.9, 1.2], [0.5, 1.42]], 'Brass'), ...hoop(14, 1.2, -0.62, 0.18, 'Iron', 0.05), ...hoop(14, 1.24, 0.5, 0.18, 'Iron', 0.05), ...circle(14, () => stud(0, 0.59, 1.29, 0.06)),
  ...at(0, -0.36, 1.2, [...plate(arch(1.08, 0.96), 0.2, 'Gilt'), ...at(0, 0.09, 0.02, plate(arch(0.8, 0.74), 0.22, 'Fire')), ...[-0.24, 0, 0.24].flatMap((x) => block([x, 0.06, 0.13], [0.07, 0.74, 0.05], 'Soot'))]), ...SIDES.flatMap((s) => placed(chimney(0.3, 2.3, 'Iron', 1), { at: [s * 0.62, 0.7, -0.95], tip: -0.16 })), ...pipe([[-1.1, 0.2, -0.5], [0, 0.5, -1.7], [1.1, 0.2, -0.5]], 0.13),
];
/** It lies around the head, for a wheel that stands would be a mere line to those who see the engine from the side. */
const crown: Face[] = [...lathe(20, [[1.12, -0.1], [1.12, 0.1], [0.78, 0.1], [0.78, -0.1], [1.12, -0.1]], 'Gilt'), ...circle(14, () => block([0, -0.09, 1.23], [0.26, 0.18, 0.28], 'Gilt')), ...circle(7, () => at(0, 0.09, 0.95, cone(0, 0, 0, 0.09, 'Iron')))];
const brow: Face[] = [...lathe(10, [[0.7, -0.1], [0.74, 0.2], [0.6, 0.6], [0.3, 0.86], [0, 0.92]], 'Brass'), ...hoop(10, 0.7, 0.05, 0.2, 'Soot', 0.05), ...SIDES.flatMap((s) => at(s * 0.26, 0.15, 0.74, plate(round(8, 0.14), 0.07, 'Glow'))), ...placed(plate([[-0.75, 0.3], [0.62, 0.45], [0.4, 1.1], [-0.2, 1.35], [-0.9, 1.0]], 0.2, 'Cloth'), { turn: Math.PI / 2 }), ...lathe(8, [[0.3, -0.5], [0.42, -0.1]], 'Iron')];
/** Plates for thin legs and arms. They run along the bone. */
const greave: Face[] = [...drum(9, [[0.26, 0], [0.42, 0.2], [0.34, 0.95], [0.46, 1.15]], 'Brass'), ...hoop(9, 0.36, 0.5, 0.14, 'Iron', 0.05)];
const boot: Face[] = [...slopes([0.72, 1.25], [0.5, 0.7], -0.1, 0.42, 'Iron').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y, z + 0.3]) })), ...block([0, -0.1, 0.78], [0.74, 0.22, 0.34], 'Brass')];

const charge: Face[] = [...circle(9, (i) => lump([0, 0.02, 0.4 + (i % 2) * 0.05], [0.12, 0.05 + (i % 3) * 0.02, 0.1], 'Earth', 5, i + 1)), ...mine(0.36), ...at(0, 0.24, 0, lump([0, 0.03, 0], [0.07, 0.06, 0.07], 'Fire', 6))];

// Buildings.
const stack = (x: number, z: number, faces: (i: number) => Face[], places: P[]): Face[] => places.flatMap(([a, y, b], i) => at(x + a, 0.1 + y, z + b, faces(i), i));

const BUILDINGS: Record<string, Face[]> = {
  rotorshed: [...yard(), ...at(-0.3, 0.1, -0.3, hall(1.0, 0.62, 1.0, 2, 0.32)), ...at(-0.3, 0.1, 0.2, gate(0.42, 0.46)), ...at(0.24, 0.3, -0.3, placed(window(0.22, 0.28), { turn: Math.PI / 2 })),
    ...at(0.5, 0.1, 0.38, [...drum(10, [[0.4, 0], [0.38, 0.12]], 'Iron', 'Soot'), ...hoop(10, 0.38, 0.06, 0.07, 'Brass'), ...lathe(8, [[0.09, 0.1], [0.05, 0.75]], 'Iron')]), ...at(0.42, 1.0, 0.36, rotor(0.64, 4, 0.36)), ...at(-0.68, 0.1, -0.68, chimney(0.12, 1.5))],
  bombhangar: [...yard(), ...at(0, 0.1, -0.2, [...Array.from({ length: 8 }, (_, i): Face[] => {
    const p = (k: number, r = 0.74): [number, number] => [Math.cos((k / 8) * Math.PI) * r, 0.34 + Math.sin((k / 8) * Math.PI) * r], [a, b] = [p(i), p(i + 1)], [c, d] = [p(i, 0.78), p(i + 1, 0.78)];
    return [{ corners: [[a[0], a[1], 0.62], [b[0], b[1], 0.62], [b[0], b[1], -0.62], [a[0], a[1], -0.62]], material: i % 4 === 1 ? 'Cream' : 'Cloth' }, ...[-0.6, 0, 0.6].map((z) => [z - 0.04, z + 0.04]).flatMap(([from, to]): Face[] => [flat('Brass', [c[0], c[1], to], [c[0], c[1], from], [d[0], d[1], from], [d[0], d[1], to]), flat('Brass', [a[0], a[1], to], [c[0], c[1], to], [d[0], d[1], to], [b[0], b[1], to])]), flat('Brick', [a[0], a[1], -0.6], [b[0], b[1], -0.6], [0, 0.34, -0.6]), flat('Brick', [0, 0.34, -0.61], [b[0], b[1], -0.61], [a[0], a[1], -0.61])];
  }).flat(), ...SIDES.flatMap((s) => block([s * 0.74, 0, 0], [0.1, 0.36, 1.26], 'Brick')), ...block([0, 0, -0.6], [1.48, 0.36, 0.06], 'Brick')]),
    ...at(0, 0.52, -0.02, [...balloon([[0.3, -0.4], [0.32, 0.1], [0.24, 0.42], [0.1, 0.6]]), ...forward([...lathe(8, [[0.12, 0.57], [0.08, 0.66], [0, 0.8]], 'Gilt'), ...hoop(12, 0.3, 0.12, 0.04, 'Brass', 0.03)])]), ...SIDES.flatMap((s) => rod([s * 0.2, 0.1, 0.2], [s * 0.12, 0.32, 0.2], 0.03, 'Iron')), ...stack(0.68, 0.7, () => bomb(0.12), [[0, 0.12, 0], [-0.24, 0.12, 0.05], [-0.1, 0.32, 0.02]]), ...at(-0.68, 0.1, 0.68, chimney(0.09, 0.75, 'Iron', 0))],
  cartworks: [...yard(), ...at(-0.1, 0.1, -0.32, hall(1.45, 0.62, 0.95, 2, 0.4)), ...at(-0.1, 0.1, 0.16, gate(0.5, 0.52)), ...at(-0.62, 0.32, 0.16, window(0.2, 0.26)), ...at(0.42, 0.32, 0.16, window(0.2, 0.26)), ...at(-0.1, 0, 0.55, rails(0.76)), ...at(0.74, 0.1, -0.6, chimney(0.13, 1.7)),
    ...at(0.62, 0.38, 0.62, placed(wheel(0.27, 0.09), { roll: 0.25 })), ...at(-0.1, 1.2, 0.2, wheel(0.42, 0.12).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [z, y, -x]) }))), ...at(-0.68, 0.16, 0.62, lying(wheel(0.24, 0.09).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [y, z, x]) }))))],
  chargeworks: [...yard(), ...at(-0.28, 0.1, -0.3, hall(1.15, 0.72, 1.0, 2, 0.4)), ...at(-0.28, 0.1, 0.2, gate(0.46, 0.52)), ...at(-0.72, 0.1, -0.7, chimney(0.13, 1.85)), ...at(0.58, 0.1, -0.36, [...lathe(9, [[0.3, 0], [0.3, 0.72]], 'Brick'), ...lathe(9, [[0.33, 0.7], [0.33, 0.78], [0.14, 1.12], [0.14, 1.2]], 'Cloth'), ...drum(7, [[0.16, 1.18], [0.16, 1.26]], 'Gilt', 'Soot'), ...at(0, 0.06, 0.29, opening(0.24, 0.34))]),
    ...stack(0.42, 0.5, () => mine(0.17), [[0, 0, 0], [0.36, 0, 0.02], [0.18, 0, 0.3], [0.02, 0.13, 0.02], [0.35, 0.13, 0], [0.18, 0.13, 0.18]]), ...at(-0.6, 0.4, 0.62, placed(roller, { turn: 0.3 })), ...at(-0.28, 1.12, 0.06, mine(0.3))],
  ironworks: [...yard(), ...at(0, 0.1, -0.3, hall(1.66, 0.86, 1.05, 3, 0.44)), ...at(0, 0.1, 0.23, [...gate(0.62, 0.66), ...SIDES.flatMap((s) => block([s * 0.6, 0.1, 0], [0.32, 0.62, 0.06], 'Iron')), ...SIDES.flatMap((s) => SIDES.flatMap((i) => [0.18, 0.64].flatMap((y) => stud(s * 0.6 + i * 0.11, y, 0.03, 0.03))))]), ...[-0.62, 0.62].flatMap((x) => at(x, 0.1, -0.72, chimney(0.14, 2.05))), ...at(0, 0, 0.6, rails(0.7, 0.44)), ...at(0, 1.1, 0.28, gear(12, 0.4, 0.09)),
    ...stack(-0.68, 0.62, () => block([0, 0, 0], [0.42, 0.05, 0.3], 'Iron'), [[0, 0, 0], [0.01, 0.055, 0], [0, 0.11, 0.01]]), ...at(0.68, 0.1, 0.6, [...block([0, 0, 0], [0.3, 0.14, 0.3], 'Oak'), ...at(0, 0.2, -0.12, cannon(0.42, 0.08))])],
  fuseshop: [...yard(), ...at(-0.22, 0.1, -0.2, [...lathe(10, [[0.62, 0], [0.62, 0.09]], 'Stone'), ...lathe(10, [[0.58, 0.05], [0.55, 0.78]], 'Brick'), ...lathe(10, [[0.6, 0.76], [0.6, 0.84]], 'Stone'), ...lathe(10, [[0.7, 0.82], [0.3, 1.14]], 'Cloth'), ...hoop(10, 0.69, 0.8, 0.06, 'Brass'), ...circle(10, () => at(0, 0.14, 0.55, bricks(0.3, 0.6, 5, 3))), ...circle(10, () => rod([0, 0.86, 0.69], [0, 1.15, 0.31], 0.02, 'Brass', 4)), ...at(0, 0.05, 0.57, gate(0.36, 0.46))]),
    ...at(-0.22, 1.2, -0.2, [...barrel(0.29, 'Oak'), ...at(0, 0.57, 0, [...pipe([[0, 0, 0], [0.1, 0.24, 0], [0.32, 0.26, 0.05]], 0.03, 'Rope'), ...at(0.33, 0.22, 0.05, flame(0.26))])]), ...stack(0.6, 0.36, (i) => barrel(0.17, i % 2 ? 'Oak' : 'Cloth'), [[0, 0, 0], [-0.02, 0, 0.36], [0.02, 0, -0.36], [0, 0.34, 0.18]]), ...at(-0.62, 0.1, 0.68, barrel(0.15)), ...at(0.52, 0.1, -0.68, chimney(0.1, 1.2))],
  rocketyard: [...yard(), ...at(-0.45, 0.1, -0.42, hall(0.86, 0.6, 0.86, 1, 0.42)), ...at(-0.45, 0.1, 0.02, gate(0.38, 0.44)), ...at(0.4, 0.1, 0.24, [...drum(8, [[0.46, 0], [0.42, 0.12]], 'Iron', 'Soot'), ...hoop(8, 0.42, 0.05, 0.07, 'Brass')]),
    ...placed([...rocket(1.4, 0.18), ...[0, 0.6].flatMap((z) => [...block([0, -0.3, z], [0.46, 0.06, 0.08], 'Iron'), ...SIDES.flatMap((s) => block([s * 0.21, -0.28, z], [0.05, 0.28, 0.08], 'Brass'))]), ...SIDES.flatMap((s) => block([s * 0.13, -0.3, 0.34], [0.05, 0.07, 1.2], 'Iron'))], { at: [-0.06, 0.52, 0.26], tip: -0.85, turn: Math.PI / 2 }),
    ...SIDES.flatMap((s) => [...rod([0.3, 0.2, 0.26 + s * 0.3], [0.52, 0.86, 0.26 + s * 0.1], 0.035, 'Iron'), ...rod([0.76, 0.2, 0.26 + s * 0.24], [0.52, 0.86, 0.26 + s * 0.1], 0.035, 'Iron')]), ...[[0.2, 0.66], [0.2, 0.86], [0.36, 0.76]].flatMap(([y, z]) => at(-0.86, y, z, placed(rocket(0.7, 0.085), { turn: Math.PI / 2 })))],
  torchshop: [...yard(), ...at(-0.25, 0.1, -0.32, hall(1.2, 0.64, 0.95, 2, 0.36)), ...at(-0.5, 0.1, 0.16, gate(0.4, 0.48)), ...at(0.08, 0.16, 0.16, opening(0.3, 0.36, 'Fire')), ...at(0.64, 0.1, -0.42, boiler(0.26, 0.98)), ...at(0.64, 0.1, 0.2, boiler(0.2, 0.7)), ...pipe([[0.64, 0.9, -0.1], [0.64, 1.12, 0.06], [0.64, 0.76, 0.24]], 0.05), ...at(-0.68, 0.1, -0.7, [...chimney(0.12, 1.55, 'Iron', 1), ...at(0, 1.5, 0, flame(0.36))]), ...pipe([[0.4, 0.22, 0.4], [0.1, 0.22, 0.62], [-0.3, 0.2, 0.66]], 0.04)],
  torchhall: [...yard(), ...at(-0.36, 0.1, -0.28, hall(1.05, 0.86, 1.1, 2, 0.42)), ...at(-0.36, 0.1, 0.27, [...opening(0.46, 0.6, 'Fire'), ...[-0.12, 0, 0.12].flatMap((x) => block([x, 0, 0.04], [0.03, 0.58, 0.03], 'Soot'))]), ...at(-0.74, 0.4, 0.27, window(0.15, 0.26)), ...at(0.02, 0.4, 0.27, window(0.15, 0.26)),
    ...at(0.55, 0.1, -0.3, [...lathe(12, [[0.4, 0], [0.4, 0.1], [0.36, 0.12], [0.36, 0.8]], 'Brass'), ...lathe(12, [[0.38, 0.8], [0.32, 0.98], [0.16, 1.1], [0, 1.14]], 'Cloth'), ...hoop(12, 0.36, 0.4, 0.07, 'Iron'), ...hoop(12, 0.37, 0.77, 0.07, 'Gilt'), ...circle(6, () => rod([0, 0, 0.42], [0, 1.16, 0.42], 0.025, 'Iron')), ...hoop(12, 0.42, 1.12, 0.05, 'Iron', 0.02)]),
    ...[[-0.8, -0.72, 1.9], [0.05, -0.74, 1.9], [0.7, 0.62, 0.8]].flatMap(([x, z, h]) => at(x, 0.1, z, [...chimney(0.11, h, 'Iron', h > 1 ? 1 : 0), ...at(0, h - 0.05, 0, flame(h > 1 ? 0.4 : 0.32))])), ...pipe([[0.55, 0.2, 0.12], [0.4, 0.2, 0.5], [0.62, 0.2, 0.62]], 0.045)],
  brasssmithy: [...yard(), ...at(-0.32, 0.1, -0.34, hall(1.08, 0.66, 0.9, 1, 0.5)), ...at(-0.32, 0.1, 0.12, [...opening(0.52, 0.52, 'Fire'), ...block([0, 0, 0.1], [0.62, 0.1, 0.16], 'Stone')]), ...at(0.14, 0.1, -0.7, chimney(0.15, 1.75)),
    ...at(0.6, 0.1, -0.02, [...SIDES.flatMap((s) => block([s * 0.22, 0, 0], [0.09, 1.05, 0.12], 'Iron')), ...block([0, 1.03, 0], [0.62, 0.1, 0.18], 'Cloth'), ...block([0, 0.5, 0], [0.3, 0.26, 0.24], 'Iron'), ...block([0, 0.74, 0], [0.07, 0.32, 0.07], 'Gilt'), ...block([0, 0, 0], [0.4, 0.16, 0.34], 'Oak'), ...block([0, 0.16, 0], [0.26, 0.09, 0.2], 'Soot'), ...at(0, 0.27, 0, lying(gear(9, 0.1, 0.05, 'Gilt', 0)))]),
    ...at(-0.32, 0.99, 0.18, gear(12, 0.27, 0.06)), ...at(0.24, 0.13, 0.7, lying(gear(10, 0.2, 0.05))), ...at(-0.68, 0.28, 0.66, placed(gear(9, 0.18, 0.05, 'Copper', 0), { tip: -0.4 }))],
  arclamp: [...yard(0.8), ...circle(4, () => [...at(0, 0.1, 0.62, coil(0.1, 0.34, 4)), ...at(0, 0.44, 0.62, spark(0.07))], Math.PI / 4), ...at(0, 2.08, 0, [...circle(3, () => tube(bent([[0, 0, 0.18], [0, 0.32, 0.46], [0, 0.72, 0.22]], 5), thinning(5, 0.04, 0.03), 5, 'Brass')), ...at(0, 0.36, 0, spark(0.25)), ...drum(8, [[0.2, 0.68], [0.24, 0.72], [0.1, 0.9]], 'Cloth'), ...cone(0, 0.88, 0, 0.09)]), ...at(0, 1.28, 0, circle(4, () => [{ corners: [[-0.13, 0, 0.36], [0.13, 0, 0.36], [0.13, -0.5, 0.44], [0, -0.62, 0.45], [-0.13, -0.5, 0.44]], material: 'Cloth' }, ...block([0, 0, 0.36], [0.32, 0.04, 0.05], 'Gilt')]))],
  shielddynamo: [...yard(), ...SIDES.flatMap((s) => at(s * 0.86, 0.1, -0.62, flag(1.5), s > 0 ? Math.PI : 0)), ...at(0, 0.1, -0.1, [...block([0, 0, 0], [1.05, 0.2, 0.66], 'Brick'), ...block([0, 0.2, 0], [1.12, 0.06, 0.72], 'Stone'), ...at(0, 0.86, 0, dynamo())]), ...SIDES.flatMap((s) => at(s * 0.72, 0.1, 0.42, [...coil(0.13, 0.42, 5), ...at(0, 0.5, 0, spark(0.09))])), ...SIDES.flatMap((s) => pipe([[s * 0.72, 0.2, 0.4], [s * 0.6, 0.16, 0.2], [s * 0.46, 0.3, 0]], 0.035)), ...at(0, 0.1, 0.62, steps(0.5))],
  twindynamo: [...yard(), ...SIDES.flatMap((s) => at(s * 0.86, 0.1, -0.62, flag(1.5), s > 0 ? Math.PI : 0)), ...at(0, 0.1, -0.16, [...block([0, 0, 0], [1.72, 0.2, 0.66], 'Brick'), ...block([0, 0.2, 0], [1.78, 0.06, 0.72], 'Stone'), ...SIDES.flatMap((s) => at(s * 0.43, 0.76, 0, dynamo(0.7))), ...at(0, 0.26, 0, [...coil(0.17, 1.55, 11), ...at(0, 1.78, 0, spark(0.3))])]), ...bolt([[0, 2.1, -0.16], [-0.3, 2.0, -0.16], [-0.24, 1.7, -0.12], [-0.46, 1.5, -0.16]]), ...bolt([[0, 2.1, -0.16], [0.3, 2.0, -0.16], [0.24, 1.7, -0.12], [0.46, 1.5, -0.16]]), ...SIDES.flatMap((s) => at(s * 0.68, 0.1, 0.5, [...coil(0.13, 0.42, 5), ...at(0, 0.5, 0, spark(0.09))])), ...at(0, 0.1, 0.55, steps(0.5))],
  repaircrane: [...yard(), ...at(-0.32, 0.1, -0.3, [...walls(0.76, 0.42, 0.76), ...drum(10, [[0.32, 0.42], [0.32, 0.5]], 'Iron'), ...hoop(10, 0.32, 0.43, 0.05, 'Brass')]), ...at(-0.32, 0.6, -0.3, placed([
    ...block([0, 0, -0.06], [0.44, 0.4, 0.5], 'Iron'), ...slopes([0.54, 0.6], [0.32, 0.36], 0.4, 0.58).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y, z - 0.06]) })), ...at(0, 0.1, 0.2, window(0.26, 0.26)), ...block([0, 0.04, -0.42], [0.4, 0.26, 0.24], 'Clinker'), ...at(0.17, 0.3, -0.24, chimney(0.06, 0.55, 'Iron', 0)),
    ...jib([0, 0.28, 0.16], [0, 1.5, 1.02], 0.17), ...rod([0, 0.56, -0.28], [0, 1.5, 1.0], 0.02, 'Rope', 4), ...at(0, 1.5, 1.02, placed(plate(round(10, 0.15), 0.08, 'Gilt'), { turn: Math.PI / 2 })), ...rod([0, 1.5, 1.16], [0, 0.72, 1.12], 0.02, 'Rope', 4), ...at(0, 0.36, 1.12, [...block([0, 0, 0], [0.34, 0.2, 0.26], 'Brick'), ...block([0, 0.2, 0], [0.37, 0.04, 0.05], 'Cloth'), ...block([0, -0.03, 0], [0.4, 0.04, 0.32], 'Oak'), ...SIDES.flatMap((s) => rod([s * 0.16, 0.2, 0], [0, 0.38, 0], 0.012, 'Rope', 4))]),
  ], { turn: 0.82 })), ...stack(0.62, -0.42, () => [...block([0, 0, 0], [0.4, 0.16, 0.28], 'Brick'), ...at(0, 0.02, 0.141, bricks(0.36, 0.12, 5, 2))], [[0, 0, 0], [0.02, 0.165, 0.02]]), ...at(-0.6, 0.1, 0.62, [...block([0, 0, 0], [0.5, 0.05, 0.1], 'Oak'), ...block([0, 0.05, 0.04], [0.5, 0.05, 0.1], 'Oak'), ...block([0, 0, 0.16], [0.5, 0.05, 0.1], 'Oak')]), ...at(-0.76, 0.1, 0.22, flag(0.95))],
  treasury: [...yard(), ...at(0, 0.1, -0.28, [...block([0, 0, 0], [1.2, 0.24, 0.72], 'Brick'), ...block([0, 0.24, 0], [1.26, 0.07, 0.78], 'Stone'), ...SIDES.flatMap((s) => [...lathe(8, [[0.12, 0.3], [0.09, 0.4], [0.09, 1.2], [0.12, 1.28]], 'Brass').map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x + s * 0.42, y, z]) }))]), ...block([0, 1.22, 0], [1.2, 0.05, 0.4], 'Gilt'), ...slopes([1.3, 0.5], [1.0, 0.2], 1.27, 1.46), ...SIDES.flatMap((s) => stud(s * 0.42, 1.34, 0.16, 0.05)),
    ...lathe(8, [[0.08, 0.84], [0.08, 1.7]], 'Iron'), ...drum(10, [[0.26, 0.66], [0.26, 0.8], [0.12, 0.9]], 'Iron'), ...drum(12, [[0.3, 0.31], [0.3, 0.46]], 'Soot', 'Gold'), ...at(0, 1.72, 0, [...lying(gear(14, 0.46, 0.08, 'Brass', 6)), ...SIDES.flatMap((s) => lump([s * 0.4, 0.09, 0], [0.09, 0.09, 0.09], 'Gilt', 7))])]),
    ...[[-0.55, 0.42], [-0.3, 0.55], [-0.62, 0.68], [0.36, 0.5], [0.62, 0.44], [0.52, 0.7]].flatMap(([x, z], i) => Array.from({ length: 2 + ((i * 2) % 5) }, (_, k) => at(x + chance(i + k) * 0.03, 0.1 + k * 0.05, z, [...drum(10, [[0.115, 0], [0.12, 0.02], [0.115, 0.045]], 'Gold')])).flat()), ...at(0.02, 0.1, 0.62, lump([0, 0.03, 0], [0.18, 0.13, 0.15], 'Gold', 8, 3))],
};
function steps(wide: number): Face[] { return [...block([0, 0, 0], [wide, 0.07, 0.3], 'Stone'), ...block([0, 0.07, -0.08], [wide * 0.86, 0.07, 0.2], 'Stone')]; }
/** A great wheel of copper wire between two horns, with a spark on top. */
function dynamo(size = 1): Face[] {
  return at(0, 0, 0, [
    ...forward([...lathe(16, [[0.5, -0.16], [0.56, -0.16], [0.56, 0.16], [0.5, 0.16]], 'Cloth'), ...lathe(16, [[0.3, 0.2], [0.3, 0.18], [0.5, 0.16]].reverse() as Outline, 'Brass'), ...lathe(16, [[0.5, -0.16], [0.3, -0.18], [0.3, -0.2]].reverse() as Outline, 'Brass')]), ...SIDES.flatMap((s) => at(0, 0, s * 0.17, placed([...gear(12, 0.42, 0.07, 'Brass', 0), ...circleZ(8, 0.29, () => forward(drum(6, [[0.08, -0.02], [0.08, 0.08], [0.05, 0.1]], 'Copper', 'Soot'))), ...at(0, 0, 0.06, spark(0.1))], { turn: s < 0 ? Math.PI : 0 }))),
    ...circleZ(9, 0.555, (a) => placed(block([0, 0, 0], [0.09, 0.05, 0.36], 'Copper'), { roll: a - Math.PI / 2 })), ...SIDES.flatMap((s) => [...block([s * 0.44, -0.6, 0], [0.14, 0.46, 0.4], 'Iron'), ...horn([[s * 0.5, -0.2, 0], [s * 0.72, 0.42, 0], [s * 0.2, 0.86, 0]], 0.07, 0.03, 'Brass', 6, 6)]), ...at(0, 0.84, 0, spark(0.12)),
  ], 0, size);
}
function circleZ(count: number, radius: number, faces: (angle: number) => Face[]): Face[] { return Array.from({ length: count }, (_, i) => { const a = (i / count) * TURN; return at(Math.cos(a) * radius, Math.sin(a) * radius, 0, faces(a)); }).flat(); }
/** The arm of a crane: four rails with a zigzag between them. */
function jib(from: P, to: P, wide: number): Face[] {
  const mix = (t: number, x: number, up: number): P => [from[0] + (to[0] - from[0]) * t + x * (1 - t * 0.5), from[1] + (to[1] - from[1]) * t + up * (1 - t * 0.5), from[2] + (to[2] - from[2]) * t], CELLS = 6;
  return SIDES.flatMap((s) => [...rod(mix(0, s * wide, 0), mix(1, s * wide, 0), 0.032, 'Brass', 4), ...rod(mix(0, s * wide, 0.17), mix(1, s * wide, 0.17), 0.032, 'Brass', 4), ...Array.from({ length: CELLS }, (_, i) => rod(mix(i / CELLS, s * wide, i % 2 ? 0.17 : 0), mix((i + 1) / CELLS, s * wide, i % 2 ? 0 : 0.17), 0.02, 'Iron', 4)).flat()]).concat(Array.from({ length: CELLS }, (_, i) => rod(mix(i / CELLS, -wide, 0.17), mix(i / CELLS, wide, 0.17), 0.02, 'Iron', 4)).flat());
}

const GRAND: Record<string, Face[]> = {
  oldsmithy: [
    ...yard(), ...at(0, 0.1, -0.28, [...walls(1.62, 0.8, 1.12), ...slopes([1.74, 1.24], [1.1, 0.78], 0.8, 1.14), ...SIDES.flatMap((s) => SIDES.flatMap((k) => rod([s * 0.87, 0.82, k * 0.62], [s * 0.55, 1.15, k * 0.39], 0.03, 'Gilt', 4))), ...lathe(12, [[0.42, 1.1], [0.42, 1.36]], 'Brick'), ...lathe(12, [[0.46, 1.34], [0.46, 1.42], [0.42, 1.66], [0.26, 1.86], [0.1, 1.94]], 'Brass'), ...drum(8, [[0.12, 1.92], [0.12, 2.02], [0.06, 2.14]], 'Gilt'), ...circle(6, () => at(0, 1.13, 0.42, plate(arch(0.16, 0.2), 0.03, 'Fire'))), ...hoop(12, 0.44, 1.4, 0.05, 'Gilt', 0.03)]),
    ...at(0, 1.62, -0.84, gear(16, 0.86, 0.12, 'Gilt', 8)), ...at(0, 1.62, -0.92, placed(plate(round(14, 0.6), 0.03, 'Cloth'), { turn: Math.PI })), ...SIDES.flatMap((s) => [...at(s * 0.8, 0.1, -0.56, chimney(0.15, 2.2)), ...at(s * 0.76, 0.1, 0.52, [...drum(8, [[0.15, 0], [0.12, 0.08], [0.12, 0.52]], 'Stone'), ...at(0, 0.52, 0, [...drum(8, [[0.1, 0], [0.18, 0.1], [0.16, 0.14]], 'Gilt'), ...at(0, 0.1, 0, flame(0.32))])])]),
    ...at(0, 0.1, 0.3, [...opening(0.62, 0.7, 'Fire'), ...SIDES.flatMap((s) => block([s * 0.52, 0.02, 0.02], [0.14, 0.72, 0.14], 'Iron')), ...block([0, 0.72, 0.04], [1.24, 0.1, 0.16], 'Gilt')]), ...at(0, 0.98, 0.42, gear(12, 0.26, 0.07)), ...at(0, 0.1, 0.5, steps(0.8)), ...at(0, 0.1, 0.8, [...block([0, 0, 0], [0.24, 0.12, 0.2], 'Oak'), ...block([0, 0.12, 0], [0.14, 0.12, 0.13], 'Iron'), ...block([0.03, 0.22, 0], [0.32, 0.1, 0.17], 'Plate'), ...horn([[-0.12, 0.28, 0], [-0.22, 0.29, 0], [-0.32, 0.32, 0]], 0.06, 0.01, 'Plate', 3, 5)]),
  ],
  greatboiler: [
    ...yard(), ...at(0, 0.1, 0, [...drum(12, [[0.8, 0], [0.8, 0.12], [0.74, 0.14]], 'Brick'), ...drum(12, [[0.7, 0.12], [0.7, 0.22]], 'Stone'), ...at(0, 0.2, 0, boiler(0.54, 1.72, 'Cloth')), ...circle(6, () => tube([[0, 1.62, 0.54], [0, 1.8, 0.44], [0, 1.89, 0.22]], [0.028, 0.028, 0.024], 4, 'Gilt')), ...hoop(12, 0.54, 0.86, 0.36, 'Cloth', 0.03), ...hoop(12, 0.54, 0.8, 0.06, 'Gilt', 0.05), ...hoop(12, 0.54, 1.22, 0.06, 'Gilt', 0.05)]), ...at(0, 0.34, 0.54, [...plate(arch(0.5, 0.46), 0.14, 'Iron'), ...at(0, 0.05, 0.02, plate(arch(0.36, 0.34), 0.14, 'Fire')), ...[-0.09, 0.09].flatMap((x) => block([x, 0.05, 0.08], [0.03, 0.34, 0.03], 'Soot'))]), ...at(0, 1.14, 0.58, gauge(0.17)),
    ...circle(4, () => [...at(0, 0.1, 0.8, [...drum(8, [[0.15, 0], [0.15, 0.3], [0.1, 0.36]], 'Copper'), ...hoop(8, 0.15, 0.12, 0.08, 'Cloth', 0.03)]), ...pipe([[0, 0.42, 0.8], [0, 1.5, 0.86], [0, 1.72, 0.4]], 0.065)], Math.PI / 4), ...at(0, 1.98, 0, chimney(0.17, 0.68, 'Iron', 1)), ...circle(3, () => [...at(0, 1.82, 0.32, [...drum(6, [[0.05, 0], [0.05, 0.16], [0.08, 0.2]], 'Gilt'), ...cone(0, 0.2, 0, 0.07, 'Gilt')])], 0.5), ...at(-0.72, 0.34, -0.02, placed(gear(10, 0.2, 0.06), { turn: -Math.PI / 2 })), ...at(0.72, 0.34, -0.02, placed(gear(10, 0.2, 0.06), { turn: Math.PI / 2 })),
  ],
  castle: [
    ...yard(2.1, 3), ...at(0, 0.1, -0.35, [
      ...walls(1.8, 1.75, 1.5), ...SIDES.flatMap((s) => [...block([s * 0.62, 0, 0.75], [0.16, 1.75, 0.12], 'Clinker'), ...at(s * 0.3, 0.75, -0.75, window(0.3, 0.56), Math.PI)]), ...slopes([1.98, 1.68], [1.3, 1.02], 1.75, 2.12), ...SIDES.flatMap((s) => SIDES.flatMap((k) => rod([s * 0.99, 1.77, k * 0.84], [s * 0.65, 2.13, k * 0.51], 0.035, 'Gilt', 4))),
      ...lathe(12, [[0.56, 2.08], [0.56, 2.5]], 'Brick'), ...circle(8, () => at(0, 2.14, 0.55, window(0.2, 0.28))), ...lathe(12, [[0.64, 2.46], [0.64, 2.56], [0.6, 2.58]], 'Stone'), ...lathe(12, [[0.6, 2.56], [0.57, 2.8], [0.42, 3.05], [0.2, 3.2], [0.14, 3.22]], 'Brass'), ...circle(6, () => tube(bent([[0, 2.57, 0.61], [0, 2.93, 0.52], [0, 3.2, 0.16]], 5), thinning(5, 0.035, 0.03), 4, 'Gilt')), ...drum(8, [[0.14, 3.2], [0.14, 3.42], [0.2, 3.44], [0.2, 3.5], [0.06, 3.66]], 'Cloth'), ...circle(6, () => at(0, 3.23, 0.135, plate(round(4, 0.05), 0.02, 'Glow'))), ...cone(0, 3.64, 0, 0.1),
    ]),
    ...at(0, 1.42, 0.5, [...plate(round(20, 0.52), 0.1, 'Stone'), ...at(0, 0, 0.07, gear(18, 0.48, 0.08, 'Brass', 8)), ...at(0, 0, 0.12, [...plate(round(14, 0.27), 0.05, 'Gilt'), ...plate(round(14, 0.22), 0.07, 'Cream'), ...placed(block([0, 0, 0.035], [0.03, 0.18, 0.02], 'Soot'), { roll: 0.5 }), ...placed(block([0, 0, 0.035], [0.035, 0.13, 0.02], 'Soot'), { roll: -1.3 })])]), ...at(0.46, 1.02, 0.52, gear(10, 0.2, 0.08, 'Copper', 0)),
    ...at(0, 0.1, 0.46, [...opening(0.62, 0.74, 'Fire'), ...[-0.2, -0.07, 0.07, 0.2].flatMap((x) => block([x, 0.2, 0.04], [0.035, 0.5, 0.03], 'Soot')), ...block([0, 0.36, 0.04], [0.6, 0.035, 0.03], 'Soot')]), ...at(0, 0.1, 0.66, steps(0.9)),
    ...SIDES.flatMap((s) => [
      ...at(s * 1.4, 0.1, -0.35, [...hall(1.0, 0.92, 2.1, 2, 0.42), ...at(-0.22, 0.24, 1.05, window(0.24, 0.42)), ...at(0.22, 0.24, 1.05, window(0.24, 0.42)), ...[-0.6, 0, 0.6].flatMap((z) => at(s * 0.5, 0.3, z, placed(window(0.26, 0.4), { turn: (s * Math.PI) / 2 })))]), ...at(s * 1.16, 0.1, -1.68, [...chimney(0.27, 3.35, 'Brick', 2), ...at(0, 3.3, 0, smoke(0.2, s))]),
      ...at(s * 1.42, 0.1, 1.3, [...drum(12, [[0.44, 0], [0.42, 0.1]], 'Stone'), ...at(0, 0.1, 0, boiler(0.34, 1.0)), ...hoop(12, 0.34, 0.4, 0.2, 'Cloth', 0.02), ...at(0, 0.5, 0.36, gauge(0.12))]), ...pipe([[s * 1.42, 1.18, 1.3], [s * 1.4, 1.45, 0.96], [s * 1.4, 0.95, 0.68]], 0.06),
      ...at(s * 0.76, 0.55, 0.47, [...block([0, 0.82, 0.02], [0.3, 0.05, 0.08], 'Gilt'), flat('Cloth', [-0.13, 0.82, 0.07], [-0.13, 0.12, 0.09], [0, 0, 0.09], [0.13, 0.12, 0.09], [0.13, 0.82, 0.07])]),
    ]), ...at(0, 0, 1.3, rails(1.3, 0.44)),
  ],
};

const CELLS = { steamcart, chargecart, ironwagon, rocketbench, ...BUILDINGS, ...GRAND };

export const PARTS: Record<string, Face[]> = {
  ...Object.fromEntries(Object.entries(CELLS).map(([name, faces]) => [name, finer(faces, name === 'castle' ? 0.42 : 0.3)])), roller, rack, barge,
  propeller: propeller(0.28), charge, gun: cannon(0.8, 0.095), bigwheels: axle(0.36, 0.1, 0.4), smallwheels: axle(0.21, 0.08, 0.33), midwheels: axle(0.3, 0.11, 0.36), rackwheels: axle(0.34, 0.1, 0.42),
  nozzle, helm, tanks, tophat, coat, burner, flask, blast, gnat, cask, key, pauldron: pauldron(1), cuirass, visor, furnace, crown, brow, greave, boot,
};
