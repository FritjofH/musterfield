/** The great hall of the north, the snow around its houses, and the hat of the witch. */
import { block, circle, type Face, gem, horn, lathe, lump, type P, tube } from '../shapes';
import { patch } from './kingdom';

const both = (part: (side: number) => Face[]): Face[] => [-1, 1].flatMap(part);

/** One storey of the hall: a steep roof whose gable looks at the camera, with snow on its ridge and at its eaves, and beams that cross above it. */
function gable(wide: number, deep: number, low: number, high: number, z: number): Face[] {
  const ends = [deep / 2, -deep / 2], cells = 6, at = (s: number, share: number, k: number, up = 0): P => [s * wide * 0.5 * (1 - share), low + (high - low) * Math.max(share, 0) ** 1.12 + Math.min(share, 0) * 0.6 + up, z + ends[0] - (deep * k) / cells];
  const slope = (s: number): Face[] => Array.from({ length: cells }, (_, k) => {
    const drift = (j: number) => 0.8 - (j % 2) * 0.09, melt = (j: number) => 0.1 + (j % 2) * 0.07, rows = (j: number): P[] => [at(s, -0.06, j), at(s, melt(j), j, 0.025), at(s, 0.45, j), at(s, drift(j), j), at(s, 1, j, 0.05)], [a, b] = [rows(k), rows(k + 1)];
    return a.slice(1).map((p, r): Face => ({ corners: [a[r], b[r], b[r + 1], p], material: r === 0 || r === 3 ? 'Snow' : 'Cloth' }));
  }).flat();
  const front: P[] = [at(-1, 0.02, 0.2), at(1, 0.02, 0.2), at(1, 0.94, 0.2)].map(([x, y, q]): P => [x * 0.96, y, q]);
  return [
    ...both(slope), { corners: front, material: 'Timber' }, { corners: front.map(([x, y]): P => [x, y, z - deep / 2 + 0.06]), material: 'Timber' },
    ...both((s) => tube([at(s, -0.12, 0), at(s, 1, 0, 0.02), [-s * wide * 0.13, high + wide * 0.2, z + deep / 2 + 0.05]], [0.075, 0.075, 0.04], 4, 'Beam')), ...both((s) => horn([[-s * wide * 0.12, high + wide * 0.18, z + deep / 2 + 0.05], [-s * wide * 0.2, high + wide * 0.32, z + deep / 2 + 0.1], [-s * wide * 0.32, high + wide * 0.27, z + deep / 2 + 0.16]], 0.06, 0.01, 'Beam', 3, 4)),
  ];
}
const walls = (wide: number, deep: number, low: number, high: number, z: number): Face[] => [...block([0, low, z], [wide, high - low, deep], 'Timber'), ...both((s) => [-1, -0.33, 0.33, 1].flatMap((k) => block([(s * wide) / 2, low, z + (k * deep) / 2], [0.13, high - low, 0.13], 'Beam')))];
const spike = (x: number, z: number, high: number, thick: number, lean: [number, number], material = 'Ice'): Face[] => tube([[x, 0, z], [x + lean[0] * 0.6, high * 0.62, z + lean[1] * 0.6], [x + lean[0], high, z + lean[1]]], [thick * 0.8, thick, 0], 6, material);
const drift = (x: number, z: number, r: number, seed: number): Face[] => lump([x, 0.06, z], [r, r * 0.5, r * 0.8], 'Snow', 8, seed);

export const PARTS: Record<string, Face[]> = {
  ground: patch(0.98, 0.055, 'Shade', ['Snow', 'Snow', 'Frost', 'Snow'], 7, 13),
  castle: [
    ...patch(2.1, 0.16, 'Shade', ['Snow', 'Snow', 'Frost'], 3, 18), ...block([0, 0.1, 0.1], [2.7, 0.24, 2.9], 'Rock'),
    ...walls(2.3, 2.5, 0.3, 1.25, 0), ...gable(3.1, 2.9, 1.0, 2.75, 0), ...walls(1.35, 1.7, 1.6, 2.65, -0.2), ...gable(1.95, 2.0, 2.45, 3.85, -0.2), ...walls(0.72, 0.8, 3.2, 3.95, -0.3), ...gable(1.15, 1.15, 3.8, 5.0, -0.3),
    // The door, with a fire in it, between posts that end as beasts.
    ...block([0, 0.3, 1.27], [0.86, 0.9, 0.08], 'Beam'), ...block([0, 0.3, 1.3], [0.62, 0.74, 0.08], 'Dark'), ...block([0, 0.34, 1.33], [0.2, 0.4, 0.06], 'Glow'), ...[0, 1, 2].flatMap((i) => block([0, 0.08, 1.5 + i * 0.13], [0.9, 0.24 - i * 0.07, 0.15], 'Rock')),
    ...both((s) => [...block([s * 0.98, 0.1, 1.55], [0.2, 1.35, 0.2], 'Beam'), ...horn([[s * 0.98, 1.4, 1.5], [s * 0.98, 1.75, 1.62], [s * 0.98, 1.68, 1.98]], 0.14, 0.05, 'Beam', 4, 5), { corners: [[s * 0.98 - 0.22, 1.3, 1.68], [s * 0.98 + 0.22, 1.3, 1.68], [s * 0.98 + 0.22, 0.6, 1.74], [s * 0.98, 0.42, 1.76], [s * 0.98 - 0.22, 0.6, 1.74]], material: 'Cloth' } as Face]),
    ...both((s) => [...spike(s * 1.5, -1.3, 3.5, 0.34, [s * 0.18, -0.1]), ...spike(s * 1.78, -0.75, 2.2, 0.25, [s * 0.18, 0], 'Glint'), ...spike(s * 1.05, -1.72, 2.7, 0.26, [s * 0.05, -0.12], 'Glint'), ...spike(s * 1.75, 0.55, 1.05, 0.18, [s * 0.12, 0.05]), ...spike(s * 1.62, 0.9, 0.7, 0.14, [s * 0.05, 0.1], 'Glint'), ...drift(s * 1.5, 1.05, 0.36, 3 + s), ...drift(s * 1.6, -0.4, 0.42, 6 + s)]), ...spike(0, -1.8, 3.2, 0.3, [0, -0.1]),
  ],
  /** Tall and bent, with fur around it and ice hanging from the brim. */
  icehat: [
    ...lathe(12, [[0.5, 0.52], [0.86, 0.6], [0.86, 0.74], [0.5, 0.8]], 'Hem'), ...lathe(10, [[0.6, 0.76], [0.46, 1.15], [0.3, 1.5]], 'Cloth'), ...horn([[0, 1.45, 0], [-0.02, 1.95, -0.12], [0.05, 2.2, -0.55]], 0.31, 0.02, 'Cloth', 5, 8), ...lump([0.05, 2.18, -0.6], [0.13, 0.13, 0.13], 'Hem', 6),
    ...circle(9, (i) => gem([0, 0.66, 0.8], [0, 0.98 + (i % 2) * 0.26, 1.1], 0.09, i % 2 ? 'Glint' : 'Ice', 5)),
  ],
};
