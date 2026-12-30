import * as THREE from 'three';
import { UNITS } from '../factions';
import { Pacer } from '../pacer';
import { Game } from '../sim/game';
import { spawnUnit } from '../sim/spawn';
import type { Unit } from '../sim/state';
import { Army } from './army';
import { type Looks, TEAM_COLORS } from './looks';
import { MID_X, MID_Z } from './place';
import { Structures, teamMaterial } from './structures';

/** What a soldier on show does, one after the other, and for how many seconds. */
const ACTS: ['rest' | 'walk' | 'strike', number][] = [['rest', 1.6], ['walk', 3], ['strike', 3]];
const ROUND = ACTS.reduce((sum, [, s]) => sum + s, 0), RATE = 60;

/** A small stage of its own, where one building and its soldier can be looked at from all sides. */
export class Stage {
  readonly canvas = document.createElement('canvas');
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  private readonly army: Army;
  private readonly structures = new Structures(new THREE.Scene());
  private readonly material = teamMaterial();
  private readonly pacer = new Pacer();
  private readonly world = Game.start({ seed: 1, seats: [{ team: 0, faction: 'kingdom' }, { team: 1, faction: 'kingdom' }] }).world;
  private building: THREE.InstancedMesh | null = null;
  private unit: Unit | null = null;
  private size = { high: 1, wide: 1 };
  private turn = 0.5;
  private held = false;
  private time = 0;
  private struck = 0;
  private last = performance.now();
  private open = true;

  constructor(looks: Looks) {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.army = new Army(this.scene, looks);
    const sun = new THREE.DirectionalLight('#fff0d0', 3.2), floor = new THREE.Mesh(new THREE.CircleGeometry(3, 64).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#4f5f38' }));
    sun.position.set(-3, 6, 5);
    floor.position.y = -0.01;
    this.scene.add(sun, new THREE.HemisphereLight('#d8e8ff', '#7f7f5c', 2.1), floor);
    this.canvas.addEventListener('pointerdown', (e) => { this.held = true; this.canvas.setPointerCapture(e.pointerId); });
    this.canvas.addEventListener('pointermove', (e) => { if (this.held) this.turn -= e.movementX * 0.01; });
    for (const type of ['pointerup', 'pointercancel'] as const) this.canvas.addEventListener(type, () => { this.held = false; });
    requestAnimationFrame((now) => this.frame(now));
  }

  /** `look` is the building as its faction builds it. */
  show(look: string, unit: string | null): void {
    if (this.building) { this.scene.remove(this.building); this.building.dispose(); }
    const mesh = new THREE.InstancedMesh(this.structures.shape(look), this.material, 1), high = this.structures.heightOf(look);
    mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(unit ? -1.1 : 0, 0, unit ? -0.6 : 0));
    mesh.setColorAt(0, new THREE.Color(TEAM_COLORS[0]));
    this.scene.add((this.building = mesh));
    this.army.clear();
    this.unit = unit ? spawnUnit(this.world, unit, 0, MID_X + 1.25, MID_Z + 0.7) : null;
    this.size = { high: Math.max(high, unit && UNITS[unit].flying ? 3.2 : 0), wide: unit ? 4.6 : 3 };
    this.time = this.struck = 0;
    this.turn = 0.5;
  }

  close(): void {
    this.open = false;
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private frame(now: number): void {
    if (!this.open) return;
    requestAnimationFrame((next) => this.frame(next));
    if (document.hidden || !this.pacer.due(now, RATE)) return;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    if (!this.held) this.turn += dt * 0.25;
    if (this.unit) this.act(this.unit);
    this.army.update(this.unit ? [this.unit] : [], 1, dt);
    this.look();
    this.renderer.render(this.scene, this.camera);
  }

  private act(unit: Unit): void {
    const { speed, attack } = UNITS[unit.kind];
    let at = this.time % ROUND, act = ACTS[0][0];
    for (const [name, seconds] of ACTS) { act = name; if (at < seconds) break; at -= seconds; }
    unit.moving = act === 'walk';
    // It walks on the spot: only where it came from moves.
    unit.ox = unit.moving ? unit.x - speed / 20 : unit.x;
    if (act !== 'strike' || this.time - this.struck < Math.max(1, attack.cooldown)) return;
    this.struck = this.time;
    this.army.react({ type: 'swing', id: unit.id } as Parameters<Army['react']>[0]);
  }

  private look(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas, { high, wide } = this.size;
    if (w === 0 || h === 0) return;
    const ratio = Math.min(devicePixelRatio, 2);
    if (this.canvas.width !== Math.round(w * ratio) || this.canvas.height !== Math.round(h * ratio)) { this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false); }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const far = Math.max(high * 1.25, wide / this.camera.aspect) * 1.75;
    this.camera.position.set(Math.sin(this.turn) * far, high * 0.5 + far * 0.36, Math.cos(this.turn) * far);
    this.camera.lookAt(0, high * 0.42, 0);
  }
}
