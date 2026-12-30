import * as THREE from 'three';
import { TICKS } from '../data/balance';
import { BUILDINGS, UNITS } from '../factions';
import type { GameState, Shell, Shot } from '../sim/state';
import type { AttackType } from '../sim/types';
import { Flock } from './flock';
import type { Looks, ShotLook } from './looks';
import { MID_X, MID_Z, yawOf } from './place';
import type { Sparks } from './sparks';

const USUAL: Record<AttackType, ShotLook> = { pierce: 'arrow', normal: 'arrow', magic: 'bolt', siege: 'stone', hero: 'bolt', chaos: 'fire', spell: 'bolt' };
export const GLOW: Record<ShotLook, THREE.Color> = {
  arrow: new THREE.Color('#fff1c0'), bolt: new THREE.Color('#58b8ff'), fire: new THREE.Color('#ff8a2a'), frost: new THREE.Color('#a8f0ff'), stone: new THREE.Color('#b8a48a'), soul: new THREE.Color('#7dff9a'), leaf: new THREE.Color('#b6f04a'),
};
const LOB: Partial<Record<ShotLook, number>> = { stone: 0.32, arrow: 0.09, leaf: 0.09 };

interface Flight { x: number; y: number; high: number; seen: number }

const weaponOfShot = ({ kind, second }: Shot) => (second ? UNITS[kind]?.other : (UNITS[kind] ?? BUILDINGS[kind]).attack);

/** What a soldier or a tower shoots. */
export const shotOf = ({ units, buildings }: Looks, kind: string): ShotLook => (units[kind] ?? buildings[kind])?.shot ?? USUAL[(UNITS[kind] ?? BUILDINGS[kind]).attack?.type ?? 'pierce'];

/** Arrows and stones as small shapes, magic as light. */
export class Shots {
  private readonly solid: Flock;
  private readonly light: Flock;
  private readonly flights = new Map<number, Flight>();
  private frame = 0;

  constructor(scene: THREE.Object3D, private readonly looks: Looks, private readonly sparks: Sparks, private readonly heightOf: (kind: string) => number) {
    this.solid = new Flock(new THREE.BoxGeometry(1, 1, 1), solidMaterial(), ['iPlace', 'iSize', 'iTint'], 700, scene);
    this.light = new Flock(new THREE.PlaneGeometry(2, 2), lightMaterial(), ['iPlace', 'iTint'], 1400, scene);
    this.light.mesh.renderOrder = 7;
  }

  clear(): void { this.flights.clear(); }

  update({ shots, shells, tick }: Pick<GameState, 'shots' | 'shells' | 'tick'>, alpha: number, targetHeight: (id: number) => number): void {
    this.frame++;
    this.solid.begin();
    this.light.begin();
    for (const shot of shots) this.draw(shot, alpha, targetHeight(shot.to));
    for (const shell of shells) this.hurl(shell, tick + alpha);
    if (this.frame % 60 === 0) for (const [id, f] of this.flights) if (f.seen < this.frame) this.flights.delete(id);
    this.solid.end();
    this.light.end();
  }

  private draw(shot: Shot, alpha: number, goal: number): void {
    const speed = (weaponOfShot(shot)?.shot ?? 10) / TICKS, look = shotOf(this.looks, shot.kind);
    let flight = this.flights.get(shot.id);
    if (!flight) this.flights.set(shot.id, (flight = { x: shot.x, y: shot.y, high: this.heightOf(shot.kind), seen: 0 }));
    flight.seen = this.frame;
    const dx = shot.tx - shot.x, dy = shot.ty - shot.y, left = Math.hypot(dx, dy) || 1, step = Math.min(left, speed * alpha), x = shot.x + (dx / left) * step, y = shot.y + (dy / left) * step;
    const done = Math.hypot(x - flight.x, y - flight.y), whole = done + left - step || 1, t = done / whole, lob = (LOB[look] ?? 0) * whole, high = flight.high + (goal - flight.high) * t + Math.sin(Math.PI * t) * lob;
    const slope = Math.atan2(goal - flight.high + Math.PI * Math.cos(Math.PI * t) * lob, whole);
    if (look === 'arrow' || look === 'leaf') this.put(x, high, y, yawOf(dx, dy), [0.55, 0.05, 0.05], slope, GLOW[look]);
    else if (look === 'stone') this.put(x, high, y, t * 9, [0.34, 0.34, 0.34], t * 7, GLOW.stone);
    else this.shine(x, high, y, GLOW[look]);
  }

  /** High over everything, so that one sees whose it is and where it goes. */
  private hurl({ kind, fromX, fromY, x, y, fired, lands }: Shell, now: number): void {
    const t = Math.min(1, Math.max(0, (now - fired) / (lands - fired))), start = this.heightOf(kind), px = fromX + (x - fromX) * t, py = fromY + (y - fromY) * t, high = start * (1 - t) + Math.sin(Math.PI * t) * 11, type = BUILDINGS[kind].strike?.type;
    if (type !== 'siege') { this.shine(px, high, py, GLOW[USUAL[type ?? 'magic']]); return; }
    this.put(px, high, py, t * 12, [0.62, 0.62, 0.62], t * 9, GLOW.stone);
    this.sparks.add(px - MID_X, high, py - MID_Z, { count: 1, color: GLOW.fire, speed: 0.3, size: 0.2, life: 0.5, fall: 0 });
  }

  private put(x: number, high: number, y: number, yaw: number, [length, w]: [number, number, number], slope: number, c: THREE.Color): void {
    const at = this.solid.next();
    if (at < 0) return;
    this.solid.set(0, at, x - MID_X, high, y - MID_Z, yaw);
    this.solid.set(1, at, length, w, slope, 0);
    this.solid.set(2, at, c.r, c.g, c.b, 1);
  }

  private shine(x: number, high: number, y: number, c: THREE.Color): void {
    const at = this.light.next();
    if (at >= 0) {
      this.light.set(0, at, x - MID_X, high, y - MID_Z, 0.62);
      this.light.set(1, at, c.r, c.g, c.b, 1);
    }
    if (this.frame % 3 === 0) this.sparks.add(x - MID_X, high, y - MID_Z, { count: 1, color: c, speed: 0.4, size: 0.09, life: 0.4, fall: 0 });
  }
}

const solidMaterial = () => new THREE.ShaderMaterial({
  vertexShader: /* glsl */ `
    attribute vec4 iPlace, iSize, iTint; varying vec3 vColor;
    void main() {
      vec3 v = position * vec3(iSize.x, iSize.y, iSize.y), n = normal;
      float c = cos(iSize.z), s = sin(iSize.z), a = cos(iPlace.w), b = sin(iPlace.w);
      v.xy = vec2(v.x * c - v.y * s, v.x * s + v.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c);
      v.xz = vec2(v.x * a + v.z * b, v.z * a - v.x * b);
      vColor = iTint.rgb * (0.65 + 0.45 * n.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(v + iPlace.xyz, 1.0);
    }`,
  fragmentShader: 'varying vec3 vColor; void main() { gl_FragColor = vec4(vColor, 1.0); }',
});

const lightMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'attribute vec4 iPlace, iTint; varying vec2 vAt; varying vec3 vColor; void main() { vAt = position.xy; vColor = iTint.rgb * iTint.a; vec4 p = viewMatrix * vec4(iPlace.xyz, 1.0); p.xy += position.xy * iPlace.w; gl_Position = projectionMatrix * p; }',
  fragmentShader: 'varying vec2 vAt; varying vec3 vColor; void main() { float d = length(vAt); if (d > 1.0) discard; float s = 1.0 - d; gl_FragColor = vec4(vColor * s * s + vec3(1.0) * pow(s, 5.0) * 0.8 * max(vColor.r, max(vColor.g, vColor.b)), 1.0); }',
});
