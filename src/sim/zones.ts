import { ticks } from '../data/balance';
import type { Source } from './damage';
import type { Spot, Unit, Zone } from './state';
import type { Effect } from './types';
import { flies, gap, type World } from './world';
import { work } from './work';

/** Cells per second of a wave. */
const ROLLS = 11;

export type Side = Zone['only'];
export const isAmong = (unit: Unit, only: Side) => !only || flies(unit) === (only === 'air');

/** The soldiers of one side that stand there. */
export function within(w: World, isMeant: (u: Unit) => boolean, { x, y }: Spot, radius: number): Unit[] {
  const list: Unit[] = [], isIn = (u: Unit) => u.hp > 0 && gap(x, y, 0, u) <= radius;
  w.hash.near(x, y, radius + 1, (u) => { if (isMeant(u) && isIn(u)) list.push(u); });
  return list;
}

interface Patch { radius: number; lasts: number; helps?: boolean; only?: Side }
const plain = ({ damage, heal, inflict, purge, burns }: Effect): Effect => ({ damage, heal, inflict, purge, burns });

/** Leaves a patch of ground that works on all who stand in it. */
export function lay(w: World, { id: by, kind, owner, team }: Source, { x, y }: Spot, effect: Effect, { radius, lasts, helps = false, only }: Patch): Zone {
  const zone: Zone = { by, kind, owner, team, x, y, radius, helps, only, effect: plain(effect), began: w.state.tick, until: w.state.tick + ticks(lasts) };
  w.state.zones.push(zone);
  return zone;
}

/** Sends a wave from one place through another, to the edge of the board. */
export function roll(w: World, by: Source, from: Spot, through: Spot, effect: Effect, { wide, only }: { wide: number; only?: Side }): void {
  const dx = through.x - from.x, dy = through.y - from.y, far = Math.sqrt(dx * dx + dy * dy) || 1, { width, height } = w.board;
  const zone = lay(w, by, from, effect, { radius: wide / 2, lasts: (width + height) / ROLLS, only });
  zone.roll = { dx: (dx / far) * (ROLLS / ticks(1)), dy: (dy / far) * (ROLLS / ticks(1)), hit: [] };
}

/** Patches do their part once a second, and waves move on. */
export function runZones(w: World): void {
  const { state } = w;
  if (state.zones.length === 0) return;
  state.zones = state.zones.filter((z) => z.until > state.tick && isOnBoard(w, z));
  for (const zone of [...state.zones]) {
    if (zone.roll) move(w, zone, zone.roll);
    else if ((state.tick - zone.began) % ticks(1) === 0) strike(w, zone, reached(w, zone));
  }
}

const isOnBoard = ({ board }: World, { x, y, radius }: Zone) => x > -radius && y > -radius && x < board.width + radius && y < board.height + radius;
const reached = (w: World, zone: Zone) => within(w, (u) => (u.team === zone.team) === zone.helps && isAmong(u, zone.only), zone, zone.radius);

function move(w: World, zone: Zone, { dx, dy, hit }: NonNullable<Zone['roll']>): void {
  zone.x += dx;
  zone.y += dy;
  const fresh = reached(w, zone).filter((u) => !hit.includes(u.id));
  hit.push(...fresh.map((u) => u.id));
  strike(w, zone, fresh);
}

function strike(w: World, zone: Zone, units: Unit[]): void {
  const by = { id: zone.by, kind: zone.kind, owner: zone.owner, team: zone.team };
  for (const unit of units) if (zone.helps || !warded(w, by, unit)) work(w, { by, to: unit }, zone.effect);
}

/** A ward swallows the next harm that a building would do from afar, and is gone. */
export function warded(w: World, by: Source, unit: Unit): boolean {
  const at = unit.statuses.findIndex((s) => s.kind === 'ward'), from = w.byId.get(by.id);
  if (at < 0 || !from || !('half' in from)) return false;
  unit.statuses.splice(at, 1);
  w.events.push({ type: 'moment', x: unit.x, y: unit.y, radius: 0.6, helps: true });
  return true;
}
