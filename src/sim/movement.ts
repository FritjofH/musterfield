import { TICKS } from '../data/balance';
import { UNITS } from '../factions';
import type { Unit } from './state';
import { gap, type Target, unitDef, type World } from './world';

const WIDEST = Math.max(...Object.values(UNITS).map((u) => u.radius)), NEAR = 1.7, PUSH = 0.5, HEAVY = 0.12, AROUND = 1.3;
const dir = { x: 0, y: 0 };

function point(dx: number, dy: number): void {
  const length = Math.sqrt(dx * dx + dy * dy) || 1;
  dir.x = dx / length;
  dir.y = dy / length;
}

/** Whoever walks without a target follows the way to the enemy castle. */
const marches = (unit: Unit, target: Target | null) => !target && !unitDef(unit).flying;

/** Where a unit wants to go: to its target, or on toward the enemy castle. */
function heading(w: World, unit: Unit, target: Target | null): void {
  if (marches(unit, target)) {
    w.flows[1 - unit.team].toward(unit.x, unit.y, dir);
    return;
  }
  const to = target ?? w.castle(1 - unit.team);
  point(to.x - unit.x, to.y - unit.y);
}

/** Whether another unit stays where it is, and is not the one to walk up to. */
const stands = (unit: Unit, other: Unit) => other !== unit && !other.moving && other.id !== unit.target;

function blocks(unit: Unit, other: Unit): boolean {
  if (!stands(unit, other)) return false;
  const ahead = (other.x - unit.x) * dir.x + (other.y - unit.y) * dir.y;
  return ahead > 0 && ahead <= NEAR;
}

/** How far somebody who stands ahead turns a unit that walks along `dir`: below zero to one side, above to the other. */
function aside(unit: Unit, other: Unit): number {
  const dx = other.x - unit.x, dy = other.y - unit.y, ahead = dx * dir.x + dy * dir.y;
  const across = dir.x * dy - dir.y * dx, room = unitDef(unit).radius + unitDef(other).radius;
  if (Math.abs(across) >= room) return 0;
  const turn = 1 - ahead / NEAR;
  return across > 0 || (across === 0 && unit.id % 2 === 0) ? -turn : turn;
}

function sideWithRoom(w: World, unit: Unit): number {
  const { flying } = unitDef(unit);
  let side = 0;
  w.hash.near(unit.x, unit.y, NEAR, (other) => { if (blocks(unit, other) && unitDef(other).flying === flying) side += aside(unit, other); });
  return side;
}

/** Turns aside from those who stand in the way, always to the side where there is more room. */
function goAround(w: World, unit: Unit): void {
  const side = sideWithRoom(w, unit), ax = dir.x, ay = dir.y;
  if (side === 0) return;
  const turn = Math.max(-AROUND, Math.min(AROUND, side * 2));
  point(ax - ay * turn, ay + ax * turn);
}

/** The ways are worked out from the middle of each cell, so whoever is caught on a corner goes there first. */
function clearCorner(w: World, { x, y, team }: Unit, step: number): void {
  if (!w.flows[1 - team].reaches(x, y)) return;
  if (w.ground.at(x, y) !== 0 || w.ground.free(x + dir.x * step, y + dir.y * step)) return;
  const dx = Math.floor(x) + 0.5 - x, dy = Math.floor(y) + 0.5 - y;
  if (Math.sqrt(dx * dx + dy * dy) >= 0.05) point(dx, dy);
}

/** Sets out for one tick. Where it ends up is settled in `settle`, when everybody has moved. */
export function walk(w: World, unit: Unit, target: Target | null, speed: number): void {
  heading(w, unit, target);
  if (dir.x === 0 && dir.y === 0) return;
  goAround(w, unit);
  const step = (unitDef(unit).speed * speed) / TICKS;
  if (marches(unit, target)) clearCorner(w, unit, step);
  unit.fx = dir.x;
  unit.fy = dir.y;
  unit.moving = true;
  shift(w, unit, dir.x * step, dir.y * step);
}

/** Moves, and slides along whatever is in the way. */
function shift(w: World, unit: Unit, dx: number, dy: number): void {
  const x = Math.max(0.4, Math.min(w.board.width - 0.4, unit.x + dx)), y = Math.max(0.4, Math.min(w.board.height - 0.4, unit.y + dy));
  const fits = unitDef(unit).flying || w.ground.free(x, y) || escapes(w, unit, x, y);
  if (fits) { unit.x = x; unit.y = y; }
  else if (w.ground.free(x, unit.y)) unit.x = x;
  else if (w.ground.free(unit.x, y)) unit.y = y;
}

/** Whoever stands in a building already may step out of it, but not deeper into it. Whoever is walled in may climb over. */
function escapes(w: World, { x, y, team }: Unit, tx: number, ty: number): boolean {
  if (!w.flows[1 - team].reaches(x, y)) return true;
  return !w.ground.free(x, y) && (w.ground.at(tx, ty) === 0 || w.ground.at(x, y) !== 0);
}

const pushes: number[] = [];

/** Pushes those apart who stand in each other. Those who fight give way least. */
export function settle(w: World): void {
  const { units } = w.state;
  w.hash.fill(units);
  pushes.length = 0;
  for (const unit of units) pushOn(w, unit);
  units.forEach((unit, i) => { if (pushes[i * 2] !== 0 || pushes[i * 2 + 1] !== 0) shift(w, unit, pushes[i * 2], pushes[i * 2 + 1]); });
}

function pushOn(w: World, unit: Unit): void {
  const { flying, radius } = unitDef(unit), weight = unit.moving ? PUSH : HEAVY, reach = radius + WIDEST, far = reach * reach;
  let px = 0, py = 0;
  w.hash.near(unit.x, unit.y, reach, (other) => {
    const dx = unit.x - other.x, dy = unit.y - other.y, square = dx * dx + dy * dy;
    // Most are too far away. Looking them up first took longer than all the rest.
    if (square > far || other === unit) return;
    if (unitDef(other).flying !== flying) return;
    const over = -gap(unit.x, unit.y, radius, other), length = Math.sqrt(square);
    if (over <= 0) return;
    if (length > 0) { px += (dx / length) * over * weight; py += (dy / length) * over * weight; }
    else { py += (unit.id > other.id ? over : -over) * weight; }
  });
  pushes.push(px, py);
}
