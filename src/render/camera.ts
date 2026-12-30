import * as THREE from 'three';
import { MID_X, MID_Z } from './place';

const PITCH = { near: 0.76, far: 0.96 }, NEAREST = 9, FURTHEST = 50, UP = new THREE.Vector3(0, 1, 0);

/** Looks down on the field like a general on a hill. It glides to where it is sent. */
export class FieldCamera {
  readonly camera = new THREE.PerspectiveCamera(36, 1, 1, 260);
  private readonly goal = { x: 0, z: 0, far: 34 };
  private readonly now = { x: 0, z: 0, far: 34 };
  private readonly ray = new THREE.Raycaster();
  private readonly floor = new THREE.Plane(UP, 0);

  constructor() { this.place(); }

  /** Whether it is still on its way. */
  get moving(): boolean { return Math.abs(this.goal.x - this.now.x) + Math.abs(this.goal.z - this.now.z) + Math.abs(this.goal.far - this.now.far) > 0.02; }
  get far(): number { return this.now.far; }
  get center(): { x: number; y: number } { return { x: this.now.x + MID_X, y: this.now.z + MID_Z }; }

  /** To a place on the board. */
  goTo(x: number, y: number, far = this.goal.far, atOnce = false): void {
    Object.assign(this.goal, { x: x - MID_X, z: y - MID_Z, far });
    this.clamp();
    if (atOnce) Object.assign(this.now, this.goal);
    this.place();
  }

  /** By cells. */
  pan(dx: number, dy: number, atOnce = false): void {
    this.goal.x += dx;
    this.goal.z += dy;
    this.clamp();
    if (atOnce) { this.now.x = this.goal.x; this.now.z = this.goal.z; this.place(); }
  }

  /** Nearer below 1, further above. Keeps what is under the pointer where it is. */
  zoom(factor: number, at?: { x: number; y: number }): void {
    const before = this.goal.far;
    this.goal.far = Math.max(NEAREST, Math.min(FURTHEST, before * factor));
    if (at) {
      const part = 1 - this.goal.far / before;
      this.goal.x += (at.x - MID_X - this.goal.x) * part;
      this.goal.z += (at.y - MID_Z - this.goal.z) * part;
    }
    this.clamp();
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    // A narrow screen sees as much to the sides as a wide one does.
    this.camera.fov = Math.min(62, 36 * Math.max(1, 1.25 / this.camera.aspect));
    this.camera.updateProjectionMatrix();
  }

  private clamp(): void {
    this.goal.x = Math.max(-MID_X + 2, Math.min(MID_X - 2, this.goal.x));
    this.goal.z = Math.max(-MID_Z, Math.min(MID_Z + 2, this.goal.z));
  }

  update(dt: number): void {
    const part = 1 - Math.exp(-dt * 11);
    for (const key of ['x', 'z', 'far'] as const) this.now[key] += (this.goal[key] - this.now[key]) * part;
    this.place();
  }

  private place(): void {
    const { x, z, far } = this.now, share = (far - NEAREST) / (FURTHEST - NEAREST), pitch = PITCH.near + (PITCH.far - PITCH.near) * share;
    this.camera.position.set(x, Math.sin(pitch) * far, z + Math.cos(pitch) * far);
    this.camera.lookAt(x, 0.5, z);
    this.camera.updateMatrixWorld();
  }

  /** The place on the board under a point of the screen. */
  boardAt(clientX: number, clientY: number): { x: number; y: number } | null {
    this.ray.setFromCamera(new THREE.Vector2((clientX / innerWidth) * 2 - 1, 1 - (clientY / innerHeight) * 2), this.camera);
    const at = this.ray.ray.intersectPlane(this.floor, new THREE.Vector3());
    return at && { x: at.x + MID_X, y: at.z + MID_Z };
  }

  toScreen(x: number, y: number, high = 0): { x: number; y: number } {
    const p = new THREE.Vector3(x - MID_X, high, y - MID_Z).project(this.camera);
    return { x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight };
  }

  shaken(strength: number, draw: () => void): void {
    const home = this.camera.position.clone();
    if (strength > 0.005) this.camera.position.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(strength));
    this.camera.updateMatrixWorld();
    draw();
    this.camera.position.copy(home);
  }
}
