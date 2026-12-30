import * as THREE from 'three';
import type { Pool } from './pool';

/** Room for wind, and for a shaking camera. */
const MARGIN = 1;

/** Copies that never move, of which only those in view are drawn. */
export class Thinned {
  private readonly spots: { matrix: THREE.Matrix4; bounds: THREE.Sphere }[] = [];
  private shown: string | null = null;
  constructor(private readonly pool: Pool) { pool.mesh.geometry.computeBoundingSphere(); }

  add(matrix: THREE.Matrix4) {
    const bounds = this.pool.mesh.geometry.boundingSphere!.clone().applyMatrix4(matrix);
    bounds.radius += MARGIN;
    this.spots.push({ matrix: matrix.clone(), bounds });
  }

  /** Without a view everything is drawn, as shadows need: they fall into view from outside. */
  show(view: THREE.Frustum | null) {
    const seen = view ? this.spots.filter((s) => view.intersectsSphere(s.bounds)) : this.spots, key = seen.map((s) => this.spots.indexOf(s)).join();
    if (key === this.shown) return;
    this.shown = key;
    this.pool.begin();
    for (const { matrix } of seen) this.pool.add(matrix);
    this.pool.end();
  }
}
