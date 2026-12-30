/** The castle's towers, and the ground that the dead have dug up. */
import { around, circle, type Face, gem, horn, lathe, lump, type P, placed, tube } from '../shapes';
import { patch } from './kingdom';

/** A broken tower. Claws of bone close around a cold flame, where others put a roof. */
const claw = (high: number): Face[] => [
  ...lathe(6, [[0.5, 0], [0.42, 0.18], [0.34, high * 0.5], [0.36, high * 0.62]], 'Stone', 0.12), ...lathe(6, [[0.44, high * 0.6], [0.48, high * 0.66], [0.46, high * 0.74], [0.3, high * 0.75]], 'Stone', 0.12),
  ...circle(4, () => [...horn([[0, high * 0.68, 0.36], [0, high * 0.86, 0.66], [0, high * 1.2, 0.2]], 0.13, 0.01, 'Bone', 6, 5)], Math.PI / 4),
  ...gem([0, high * 0.7, 0], [0, high * 1.14, 0], 0.24, 'Glow', 6, 0.4),
  ...[0, 1, 2, 3].flatMap((i) => placed([[[-0.2, 0.62, 0.45], [0.2, 0.62, 0.45], [0.2, 0.3, 0.42], [-0.2, 0.3, 0.42]], [[-0.2, 0.3, 0.42], [0.2, 0.3, 0.42], [0.06, 0.12, 0.45], [-0.12, 0.17, 0.45]]].map((corners): Face => ({ corners: corners.map(([x, y, z]): P => [x, y * high + 0.03 * high, z + 0.02]), material: 'Cloth' })), { turn: (i * Math.PI) / 2 })),
];

export const PARTS: Record<string, Face[]> = {
  ground: [...patch(0.98, 0.045, 'Loam', ['Loam', 'Clod', 'Loam', 'Dust'], 5, 13), ...[[0.8, 0.35, 0.09], [-0.82, 0.2, 0.08], [0.5, -0.78, 0.1], [-0.35, 0.86, 0.07], [-0.6, -0.68, 0.09]].flatMap(([x, z, r], i) => lump([x, 0.05, z], [r, r * 0.7, r], 'Stone', 6, i + 1))],
  claw: claw(3),
  /** Bones as large as the gate, which grow out of the ground. */
  ribs: [-0.9, -0.3, 0.3].flatMap((z, i) => [-1, 1].flatMap((s) => tube(around(9, (_, k): P => { const a = (k / 8) * 1.5; return [s * (0.95 * Math.cos(a) + 0.08 * Math.sin(a * 2)), 1.42 * Math.sin(a) * (1 - i * 0.06), z - k * 0.012]; }), [0.1, 0.105, 0.1, 0.095, 0.085, 0.07, 0.055, 0.035, 0.01], 5, 'Bone'))),
};
