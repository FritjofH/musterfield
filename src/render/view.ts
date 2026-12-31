import * as THREE from 'three';
import { TICKS, TWILIGHT } from '../data/balance';
import { BUILDINGS } from '../factions';
import type { Settings } from '../settings';
import type { Game } from '../sim/game';
import type { Building } from '../sim/state';
import type { GameEvent } from '../sim/world';
import { Army, type Spot } from './army';
import { Bars, Shades } from './bars';
import { FieldCamera } from './camera';
import { Effects } from './effects';
import { type Ghost, Ghosts } from './ghosts';
import { Ground } from './ground';
import { type Looks, TEAM_COLORS } from './looks';
import type { Board } from '../data/board';
import { board, MID_X, MID_Z, setBoard } from './place';
import { type Picturing, portraits } from './portraits';
import { Scenery } from './scenery';
import './shadowEdge';
import { Shots } from './shots';
import { Sparks } from './sparks';
import { Structures, styled, teamMaterial } from './structures';

const HAZE = new THREE.Color('#b5cfc0'), DUSK = new THREE.Color('#d08a63'), SUN = new THREE.Color('#ffe9c2'), LOW_SUN = new THREE.Color('#ff9a52');
const GOOD = new THREE.Color('#8dff9a'), PARTNER = new THREE.Color('#d9f7ff'), BUILDING_BAR = new THREE.Color('#ffd24a');
const RATIO: Record<Settings['quality'], number> = { low: 1, medium: 1.5, high: 2 };

export type { Ghost };
export interface Frame { dt: number; /** How fast the match goes; 0 in a pause. */ pace: number; alpha: number; side: number; ghost: Ghost | null; /** What was ordered and does not stand yet. */ orders: readonly Ghost[]; /** Whose buildings get a mark: those of partners. */ partner: (owner: number) => boolean; /** Where a rescue would strike. */ aim: { x: number; y: number; radius: number } | null; selected: number | null }

/** How far a tower would shoot from there. */
function reachOf({ kind, x, y }: Ghost): Frame['aim'] {
  const range = BUILDINGS[kind].attack?.range;
  return range ? { x, y, radius: range + 1 } : null;
}

/** Draws a match. It reads the game and never changes it. */
export class View {
  readonly renderer: THREE.WebGLRenderer;
  readonly field = new FieldCamera();
  private readonly scene = new THREE.Scene();
  private readonly sun = new THREE.DirectionalLight(SUN, 3);
  private readonly sky = new THREE.HemisphereLight('#bcdcff', '#6f7f3c', 2);
  private readonly lands = new Map<Board, { ground: Ground; scenery: Scenery }>();
  private ground!: Ground;
  private scenery!: Scenery;
  private readonly army: Army;
  private readonly structures: Structures;
  private readonly bars = new Bars(this.scene);
  private readonly shades = new Shades(this.scene);
  private readonly sparks = new Sparks(this.scene);
  private readonly shots: Shots;
  private readonly effects: Effects;
  private readonly ghosts: Ghosts;
  private readonly circle: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly tints = TEAM_COLORS.map((c) => new THREE.Color(c));
  private settings: Settings | null = null;
  private buildings = '';
  private shadowsFor = 1;
  private shake = 0;
  private time = 0;
  private sharper = 1;

  constructor(canvas: HTMLCanvasElement, looks: Looks) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    Object.assign(this.renderer.shadowMap, { enabled: true, type: THREE.PCFShadowMap, autoUpdate: false });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.scene.background = HAZE.clone();
    this.scene.fog = new THREE.Fog(HAZE.clone(), 60, 140);
    this.addSun();
    this.army = new Army(this.scene, looks);
    this.structures = new Structures(this.scene);
    this.shots = new Shots(this.scene, looks, this.sparks, (kind) => (BUILDINGS[kind] ? this.structures.heightOf(kind) * 0.85 : this.army.heightOf(kind)));
    this.effects = new Effects(this.scene, this.sparks, (id) => this.heightAt(id));
    this.circle = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide }));
    this.circle.renderOrder = 8;
    this.ghosts = new Ghosts(({ kind, faction }) => this.structures.shape(styled(kind, faction)));
    this.scene.add(this.circle, this.ghosts.root);
    this.layOut(board);
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  /** Shows the field of this board. Each is made once and then kept. */
  layOut(next: Board): void {
    setBoard(next);
    let land = this.lands.get(next);
    if (!land) {
      this.lands.set(next, (land = { ground: new Ground(), scenery: new Scenery() }));
      this.scene.add(land.ground.mesh, land.scenery.root);
    }
    for (const { ground, scenery } of this.lands.values()) ground.mesh.visible = scenery.root.visible = ground === land.ground;
    Object.assign(this, land);
    Object.assign(this.sun.shadow.camera, { top: MID_Z + 24, bottom: -MID_Z - 24 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.shadowsFor = 0.3;
  }

  /** Somebody shows a place on the board. */
  ping(x: number, y: number): void { this.effects.ping(x, y, PARTNER); }

  private addSun(): void {
    this.sun.position.set(-26, 38, 16);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 2048);
    Object.assign(this.sun.shadow.camera, { left: -72, right: 72, top: 40, bottom: -40, near: 1, far: 150 });
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun, this.sky);
  }

  /** Makes everything that these factions can send, and lets the graphics card get ready for it. */
  prepare(kinds: { units: string[]; buildings: string[] }, factions: string[]): void {
    for (const kind of kinds.units) this.army.prepare(kind);
    this.structures.prepare(kinds.buildings, factions);
  }

  /** Pictures of buildings for the menu. */
  portraits(kinds: string[], faction: string, picturing: Picturing = {}): Record<string, string> { return portraits(this.renderer, this.structures, kinds, (kind) => styled(kind, faction), teamMaterial(), picturing); }

  apply(s: Settings): void {
    this.sun.castShadow = s.quality !== 'low';
    if (s.quality !== this.settings?.quality) this.setRatio(Math.min(devicePixelRatio, RATIO[s.quality]));
    this.settings = { ...s };
    this.shadowsFor = 0.3;
  }

  /** Trades sharpness for speed on graphics cards that cannot keep up. Lasts until the quality setting changes. */
  lowerResolution(): void {
    const ratio = this.renderer.getPixelRatio();
    this.sharper = ratio;
    if (ratio > 0.8) this.setRatio(Math.max(0.8, ratio * 0.85));
  }
  undoLowerResolution(): void { this.setRatio(this.sharper); }

  private setRatio(ratio: number): void { this.renderer.setPixelRatio(ratio); this.resize(); }

  resize(): void {
    this.field.resize(innerWidth, innerHeight);
    this.renderer.setSize(innerWidth, innerHeight, false);
  }

  clear(): void {
    for (const part of [this.army, this.structures, this.shots, this.effects]) part.clear();
    this.buildings = '';
  }

  react(events: GameEvent[]): void {
    for (const e of events) {
      this.army.react(e);
      this.effects.handle(e);
      if (e.type === 'ruined') this.structures.ruin(e.building);
    }
  }

  /** The unit nearest to a point of the screen, if any is near enough. */
  unitAt(clientX: number, clientY: number): number | null {
    let best: number | null = null, least = 26;
    for (const { x, y, z, height, unit } of this.army.spots) {
      const at = this.field.toScreen(x + MID_X, z + MID_Z, y + height * 0.5), far = Math.hypot(at.x - clientX, at.y - clientY);
      if (far < least) { least = far; best = unit.id; }
    }
    return best;
  }

  render(game: Game, frame: Frame): void {
    const { state } = game, { dt, pace, alpha } = frame, passed = dt * pace;
    this.time += passed;
    this.setLight(state.tick / TICKS / 60);
    this.syncGround(state.buildings);
    if (this.structures.update(state.buildings, dt)) this.shadowsFor = 0.2;
    this.army.update(state.units, alpha, passed);
    this.shots.update(state, alpha, (id) => this.heightAt(id, game));
    this.mark(state.buildings, frame);
    this.showPlans(frame);
    this.effects.update(passed, state, alpha);
    this.sparks.update(this.time);
    this.draw(dt);
  }

  private heightAt(id: number, game?: Game): number {
    const spot = this.heights.get(id);
    if (spot !== undefined) return spot;
    const body = game?.world.byId.get(id);
    return body && 'half' in body ? this.structures.heightAt(body) * 0.45 : 0.6;
  }
  private readonly heights = new Map<number, number>();

  /** Bare earth is painted only when something was built or fell. */
  private syncGround(list: Building[]): void {
    const now = list.map((b) => b.id).join();
    if (now === this.buildings) return;
    this.buildings = now;
    this.ground.setBuildings(list);
  }

  /** Bars, shade and rings. */
  private mark(buildings: Building[], { selected, partner }: Frame): void {
    this.bars.begin();
    this.shades.begin();
    this.heights.clear();
    for (const spot of this.army.spots) this.markUnit(spot, spot.unit.id === selected);
    for (const b of buildings) {
      this.markBuilding(b, b.id === selected);
      if (b.kind !== 'castle' && partner(b.owner)) this.shades.add(b.x - MID_X, 0.05, b.y - MID_Z, b.half * 1.25, PARTNER, 0.5);
    }
    this.bars.end();
    this.shades.end();
  }

  private markUnit({ x, y, z, height, radius, unit }: Spot, chosen: boolean): void {
    this.heights.set(unit.id, y + height * 0.6);
    this.shades.add(x, 0.04, z, radius * (y > 1 ? 0.8 : 1), this.tints[unit.team], chosen ? 1 : 0.55);
    const barred = chosen || this.settings?.allBars === true || unit.hp < unit.most * 0.995;
    if (barred) this.bars.add(x, y + height + 0.3, z, Math.max(0.7, radius * 2), unit.hp / unit.most, this.tints[unit.team]);
  }

  private markBuilding(b: Building, chosen: boolean): void {
    const growing = b.building > 0, barred = chosen || growing || b.hp < b.most;
    if (barred) this.bars.add(b.x - MID_X, this.structures.heightAt(b) + 0.5, b.y - MID_Z, b.half * 1.6, b.hp / b.most, growing ? BUILDING_BAR : this.tints[b.team]);
  }

  private showPlans({ ghost, orders, aim, side, selected, dt }: Frame): void {
    this.ground.setGrid(ghost, side, dt);
    this.ghosts.show(ghost, orders, side);
    const ring = aim ?? (ghost && reachOf(ghost));
    this.circle.visible = ring !== null && selected !== -1;
    if (!ring) return;
    this.circle.position.set(ring.x - MID_X, 0.1, ring.y - MID_Z);
    this.circle.scale.setScalar(ring.radius);
    this.circle.material.color = aim ? BUILDING_BAR : GOOD;
  }

  /** The sun goes down when castles begin to weaken. */
  private setLight(minute: number): void {
    const t = Math.max(0, Math.min(1, (minute - TWILIGHT.begins + 1) / 5));
    this.sun.color.copy(SUN).lerp(LOW_SUN, t);
    this.sun.intensity = 3 - t * 0.7;
    this.sky.intensity = 2 - t * 0.6;
    (this.scene.background as THREE.Color).copy(HAZE).lerp(DUSK, t);
    this.scene.fog!.color.copy(this.scene.background as THREE.Color);
  }

  private draw(dt: number): void {
    if (this.settings?.screenShake) this.shake = Math.max(this.shake, this.effects.jolt);
    this.effects.jolt = 0;
    this.shake *= Math.exp(-dt * 6);
    this.field.update(dt);
    // Only what is built casts real shadows, so they are redrawn for a moment after a change and then kept.
    const shadows = this.shadowsFor > 0;
    this.shadowsFor -= dt;
    this.renderer.shadowMap.needsUpdate = shadows;
    this.scenery.show(this.time, this.field.camera, shadows);
    this.field.shaken(this.shake, () => this.renderer.render(this.scene, this.field.camera));
  }
}
