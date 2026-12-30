/** What the Forest grows instead of building: a tree as large as a castle, roofs of leaves, and stones in thorns. */
import { belt, bent, circle, type Face, gem, horn, lathe, lid, lump, type P, placed, plate, ring, thinning, tube } from '../shapes';
import { patch } from './kingdom';

const both = (part: (side: number) => Face[]): Face[] => [-1, 1].flatMap(part);
const at = (x: number, y: number, z: number, faces: Face[], size = 1, turn = 0): Face[] => placed(faces, { at: [x, y, z], size, turn });

/** A great leaf from the middle outwards, folded along its rib, with a pale tip. */
const leaf = (from: P, to: P, wide: number, up: number, material = 'Cloth'): Face[] => {
  const point = (t: number, rise = 0): P => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + up * Math.sin(t * Math.PI) + rise, from[2] + (to[2] - from[2]) * t], shares = [0, 0.3, 0.62, 0.86, 1], width = [0.35, 0.95, 1, 0.5, 0];
  const edge = (i: number, s: number): P => { const [x, y, z] = point(shares[i], -0.12 * wide); return [x + s * width[i] * wide, y, z]; };
  return shares.slice(1).flatMap((_, i) => both((s): Face[] => [{ corners: [point(shares[i]), edge(i, s), edge(i + 1, s), point(shares[i + 1])], material: i === 3 ? 'Hem' : material }]));
};
/** Leaves in the colour of the team that lie over each other like tiles. */
const canopy = (count: number, radius: number, high: number): Face[] => [...circle(count, () => leaf([0, high * 0.8, 0], [0, -0.1, radius], (radius * 2.4) / count, high * 0.2, 'Leaf'), Math.PI / count), ...circle(count, () => leaf([0, high, 0], [0, 0.04, radius * 0.94], (radius * 2.2) / count, high * 0.22)), ...circle(count, () => leaf([0, high * 1.12, 0], [0, high * 0.55, radius * 0.6], (radius * 1.6) / count, high * 0.16), Math.PI / count), ...lump([0, high * 1.16, 0], [radius * 0.1, radius * 0.16, radius * 0.1], 'Rind', 5)];
const crown = (blobs: [number, number, number, number][]): Face[] => blobs.flatMap(([x, y, z, r], i) => lump([x, y, z], [r, r * 0.78, r], y > 4 ? 'Cloth' : i % 3 ? 'Leaf' : 'Fern', 9, i + 2));
/** A rose without a bright heart, for flowers with one belong to the Beasts. */
const blossom = (x: number, y: number, z: number, size: number): Face[] => at(x, y, z, [...circle(5, () => leaf([0, 0, 0.05], [0, 0.22, 1], 0.42, 0.12)), ...lump([0, 0.14, 0], [0.3, 0.24, 0.3], 'Cloth', 6)], size);
const cap = (x: number, z: number, high: number, r: number): Face[] => at(x, 0.1, z, [...lathe(8, [[r * 0.5, 0], [r * 0.34, high * 0.4], [r * 0.4, high * 0.72]], 'Stem'), ...lathe(12, [[r * 0.3, high * 0.66], [r, high * 0.7], [r * 0.98, high * 0.82], [r * 0.66, high * 1.04], [0, high * 1.16]], 'Cloth'), ...[0.4, 1.7, 2.9, 4.1, 5.3].flatMap((a, i) => lump([Math.sin(a) * r * (0.45 + (i % 2) * 0.25), high * (1.03 - (i % 2) * 0.09), Math.cos(a) * r * (0.45 + (i % 2) * 0.25)], [r * 0.13, r * 0.07, r * 0.13], 'Stem', 6)), ...plate([[-0.13, 0], [0.13, 0], [0.13, 0.28], [0, 0.42], [-0.13, 0.28]], 0.06, 'Dark').map((f) => ({ ...f, corners: f.corners.map(([x2, y, z2]): P => [x2, y + 0.06, z2 + r * 0.46]) }))]);
const root = (turn: number, far: number, thick: number): Face[] => placed(horn([[0, 0.95, 0.5], [0.12, 0.42, far * 0.62], [-0.05, 0.05, far]], thick, 0.05, 'Bark', 6, 6), { turn });
/** A stalk with thorns that winds up around something. */
const bramble = (from: number, turns: number, wide: (t: number) => number, high: number): Face[] => {
  const line = Array.from({ length: 19 }, (_, i): P => { const t = i / 18, a = from + t * turns; return [Math.sin(a) * wide(t), 0.05 + high * t, Math.cos(a) * wide(t)]; });
  return [...tube(line, thinning(18, 0.065, 0.025), 5, 'Vine'), ...line.filter((_, i) => i % 2 === 1).flatMap(([x, y, z]) => { const l = Math.hypot(x, z) || 1; return horn([[x, y, z], [x + (x / l) * 0.1, y + 0.05, z + (z / l) * 0.1], [x + (x / l) * 0.2, y + 0.17, z + (z / l) * 0.2]], 0.045, 0, 'Thorn', 2, 4); })];
};

export const PARTS: Record<string, Face[]> = {
  ground: [...patch(0.97, 0.05, 'Loam', ['Turf', 'Turf', 'Moss', 'Herb'], 11, 13), ...circle(9, (i) => horn([[0, 0.02, 0.82], [0.05, 0.12, 0.9], [0.02 + (i % 3) * 0.04, 0.2, 0.98]], 0.035, 0, i % 2 ? 'Fern' : 'Herb', 2, 3), 0.2)],
  castle: [
    ...patch(2.1, 0.14, 'Loam', ['Turf', 'Moss', 'Turf', 'Herb'], 4, 18), ...[0.42, 1.2, 2.0, 2.9, 3.7, 4.5, 5.3, 5.95].flatMap((a, i) => root(a, 1.65 + (i % 2) * 0.25, 0.3)),
    ...lathe(11, [[1.25, 0.1], [0.92, 0.55], [0.76, 1.2], [0.7, 2.1], [0.78, 2.8], [1.05, 3.3]], 'Bark', 0.1), ...circle(6, (i) => tube([[0, 0.15, 1.12], [0.1, 0.9, 0.86], [0.02, 1.9, 0.72], [-0.08, 2.9, 0.86]], [0.13, 0.11, 0.09, 0.08], 4, i % 2 ? 'Bark' : 'Rind'), 0.5),
    // A gate between two roots, and windows with light.
    ...at(0, 0.12, 1.02, [...plate([[-0.52, 0], [0.52, 0], [0.55, 0.62], [0.3, 1.02], [0, 1.2], [-0.3, 1.02], [-0.55, 0.62]], 0.2, 'Rind'), ...plate([[-0.38, 0], [0.38, 0], [0.4, 0.58], [0.2, 0.86], [0, 0.98], [-0.2, 0.86], [-0.4, 0.58]], 0.26, 'Dark'), ...plate([[-0.14, 0.05], [0.14, 0.05], [0.12, 0.5], [0, 0.66], [-0.12, 0.5]], 0.3, 'Glow')]),
    ...[-0.75, 0, 0.75].flatMap((a) => placed(plate([[-0.1, -0.14], [0.1, -0.14], [0.1, 0.08], [0, 0.2], [-0.1, 0.08]], 0.12, 'Glow'), { at: [Math.sin(a) * 0.74, 1.62, Math.cos(a) * 0.74], turn: a })),
    ...at(0, 1.95, 0, circle(9, () => leaf([0, 0.42, 0.55], [0, 0, 1.45], 0.44, 0.16))), ...at(0, 1.72, 0, belt(ring(12, 1.2, 0), ring(12, 0.7, 0.05), 'Rind')),
    ...crown([[-1.28, 4.12, 0.2, 0.42], [1.28, 4.12, 0.2, 0.42], [0.1, 4.06, 0.95, 0.44]]), ...both((s) => horn([[s * 0.5, 2.6, 0.1], [s * 1.0, 3.0, 0.15], [s * 1.25, 3.5, 0.1]], 0.24, 0.12, 'Bark', 4, 6)),
    ...crown([[0, 4.25, -0.1, 0.98], [-1.05, 3.72, 0.1, 0.72], [1.05, 3.72, 0.1, 0.72], [-0.5, 3.75, -0.85, 0.72], [0.55, 3.75, -0.85, 0.72], [0, 3.68, 0.68, 0.7], [-0.62, 4.35, 0.25, 0.5], [0.66, 4.35, 0.2, 0.5]]),
    ...cap(-1.5, 0.72, 1.25, 0.52), ...cap(1.5, 0.72, 1.25, 0.52), ...cap(-1.02, 1.5, 0.66, 0.28), ...cap(1.05, 1.52, 0.6, 0.26),
  ],
  leafroof: canopy(7, 1, 0.55),
  /** A leaf as a flag, on a stem that bends. */
  pennon: [...tube(bent([[-0.3, 0, 0], [-0.22, 1.25, 0], [0.25, 1.75, 0]], 6), thinning(6, 0.05, 0.025), 4, 'Bark'), ...placed(leaf([0, 0, 0], [0, 0, 1.15], 0.34, 0.08), { at: [0.2, 1.72, 0.03], tip: 1.42 })],
  thornstone: [
    ...placed([...lathe(5, [[0.42, 0], [0.4, 0.5], [0.34, 1.35], [0.2, 1.85], [0, 2.05]], 'Stone'), ...at(0, 0.98, 0.36, plate([[0, -0.42], [0.17, 0], [0, 0.42], [-0.17, 0]], 0.08, 'Glow'))], { tip: 0.05 }),
    ...bramble(0.4, 8.5, (t) => 0.62 - 0.36 * t, 1.75), ...bramble(3.5, 7.5, (t) => 0.7 - 0.4 * t, 1.6), ...blossom(0.42, 0.62, 0.42, 0.34), ...blossom(-0.45, 0.95, 0.3, 0.32), ...blossom(0.3, 1.42, 0.28, 0.3), ...blossom(-0.12, 2.0, 0.05, 0.36), ...blossom(-0.5, 0.28, 0.6, 0.32), ...blossom(0.72, 0.2, 0.1, 0.3),
    ...[0.9, 2.3, 3.9, 5.2].flatMap((a) => lump([Math.sin(a) * 0.76, 0.08, Math.cos(a) * 0.72], [0.17, 0.16, 0.15], 'Stone', 6, a)),
  ],
  /** Roots that rise out of the ground in a ring and bend over a light. */
  rootring: [...circle(6, (i) => horn([[0, 0, 0.9], [0.1, 0.75, 0.98], [0.02, 1.15 + (i % 2) * 0.25, 0.42]], 0.13, 0.03, i % 2 ? 'Bark' : 'Rind', 6, 6), Math.PI / 6), ...lathe(10, [[0.62, 0.05], [0.56, 0.13], [0.46, 0.1]], 'Stone'), ...lid(ring(10, 0.5, 0.11), [0, 0.12, 0], 'Glow', true), ...gem([0, 0.35, 0], [0, 1.15, 0], 0.2, 'Glow', 6, 0.5), ...circle(6, () => leaf([0, 0.5, 0.95], [0, 0.1, 1.3], 0.2, 0.08), Math.PI / 6)],
};
