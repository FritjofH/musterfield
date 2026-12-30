import * as THREE from 'three';
import { UNITS } from '../factions';
import type { Unit } from '../sim/state';
import { flies, type GameEvent } from '../sim/world';
import { buildFigure, type Clip, type Figure } from './figure';
import { Flock } from './flock';
import { type Looks, TEAM_COLORS } from './looks';
import { MID_X, MID_Z, turnTo, yawOf } from './place';

const MOST = 500, FALLS = 1.1, LIES = 3.2, RISES = 0.35;

/** What the drawing remembers about a unit from one picture to the next. */
interface Actor { unit: Unit; yaw: number; stride: number; swung: number; quick: number; born: number; hit: number; fell: number; seen: number; /** How far a flyer was pulled down, from 0 to 1. */ low: number; height: number; /** Its place in the flock, and its size, in this picture. */ at: number; size: number }

interface Kind { figure: Figure; flock: Flock }

/** Where a unit is drawn, between two ticks. */
export interface Spot { x: number; y: number; z: number; height: number; radius: number; unit: Unit }

export class Army {
  /** Everyone who stands in this picture, for bars, lights and the mouse. */
  readonly spots: Spot[] = [];
  private readonly actors = new Map<number, Actor>();
  private readonly fallen: Actor[] = [];
  private readonly kinds = new Map<string, Kind>();
  private readonly tints = TEAM_COLORS.map((c) => new THREE.Color(c));
  private time = 0;
  private frame = 0;

  constructor(private readonly scene: THREE.Object3D, private readonly looks: Looks) {}

  /** Makes a figure before it is needed, so that the first of its kind causes no hitch. */
  prepare(kind: string): void { this.kindOf(kind); }

  private kindOf(kind: string): Kind {
    let known = this.kinds.get(kind);
    if (!known) {
      const figure = buildFigure(kind, UNITS[kind], this.looks.units[kind]);
      this.kinds.set(kind, (known = { figure, flock: new Flock(figure.geometry, figure.material, ['iPlace', 'iPose', 'iTint'], MOST, this.scene) }));
    }
    return known;
  }

  heightOf(kind: string): number { const { figure } = this.kindOf(kind); return figure.aloft + figure.height * 0.6; }

  spotOf(id: number): Spot | undefined { return this.spots.find((s) => s.unit.id === id); }

  react(e: GameEvent): void {
    switch (e.type) {
      case 'swing': return this.swing(this.actors.get(e.id));
      case 'hit': return this.flinch(this.actors.get(e.id));
      case 'death': return this.bury(e.unit);
      default:
    }
  }

  private swing(actor: Actor | undefined): void {
    if (!actor) return;
    actor.swung = this.time;
    actor.quick = 1 / Math.max(0.35, UNITS[actor.unit.kind].attack.cooldown);
  }

  private flinch(actor: Actor | undefined): void { if (actor) actor.hit = this.time; }

  private bury(unit: Unit): void {
    const actor = this.actors.get(unit.id);
    this.actors.delete(unit.id);
    if (!actor) return;
    actor.fell = this.time;
    this.fallen.push(actor);
  }

  clear(): void { this.actors.clear(); this.fallen.length = 0; this.spots.length = 0; }

  update(units: Unit[], alpha: number, dt: number): void {
    this.time += dt;
    this.frame++;
    this.spots.length = 0;
    for (const { flock } of this.kinds.values()) flock.begin();
    for (const unit of units) this.stand(this.actorOf(unit), alpha, dt);
    for (let i = this.fallen.length - 1; i >= 0; i--) if (!this.lie(this.fallen[i])) this.fallen.splice(i, 1);
    for (const { flock } of this.kinds.values()) flock.end();
    if (this.frame % 120 === 0) this.forget();
  }

  /** Drops those who have not been seen for a while. */
  private forget(): void {
    for (const [id, a] of this.actors) if (a.seen < this.frame - 60) this.actors.delete(id);
  }

  private actorOf(unit: Unit): Actor {
    let actor = this.actors.get(unit.id);
    if (!actor) this.actors.set(unit.id, (actor = { unit, yaw: yawOf(unit.fx, unit.fy), stride: (unit.id % 7) / 7, swung: -9, quick: 1, born: this.time, hit: -9, fell: 0, seen: 0, low: 0, height: 0, at: 0, size: 1 }));
    actor.unit = unit;
    actor.seen = this.frame;
    return actor;
  }

  private stand(actor: Actor, alpha: number, dt: number): void {
    const { unit } = actor, kind = this.kindOf(unit.kind), { figure, flock } = kind, at = flock.next(), dx = unit.x - unit.ox, dy = unit.y - unit.oy;
    if (at < 0) return;
    const x = unit.ox + dx * alpha - MID_X, z = unit.oy + dy * alpha - MID_Z, grown = Math.min(1, (this.time - actor.born) / RISES), { radius } = UNITS[unit.kind];
    actor.yaw = turnTo(actor.yaw, yawOf(unit.fx, unit.fy), 1 - Math.exp(-dt * 12));
    if (unit.moving) actor.stride += Math.sqrt(dx * dx + dy * dy) * 20 * dt * figure.stride;
    actor.low += ((flies(unit) ? 0 : 1) - actor.low) * (1 - Math.exp(-dt * 6));
    const y = figure.aloft === 0 ? this.hop(figure, unit, actor) : 0.15 + (figure.aloft - 0.15 + Math.sin(this.time * 2.2 + unit.id) * 0.12) * (1 - actor.low);
    flock.set(0, at, x, y, z, actor.yaw);
    actor.at = at;
    actor.size = 0.6 + 0.4 * grown;
    this.pose(kind, actor);
    this.tint(flock, at, unit, Math.max(0, 0.22 - (this.time - actor.hit) * 2));
    this.spots.push({ x, y, z, height: figure.height, radius, unit });
  }

  /** Stiff figures bounce a little, so that one sees them walk. */
  private hop({ clips }: Figure, { moving }: Unit, { stride }: Actor): number { return clips.walk || !moving ? 0 : Math.abs(Math.sin(stride * Math.PI * 2)) * 0.09; }

  private tint(flock: Flock, at: number, { team, hidden, statuses }: Unit, flash: number): void {
    const c = this.tints[team], cold = statuses.some((s) => s.kind === 'slow' || s.kind === 'stun') ? 0.55 : 1;
    flock.set(2, at, hidden ? c.r * 0.3 : c.r * cold, hidden ? c.g * 0.3 : c.g * cold, c.b, flash);
  }

  private pose({ figure, flock }: Kind, actor: Actor): void {
    const { idle, walk, attack } = figure.clips, { unit } = actor, rest = idle ?? walk, blow = this.blow(figure, actor);
    if (attack && blow >= 0) this.write(flock, actor, attack, blow);
    else if (walk && unit.moving) this.write(flock, actor, walk, actor.stride);
    else if (rest) this.write(flock, actor, rest, (this.time + unit.id * 0.37) / (idle?.seconds ?? 1));
    else flock.set(1, actor.at, 0, 0, 0, actor.size);
  }

  /** How much of its blow is over, or -1 when it strikes none. Whoever walks on after the blow has landed does not finish it. */
  private blow({ lands }: Figure, { unit, swung, quick }: Actor): number {
    // The blow of the clip falls when the blow of the rules does, 0.4 seconds or a third of the cooldown after it began.
    const since = this.time - swung, wind = Math.min(0.4, 0.35 / quick), length = wind / lands;
    return since < length && !(unit.moving && since > wind) ? since / length : -1;
  }

  /** `share` of a clip from 0 to 1; clips that loop go on. */
  private write(flock: Flock, { at, size }: Actor, { from, count, loops }: Clip, share: number): void {
    const f = loops ? (share - Math.floor(share)) * count : Math.min(0.9999, Math.max(0, share)) * (count - 1), a = Math.floor(f), b = loops ? (a + 1) % count : Math.min(count - 1, a + 1);
    flock.set(1, at, from + a, from + b, f - a, size);
  }

  /** The fallen lie for a while and then sink. Returns whether there is anything left to see. */
  private lie(actor: Actor): boolean {
    const { unit } = actor, { figure, flock } = this.kindOf(unit.kind), since = this.time - actor.fell, { death } = figure.clips;
    if (since > FALLS + LIES) return false;
    const at = flock.next();
    if (at < 0) return true;
    actor.at = at;
    actor.size = 1;
    const drop = figure.aloft * Math.max(0, 1 - (since / 0.6) ** 2), sink = Math.max(0, since - LIES) * 0.5;
    flock.set(0, at, unit.x - MID_X, drop - sink, unit.y - MID_Z, actor.yaw);
    if (death) this.write(flock, actor, death, since / Math.min(FALLS, death.seconds));
    else flock.set(1, at, 0, 0, 0, Math.max(0.01, 1 - since / 0.7));
    const c = this.tints[unit.team], grey = 0.45;
    flock.set(2, at, c.r * grey, c.g * grey, c.b * grey, 0);
    return true;
  }
}
