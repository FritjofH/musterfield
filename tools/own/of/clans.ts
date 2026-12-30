import { around, belt, bent, block, circle, type Face, horn, lathe, lid, lump, minus, type P, placed, plate as slab, plus, ring, starOf, thinning, tube, unit } from '../shapes';

const TURN = Math.PI * 2;
const stick = (from: P, to: P, thick = 0.035, material = 'Wood', end = thick * 0.8): Face[] => tube([from, to], [thick, end], 5, material);
const rope = (points: P[], thick = 0.018): Face[] => tube(points, points.map(() => thick), 4, 'Rope');
const tusk = (through: [P, P, P], thick: number, count = 6): Face[] => horn(through, thick, 0.01, 'Bone', count, 6);
const both = (faces: (side: 1 | -1) => Face[]): Face[] => [...faces(-1), ...faces(1)];
const grown = (faces: Face[], [w, h, d]: P): Face[] => faces.map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x * w, y * h, z * d]) }));
/** Nothing reaches under the ground, or the tool would lift the rest. */
const grounded = (faces: Face[]): Face[] => faces.map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, Math.max(0, y), z]) }));
const rough = (i: number, seed = 1) => Math.abs(Math.sin(i * 12.9 + seed * 37.7));

/** A flat body whose outline may run either way round, so that both sides of a pair can share it. */
const plate = (outline: [number, number][], thick: number, material: string, bulge = 0): Face[] => { const turn = outline.reduce((sum, [x, y], i) => { const [a, b] = outline[(i + 1) % outline.length]; return sum + x * b - a * y; }, 0); return slab(turn > 0 ? outline : [...outline].reverse(), thick, material, bulge); };

/** Knotted cords over a surface. `at` gives its points, from 0 to 1 both ways. Every cord is one long strip, for the art tool throws small loose pieces away. */
function net(at: (u: number, v: number) => P, across: number, down: number, thick: number): Face[] {
  const cord = (line: P[], side: (i: number) => P): Face[] => line.slice(1).map((next, i) => ({ corners: [plus(line[i], side(i), thick), plus(next, side(i + 1), thick), plus(next, side(i + 1), -thick), plus(line[i], side(i), -thick)], material: 'Rope' }));
  const line = (count: number, point: (t: number) => P) => Array.from({ length: count + 1 }, (_, i) => point(i / count)), slope = (point: (t: number) => P, t: number): P => unit(minus(point(Math.min(1, t + 0.05)), point(Math.max(0, t - 0.05))));
  return [
    ...Array.from({ length: down + 1 }, (_, k) => k / down).flatMap((v) => cord(line(across, (u) => at(u, v)), (i) => slope((t) => at(i / across, t), v))),
    ...Array.from({ length: across + 1 }, (_, k) => k / across).flatMap((u) => cord(line(down, (v) => at(u, v)), (i) => slope((t) => at(t, i / down), u))),
  ];
}

/** A hide as it comes off the animal, seen from the front. Its middle is the origin. */
const PELT: [number, number][] = [[0.1, 0.5], [0.46, 0.56], [0.34, 0.24], [0.33, -0.2], [0.5, -0.5], [0.2, -0.38], [0, -0.68], [-0.2, -0.38], [-0.5, -0.5], [-0.33, -0.2], [-0.34, 0.24], [-0.46, 0.56], [-0.1, 0.5]];
const pelt = (wide: number, high: number, material = 'Cloth'): Face[] => plate(PELT.map(([x, y]): [number, number] => [x * wide, y * high]), 0.03, material);
const claws = (size: number): Face[] => [-1, 0, 1].flatMap((i) => plate(([[0, 0.5], [-0.09, 0.1], [0, -0.5], [0.09, 0.1]] as [number, number][]).map(([x, y]) => [(x + i * 0.26 + y * 0.2) * size, y * size]), 0.02, 'Bone'));

/** Fur around the shoulders in two layers, with a torn hem, and tusks that stand up from it. */
const ruff = (wide: number, tusks: number, high = 0.5): Face[] => {
  const torn = (r: number, y: number) => ring(14, r, y, 0.95).map(([x, up, z], i): P => (i % 2 ? [x * 0.84, up + 0.16, z * 0.84] : [x, up, z]));
  return [...belt(torn(wide, -0.5), ring(14, wide * 0.62, -0.1, 0.92), 'Hide'), ...belt(torn(wide * 0.86, -0.3), ring(14, wide * 0.5, 0, 0.92), 'Cloth'), ...belt(ring(14, wide * 0.5, 0, 0.92), ring(14, wide * 0.34, 0.12), 'Cloth'), ...circle(tusks, () => tusk([[0, -0.12, wide * 0.6], [0, 0.0, wide * 0.92], [0, high, wide * 1.02]], 0.1, 4), Math.PI / tusks)];
};
/** Big ears and tusks make an orc of anybody. */
const orc: Face[] = both((s) => [...plate(([[0, 0.16], [0.36, 0.3], [0.78, 0.42], [0.42, 0.02], [0.04, -0.18]] as [number, number][]).map(([x, y]) => [s * x, y] as [number, number]), 0.08, 'Skin', 0.04).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x + s * 0.5, y + 0.42, z - Math.abs(x) * 0.35]) })), ...tusk([[s * 0.2, 0.16, 0.5], [s * 0.27, 0.22, 0.7], [s * 0.27, 0.52, 0.72]], 0.075, 4)]);

const spear = (long: number, thick = 0.04, cloth = true): Face[] => [...stick([0, 0, -long * 0.4], [0, 0, long * 0.6], thick), ...placed(plate([[0, 0.5], [-0.14, 0.05], [0, -0.05], [0.14, 0.05]], 0.05, 'Bone', 0.04), { at: [0, 0, long * 0.6], tip: Math.PI / 2, roll: 0 }), ...tube([[0, 0, long * 0.52], [0, 0, long * 0.6]], [thick * 2, thick * 1.6], 5, 'Rust'), ...(cloth ? both((s) => placed(plate([[-0.07, 0], [0.07, 0], [0.09, -0.34], [0, -0.46], [-0.09, -0.34]], 0.02, 'Cloth'), { at: [s * 0.05, -0.02, long * 0.5], roll: s * 0.25 })) : [])];
/** Spears on the back, their points up. */
const quiver = (count: number, long: number, spread: number): Face[] => [...tube([[0.1, -0.5, -0.5], [0, 0.1, -0.52]], [0.17, 0.21], 7, 'Hide'), ...tube([[0.03, -0.05, -0.52], [0.01, 0.05, -0.52]], [0.235, 0.24], 7, 'Rust'), ...Array.from({ length: count }, (_, i) => placed(spear(long), { at: [0, long * 0.32, -0.55 - (i % 2) * 0.08], tip: -Math.PI / 2 - 0.16, turn: 0 }).map((f) => { const lean = (i - (count - 1) / 2) * spread; return { ...f, corners: f.corners.map(([x, y, z]): P => [x + (y + 0.3) * lean, y, z]) }; })).flat()];

/** The back of the shoulders down to the hem, `u` from side to side and `v` from the neck down. */
const back = (wide: number, long: number, drag: number) => (u: number, v: number): P => { const a = (u - 0.5) * Math.PI * 1.15, r = 0.34 + (wide - 0.34) * Math.min(1, v * 1.7) ** 0.8; return [Math.sin(a) * r * (1 + v * 0.2), 0.08 - long * v ** 1.35, -Math.cos(a) * r * 0.95 - 0.06 - drag * v ** 2]; };
const sheet = (at: (u: number, v: number) => P, across: number, down: number, material: (u: number, v: number) => string): Face[] => Array.from({ length: across * down }, (_, i): Face => { const u = i % across, v = Math.floor(i / across); return { corners: [at(u / across, v / down), at((u + 1) / across, v / down), at((u + 1) / across, (v + 1) / down), at(u / across, (v + 1) / down)], material: material(u, v) }; });
/** A net over a cloak of hide, with stones at its edge. */
const netcloak = (wide: number, long: number, drag: number, across: number, down: number): Face[] => {
  const at = back(wide, long, drag), out = (u: number, v: number): P => { const [x, y, z] = at(u, v), l = Math.hypot(x, z) || 1; return [x + (x / l) * 0.07, y + 0.06, z + (z / l) * 0.07]; };
  return [...sheet(at, across, down, (_, v) => (v === down - 1 ? 'Hide' : 'Cloth')), ...net(out, across, down, 0.034), ...Array.from({ length: across + 1 }, (_, i) => lump(at(i / across, 1), [0.09, 0.1, 0.09], 'Bone', 5, i)).flat()];
};

/** A kite of hide on ribs of bone, 2 wide, its nose to the front. */
const kite: Face[] = (() => {
  const at = (span: number, chord: number): P => [span, 0.12 * Math.abs(span) ** 1.5 - 0.07 * Math.sin(chord * Math.PI), 0.52 - 0.62 * Math.abs(span) - chord * (0.95 - 0.62 * Math.abs(span)) * (1 - 0.12 * Math.sin(Math.abs(span) * 12))], cuts = [0, 0.17, 0.42, 0.58, 0.84, 1], STRIPES = ['Rust', 'Cloth', 'Hide', 'Cloth', 'Hide'];
  return [
    ...both((s) => [...STRIPES.flatMap((material, i) => [0, 1, 2].map((k): Face => ({ corners: [at(s * cuts[i], k / 3), at(s * cuts[i + 1], k / 3), at(s * cuts[i + 1], (k + 1) / 3), at(s * cuts[i], (k + 1) / 3)], material }))), ...tube([at(0, 0), at(s * 0.5, 0), at(s, 0)], [0.035, 0.03, 0.018], 5, 'Bone'), ...cuts.slice(1, -1).flatMap((x) => tube([at(s * x, 0), at(s * x, 0.5), at(s * x, 1)], [0.018, 0.018, 0.012], 4, 'Bone'))]),
    ...tube([[0, 0.02, 0.62], [0, -0.05, 0.05], [0, 0.02, -0.5]], [0.03, 0.04, 0.025], 5, 'Bone'),
    ...both((s) => Array.from({ length: 5 }, (_, i): Face => { const p = (k: number, side: number): P => [s * (0.08 + k * 0.035) + side * 0.05 * (1 - k * 0.12), 0.03 * Math.sin(k * 1.7), -0.42 - k * 0.13]; return { corners: [p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1)], material: i % 2 ? 'Rust' : 'Cloth' }; })),
  ];
})();

/** A drum with a skin on top, laced with rope. `sign` is what is painted on it. */
const drum = (wide: number, high: number, laces = 10, sign: Face[] = []): Face[] => [
  ...lathe(14, [[wide * 0.62, 0], [wide * 0.92, high * 0.4], [wide, high * 0.8], [wide * 0.97, high]], 'Rust'), ...belt(ring(14, wide * 1.05, high * 0.8), ring(14, wide * 1.04, high * 1.02), 'Cloth', true), ...belt(ring(14, wide * 1.04, high * 1.02), ring(14, wide * 0.86, high * 1.03), 'Cloth', true),
  ...lid(ring(14, wide * 0.86, high * 1.03), [0, high * 1.0, 0], 'Parch', true), ...circle(laces, () => both((s) => rope([[0, high * 0.82, wide * 1.04], [s * wide * 0.26, high * 0.34, wide * 0.92]], wide * 0.028))), ...tube(Array.from({ length: 15 }, (_, i): P => [Math.sin((i / 14) * TURN) * wide * 0.9, high * 0.32, Math.cos((i / 14) * TURN) * wide * 0.9]), Array(15).fill(wide * 0.05), 4, 'Rope'),
  ...placed(sign, { at: [0, high * 1.05, 0], tip: -Math.PI / 2, size: wide }),
];
/** A spiral, a star and an arrow head, to be painted on a drum. */
const SPIRAL: Face[] = tube(Array.from({ length: 18 }, (_, i): P => { const a = i * 0.62, r = 0.08 + i * 0.033; return [Math.sin(a) * r, Math.cos(a) * r, 0]; }), Array(18).fill(0.045), 4, 'Rust');
const BURST: Face[] = plate(starOf(8, 0.74, 0.3), 0.03, 'Bone');
const ARROWS: Face[] = [-0.34, 0.02, 0.38].flatMap((y) => both((s) => placed(block([0, 0, 0], [0.5, 0.12, 0.03], 'Rust'), { at: [s * 0.19, y, 0], roll: -s * 0.7 })));

/** Trodden earth under a building. */
const earth = (wide: number, count = 13, seed = 1): Face[] => { const edge = (r: number, y: number) => ring(count, wide * r, y).map(([x, up, z], i): P => [x * (0.93 + 0.07 * rough(i, seed)), up, z * (0.93 + 0.07 * rough(i, seed))]), low = edge(1, 0), high = edge(0.94, 0.05), inner = edge(0.72, 0.065); return [...belt(low, high, 'Earth', true), ...belt(high, inner, 'Earth', true), ...lid(inner, [0, 0.07, 0], 'Mud', true), ...Array.from({ length: 5 }, (_, i) => { const a = i * 2.4 + seed, r = wide * (0.78 + 0.12 * rough(i, seed + 3)); return lump([Math.sin(a) * r, 0.05, Math.cos(a) * r], [0.05 + 0.03 * rough(i), 0.04, 0.05], 'Pebble', 5, i + seed); }).flat()]; };
const stake = (x: number, z: number, high: number, lean = 0, thick = 0.055): Face[] => { const l = Math.hypot(x, z) || 1, top: P = [x + (x / l) * lean, high, z + (z / l) * lean], neck = plus([x, 0, z], minus(top, [x, 0, z]), 0.8); return [...tube([[x, 0, z], neck], [thick, thick * 0.92], 5, 'Wood'), ...tube([neck, top], [thick * 0.92, 0], 5, 'Rope')]; };
/** Sharpened stakes in a bow, from one angle to another, tied together. */
const palisade = (radius: number, from: number, to: number, count: number, high: number, lean = 0.1, thick = 0.055): Face[] => {
  const spot = (i: number): [number, number] => { const a = from + ((to - from) * i) / (count - 1); return [Math.sin(a) * radius, Math.cos(a) * radius]; }, line = (y: number) => Array.from({ length: count }, (_, i): P => { const [x, z] = spot(i), out = 1 + (lean * y) / high / radius + thick / radius; return [x * out, y, z * out]; });
  return [...Array.from({ length: count }, (_, i) => stake(...spot(i), high * (0.86 + 0.28 * rough(i, 5)), lean, thick)).flat(), ...rope(line(high * 0.35), thick * 0.45), ...rope(line(high * 0.6), thick * 0.45)];
};

/** A hide in the team's colour on a crooked pole, leaning back so that one sees it from above. */
const banner: Face[] = [...tube([[0, 0, -0.06], [0.03, 0.5, -0.05], [-0.01, 1.12, -0.1]], [0.035, 0.03, 0.025], 5, 'Wood'), ...stick([-0.32, 0.98, -0.04], [0.32, 1.02, -0.04], 0.022), ...placed([...pelt(0.62, 0.66), ...placed(claws(0.26), { at: [0, 0.02, 0.028] }), ...placed(claws(0.26), { at: [0, 0.02, -0.028] })], { at: [0, 0.68, 0.04], tip: -0.22 }), ...both((s) => tusk([[s * 0.02, 1.05, -0.09], [s * 0.2, 1.12, -0.09], [s * 0.2, 1.34, -0.09]], 0.035, 4))];

/** A tent on two crossed pairs of poles, open to the front, its hides sewn in stripes. */
const tent = (wide: number, deep: number, high: number, stripes: string[]): Face[] => {
  const at = (s: number, v: number, z: number): P => [s * (wide / 2) * v ** 0.9, high * (1 - v) - 0.07 * Math.sin(v * Math.PI), z + (z > 0 ? 1 : -1) * 0.04 * (1 - v)], z = (i: number) => deep * (i / stripes.length - 0.5);
  return [
    ...both((s) => stripes.flatMap((material, i) => [0, 1, 2].map((k): Face => ({ corners: [at(s, k / 3, z(i)), at(s, k / 3, z(i + 1)), at(s, (k + 1) / 3, z(i + 1)), at(s, (k + 1) / 3, z(i))], material })))),
    ...[-1, 1].flatMap((e) => both((s) => stick([s * wide * 0.54, 0, e * deep * 0.52], [-s * wide * 0.09, high * 1.17, e * deep * 0.54], 0.04))), ...stick([0, high, -deep * 0.62], [0, high, deep * 0.62], 0.035),
    { corners: [[-wide * 0.44, 0.02, -deep * 0.46], [wide * 0.44, 0.02, -deep * 0.46], [0, high * 0.96, -deep * 0.46]], material: 'Hide' }, { corners: [[-wide * 0.4, 0.02, deep * 0.36], [wide * 0.4, 0.02, deep * 0.36], [0, high * 0.94, deep * 0.36]], material: 'Soot' },
    ...both((s): Face[] => [{ corners: [[s * wide * 0.45, 0.02, deep * 0.46], [s * wide * 0.2, 0.02, deep * 0.6], [s * 0.02, high * 0.93, deep * 0.47]], material: 'Hide' }]),
  ];
};

/** A round tent of hides, painted in bands, with an eave and a hole for the smoke. 1 is its radius at the eave. */
const yurt = (sides: number, wall: number, high: number, door = true): Face[] => {
  const at = (i: number, r: number, y: number): P => [Math.sin(((i + 0.5) / sides) * TURN) * r, y, Math.cos(((i + 0.5) / sides) * TURN) * r], roof: [number, number][] = [[1, wall * 0.94], [0.68, wall + (high - wall) * 0.4], [0.4, wall + (high - wall) * 0.74], [0.17, high]];
  const panels = (rows: [number, number][], material: (i: number, k: number) => string): Face[] => rows.slice(1).flatMap((top, k) => Array.from({ length: sides }, (_, i): Face => ({ corners: [at(i, ...rows[k]), at(i + 1, ...rows[k]), at(i + 1, ...top), at(i, ...top)], material: material(i, k), solid: true })));
  return [
    ...panels([[0.84, 0], [0.88, wall]], () => 'Hide'), ...panels(roof, (i, k) => (k === 1 ? (i % 2 ? 'Rust' : 'Hide') : k === 0 && i % 3 === 0 ? 'Hide' : 'Cloth')), ...lid(ring(sides, 0.17, high), [0, high - 0.05, 0], 'Soot', true), ...panels([[0.88, wall * 0.9], [1, wall * 0.94]], () => 'Soot'),
    // In the middle of the hides, for corners under a pole would turn dark.
    ...circle(sides, () => [...tube([[0, wall * 0.96, 1.01], [0, wall + (high - wall) * 0.4 + 0.02, 0.69], [0, wall + (high - wall) * 0.74 + 0.02, 0.41], [0, high + 0.14, 0.08]], [0.03, 0.026, 0.022, 0.016], 4, 'Wood'), ...stick([0, 0, 0.9], [0, wall, 0.93], 0.03), ...tusk([[0, wall * 0.92, 0.98], [0, wall * 0.9, 1.1], [0, wall * 1.25, 1.14]], 0.035, 3)]),
    ...(door ? [...placed(plate([[-0.24, 0], [0.24, 0], [0.19, wall * 0.95], [-0.19, wall * 0.95]], 0.04, 'Soot'), { at: [0, 0, 0.88] }), ...both((s) => tusk([[s * 0.3, 0, 0.9], [s * 0.36, wall * 0.7, 1.0], [s * 0.04, wall * 1.35, 1.06]], 0.06, 5))] : []),
  ];
};
/** Two round tents, one on the other, for the chief of all clans. */
const greattent: Face[] = [...yurt(14, 0.5, 1.12), ...grown(yurt(10, 0.42, 1.15, false), [0.52, 0.62, 0.52]).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y + 0.86, z]) }))];
/** A hide that dries in a frame. */
const stretched = (wide: number, high: number): Face[] => [...both((s) => stick([s * wide * 0.5, 0, 0.08], [s * wide * 0.46, high * 1.08, -0.14], 0.035)), ...stick([-wide * 0.58, high, -0.12], [wide * 0.58, high, -0.12], 0.03), ...stick([-wide * 0.56, high * 0.12, 0.06], [wide * 0.56, high * 0.12, 0.06], 0.03), ...placed(pelt(wide * 0.86, high * 0.72), { at: [0, high * 0.58, 0], tip: -0.22 })];

/** One head of a totem, `size` wide, with its feet on the ground. */
const head = (size: number, material: string, { tusks = true, brow = 'Bone', beak = false }: { tusks?: boolean; brow?: string; beak?: boolean } = {}): Face[] => grown([
  ...block([0, 0, 0], [1, 0.95, 0.92], material), ...block([0, 0.95, 0], [1.08, 0.07, 1], 'Rope'), ...both((s) => placed(block([0, 0, 0], [0.5, 0.15, 0.2], brow), { at: [s * 0.24, 0.7, 0.46], roll: s * 0.3 })),
  ...both((s) => [...block([s * 0.26, 0.42, 0.44], [0.34, 0.24, 0.08], 'Soot'), ...block([s * 0.24, 0.46, 0.47], [0.17, 0.16, 0.07], 'Glow')]), ...(beak ? horn([[0, 0.55, 0.4], [0, 0.5, 0.85], [0, 0.18, 0.95]], 0.2, 0.02, 'Bone', 4, 5) : [...block([0, 0.32, 0.44], [0.2, 0.24, 0.16], material), ...block([0, 0.08, 0.44], [0.66, 0.17, 0.06], 'Soot')]),
  ...(tusks ? both((s) => tusk([[s * 0.27, 0.1, 0.42], [s * 0.36, 0.1, 0.76], [s * 0.34, 0.5, 0.8]], 0.09, 4)) : []),
  ...both((s) => placed(claws(0.42), { at: [s * 0.52, 0.48, 0], turn: Math.PI / 2 })),
], [size, size, size]);
/** Feathers that spread from the back of a totem, in the team's colour. */
const wings = (wide: number): Face[] => placed(both((s) => [0, 1, 2, 3].flatMap((i) => placed(plate([[0, 0], [-0.1, 0.22], [-0.085, 0.8], [0, 1], [0.085, 0.8], [0.1, 0.22]].map(([x, y]): [number, number] => [x * wide, y * wide * (1 - i * 0.12)]), 0.035, i % 2 ? 'Rust' : 'Cloth'), { at: [s * 0.08, 0, -0.02 * i], roll: -s * (0.75 + i * 0.27) }))), { tip: -0.6 });
const totem = (size: number, faces: Face[][]): Face[] => { let y = 0; return faces.flatMap((f) => { const at: P = [0, y, 0]; y += size * 1.0; return placed(f, { at }); }); };
const crest = (size: number): Face[] => grown(both((s) => tusk([[s * 0.3, 0, 0], [s * 0.95, 0.1, 0], [s * 0.85, 0.95, 0.12]], 0.15)), [size, size, size]);
const pole: Face[] = placed([...totem(0.56, [head(0.56, 'Ochre'), head(0.56, 'Hide', { beak: true, tusks: false, brow: 'Rust' }), head(0.56, 'Ochre', { brow: 'Cloth' })]), ...placed(wings(0.85), { at: [0, 1.35, -0.24] }), ...placed(crest(0.62), { at: [0, 1.7, 0] }), ...placed(lathe(6, [[0.26, 0], [0.16, 0.22], [0, 0.42]], 'Cloth'), { at: [0, 1.7, 0] }), ...placed([...pelt(0.6, 0.95), ...placed(claws(0.3), { at: [0, 0.05, 0.03] })], { at: [0, 0.95, -0.34], turn: Math.PI, tip: -0.12 })], { tip: -0.1 });

const flames = (size: number): Face[] => grown([...circle(4, (i) => horn([[0.13, 0, 0], [0.24, 0.3, 0.04], [0.06, 0.7 + (i % 2) * 0.2, 0]], 0.15, 0, 'Flame', 3, 5)), ...lathe(5, [[0.12, 0], [0.16, 0.25], [0, 0.95]], 'Glow')], [size, size, size]);
const firepot = (size: number, lit = true): Face[] => [...grown(lathe(8, [[0.2, 0], [0.42, 0.18], [0.46, 0.42], [0.3, 0.62], [0.36, 0.72], [0.26, 0.7]], 'Rust'), [size, size, size]), ...belt(ring(8, 0.475 * size, 0.27 * size), ring(8, 0.485 * size, 0.38 * size), 'Bone', true), ...(lit ? placed(flames(size * 0.9), { at: [0, 0.6 * size, 0] }) : lid(ring(8, 0.28 * size, 0.69 * size), [0, 0.67 * size, 0], 'Soot', true))];
const smoke = (from: P, puffs: number, size: number, drift = 0.16): Face[] => Array.from({ length: puffs }, (_, i) => { const r = size * (0.62 + i * 0.2); return lump([from[0] + drift * i * (0.6 + i * 0.25), from[1] + i * size * 1.05, from[2] + (i % 2 ? 0.05 : -0.05)], [r, r * 0.85, r], 'Smoke', 7, i + 2); }).flat();
const bonfire: Face[] = [...circle(9, (i) => lump([0, 0.05, 0.36], [0.12, 0.09, 0.1], 'Pebble', 5, i)), ...circle(5, () => stick([0, 0.02, 0.32], [0, 0.42, 0.02], 0.045)), ...placed(flames(1), { at: [0, 0.1, 0] })];

/** Long skins over bent tusks, as if a ship lay upside down. */
const hall: Face[] = (() => {
  const at = (a: number, z: number): P => { const w = 0.66 - 0.18 * (z / 0.8) ** 2; return [Math.sin(a) * w, Math.max(0, Math.cos(a) * (0.98 - 0.16 * (z / 0.8) ** 2)), z]; }, cuts = [-1.57, -1.05, -0.5, 0, 0.5, 1.05, 1.57], rows = [-0.8, -0.48, -0.16, 0.16, 0.48, 0.8];
  return [
    ...rows.slice(1).flatMap((z, i) => cuts.slice(1).map((a, k): Face => ({ corners: [at(cuts[k], rows[i]), at(a, rows[i]), at(a, z), at(cuts[k], z)], material: i % 2 && (k < 2 || k > 3) ? 'Hide' : 'Rust' }))),
    ...rows.map((z) => both((s) => horn([[s * 0.72, 0, z], [s * 0.6, 0.62, z], [-s * 0.16, 1.2, z]], 0.075, 0.015, 'Bone', 7, 5))).flat(),
    ...[-0.8, 0.8].flatMap((z): Face[] => [{ corners: cuts.map((a) => at(a, z * 0.97)), material: 'Hide' }]), { corners: [[-0.24, 0, 0.8], [0.24, 0, 0.8], [0.17, 0.5, 0.8], [0, 0.62, 0.8], [-0.17, 0.5, 0.8]], material: 'Soot' },
    // The same crest as on the heads of those who live here.
    ...Array.from({ length: 6 }, (_, i) => placed(plate([[-0.16, 0], [-0.13, 0.36], [0, 0.56 + (i % 2) * 0.1], [0.13, 0.36], [0.16, 0]].map(([x, y]): [number, number] => [x, y]), 0.1, 'Cloth', 0.04), { at: [0, 0.86, -0.7 + i * 0.28], turn: Math.PI / 2, size: 1.15 })).flat(),
  ];
})();

/** A high tent of hides whose poles stick out at the top. */
const lodge: Face[] = (() => {
  const rings: [number, number][] = [[0.8, 0], [0.62, 0.5], [0.46, 0.92], [0.3, 1.32], [0.12, 1.75]], at = (i: number, [r, y]: [number, number]): P => [Math.sin(((i + 0.5) / 12) * TURN) * r, y, Math.cos(((i + 0.5) / 12) * TURN) * r], skin = [['Hide', 'Hide'], ['Cloth', 'Cloth'], ['Hide', 'Rust'], ['Cloth', 'Cloth']];
  return [
    ...rings.slice(1).flatMap((high, k) => Array.from({ length: 12 }, (_, i): Face => ({ corners: [at(i, rings[k]), at(i + 1, rings[k]), at(i + 1, high), at(i, high)], material: skin[k][i % 2], solid: true }))),
    ...circle(9, (i) => stick([0, 0.02, 0.83], [0.04, 2.15 + (i % 3) * 0.12, -0.2], 0.035, 'Wood', 0.02)), ...tube(Array.from({ length: 13 }, (_, i): P => [Math.sin((i / 12) * TURN) * 0.15, 1.72, Math.cos((i / 12) * TURN) * 0.15]), Array(13).fill(0.05), 4, 'Rope'),
    ...placed(plate([[-0.22, 0], [-0.17, 0.42], [0, 0.66], [0.17, 0.42], [0.22, 0]], 0.03, 'Soot'), { at: [0, 0.02, 0.81], tip: -0.35 }),
  ];
})();

const lodgeNet = net((u, v) => { const a = (u - 0.5) * 2.6 + Math.PI * 0.5, y = 1.25 - v * 0.95, r = 0.86 - y * 0.41; return [Math.sin(a) * r, y - 0.1 * Math.sin(u * Math.PI), Math.cos(a) * r]; }, 7, 5, 0.018);
/** A net that dries between two posts, sagging, with bones at its edge. */
const drying = (wide: number, high: number): Face[] => { const at = (u: number, v: number): P => [(u - 0.5) * wide, high * (1 - v * 0.82) - 0.14 * Math.sin(u * Math.PI) * (1 - v * 0.4), 0.34 * v ** 1.4]; return [...both((s) => [...stick([s * wide * 0.52, 0, 0], [s * wide * 0.5, high * 1.14, 0], 0.04), ...tusk([[s * wide * 0.5, high * 1.1, 0], [s * wide * 0.62, high * 1.14, 0], [s * wide * 0.6, high * 1.36, 0]], 0.035, 3)]), ...net(at, 8, 6, 0.02), ...Array.from({ length: 5 }, (_, i) => lump(at(i / 4, 1), [0.05, 0.05, 0.05], 'Bone', 5, i)).flat(), ...rope(Array.from({ length: 9 }, (_, i) => at(i / 8, 0)), 0.022)]; };
/** A rack with spears that lean on it. */
const rack = (count: number, wide: number, high: number): Face[] => [...both((s) => both((e) => stick([s * wide * 0.5, 0, e * 0.16], [s * wide * 0.5, high * 0.72, -e * 0.03], 0.035))), ...stick([-wide * 0.58, high * 0.62, 0], [wide * 0.58, high * 0.62, 0], 0.035), ...Array.from({ length: count }, (_, i) => placed(spear(high * 1.15, 0.022, i % 3 === 1), { at: [(i / (count - 1) - 0.5) * wide * 0.86, high * 0.5, 0.05], tip: -Math.PI / 2 + 0.22, size: 1 })).flat()];

const scaffold: Face[] = (() => {
  const corner = (i: number, r: number, y: number): P => [Math.sin(i * (Math.PI / 2) + Math.PI / 4) * r, y, Math.cos(i * (Math.PI / 2) + Math.PI / 4) * r];
  return [
    ...earth(0.98, 13, 9), ...circle(5, () => stake(0, 0.86, 0.42, 0.14, 0.05), 0.6), ...[0, 1, 2, 3].flatMap((i) => [...stick(corner(i, 0.78, 0), corner(i, 0.52, 1.5), 0.06), ...stick(corner(i, 0.74, 0.18), corner(i + 1, 0.6, 1.02), 0.035), ...stick(corner(i, 0.66, 0.72), corner(i + 1, 0.66, 0.72), 0.04), ...lump(corner(i, 0.66, 0.72), [0.075, 0.08, 0.075], 'Rope', 5, i)]),
    ...belt([0, 1, 2, 3].map((i) => corner(i, 0.6, 1.02)), [0, 1, 2, 3].map((i) => corner(i, 0.66, 1.5)), 'Hide'), ...circle(4, (i) => placed([...pelt(0.52, 0.62), ...placed(claws(0.24), { at: [0, 0, 0.03] })], { at: [0, 1.24, 0.5], tip: 0.05, turn: 0, size: i % 2 ? 0.95 : 1 })),
    ...lid([0, 1, 2, 3].map((i) => corner(i, 0.6, 1.4)), [0, 1.4, 0], 'Mud', true), ...circle(12, (i) => placed(spear(0.95, 0.026), { at: [0, 1.62 + (i % 2) * 0.14, 0.3], tip: -0.62 - (i % 2) * 0.32 }), 0.13), ...tube([[0, 1.4, 0], [0, 1.78, 0], [0, 1.95, 0]], [0.2, 0.3, 0.34], 8, 'Rust'), ...lid(ring(8, 0.26, 1.955), [0, 1.965, 0], 'Venom', true),
    ...both((s) => tusk([[s * 0.34, 1.5, 0.36], [s * 0.66, 1.55, 0.5], [s * 0.62, 1.95, 0.56]], 0.06, 4)), ...both((s) => tusk([[s * 0.34, 1.5, -0.36], [s * 0.66, 1.55, -0.5], [s * 0.62, 1.95, -0.56]], 0.06, 4)),
  ];
})();

const spring: Face[] = [
  ...earth(0.98, 13, 4), ...circle(10, (i) => lump([0, 0.1, 0.66], [0.25, 0.2 + rough(i, 2) * 0.16, 0.2], 'Rock', 6, i + 3)), ...lid(ring(12, 0.6, 0.2), [0, 0.2, 0], 'Venom', true), ...lid(ring(9, 0.3, 0.215).map(([x, y, z]): P => [x + 0.08, y, z + 0.1]), [0.08, 0.22, 0.1], 'Acid', true), ...[[-0.25, 0.3, 0.09], [0.3, 0.32, 0.06], [-0.02, 0.44, 0.07], [0.34, -0.1, 0.08]].flatMap(([x, z, r], i) => lump([x, 0.21, z], [r, r * 0.8, r], 'Acid', 6, i)),
  // Three great fangs lean together over the pool and drip into it.
  ...circle(3, (i) => horn([[0, 0.05, 0.84], [0, 1.02, 0.86], [0, 1.4 + (i === 0 ? 0.12 : 0), 0.12]], 0.14, 0.015, 'Bone', 8, 7), Math.PI), ...circle(3, () => [...tube([[0, 0.5, 0.92], [0, 0.72, 0.93]], [0.165, 0.155], 7, 'Cloth'), ...placed(pelt(0.42, 0.5), { at: [0, 0.42, 1.0], tip: -0.12 })].map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => [x, y, z - 0.04]) })), Math.PI),
  ...[0.95, 0.72, 0.5].flatMap((y, i) => lathe(6, [[0, y - 0.07], [0.05 - i * 0.008, y - 0.03], [0, y + 0.08]], 'Acid')), ...rope([[0, 1.42, -0.12], [0, 1.05, 0]], 0.02),
];

const bowl = (radius: number, high: number): Face[] => [...earth(0.98, 13, 2), ...belt(ring(14, radius, 0.03), ring(14, radius * 0.93, high), 'Earth', true), ...belt(ring(14, radius * 0.93, high), ring(14, radius * 0.8, high), 'Mud', true), ...belt(ring(14, radius * 0.8, high), ring(14, radius * 0.66, 0.09), 'Mud', true), ...lid(ring(14, radius * 0.66, 0.09), [0, 0.09, 0], 'Soot', true), ...lid(ring(9, radius * 0.46, 0.1), [0.03, 0.105, 0.02], 'Earth', true)];
const club = (long: number): Face[] => [...tube([[0, -0.28, 0], [0, long * 0.55, 0], [0, long * 0.8, 0]], [0.055, 0.09, 0.14], 6, 'Bone'), ...both((s) => lump([s * 0.13, long * 0.92, 0], [0.19, 0.21, 0.2], 'Bone', 7, 2 + s)), ...tube([[0, -0.1, 0], [0, 0.22, 0]], [0.1, 0.1], 6, 'Rust'), ...circle(4, (i) => tusk([[0, long * (0.7 + (i % 2) * 0.15), 0.1], [0, long * 0.8, 0.26], [0, long * 0.9, 0.38]], 0.06, 3), 0.4)];
const pit: Face[] = [
  ...bowl(0.84, 0.36), ...palisade(0.78, 0.55, TURN - 0.55, 20, 0.78, 0.16, 0.045), ...[1.1, 2.35, 3.93, 5.18].flatMap((turn) => placed([...pelt(0.52, 0.66), ...placed(claws(0.24), { at: [0, 0, 0.025] })], { at: [Math.sin(turn) * 0.94, 0.42, Math.cos(turn) * 0.94], turn, tip: -0.35 })),
  ...both((s) => [...stake(s * 0.42, 0.76, 1.1, 0.02, 0.06), ...tusk([[s * 0.42, 0.95, 0.76], [s * 0.66, 1.0, 0.76], [s * 0.6, 1.34, 0.8]], 0.05, 4)]), ...placed(club(0.62), { at: [-0.1, 0.17, 0.05], roll: 1.35, turn: 0.5 }), ...placed(club(0.62), { at: [0.2, 0.17, -0.14], roll: 1.4, turn: 2.6 }),
];

/** A fold of bent branches and stakes, with a gate of tusks. */
const pen: Face[] = [
  ...earth(0.98, 13, 6), ...palisade(0.86, 0.5, TURN - 0.5, 17, 0.52, 0.06, 0.05), ...circle(5, (i) => (i === 0 ? [] : tube([[-0.5, 0.36, 0.76], [0, 0.44 + (i % 2) * 0.1, 0.94], [0.5, 0.34, 0.76]], [0.055, 0.05, 0.03], 5, 'Wood'))),
  ...both((s) => tusk([[s * 0.5, 0, 0.78], [s * 0.74, 0.55, 0.84], [s * 0.24, 1.08, 0.86]], 0.1, 7)), ...lump([-0.42, 0.1, 0.1], [0.24, 0.09, 0.18], 'Straw', 8, 3), ...lump([0.36, 0.09, 0.26], [0.18, 0.07, 0.15], 'Straw', 7, 5),
];
/** A hide on four sticks, held up at one side. */
const awning = (wide: number, deep: number, high: number, stripes: string[]): Face[] => { const at = (u: number, v: number): P => [(u - 0.5) * wide, high * (1 - 0.28 * v) - 0.09 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI), (v - 0.5) * deep]; return [...sheet(at, stripes.length, 3, (u) => stripes[u]), ...[0, 1].flatMap((u) => [0, 1].flatMap((v) => { const [x, y, z] = at(u, v); return stick([x * 1.04, 0, z * 1.04], [x * 1.02, y + 0.1, z * 1.03], 0.035); }))]; };

const sack: Face[] = [
  ...earth(0.98, 13, 8), ...grown(lathe(11, [[0.4, 0], [0.62, 0.14], [0.66, 0.4], [0.52, 0.64], [0.42, 0.74], [0.5, 0.86], [0.4, 0.8]], 'Hide'), [1, 1, 0.92]), ...tube(Array.from({ length: 12 }, (_, i): P => [Math.sin((i / 11) * TURN) * 0.45, 0.73, Math.cos((i / 11) * TURN) * 0.42]), Array(12).fill(0.045), 4, 'Rope'),
  ...lump([0, 0.8, 0], [0.4, 0.2, 0.37], 'Gold', 9, 4), ...circle(4, (i) => tusk([[0, 0.8, 0.15], [0.05, 1.05, 0.3], [0.12, 1.12 + (i % 2) * 0.1, 0.52]], 0.075, 5), 0.5),
  ...[0.4, 2.7].flatMap((turn) => placed([...pelt(0.5, 0.56), ...placed(claws(0.22), { at: [0, 0, 0.03] })], { at: [Math.sin(turn) * 0.68, 0.36, Math.cos(turn) * 0.62], turn, tip: -0.1 })),
  ...[[0.66, 0.5], [0.44, 0.76], [-0.7, 0.42], [-0.5, 0.7]].flatMap(([x, z], i) => lathe(7, [[0.11, 0.05 + (i % 2) * 0.05], [0.11, 0.12 + (i % 2) * 0.05], [0.02, 0.125 + (i % 2) * 0.05]], 'Gold').map((f) => ({ ...f, corners: f.corners.map(([a, y, c]): P => [a + x, y, c + z]) }))), ...tusk([[0.75, 0.08, 0.1], [0.92, 0.1, 0.36], [0.72, 0.12, 0.62]], 0.07, 5), ...tusk([[-0.86, 0.08, -0.1], [-0.9, 0.1, 0.16], [-0.62, 0.1, 0.36]], 0.06, 5),
];

/** The drum stands on tusks, and the forebears look on. */
const ancestor: Face[] = [
  ...earth(0.98, 13, 3), ...circle(5, () => tusk([[0, 0.02, 0.8], [0, 0.4, 0.98], [0, 0.86, 0.72]], 0.1, 6), Math.PI / 5), ...placed(drum(0.66, 0.74, 12, SPIRAL), { at: [0, 0.2, 0] }),
  ...[Math.PI * 0.75, Math.PI * 1.25].flatMap((turn) => placed([...totem(0.38, [head(0.38, 'Hide', { beak: true, tusks: false }), head(0.38, 'Ochre'), head(0.38, 'Hide', { brow: 'Cloth' })]), ...placed(crest(0.42), { at: [0, 1.15, 0] }), ...placed(wings(0.52), { at: [0, 0.95, -0.16] })], { at: [Math.sin(turn) * 1.02, 0, Math.cos(turn) * 0.92] })),
];
/** The drum hangs upright between tusks with its skin to the enemy, and a mallet strikes it. */
const stunning: Face[] = [
  ...earth(0.98, 13, 5), ...both((s) => [...horn([[s * 0.72, 0, 0], [s * 1.0, 1.05, -0.05], [s * 0.22, 2.0, 0]], 0.16, 0.02, 'Bone', 9, 7), ...rope([[s * 0.86, 1.35, 0], [s * 0.5, 1.3, 0]], 0.035), ...tube([[s * 0.87, 0.5, -0.02], [s * 0.905, 0.76, -0.03]], [0.18, 0.175], 7, 'Cloth'), ...stick([s * 0.72, 0, -0.62], [s * 0.8, 1.1, -0.04], 0.05)]),
  ...placed([...drum(0.66, 0.5, 12, BURST), ...circle(12, () => tusk([[0, 0.34, 0.66], [0, 0.34, 0.84], [0, 0.5, 0.94]], 0.07, 3))], { at: [0, 0.94, -0.2], tip: Math.PI / 2 - 0.42 }), ...placed(pelt(0.95, 0.85), { at: [0, 0.8, -0.42], tip: 0.35 }),
  ...placed([...stick([0, -0.75, 0], [0, 0.1, 0], 0.045), ...lump([0, 0.22, 0], [0.2, 0.2, 0.2], 'Cloth', 8, 3), ...tube([[0, 0.02, 0], [0, 0.1, 0]], [0.08, 0.1], 6, 'Rope')], { at: [0.5, 0.74, 0.62], roll: -0.35, tip: -0.2 }),
];
/** Many small drums around a tall one, with ribbons that fly in the wind. */
const racing: Face[] = [
  ...earth(0.98, 13, 7), ...placed(drum(0.4, 1.02, 9, ARROWS), { at: [0, 0.05, -0.12] }), ...[[0.66, 0.3, 0.27, 0.4], [0.24, 0.7, 0.24, 0.3], [-0.28, 0.68, 0.26, 0.38], [-0.68, 0.26, 0.25, 0.5], [0.66, -0.36, 0.25, 0.62], [-0.64, -0.4, 0.27, 0.7]].flatMap(([x, z, r, h]) => placed(drum(r, h, 7), { at: [x, 0.04, z] })),
  ...[[0.42, -0.72, 2.0], [-0.42, -0.74, 2.2], [0, -0.82, 2.45]].flatMap(([x, z, high], i) => [...tube([[x, 0, z], [x * 1.1, high * 0.5, z], [x * 1.2, high, z + 0.02]], [0.045, 0.035, 0.02], 5, 'Wood'), ...[0, 1, 2].flatMap((k) => Array.from({ length: 4 }, (_, n): Face => { const p = (t: number, side: number): P => [x * 1.2 + t * 0.17, high - 0.06 - k * 0.2 + side * 0.075 * (1 - t * 0.2) + 0.05 * Math.sin(t * 1.8 + i + k), z + 0.05 * Math.sin(t * 1.5 + k) + t * 0.05]; return { corners: [p(n, -1), p(n + 1, -1), p(n + 1, 1), p(n, 1)], material: k === 1 ? 'Rust' : 'Cloth' }; }))]),
];

/** The ground of the castle: a wide camp with stakes around it that is open to the front. */
const camp: Face[] = [...earth(2.1, 19, 3), ...palisade(1.96, 0.75, 2.45, 13, 1.0, 0.12, 0.085), ...palisade(1.96, TURN - 2.45, TURN - 0.75, 13, 1.0, 0.12, 0.085), ...palisade(1.96, 2.75, TURN - 2.75, 6, 1.15, 0.12, 0.085)];
const gate: Face[] = both((s) => [...horn([[s * 0.72, 0, 0], [s * 1.0, 1.0, 0.1], [s * 0.2, 1.95, 0.05]], 0.19, 0.02, 'Bone', 9, 7), ...tube([[s * 0.835, 0.42, 0.045], [s * 0.88, 0.72, 0.07]], [0.215, 0.2], 7, 'Cloth'), ...tube([[s * 0.86, 1.02, 0.09], [s * 0.82, 1.18, 0.09]], [0.18, 0.165], 7, 'Rust')]);
const tall: Face[] = [...totem(0.8, [head(0.8, 'Ochre'), head(0.8, 'Hide', { beak: true, tusks: false, brow: 'Rust' }), head(0.8, 'Ochre', { brow: 'Cloth' }), head(0.8, 'Hide', { brow: 'Rust' })]), ...placed(wings(1.05), { at: [0, 2.2, -0.36] }), ...placed(crest(0.9), { at: [0, 3.24, 0] }), ...placed(lathe(6, [[0.38, 0], [0.24, 0.3], [0, 0.7]], 'Cloth'), { at: [0, 3.24, 0] }), ...placed([...pelt(0.8, 1.3), ...placed(claws(0.4), { at: [0, 0.05, 0.03] })], { at: [0, 1.5, -0.46], turn: Math.PI, tip: -0.1 })];
/** A ring of tusks around the smoke hole of the great tent. */
const crownOfTent: Face[] = [...belt(ring(10, 0.42, 0), ring(10, 0.38, 0.2), 'Rust', true), ...circle(8, (i) => tusk([[0, 0.05, 0.38], [0, 0.3, 0.72], [0, 0.82 + (i % 2) * 0.2, 0.62]], 0.1, 6))];

/** What we drew ourselves for this faction alone. What is worn has its origin at the bone, and is drawn in the size of its wearer. */
export const PARTS: Record<string, Face[]> = {
  orc, ruff: ruff(1.0, 5), greatruff: ruff(1.15, 7, 0.65), club: club(1.45), spear: spear(2.5),
  skirt: [...belt(ring(10, 0.62, -0.45).map(([x, y, z], i): P => (i % 2 ? [x * 0.9, y + 0.14, z * 0.9] : [x, y, z])), ring(10, 0.42, 0.12), 'Hide'), ...belt(ring(10, 0.44, 0.06), ring(10, 0.44, 0.18), 'Rust')],
  yurt: yurt(12, 0.5, 1.2), greattent, stretched: stretched(0.62, 0.72),
  /** Hair as high as a head, stiff with grease. */
  mane: [...Array.from({ length: 7 }, (_, i) => { const a = -0.75 + i * 0.42; return placed(plate([[-0.16, 0], [-0.17, 0.4], [0, 0.88 + 0.16 * Math.sin(i * 0.52)], [0.17, 0.4], [0.16, 0]], 0.17, 'Cloth', 0.03), { turn: Math.PI / 2, roll: a, at: [0, 0.42 + Math.cos(a) * 0.42, -Math.sin(a) * 0.42] }); }).flat(), ...belt(ring(12, 0.6, 0.5, 0.98), ring(12, 0.585, 0.64, 0.98), 'Rust')],
  quiver: quiver(3, 1.7, 0.36), greatquiver: quiver(5, 2.0, 0.42),
  /** A cowl with two stiff corners, and stolen charms along its edge. */
  cowl: (() => { const rows: [number, number, number][] = [[0.98, -0.42, -0.08], [0.6, -0.02, -0.02], [0.7, 0.42, -0.02], [0.62, 0.82, -0.06], [0.3, 1.1, -0.12]], loops = rows.map(([r, y, z], k) => around(12, (a, i): P => [Math.sin(a) * r, y + (k === 0 && i % 2 ? 0.16 : 0), z + Math.cos(a) * r * 0.95])), open = (i: number) => i < 2 || i > 9;
    return [...loops.slice(1).flatMap((high, k) => belt(loops[k], high, k === 0 ? 'Rust' : 'Cloth').filter((_, i) => k !== 1 || !open(i))), ...lid(loops[4], [0, 1.16, -0.14], 'Cloth'), ...both((s) => horn([[s * 0.4, 0.78, -0.1], [s * 0.86, 1.02, -0.2], [s * 1.08, 1.42, -0.42]], 0.24, 0.01, 'Hide', 4, 5)), ...circle(8, (i) => gemLike([0, 0.86, 0.66], i)), ...belt(ring(12, 0.7, 0.42, 0.98), ring(12, 0.72, 0.52, 0.98), 'Rust')]; })(),
  /** All that was stolen, on the back and around the neck. */
  loot: [...lump([0.05, -0.1, -0.72], [0.5, 0.56, 0.42], 'Hide', 9, 4), ...lump([0.05, 0.42, -0.68], [0.2, 0.14, 0.18], 'Hide', 7, 2), ...tube([[0.05, 0.28, -0.7], [0.05, 0.36, -0.7]], [0.2, 0.19], 7, 'Rope'), ...placed(claws(0.42), { at: [0.05, -0.05, -1.13] }), ...both((s) => tube([[s * 0.36, 0.28, -0.5], [s * 0.36, 0.42, 0.0], [s * 0.26, 0.1, 0.32]], [0.05, 0.05, 0.05], 4, 'Rust')), ...[-0.3, -0.12, 0.08, 0.27].flatMap((x, i) => gemLike([x, 0.02 - 0.12 * Math.cos(x * 5), 0.42], i))],
  smokepole: [...tube(bent([[0.1, -0.5, -0.28], [0.25, 1.4, -0.82], [0.1, 2.55, 0.15]], 9), thinning(9, 0.075, 0.045), 5, 'Wood'), ...rope([[0.1, 2.5, 0.12], [0.1, 2.1, 0.14]], 0.025), ...placed(firepot(0.62, false), { at: [0.1, 1.72, 0.14] }), ...smoke([0.1, 2.35, -0.06], 3, 0.36, -0.2), ...both((s) => placed(plate([[-0.1, 0], [0.1, 0], [0.12, -0.6], [0, -0.8], [-0.12, -0.6]], 0.03, 'Cloth'), { at: [0.2 + s * 0.06, 1.95, -0.66], roll: s * 0.4 })), ...belt(ring(12, 0.95, -0.2, 0.8), ring(12, 0.5, 0.42, 0.75), 'Cloth').map((f) => ({ ...f, corners: f.corners.map(([x, y, z], i): P => [x, y - (i < 2 && Math.abs(x) > 0.3 ? 0.12 : 0), z + 0.05]) }))],
  netcloak: netcloak(0.82, 1.25, 0.22, 7, 5), nettrain: netcloak(1.0, 1.9, 0.85, 9, 7),
  /** The tusks of nine great beasts. */
  tuskcrown: [...belt(ring(12, 0.62, 0.5), ring(12, 0.64, 0.74), 'Rust'), ...belt(ring(12, 0.65, 0.58), ring(12, 0.66, 0.68), 'Cloth'), ...circle(8, (i) => tusk([[0, 0.62, 0.6], [0, 0.78, 1.08], [0, i % 2 ? 1.75 : 1.4, i % 2 ? 1.12 : 1.02]], 0.13, 6), Math.PI / 8)],
  flown: placed(kite, { turn: Math.PI, tip: -0.62 }), rider: [...both((s) => [...rope([[s * 0.62, 0, 0.05], [s * 0.12, -0.62, 0]], 0.012), ...rope([[s * 0.3, 0, -0.25], [s * 0.1, -0.62, -0.05]], 0.012)]), ...kite],
  wardrum: [...drum(1.55, 1.75, 11, SPIRAL), ...both((s) => [...[-1, 0, 1].flatMap((k) => placed(plate([[-0.24, 0], [0.24, 0], [0.26, -1.25], [0, -1.7], [-0.26, -1.25]], 0.08, k ? 'Cloth' : 'Bone'), { at: [s * 1.5, 0.55, k * 0.62], turn: Math.PI / 2, roll: 0 })), ...tube([[s * 0.95, 0.1, 0], [s * 1.12, -1.2, 0.1], [s * 0.4, -2.3, 0.1]], [0.13, 0.13, 0.13], 4, 'Rust')])],
  /** Hides over the back of a great beast, under plates of bone. */
  saddle: [...sheet((u, v) => { const a = (u - 0.5) * 3.5; return [Math.sin(a) * 2.75, Math.cos(a) * 2.85, 3.0 - v * 7.0]; }, 8, 7, (_, v) => (v % 3 === 1 ? 'Hide' : 'Cloth')), ...[0, 1, 2].flatMap((k) => both((s) => [0.4, 1.1].flatMap((a, i) => placed(plate([[0, 0.75], [-0.62, 0.3], [-0.5, -0.6], [0.5, -0.6], [0.62, 0.3]], 0.3, 'Bone', 0.25), { size: 1.15 - i * 0.12, tip: -Math.PI / 2 + 0.25 }).map((f) => ({ ...f, corners: f.corners.map(([x, y, z]): P => { const c = Math.cos(-s * a), n = Math.sin(-s * a), up = y + 2.95; return [x * c - up * n, x * n + up * c, z + 1.6 - k * 2.1]; }) })))))],
  sledge: [...both((s) => [...horn([[s * 0.34, 0.05, -0.5], [s * 0.35, 0.02, 0.1], [s * 0.34, 0.3, 0.56]], 0.045, 0.012, 'Bone', 7, 5), ...stick([s * 0.32, 0.06, -0.3], [s * 0.26, 0.2, -0.25], 0.025), ...stick([s * 0.32, 0.06, 0.2], [s * 0.26, 0.2, 0.2], 0.025), ...placed([...pelt(0.52, 0.36), ...placed(claws(0.16), { at: [0, 0, 0.022] })], { at: [s * 0.345, 0.2, 0.0], turn: (s * Math.PI) / 2, tip: -0.42 }), ...tusk([[s * 0.24, 0.24, 0.3], [s * 0.42, 0.28, 0.36], [s * 0.38, 0.5, 0.42]], 0.035, 4)]), ...placed(firepot(0.17), { at: [0.14, 0.2, 0.36] }), ...placed(firepot(0.15), { at: [-0.12, 0.2, 0.38] })],
 
  earth: earth(0.98), banner, tent: tent(1.3, 1.35, 1.12, ['Hide', 'Cloth', 'Hide', 'Cloth', 'Hide']), pit: grounded(pit), hall: grounded(hall), lodge, lodgenet: lodgeNet, drying: drying(1.3, 0.95), rack: rack(6, 1.1, 1.15), scaffold, spring: grounded(spring), pen: grounded(pen), sack, ancestor: grounded(ancestor), stunning: grounded(stunning), racing: grounded(racing), camp, gate: grounded(gate), tall, tentcrown: crownOfTent, bonfire, firepot: firepot(1), pot: firepot(1, false), smoke: smoke([0, 0, 0], 4, 0.3), drum: drum(1, 1.1, 11, SPIRAL),
  pole: [...circle(6, (i) => lump([0, 0.06, 0.38], [0.15, 0.13, 0.13], 'Rock', 6, i)), ...pole],
  mast: [...tube([[0, 0, 0], [0.04, 0.9, 0], [-0.02, 1.7, 0.02]], [0.09, 0.07, 0.045], 6, 'Wood'), ...[0.55, 0.95, 1.3].flatMap((y, i) => stick([-0.24 + i * 0.04, y, 0.04], [0.26 - i * 0.04, y + 0.05, -0.02], 0.028)), ...circle(4, () => [...rope([[0, 1.45, 0.03], [0, 0.03, 0.82]], 0.014), ...stake(0, 0.82, 0.2, 0.05, 0.035)], Math.PI / 4)],
  shed: awning(1.7, 0.95, 1.15, ['Cloth', 'Hide', 'Cloth', 'Hide', 'Cloth']), lean: awning(1.15, 0.85, 0.98, ['Hide', 'Cloth', 'Hide']),
  charms: [...both((s) => stick([s * 0.72, 0, 0], [s * 0.76, 1.12, 0], 0.04)), ...rope(Array.from({ length: 9 }, (_, i): P => [(i / 8 - 0.5) * 1.5, 1.06 - 0.22 * Math.sin((i / 8) * Math.PI), 0]), 0.02), ...Array.from({ length: 7 }, (_, i) => { const u = (i + 1) / 8, x = (u - 0.5) * 1.5, y = 1.06 - 0.22 * Math.sin(u * Math.PI); return [...rope([[x, y, 0], [x, y - 0.12, 0]], 0.012), ...gemLike([x, y - 0.22, 0], i)]; }).flat()],
};

/** Teeth, shells and stones, as they hang on a string. */
function gemLike(at: P, i: number): Face[] {
  const moved = (faces: Face[]) => placed(faces, { at });
  return [() => moved(horn([[0, 0.12, 0], [0.05, 0, 0.02], [-0.04, -0.14, 0]], 0.06, 0.005, 'Bone', 4, 5)), () => moved(plate(starOf(5, 0.11, 0.055), 0.05, 'Gold', 0.02)), () => moved(plate([[0, 0.12], [-0.08, 0], [0, -0.16], [0.08, 0]], 0.04, 'Cloth', 0.03)), () => moved(lump([0, 0, 0], [0.075, 0.085, 0.07], 'Glow', 6, i))][i % 4]();
}
