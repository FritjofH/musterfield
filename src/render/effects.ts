import * as THREE from 'three';
import { RESCUE } from '../data/balance';
import { BUILDINGS } from '../factions';
import { hourOf } from '../sim/buildings';
import type { Building, GameState, Shell, Spot } from '../sim/state';
import type { AttackType } from '../sim/types';
import type { GameEvent } from '../sim/world';
import { DeedLights } from './deeds';
import { Flock } from './flock';
import { TEAM_COLORS } from './looks';
import { MID_X, MID_Z } from './place';
import { GLOW } from './shots';
import type { Sparks } from './sparks';

const color = (hex: string) => new THREE.Color(hex);
const BY_ATTACK: Record<AttackType, THREE.Color> = { normal: color('#ffe2b0'), pierce: color('#ffe9b8'), magic: color('#6cc4ff'), siege: color('#ff9a4a'), hero: color('#fff0a0'), chaos: color('#ff6a3a'), spell: color('#a8b8ff') };
const STRONG = color('#ffc21a'), WEAK = color('#8a8a92'), SMOKE = color('#4a4238'), DUST = color('#8a7252'), HEAL = color('#8dff8a'), HOLY = color('#fff3b0'), EMBER = color('#ff7a1a'), SPARK = color('#9fd8ff');
const STRONG_HIT = { count: 9, color: STRONG, speed: 3.6, size: 0.12 }, WEAK_HIT = { count: 2, color: WEAK, speed: 2, size: 0.08 };
/** Hits that are drawn per picture. More than that nobody can tell apart. */
const MOST_HITS = 26;

function hitLook(share: number, attack: AttackType) {
  if (share >= 1.5) return STRONG_HIT;
  return share <= 0.7 ? WEAK_HIT : { count: 4, color: BY_ATTACK[attack], speed: 2, size: 0.08 };
}

interface Wave { at: Spot; born: number; life: number; size: number; color: THREE.Color }

/** What happens, as light, dust and rings on the ground. */
export class Effects {
  private readonly rings: Flock;
  private readonly lights: DeedLights;
  private waves: Wave[] = [];
  private hits = 0;
  private time = 0;
  private frame = 0;
  /** How hard the picture should shake because of what just happened. */
  jolt = 0;

  constructor(scene: THREE.Object3D, private readonly sparks: Sparks, private readonly heightOf: (id: number) => number) {
    this.lights = new DeedLights(sparks, this);
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4,
      vertexShader: 'attribute vec4 iPlace, iTint; varying vec2 vAt; varying vec4 vTint; void main() { vAt = position.xy; vTint = iTint; gl_Position = projectionMatrix * viewMatrix * vec4(iPlace.x + position.x * iPlace.w, iPlace.y, iPlace.z + position.y * iPlace.w, 1.0); }',
      fragmentShader: 'varying vec2 vAt; varying vec4 vTint; void main() { float d = length(vAt), r = smoothstep(0.55, 0.92, d) * (1.0 - smoothstep(0.92, 1.0, d)); gl_FragColor = vec4(vTint.rgb * vTint.a * (r + 0.25 * (1.0 - smoothstep(0.0, 1.0, d))), 1.0); }',
    });
    this.rings = new Flock(new THREE.PlaneGeometry(2, 2), material, ['iPlace', 'iTint'], 200, scene);
    this.rings.mesh.renderOrder = 5;
  }

  clear(): void { this.waves = []; }

  handle(e: GameEvent): void {
    switch (e.type) {
      case 'hit': return this.hit(e);
      case 'blast': return this.blast(e);
      case 'spell': return this.spell(e);
      case 'chain': return this.chain(e.from, e.to);
      case 'rescue': return this.rescue(e);
      case 'deed': return this.lights.deed(e);
      case 'echo': return this.lights.echo(e);
      case 'moment': return this.lights.moment(e);
      case 'turned': return this.lights.turned(e);
      case 'line': return this.lights.line(e);
      case 'ruined': return this.fall(e.building);
      case 'death': return this.sparks.add(e.unit.x - MID_X, 0.3, e.unit.y - MID_Z, { count: 4, color: DUST, speed: 0.9, size: 0.22, life: 0.7, up: 0.5, fall: 0.3 }, true);
      default:
    }
  }

  private hit({ id, x, y, attack, share, building }: Extract<GameEvent, { type: 'hit' }>): void {
    if (this.hits++ >= MOST_HITS) return;
    this.sparks.add(x - MID_X, this.heightOf(id), y - MID_Z, { ...hitLook(share, attack), life: 0.35, up: 0.8, fall: 6, spread: building ? 0.7 : 0.15 });
  }

  wave({ x, y }: Spot, size: number, life: number, c: THREE.Color): void { this.waves.push({ at: { x, y }, born: this.time, life, size, color: c }); }

  ring({ x, y }: Spot, size: number, { r, g, b }: THREE.Color, strength: number): void {
    const at = this.rings.next();
    if (at < 0) return;
    this.rings.set(0, at, x - MID_X, 0.06, y - MID_Z, size);
    this.rings.set(1, at, r, g, b, strength);
  }

  private blast({ x, y, radius, kind }: Extract<GameEvent, { type: 'blast' }>): void {
    const heavy = BUILDINGS[kind]?.strike !== undefined, at = [x - MID_X, 0.25, y - MID_Z] as const;
    this.wave({ x, y }, radius * 1.5, 0.45, GLOW.fire);
    this.sparks.add(...at, { count: heavy ? 40 : 10, color: EMBER, speed: heavy ? 7 : 3.5, size: 0.14, life: 0.7, up: 1.2, fall: 8, spread: 0.3 });
    this.sparks.add(...at, { count: heavy ? 18 : 6, color: SMOKE, speed: 1.6, size: heavy ? 0.7 : 0.4, life: 1.4, up: 0.9, fall: -0.2, spread: 0.5 }, true);
    if (heavy) this.jolt = Math.max(this.jolt, 0.16);
  }

  private spell({ x, y, radius, name }: Extract<GameEvent, { type: 'spell' }>): void {
    const at = [x - MID_X, 0.4, y - MID_Z] as const;
    if (radius > 0) {
      this.wave({ x, y }, radius * 1.15, 0.6, GLOW.fire);
      this.sparks.add(...at, { count: 46, color: name === 'Firestorm' ? EMBER : GLOW.bolt, speed: radius * 1.6, size: 0.2, life: 0.9, up: 1.3, fall: 3, spread: radius * 0.5 });
      return;
    }
    this.sparks.add(...at, { count: 14, color: HEAL, speed: 0.6, size: 0.12, life: 1, up: 2.4, fall: -0.4, spread: 0.3 });
    this.wave({ x, y }, 0.8, 0.5, HEAL);
  }

  private chain(from: Spot, to: Spot): void {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, jag = () => (Math.random() - 0.5) * 0.35;
      this.sparks.add(from.x + (to.x - from.x) * t - MID_X + jag(), 0.7 + jag(), from.y + (to.y - from.y) * t - MID_Z + jag(), { count: 1, color: SPARK, speed: 0.1, size: 0.2, life: 0.25, fall: 0 });
    }
  }

  private rescue({ x, y, team }: Extract<GameEvent, { type: 'rescue' }>): void {
    const c = color(TEAM_COLORS[team]), at = [x - MID_X, 0.3, y - MID_Z] as const;
    for (const [part, life] of [[1.1, 1.1], [0.75, 0.8], [0.4, 0.6]]) this.wave({ x, y }, RESCUE.radius * part, life, part > 1 ? c : HOLY);
    this.sparks.add(...at, { count: 420, color: HOLY, speed: 5, size: 0.24, life: 1.6, up: 2.2, fall: 1.5, spread: RESCUE.radius * 0.8 });
    this.sparks.add(...at, { count: 160, color: c, speed: 9, size: 0.18, life: 1.3, up: 0.5, fall: 3, spread: 1 });
    this.jolt = 0.45;
  }

  private fall({ x, y, half }: Building): void {
    const at = [x - MID_X, half * 0.5, y - MID_Z] as const;
    this.sparks.add(...at, { count: 30 * half, color: DUST, speed: 2.4, size: 0.8, life: 1.8, up: 0.5, fall: -0.1, spread: half }, true);
    this.sparks.add(...at, { count: 34 * half, color: EMBER, speed: 5, size: 0.14, life: 1, up: 1.4, fall: 7, spread: half * 0.7 });
    this.jolt = Math.max(this.jolt, half > 1 ? 0.6 : 0.14);
  }

  /** Somebody shows a place: rings that spread, and a glow above it. */
  ping(x: number, y: number, c: THREE.Color): void {
    this.sparks.add(x - MID_X, 0.4, y - MID_Z, { count: 26, color: c, speed: 0.5, size: 0.22, life: 2.4, up: 3, fall: 0.2, spread: 0.3 });
    for (const size of [2.2, 4.4]) this.waves.push({ at: { x, y }, size, color: c.clone().multiplyScalar(0.45), born: this.time, life: size * 0.6 });
  }

  /** A ring that closes in on the place where a shell will come down. */
  private warn(shell: Shell, now: number): void {
    const t = Math.min(1, (now - shell.fired) / (shell.lands - shell.fired)), radius = BUILDINGS[shell.kind].strike?.splash.half ?? 1;
    this.ring(shell, radius * (2.4 - 1.3 * t), color(TEAM_COLORS[shell.team]), 0.5 + t * 1.3);
  }

  /** Stones and dust fall from a castle that nobody has to attack any more. */
  private crumble(castle: Building | undefined): void {
    if (!castle || Math.random() > 0.35) return;
    const at = [castle.x - MID_X + (Math.random() - 0.5) * 3, 1 + Math.random() * 3, castle.y - MID_Z + (Math.random() - 0.5) * 3] as const;
    this.sparks.add(...at, { count: 4, color: DUST, speed: 0.8, size: 0.7, life: 1.5, up: -0.2, fall: 1, spread: 0.4 }, true);
    this.sparks.add(...at, { count: 3, color: GLOW.stone, speed: 1.2, size: 0.16, life: 1, up: 0.2, fall: 9, spread: 0.3 });
  }

  private fade(): void {
    this.waves = this.waves.filter((w) => this.time - w.born < w.life);
    for (const { at, born, life, size, color: c } of this.waves) {
      const t = (this.time - born) / life;
      this.ring(at, size * (1 - (1 - t) ** 3), c, (1 - t) * 1.4);
    }
  }

  update(dt: number, state: GameState, alpha: number): void {
    this.time += dt;
    this.hits = 0;
    this.frame++;
    this.rings.begin();
    this.fade();
    for (const shell of state.shells) this.warn(shell, state.tick + alpha);
    for (const zone of state.zones) this.lights.patch(zone, dt);
    for (const b of state.buildings) if (b.statuses.some((s) => s.kind === 'stun')) this.lights.ice(b, dt);
    if (dt > 0) for (const u of state.units) if (u.statuses.length > 0 && (u.id + this.frame) % 3 === 0) this.lights.marks(u, this.heightOf(u.id) + 0.5, this.time);
    if (hourOf(state.tick) === 'crumble' && dt > 0) for (const { castle } of state.teams) this.crumble(state.buildings.find((b) => b.id === castle));
    this.rings.end();
  }
}
