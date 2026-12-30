/** The ground that the buildings of the first four peoples stand on. */
import { around, belt, type Face, lid, type P } from '../shapes';

/** A low patch of ground with a worn edge. Its faces take turns between the given materials, without a pattern that one sees. */
export function patch(radius: number, high: number, edge: string, tops: string[], seed = 1, count = 14): Face[] {
  const rough = (n: number) => { const v = Math.sin(n * 91.7 + seed * 13.1) * 4371.3; return v - Math.floor(v); };
  const at = (share: number, y: number, k: number): P[] => around(count, (a, i) => { const r = radius * share * (0.93 + 0.07 * rough(i + k * 31)), t = a + (rough(i + k * 57) - 0.5) * 0.14; return [Math.sin(t) * r, y, Math.cos(t) * r]; });
  const rings = [at(1, 0, 0), at(0.95, high, 0), at(0.76, high * 1.05, 1), at(0.52, high * 1.1, 2), at(0.26, high * 1.1, 3)], mixed = (faces: Face[], k: number): Face[] => faces.map((f, i) => ({ ...f, material: tops[Math.floor(rough(i + k * 17) * tops.length)] }));
  return [...belt(rings[0], rings[1], edge, true), ...rings.slice(2).flatMap((ring, k) => mixed(belt(rings[k + 1], ring, '', true), k)), ...mixed(lid(rings[4], [0, high * 1.1, 0], '', true), 9)];
}

export const PARTS: Record<string, Face[]> = {
  ground: patch(0.98, 0.05, 'Kerb', ['Cobble', 'Flag', 'Cobble', 'Sett'], 2, 16),
};
