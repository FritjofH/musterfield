import * as THREE from 'three';
import { blowWind, type PropStyle, Props } from './foliage';
import { groundHeight } from './ground';
import { hash } from './noise';
import { MID_X, MID_Z } from './place';

interface Growth { name: string; style: PropStyle; count: number; near: number; far: number; size: [number, number]; front?: boolean }

/** `near` and `far` are distances from the edge of the board. Tall things stay off the camera's side unless `front` is set. */
const GROWTH: Growth[] = [
  { name: 'CommonTree_1', style: { width: 5, sway: 0.006, shadows: true, tint: [1.3, 1.7, 1.4] }, count: 44, near: 3, far: 30, size: [0.8, 1.35] },
  { name: 'CommonTree_2', style: { width: 5, sway: 0.006, shadows: true, tint: [1.05, 1.5, 1.5] }, count: 44, near: 3, far: 30, size: [0.8, 1.35] },
  { name: 'CommonTree_3', style: { width: 4.6, sway: 0.006, shadows: true, tint: [1.7, 1.75, 1.1] }, count: 46, near: 3, far: 30, size: [0.8, 1.3] },
  { name: 'CherryBlossom_1', style: { width: 7, sway: 0.004, shadows: true, tint: [1.55, 1.5, 0.95] }, count: 4, near: 4, far: 13, size: [0.75, 1] },
  { name: 'Bush_Common', style: { width: 1.9, sway: 0.02, shadows: true, tint: [0.95, 2, 1.6] }, count: 26, near: 1.2, far: 22, size: [0.6, 1.2], front: true },
  { name: 'Bush_Large_Flowers', style: { width: 2.6, sway: 0.02, shadows: true }, count: 30, near: 1.6, far: 20, size: [0.6, 1.1], front: true },
  { name: 'Rock_Big_1', style: { width: 4, shadows: true }, count: 14, near: 3, far: 26, size: [0.6, 1.5] },
  { name: 'Rock_Big_2', style: { width: 4, shadows: true }, count: 14, near: 3, far: 26, size: [0.6, 1.5] },
  { name: 'Rock_Medium_3', style: { width: 1.6, shadows: true }, count: 46, near: 0.9, far: 16, size: [0.4, 1.3], front: true },
  { name: 'Fern_1', style: { width: 1.3, sway: 0.04 }, count: 36, near: 1, far: 18, size: [0.6, 1.2], front: true },
  { name: 'Flower_1_Group', style: { width: 0.9, sway: 0.05 }, count: 34, near: 0.5, far: 14, size: [0.6, 1.2], front: true },
  { name: 'Flower_2_Group', style: { width: 0.9, sway: 0.05 }, count: 34, near: 0.5, far: 14, size: [0.6, 1.2], front: true },
  { name: 'Flower_4_Group', style: { width: 0.9, sway: 0.05 }, count: 34, near: 0.5, far: 14, size: [0.6, 1.2], front: true },
  { name: 'Grass_Common_Tall', style: { width: 0.9, sway: 0.1, tint: [1.05, 1.25, 0.75] }, count: 220, near: 0.3, far: 20, size: [0.6, 1.2], front: true },
];

/** Low growth on the field itself, off the road, where nobody can build. */
const MEADOW: Growth[] = [
  { name: 'Grass_Common_Tall', style: { width: 0.7, sway: 0.1, tint: [1.05, 1.25, 0.75] }, count: 150, near: 0, far: 0, size: [0.5, 0.9] },
  { name: 'Flower_2_Group', style: { width: 0.7, sway: 0.05 }, count: 26, near: 0, far: 0, size: [0.5, 0.9] },
  { name: 'Flower_4_Group', style: { width: 0.7, sway: 0.05 }, count: 26, near: 0, far: 0, size: [0.5, 0.9] },
];

/** A spot round the board: `out` cells from its edge, at `turn` (0 to 1) of the way round. */
function around(turn: number, out: number): [number, number] {
  const w = MID_X + out, h = MID_Z + out, long = w / (w + h), at = turn * 2, side = at % 1;
  if (side < long) return [((side / long) * 2 - 1) * w, at < 1 ? -h : h];
  return [at < 1 ? w : -w, (((side - long) / (1 - long)) * 2 - 1) * h];
}

function onField(n: number): [number, number] {
  const z = (hash(n + 0.31) * 2 - 1) * (MID_Z - 0.5);
  return [(hash(n) * 2 - 1) * 17, Math.abs(z) < 5 ? z + Math.sign(z) * 5 : z];
}

function grow(g: Growth, seed: number, root: THREE.Object3D, spot: (n: number) => [number, number]): Props {
  const props = new Props(g.name, g.style, g.count, root), dummy = new THREE.Object3D();
  for (let i = 0; i < g.count; i++) {
    const n = seed * 1000 + i, [x, z] = spot(n);
    if (g.far > 0 && !g.front && z > MID_Z - 3) continue;
    dummy.position.set(x, groundHeight(x, z) - 0.06, z);
    dummy.rotation.y = hash(n + 0.57) * 6.28;
    dummy.scale.setScalar(g.size[0] + (g.size[1] - g.size[0]) * hash(n + 0.83));
    dummy.updateMatrix();
    props.add(dummy.matrix);
  }
  return props;
}

/** The meadow and forest round the board. */
export class Scenery {
  readonly root = new THREE.Group();
  private readonly plants: Props[];
  private readonly view = new THREE.Frustum();
  private readonly matrix = new THREE.Matrix4();

  constructor() {
    this.plants = [
      ...GROWTH.map((g, i) => grow(g, i + 1, this.root, (n) => around(hash(n), g.near + (g.far - g.near) * hash(n + 0.31) ** 1.6))),
      ...MEADOW.map((g, i) => grow(g, i + 50, this.root, onField)),
    ];
  }

  /** To be called when the camera is in place. Shadows need the plants outside the view too. */
  show(time: number, camera: THREE.Camera, withShadows: boolean): void {
    blowWind(time);
    this.view.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const p of this.plants) p.show(withShadows ? null : this.view);
  }
}
