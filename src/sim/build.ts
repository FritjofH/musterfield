import { SELL_SHARE, ticks } from '../data/balance';
import { BUILDINGS, FACTIONS } from '../factions';
import { FAR, Flow, Ground } from './flow';
import { whyNotYet } from './limits';
import type { Building, Player, Spot } from './state';
import type { BuildingDef } from './types';
import type { World } from './world';

/** A square of ground: its middle, and half its width. */
interface Plot extends Spot { half: number }

/** Why a building cannot stand here, or null. (x, y) is its middle. */
export function whyNotHere(w: World, player: number, x: number, y: number): string | null {
  const { plot } = w.board, half = plot / 2, site = { x, y, half };
  if ((x - half) % plot !== 0 || (y - half) % plot !== 0) return 'Buildings stand on the grid.';
  if (!isOwnSide(w, w.state.players[player].team, site)) return 'You can only build on your own side.';
  if (isTaken(w, site)) return 'Something stands there already.';
  return closesWay(w, site) ? 'That would close off a way.' : null;
}

function isOwnSide({ board }: World, team: number, { x, y, half }: Plot): boolean {
  const { from, to } = board.sides[team];
  return x - half >= from && x + half <= to && y - half >= 0 && y + half <= board.height;
}

function isTaken({ ground }: World, { x, y, half }: Plot): boolean {
  for (let r = y - half; r < y + half; r++) for (let c = x - half; c < x + half; c++) if (ground.at(c, r) !== 0) return true;
  return false;
}

/** No free cell may be cut off that was not before, so nobody can be walled in or out. */
function closesWay(w: World, site: Plot): boolean {
  if (edges(w, site) < 2) return false;
  const next = new Ground(w.board), castle = w.castle(0), before = w.flows[0].far;
  next.cells.set(w.ground.cells);
  next.set(site.x, site.y, site.half, -1);
  const { far } = new Flow(next, castle);
  return next.cells.some((id, i) => id === 0 && far[i] >= FAR && before[i] < FAR);
}

/** How often the ring around a plot turns from free to taken. Below two, nothing can be cut off. */
function edges(w: World, { x, y, half }: Plot): number {
  const ring: boolean[] = [], from = -half - 1, to = half;
  for (let i = from; i < to; i++) ring.push(w.ground.at(x + i, y + from) === 0);
  for (let i = from; i < to; i++) ring.push(w.ground.at(x + to, y + i) === 0);
  for (let i = to; i > from; i--) ring.push(w.ground.at(x + i, y + to) === 0);
  for (let i = to; i > from; i--) ring.push(w.ground.at(x + from, y + i) === 0);
  return ring.reduce((n, free, i) => n + Number(free && !ring[(i + 1) % ring.length]), 0);
}

/** Seconds from one time to the next that a building sends out a soldier or does what it does. */
export const pulseOf = ({ spawnTime, strike, deed }: BuildingDef) => spawnTime ?? strike?.every ?? deed?.every ?? 0;

export function mayBuild(player: Player, kind: string): boolean {
  if (kind === 'treasury') return true;
  const def = Object.hasOwn(FACTIONS[player.faction].buildings, kind) ? BUILDINGS[kind] : null;
  return def !== null && !def.upgradeOnly;
}

/** Buildings that send out units give their price back in timber. */
function pay(player: Player, kind: string): void {
  const { gold, timber, unit, role } = BUILDINGS[kind];
  player.gold -= gold;
  player.timber -= timber;
  player.spent += gold;
  if (unit) player.timber += Math.round(gold * (role === 'siege' ? 0.75 : 1));
}

/** Why a player cannot build this here and now, or null. */
export const whyNotBuild = (w: World, owner: number, { kind, x, y }: Spot & { kind: string }): string | null =>
  (mayBuild(w.state.players[owner], kind) ? null : 'You cannot build that.') ?? whyNotYet(w.state, owner, kind) ?? whyNotHere(w, owner, x, y);

export function build(w: World, owner: number, { kind, x, y }: Spot & { kind: string }): string | null {
  const player = w.state.players[owner], no = whyNotBuild(w, owner, { kind, x, y });
  if (no) return no;
  pay(player, kind);
  w.addBuilding(newBuilding({ id: w.id(), owner, team: player.team, kind, x, y, half: w.board.plot / 2 }));
  return null;
}

export function newBuilding({ id, owner, team, kind, x, y, half }: Pick<Building, 'id' | 'owner' | 'team' | 'kind' | 'x' | 'y' | 'half'>): Building {
  const def = BUILDINGS[kind];
  return {
    id, kind, owner, team, x, y, half, hp: def.hp, most: def.hp, statuses: [], target: 0, cool: 0, swing: -1,
    building: ticks(def.buildTime), timer: ticks(pulseOf(def)), gold: def.gold, timber: def.timber, income: def.gold * def.yields, worn: 0,
  };
}

function own(w: World, owner: number, id: number): Building | null {
  const b = w.state.buildings.find((o) => o.id === id && o.owner === owner && o.hp > 0);
  return b && b.kind !== 'castle' ? b : null;
}

export function upgrade(w: World, owner: number, id: number, kind: string): string | null {
  const b = own(w, owner, id), player = w.state.players[owner];
  if (!b || !BUILDINGS[b.kind].upgrades?.includes(kind)) return 'That cannot be upgraded.';
  if (b.building > 0) return 'It is still being built.';
  const no = whyNotYet(w.state, owner, kind, b);
  if (no) return no;
  pay(player, kind);
  const def = BUILDINGS[kind], lost = b.most - b.hp;
  Object.assign(b, { kind, most: def.hp, hp: Math.max(1, def.hp - lost), building: ticks(def.buildTime), timer: Math.min(b.timer + ticks(4), ticks(pulseOf(def) || 1)) });
  b.gold += def.gold;
  b.timber += def.timber;
  b.income += def.gold * def.yields;
  return null;
}

export function sell(w: World, owner: number, id: number): string | null {
  const b = own(w, owner, id);
  if (!b) return 'That cannot be sold.';
  w.state.players[owner].gold += Math.floor(b.gold * SELL_SHARE);
  w.events.push({ type: 'ruined', building: b });
  w.removeBuilding(b);
  return null;
}
