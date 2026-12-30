/** Simple bodies to build our own parts from. All of their faces look outwards. */
export type P = [number, number, number];
export interface Face { corners: P[]; material: string; /** Has an inside that nobody sees, so that one side is enough. */ solid?: boolean }

const TURN = Math.PI * 2;
export const around = (count: number, at: (angle: number, i: number) => P): P[] => Array.from({ length: count }, (_, i) => at((i / count) * TURN, i));
export const ring = (count: number, radius: number, y: number, long = 1): P[] => around(count, (a) => [Math.sin(a) * radius, y, Math.cos(a) * radius * long]);
export const plus = (a: P, b: P, times = 1): P => [a[0] + b[0] * times, a[1] + b[1] * times, a[2] + b[2] * times];
export const minus = (a: P, b: P): P => plus(a, b, -1);
export const cross = (a: P, b: P): P => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: P): P => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Four-cornered faces between two rings. */
export const belt = (low: P[], high: P[], material: string, solid?: boolean): Face[] => low.map((p, i) => { const n = (i + 1) % low.length; return { corners: [p, low[n], high[n], high[i]], material, solid }; });
export const lid = (edge: P[], top: P, material: string, solid?: boolean): Face[] => edge.map((p, i) => ({ corners: [p, edge[(i + 1) % edge.length], top], material, solid }));
const stack = (rings: P[][], material: string): Face[] => rings.slice(1).flatMap((high, i) => belt(rings[i], high, material, true));

/** A body that was turned on a lathe: radius and height, from below. A twist turns every ring further than the one below. */
export const lathe = (count: number, profile: [number, number][], material: string, twist = 0): Face[] => stack(profile.map(([r, y], i) => around(count, (a) => [Math.sin(a + twist * i) * r, y, Math.cos(a + twist * i) * r])), material);

/** A bent stick or horn: the points that it runs through, and how thick it is at each. */
export function tube(points: P[], thick: number[], count: number, material: string): Face[] {
  let side: P = [0, 0, 0];
  const rings = points.map((p, i) => {
    const along = unit(minus(points[Math.min(i + 1, points.length - 1)], points[Math.max(i - 1, 0)])), from: P = i > 0 ? side : Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    side = unit(minus(from, along.map((v) => v * dot(from, along)) as P));
    const up = cross(along, side);
    return around(count, (a) => plus(plus(p, side, Math.cos(a) * thick[i]), up, Math.sin(a) * thick[i]));
  });
  return [...stack(rings, material), ...lid([...rings[0]].reverse(), points[0], material, true), ...lid(rings[rings.length - 1], points[points.length - 1], material, true)];
}

/** Points on a line through all that are given, as a bow of `count` pieces. */
export function bent([a, b, c]: [P, P, P], count: number): P[] {
  return Array.from({ length: count + 1 }, (_, i) => { const t = i / count, u = 1 - t; return [0, 1, 2].map((k) => u * u * a[k] + 2 * u * t * (2 * b[k] - (a[k] + c[k]) / 2) + t * t * c[k]) as P; });
}
export const thinning = (count: number, from: number, to: number): number[] => Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
export const horn = (through: [P, P, P], from: number, to: number, material: string, count = 6, sides = 6): Face[] => tube(bent(through, count), thinning(count, from, to), sides, material);

export function block([x, y, z]: P, [w, h, d]: P, material: string): Face[] {
  const at = (level: number): P[] => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, k]) => [x + (i * w) / 2, level, z + (k * d) / 2]), top = at(y + h);
  return [...belt(at(y), top, material, true), { corners: top, material, solid: true }];
}

/** A long crystal with a point on both ends. */
export const gem = (from: P, to: P, thick: number, material: string, count = 6, waist = 0.65): Face[] => {
  const mid = plus(from, minus(to, from), waist), low = plus(from, minus(to, from), 0.12);
  return tube([from, low, mid, to], [0, thick * 0.8, thick, 0], count, material);
};

/** A rough ball. */
export const lump = ([x, y, z]: P, [w, h, d]: P, material: string, count = 7, seed = 1): Face[] => {
  const rough = (i: number, k: number) => 0.92 + 0.16 * Math.abs(Math.sin(i * 12.9 + k * 78.2 + seed * 37.7)), rings = [-0.75, -0.2, 0.35, 0.8].map((up, k) => around(count, (a, i) => { const r = Math.sqrt(1 - up * up) * rough(i, k), t = a + k * 0.45; return [x + Math.sin(t) * r * w, y + up * h, z + Math.cos(t) * r * d]; }));
  return [...stack(rings, material), ...lid(rings[3], [x, y + h, z], material, true), ...lid([...rings[0]].reverse(), [x, y - h, z], material, true)];
};

/** A flat body from an outline seen from the front, around its middle. */
export function plate(outline: [number, number][], thick: number, material: string, bulge = 0): Face[] {
  const side = (z: number): P[] => outline.map(([x, y]) => [x, y, z]), [front, back] = [side(thick / 2), side(-thick / 2)];
  return [...lid(front, [0, 0, thick / 2 + bulge], material, true), ...lid([...back].reverse(), [0, 0, -thick / 2 - bulge], material, true), ...belt(back, front, material, true)];
}
export const starOf = (points: number, far: number, near: number): [number, number][] => Array.from({ length: points * 2 }, (_, i) => { const a = (-i / (points * 2)) * TURN, r = i % 2 ? near : far; return [Math.sin(-a) * r, Math.cos(a) * r] as [number, number]; }).reverse();

/** A new moon that is open to the right. Its back is a circle, and its middle is the middle of that circle. */
export function crescent(radius: number, thick: number, material: string, open = 0.95, count = 14, fat = 0.62): Face[] {
  const rings = Array.from({ length: count + 1 }, (_, i) => {
    const a = open + ((TURN - 2 * open) * i) / count, wide = radius * fat * Math.sin((Math.PI * i) / count) ** 0.8, at = (r: number, z: number): P => [Math.cos(a) * r, Math.sin(a) * r, z];
    return [at(radius, thick / 2), at(radius, -thick / 2), at(radius - wide, -thick / 2), at(radius - wide, thick / 2)];
  });
  return stack(rings, material);
}

/** Turns around the axis that goes up, tips forwards, grows and moves, in this order: tip, turn, size, place. */
export function placed(faces: Face[], { at = [0, 0, 0], turn = 0, tip = 0, roll = 0, size = 1 }: { at?: P; turn?: number; tip?: number; roll?: number; size?: number }): Face[] {
  const spin = (p: P): P => {
    const x = p[0] * Math.cos(roll) - p[1] * Math.sin(roll), v = p[0] * Math.sin(roll) + p[1] * Math.cos(roll), y = v * Math.cos(tip) - p[2] * Math.sin(tip), z = v * Math.sin(tip) + p[2] * Math.cos(tip);
    return plus(at, [x * Math.cos(turn) + z * Math.sin(turn), y, z * Math.cos(turn) - x * Math.sin(turn)], size);
  };
  return faces.map((f) => ({ ...f, corners: f.corners.map(spin) }));
}
/** The same thing several times in a circle. */
export const circle = (count: number, faces: (i: number) => Face[], from = 0): Face[] => Array.from({ length: count }, (_, i) => placed(faces(i), { turn: from + (i / count) * TURN })).flat();
