import * as THREE from 'three';

const MOST = 6000;

export interface Burst { count: number; color: THREE.Color; speed: number; size: number; life: number; up?: number; fall?: number; spread?: number }

/** Bits that fly off things. Each is written once, when it is born; from then on the graphics card moves it. */
export class Sparks {
  private readonly time = { value: 0 };
  private readonly from = new Float32Array(MOST * 4);
  private readonly pull = new Float32Array(MOST * 4);
  private readonly look = new Float32Array(MOST * 4);
  private readonly attributes: THREE.InstancedBufferAttribute[];
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly mesh: THREE.Mesh;
  private at = 0;
  private first = -1;
  private until = 0;

  constructor(scene: THREE.Object3D) {
    this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)).setIndex([0, 1, 2, 0, 2, 3]);
    this.attributes = [this.from, this.pull, this.look].map((list, i) => {
      const a = new THREE.InstancedBufferAttribute(list, 4).setUsage(THREE.DynamicDrawUsage);
      this.geometry.setAttribute(['iFrom', 'iPull', 'iLook'][i], a);
      return a;
    });
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: this.time }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        attribute vec4 iFrom, iPull, iLook;
        uniform float uTime;
        varying vec2 vAt; varying vec4 vColor;
        void main() {
          // iFrom: place and birth. iPull: speed and fall. iLook: colour and size, negative for smoke; life is in the fraction.
          float life = fract(abs(iLook.w)) * 10.0, size = floor(abs(iLook.w)) / 100.0, age = (uTime - iFrom.w) / life, t = uTime - iFrom.w;
          vAt = position.xy;
          bool smoke = iLook.w < 0.0;
          float fade = age < 0.0 || age > 1.0 ? 0.0 : (1.0 - age) * (smoke ? 0.5 : 1.0);
          vColor = vec4(iLook.rgb * fade, smoke ? fade : fade * 0.15);
          vec3 at = iFrom.xyz + iPull.xyz * t * (1.0 - 0.35 * age);
          at.y = max(0.03, at.y - iPull.w * t * t);
          vec4 p = viewMatrix * vec4(at, 1.0);
          p.xy += position.xy * size * (smoke ? 0.7 + age * 1.6 : 1.0 - age * 0.6) * step(0.001, fade);
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: 'varying vec2 vAt; varying vec4 vColor; void main() { float d = dot(vAt, vAt); if (d > 1.0) discard; float s = (1.0 - d); gl_FragColor = vColor * s * s; }',
    });
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    scene.add(this.mesh);
  }

  add(x: number, y: number, z: number, { count, color, speed, size, life, up = 0.5, fall = 4, spread = 0.1 }: Burst, smoke = false): void {
    if (this.first < 0) this.first = this.at;
    for (let i = 0; i < count; i++) {
      const at = this.at * 4, angle = Math.random() * 6.283, out = Math.sqrt(Math.random()) * speed, lasts = Math.min(9.9, life * (0.6 + Math.random() * 0.6));
      this.from.set([x + (Math.random() - 0.5) * spread * 2, y + (Math.random() - 0.5) * spread, z + (Math.random() - 0.5) * spread * 2, this.time.value], at);
      this.pull.set([Math.cos(angle) * out, up * speed * (0.4 + Math.random() * 0.9), Math.sin(angle) * out, fall], at);
      const code = Math.max(1, Math.round(size * (0.6 + Math.random() * 0.7) * 100)) + lasts / 10;
      this.look.set([color.r, color.g, color.b, smoke ? -code : code], at);
      this.at = (this.at + 1) % MOST;
      this.until = Math.max(this.until, this.time.value + lasts);
    }
  }

  /** Sends only what was born since the last picture. */
  update(time: number): void {
    this.time.value = time;
    this.mesh.visible = time < this.until || this.first >= 0;
    if (this.first < 0) return;
    const wrapped = this.at <= this.first;
    for (const a of this.attributes) {
      a.clearUpdateRanges();
      if (!wrapped) a.addUpdateRange(this.first * 4, (this.at - this.first) * 4);
      a.needsUpdate = true;
    }
    this.first = -1;
  }
}
