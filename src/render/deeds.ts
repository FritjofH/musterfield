import * as THREE from 'three';
import { BUILDINGS } from '../factions';
import type { Building, Spot, Unit, Zone } from '../sim/state';
import type { AttackType, Deed, Effect, StatusKind } from '../sim/types';
import type { GameEvent } from '../sim/world';
import { TEAM_COLORS } from './looks';
import { MID_X, MID_Z } from './place';
import { GLOW } from './shots';
import type { Sparks } from './sparks';

/** Draws a ring on the ground: one that grows and fades, or one that is there for this picture only. */
export interface Rings { wave(at: Spot, size: number, life: number, color: THREE.Color): void; ring(at: Spot, size: number, color: THREE.Color, strength: number): void }

const HEAL = new THREE.Color('#8dff8a'), HOLY = new THREE.Color('#fff3b0');
const ARC_STEPS = 26, ARC_HIGH = 7, HAND = 1.6;
/** How it looks to be helped or hurt: helping rises gently, harm flies apart. */
const TOUCH = { helps: { speed: 0.9, up: 2.2, fall: -0.3 }, harms: { speed: 2.6, up: 1.4, fall: 4 } };
const RAIN = { helps: { from: 0.2, size: 0.13, up: 1.6 }, harms: { from: 3.5, size: 0.22, up: -4 } };

const chills = ({ inflict = [] }: Effect) => inflict.some((i) => i.kind === 'stun' || i.kind === 'slow');

const SPOILS = new THREE.Color('#8fd14a'), CHARM = new THREE.Color('#e070ff');
/** What an effect looks like, by the first of these that it does. */
function colorOf(deed: (Effect & Pick<Deed, 'raise'>) | undefined, helps: boolean): THREE.Color {
  if (helps) return HEAL;
  if (deed?.kills || deed?.raise) return GLOW.soul;
  if (deed?.turns || deed?.inflict?.some((i) => i.kind === 'hex')) return CHARM;
  if (deed?.inflict?.some((i) => i.kind === 'poison')) return SPOILS;
  return deed && chills(deed) ? GLOW.frost : GLOW.fire;
}

/** What stays on somebody and can be seen on them. */
const WORN: Partial<Record<StatusKind, THREE.Color>> = { hex: CHARM, blind: new THREE.Color('#5a5468'), grounded: new THREE.Color('#d8c8a0'), ward: new THREE.Color('#8fd8ff'), thorns: SPOILS };
const LINES: Partial<Record<AttackType, THREE.Color>> = { siege: GLOW.fire, pierce: HOLY, normal: HOLY };

/** What buildings do from afar. It must always be seen where it comes from: nothing may happen out of nowhere. */
export class DeedLights {
  constructor(private readonly sparks: Sparks, private readonly rings: Rings) {}

  /** A light goes up where it comes from, and comes down where it goes, joined by a line. */
  deed({ kind, team, from, to, radius, helps }: Extract<GameEvent, { type: 'deed' }>): void {
    const c = colorOf(BUILDINGS[kind].deed, helps), own = new THREE.Color(TEAM_COLORS[team]);
    this.rings.wave(from, 1.6, 0.6, own);
    this.sparks.add(from.x - MID_X, HAND, from.y - MID_Z, { count: 18, color: c, speed: 1.2, size: 0.2, life: 0.9, up: 3.5, fall: 0, spread: 0.4 });
    if (from.x === to.x && from.y === to.y) { this.rings.wave(from, 9, 1.2, c); return; }
    this.arc(from, to, [own, c, c]);
    this.rings.wave(to, Math.max(0.9, radius * 1.15), 0.7, c);
    this.sparks.add(to.x - MID_X, 0.4, to.y - MID_Z, { count: 20 + radius * 10, color: c, size: 0.17, life: 0.9, spread: 0.2 + radius * 0.5, ...TOUCH[helps ? 'helps' : 'harms'] });
  }

  private arc(from: Spot, to: Spot, colors: THREE.Color[]): void {
    for (let i = 1; i < ARC_STEPS; i++) {
      const t = i / ARC_STEPS;
      this.sparks.add(from.x + (to.x - from.x) * t - MID_X, HAND + Math.sin(Math.PI * t) * ARC_HIGH, from.y + (to.y - from.y) * t - MID_Z, { count: 1, color: colors[i % colors.length], speed: 0.15, size: 0.24, life: 0.45 + t * 0.35, fall: 0 });
    }
  }

  /** The edge of a patch of ground, and what falls or rises in it. */
  patch(zone: Zone, dt: number): void {
    const { effect, team, x, y, radius, helps } = zone;
    if (zone.roll) { this.crest(zone, zone.roll); return; }
    this.rings.ring(zone, radius, new THREE.Color(TEAM_COLORS[team]), 0.75);
    if (Math.random() > dt * 40) return;
    const { from, size, up } = RAIN[helps ? 'helps' : 'harms'], angle = Math.random() * Math.PI * 2, far = Math.sqrt(Math.random()) * radius;
    this.sparks.add(x - MID_X + Math.cos(angle) * far, from, y - MID_Z + Math.sin(angle) * far, { count: 2, color: helps ? HOLY : colorOf(effect, helps), speed: 0.3, size, life: 0.8, up, fall: 0, spread: 0.2 });
  }

  /** The front of a wave, as wide as it strikes. */
  private crest({ effect, x, y, radius, helps }: Zone, { dx, dy }: NonNullable<Zone['roll']>): void {
    const far = Math.sqrt(dx * dx + dy * dy) || 1, c = colorOf(effect, helps);
    for (let i = 0; i < 9; i++) {
      const side = (Math.random() * 2 - 1) * radius, back = 0.5 * (side / radius) ** 2;
      this.sparks.add(x - MID_X - (dy / far) * side - (dx / far) * back, 0.2 + Math.random() * 0.9, y - MID_Z + (dx / far) * side - (dy / far) * back, { count: 1, color: i % 3 === 0 ? HOLY : c, speed: 0.7, size: 0.34, life: 0.5, up: 1.4, fall: 5 });
    }
  }

  /** Something that a soldier brings about: a burst, a call, a ward that breaks. */
  moment({ x, y, radius, helps }: Extract<GameEvent, { type: 'moment' }>): void {
    const c = helps ? HOLY : GLOW.fire, wide = Math.max(0.7, radius);
    this.rings.wave({ x, y }, wide, 0.45, c);
    this.sparks.add(x - MID_X, 0.5, y - MID_Z, { count: 10 + wide * 6, color: c, speed: 1 + wide, size: 0.15, life: 0.6, up: 1.2, fall: helps ? 0 : 4, spread: 0.3 });
  }

  /** It has changed sides. */
  turned({ x, y }: Spot): void {
    this.rings.wave({ x, y }, 1.5, 0.8, CHARM);
    this.sparks.add(x - MID_X, 0.8, y - MID_Z, { count: 30, color: CHARM, speed: 1.4, size: 0.18, life: 1.1, up: 1.6, fall: -0.2, spread: 0.5 });
  }

  /** What goes through a whole row. */
  line({ from, to, attack }: Extract<GameEvent, { type: 'line' }>): void {
    const c = LINES[attack] ?? GLOW.bolt, steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) * 2.5);
    for (let i = 1; i <= steps; i++) { const t = i / steps; this.sparks.add(from.x + (to.x - from.x) * t - MID_X, 0.6, from.y + (to.y - from.y) * t - MID_Z, { count: 1, color: c, speed: 0.4, size: 0.17, life: 0.25 + t * 0.2, fall: 0 }); }
  }

  /** What one can see on somebody who is bewitched, blind or warded. */
  marks({ x, y, statuses, id }: Unit, high: number, time: number): void {
    for (const { kind } of statuses) {
      const c = WORN[kind];
      if (!c) continue;
      const angle = time * 4 + id, far = kind === 'ward' ? 0.6 : 0.34, up = kind === 'grounded' ? 0.25 : high;
      this.sparks.add(x - MID_X + Math.cos(angle) * far, up, y - MID_Z + Math.sin(angle) * far, { count: 1, color: c, speed: 0.05, size: 0.26, life: 0.55, fall: 0 });
    }
  }

  /** Two answered the call instead of one. */
  echo({ x, y }: Spot): void { this.sparks.add(x - MID_X, 1.2, y - MID_Z, { count: 26, color: HOLY, speed: 1.6, size: 0.16, life: 1.1, up: 2, fall: 0, spread: 0.7 }); }

  /** Ice on what is stopped. */
  ice({ x, y, half }: Building, dt: number): void {
    if (Math.random() < dt * 14) this.sparks.add(x - MID_X, half, y - MID_Z, { count: 3, color: GLOW.frost, speed: 0.4, size: 0.24, life: 0.9, up: 0.3, fall: 0.4, spread: half * 0.8 });
  }
}
