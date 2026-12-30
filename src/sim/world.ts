import type { Board } from '../data/board';
import { BUILDINGS, UNITS } from '../factions';
import { Flow, Ground } from './flow';
import { Hash } from './hash';
import { type Building, type Corpse, type GameState, isBuilding, type Unit } from './state';
import type { Aid } from './aid';
import type { AttackType, BuildingDef, Moment, UnitDef } from './types';

export type Target = Unit | Building;

/** What happened in a tick, for drawing and sound. No rule reads it. */
export type GameEvent =
  | { type: 'hit'; id: number; x: number; y: number; damage: number; attack: AttackType; share: number; building: boolean }
  | { type: 'shot'; id: number; kind: string }
  | { type: 'swing'; id: number }
  | { type: 'death'; unit: Unit }
  | { type: 'spawn'; id: number; from: number }
  | { type: 'built'; id: number }
  | { type: 'ruined'; building: Building }
  | { type: 'spell'; id: number; name: string; x: number; y: number; radius: number }
  | { type: 'chain'; from: { x: number; y: number }; to: { x: number; y: number } }
  | { type: 'blast'; x: number; y: number; radius: number; kind: string }
  | { type: 'deed'; kind: string; team: number; from: { x: number; y: number }; to: { x: number; y: number }; radius: number; helps: boolean }
  | { type: 'moment'; x: number; y: number; radius: number; helps: boolean }
  | { type: 'turned'; id: number; x: number; y: number }
  | { type: 'missed'; id: number }
  | { type: 'line'; from: { x: number; y: number }; to: { x: number; y: number }; width: number; attack: AttackType }
  | { type: 'echo'; x: number; y: number }
  | { type: 'rescue'; x: number; y: number; team: number }
  | { type: 'income'; player: number; gold: number }
  | { type: 'refused'; player: number; why: string }
  | { type: 'won'; team: number };

/** The state together with all that can be worked out from it. */
export class World {
  readonly byId = new Map<number, Target>();
  readonly hash: Hash;
  readonly ground: Ground;
  /** The way to the castle of each team. */
  flows: Flow[] = [];
  /** How many melee fighters are at each target. */
  readonly crowd = new Map<number, number>();
  /** What buildings give to all soldiers of each player, and to each other by id. Worked out anew every tick. */
  gifts: Moment[][] = [];
  readonly aid = new Map<number, Aid>();
  events: GameEvent[] = [];

  constructor(readonly state: GameState, readonly board: Board) {
    this.hash = new Hash(board.width, board.height);
    this.ground = new Ground(board);
    for (const body of [...state.buildings, ...state.units]) this.byId.set(body.id, body);
    for (const b of state.buildings) this.ground.set(b.x, b.y, b.half, b.id);
    this.findWays();
  }

  id(): number { return this.state.nextId++; }

  findWays(): void {
    this.flows = this.state.teams.map(({ castle }) => new Flow(this.ground, this.byId.get(castle) ?? { id: castle, x: 0, y: 0 }));
  }

  addBuilding(building: Building): void {
    this.state.buildings.push(building);
    this.byId.set(building.id, building);
    this.ground.set(building.x, building.y, building.half, building.id);
    this.findWays();
  }

  removeBuilding(building: Building): void {
    this.byId.delete(building.id);
    this.ground.set(building.x, building.y, building.half, 0);
    this.state.buildings.splice(this.state.buildings.indexOf(building), 1);
    this.findWays();
  }

  addUnit(unit: Unit): void {
    this.state.units.push(unit);
    this.byId.set(unit.id, unit);
  }

  addCorpse(corpse: Corpse): void { this.state.corpses.push(corpse); }

  /** Whoever has this id, unless it is dead or gone. */
  living(id: number): Target | undefined {
    const body = this.byId.get(id);
    return body && body.hp > 0 ? body : undefined;
  }

  castle(team: number): Building { return this.byId.get(this.state.teams[team].castle) as Building; }
}

/** Partners share one castle, so it strikes once as hard for each of them. */
export const guardOf = ({ players }: GameState, { kind, team }: Building) => (kind === 'castle' ? players.filter((p) => p.team === team).length : 1);

export const defOf = (body: Target): UnitDef | BuildingDef => (isBuilding(body) ? BUILDINGS[body.kind] : UNITS[body.kind]);
export const unitDef = (unit: Unit): UnitDef => UNITS[unit.kind];
export const buildingDef = (building: Building): BuildingDef => BUILDINGS[building.kind];
/** Alive, and not of this team. */
export const isFoe = (body: Target, team: number) => body.team !== team && body.hp > 0;
/** Whether it is up in the air right now. */
export const flies = (body: Target) => !isBuilding(body) && unitDef(body).flying === true && !body.statuses.some((s) => s.kind === 'grounded');

/** From the edge of something at (x, y) with this radius to the edge of a body. Below zero when they overlap. */
export function gap(x: number, y: number, radius: number, to: Target): number {
  if (!isBuilding(to)) {
    const dx = to.x - x, dy = to.y - y;
    return Math.sqrt(dx * dx + dy * dy) - radius - unitDef(to).radius;
  }
  const dx = Math.max(0, Math.abs(to.x - x) - to.half), dy = Math.max(0, Math.abs(to.y - y) - to.half);
  return Math.sqrt(dx * dx + dy * dy) - radius;
}

export const sizeOf = (body: Target) => (isBuilding(body) ? body.half : unitDef(body).radius);
