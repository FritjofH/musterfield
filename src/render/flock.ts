import * as THREE from 'three';

/** Many copies of one shape, each with a few numbers of its own that are written anew every frame. Only what is used is sent to the graphics card. */
export class Flock {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry>;
  readonly max: number;
  private readonly arrays: Float32Array[];
  private readonly attributes: THREE.InstancedBufferAttribute[];
  private count = 0;

  constructor(shape: THREE.BufferGeometry, material: THREE.Material, names: string[], max: number, scene: THREE.Object3D) {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = shape.index;
    for (const [name, attribute] of Object.entries(shape.attributes)) geometry.setAttribute(name, attribute);
    this.max = max;
    this.arrays = names.map(() => new Float32Array(max * 4));
    this.attributes = names.map((name, i) => {
      const attribute = new THREE.InstancedBufferAttribute(this.arrays[i], 4).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, attribute);
      return attribute;
    });
    geometry.instanceCount = 0;
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  begin(): void { this.count = 0; }

  /** The place for the next copy, or -1 when it is full. Write with `set`. */
  next(): number { return this.count < this.max ? this.count++ : -1; }

  set(attribute: number, at: number, a: number, b: number, c: number, d: number): void {
    const list = this.arrays[attribute], i = at * 4;
    list[i] = a; list[i + 1] = b; list[i + 2] = c; list[i + 3] = d;
  }

  end(): void {
    this.mesh.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count === 0) return;
    for (const attribute of this.attributes) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, this.count * 4);
      attribute.needsUpdate = true;
    }
  }
}
