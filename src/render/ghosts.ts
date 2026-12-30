import * as THREE from 'three';
import { MID_X, MID_Z } from './place';

const FITS = new THREE.Color('#8dff9a'), NOT = new THREE.Color('#ff5a4a'), ORDERED = new THREE.Color('#ffe9b0');

/** A building that does not stand yet. */
export interface Ghost { kind: string; faction: string; x: number; y: number; fits: boolean }

/** Buildings one can see through: the one in hand, and those that were ordered. */
export class Ghosts {
  readonly root = new THREE.Group();
  private readonly meshes: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];

  constructor(private readonly shapeOf: (ghost: Ghost) => THREE.BufferGeometry) {}

  show(inHand: Ghost | null, orders: readonly Ghost[], side: number): void {
    const all = [...(inHand ? [{ ghost: inHand, color: inHand.fits ? FITS : NOT }] : []), ...orders.map((ghost) => ({ ghost, color: ORDERED }))];
    while (this.meshes.length < all.length) this.add();
    this.meshes.forEach((mesh, i) => { mesh.visible = i < all.length; });
    all.forEach(({ ghost, color }, i) => {
      const mesh = this.meshes[i];
      mesh.geometry = this.shapeOf(ghost);
      mesh.material.color = color;
      mesh.position.set(ghost.x - MID_X, 0, ghost.y - MID_Z);
      mesh.rotation.y = side === 0 ? 0 : Math.PI;
    });
  }

  private add(): void {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }));
    this.meshes.push(mesh);
    this.root.add(mesh);
  }
}
