import * as THREE from 'three';

/** An instanced mesh that is refilled every frame. */
export class Pool {
  readonly mesh: THREE.InstancedMesh;
  private count = 0;
  constructor(geometry: THREE.BufferGeometry, material: THREE.Material, private readonly max: number, scene: THREE.Object3D, shadows = false) {
    this.mesh = new THREE.InstancedMesh(geometry, material, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadows;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }
  begin() { this.count = 0; }
  add(matrix: THREE.Matrix4, color?: THREE.Color) {
    if (this.count >= this.max) return;
    this.mesh.setMatrixAt(this.count, matrix);
    if (color) this.mesh.setColorAt(this.count, color);
    this.count++;
  }
  end() {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
