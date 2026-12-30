import * as THREE from 'three';
import { Flock } from './flock';

const quad = () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  return g.setIndex([0, 1, 2, 0, 2, 3]);
};

/** Health bars that always face the camera, all in one draw call. */
export class Bars {
  private readonly flock: Flock;

  constructor(scene: THREE.Object3D) {
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      vertexShader: /* glsl */ `
        attribute vec4 iPlace, iBar;
        varying vec2 vAt; varying vec4 vBar;
        void main() {
          vAt = position.xy + 0.5; vBar = iBar;
          vec4 p = viewMatrix * vec4(iPlace.xyz, 1.0);
          p.xy += position.xy * vec2(iPlace.w, 0.13 + iPlace.w * 0.02);
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt; varying vec4 vBar;
        void main() {
          vec2 edge = min(vAt, 1.0 - vAt) / fwidth(vAt);
          float frame = 1.0 - clamp(min(edge.x, edge.y) - 0.6, 0.0, 1.0);
          vec3 c = vAt.x < vBar.w ? vBar.rgb * (0.75 + vAt.y * 0.5) : vec3(0.04, 0.03, 0.03);
          gl_FragColor = vec4(mix(c, vec3(0.0), frame), 0.92);
        }`,
    });
    this.flock = new Flock(quad(), material, ['iPlace', 'iBar'], 1200, scene);
    this.flock.mesh.renderOrder = 10;
  }
  begin(): void { this.flock.begin(); }
  end(): void { this.flock.end(); }
  add(x: number, y: number, z: number, width: number, share: number, color: THREE.Color): void {
    const at = this.flock.next();
    if (at < 0) return;
    this.flock.set(0, at, x, y, z, width);
    this.flock.set(1, at, color.r, color.g, color.b, Math.max(0, share));
  }
}

/** Soft shade under everything that moves. Real shadows would mean drawing the whole army twice. */
export class Shades {
  private readonly flock: Flock;
  constructor(scene: THREE.Object3D) {
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      vertexShader: 'attribute vec4 iPlace, iBar; varying vec2 vAt; varying vec4 vBar; void main() { vAt = position.xy * 2.0; vBar = iBar; gl_Position = projectionMatrix * viewMatrix * vec4(iPlace.x + position.x * iPlace.w * 2.4, iPlace.y, iPlace.z + position.y * iPlace.w * 2.0, 1.0); }',
      fragmentShader: 'varying vec2 vAt; varying vec4 vBar; void main() { float d = length(vAt), soft = 1.0 - smoothstep(0.25, 1.0, d), ring = vBar.w * smoothstep(0.62, 0.7, d) * (1.0 - smoothstep(0.8, 0.9, d)); gl_FragColor = vec4(mix(vec3(0.03, 0.05, 0.03), vBar.rgb, ring), max(soft * 0.42, ring * 0.9)); }',
      side: THREE.DoubleSide,
    });
    this.flock = new Flock(quad(), material, ['iPlace', 'iBar'], 1000, scene);
    this.flock.mesh.renderOrder = 2;
  }
  begin(): void { this.flock.begin(); }
  end(): void { this.flock.end(); }
  /** `ring` draws a circle in the colour of the team around it. */
  add(x: number, y: number, z: number, size: number, color: THREE.Color, ring: number): void {
    const at = this.flock.next();
    if (at < 0) return;
    this.flock.set(0, at, x, y, z, size);
    this.flock.set(1, at, color.r, color.g, color.b, ring);
  }
}
