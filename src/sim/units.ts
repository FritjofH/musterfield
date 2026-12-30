import { TICKS, ticks } from '../data/balance';
import { release, windUp } from './combat';
import { take } from './damage';
import { happen } from './moments';
import { walk } from './movement';
import { cast } from './spells';
import { isBuilding, type Unit } from './state';
import { forget, inflict, type Mods, modsOf } from './status';
import { canHit, findTarget, isMelee, isTooNear, SIGHT, weaponOf } from './targeting';
import type { Attack } from './types';
import { defOf, gap, isFoe, type Target, unitDef, type World } from './world';
import { isAmong, within } from './zones';

const LOOK_EVERY = 6, CHASE = 4, STUCK_AFTER = 24, SHUN_FOR = 60, AURA_EVERY = 10, SLACK = 0.6, LOW = 0.25;

/** One tick for every unit. The order turns around each tick, so that neither side always strikes first. */
export function moveUnits(w: World): void {
  const { units, tick } = w.state, count = units.length;
  w.hash.fill(units);
  countCrowds(w);
  if (tick % AURA_EVERY === 0) for (const body of [...units, ...w.state.buildings]) shine(w, body);
  for (let i = 0; i < count; i++) act(w, units[tick % 2 === 0 ? i : count - 1 - i]);
}

function countCrowds(w: World): void {
  w.crowd.clear();
  for (const unit of w.state.units) if (unit.target !== 0 && isMelee(unitDef(unit).attack)) w.crowd.set(unit.target, (w.crowd.get(unit.target) ?? 0) + 1);
}

/** Auras are statuses that last just until the next time they are given. */
function shine(w: World, from: Target): void {
  if (isBuilding(from) && from.building > 0) return;
  for (const { radius, side, kind, value, only } of defOf(from).traits?.auras ?? []) {
    const isMeant = (other: Unit) => (other.team === from.team) === (side === 'ally') && isAmong(other, only);
    for (const other of within(w, isMeant, from, radius)) inflict(w, other, { kind, value, seconds: (AURA_EVERY + 1) / TICKS }, from.owner);
  }
}

/** Whether the time of a summoned body is up. */
const isOver = ({ ends }: Unit, tick: number) => ends > 0 && tick >= ends;

function act(w: World, unit: Unit): void {
  unit.ox = unit.x;
  unit.oy = unit.y;
  unit.moving = false;
  if (isOver(unit, w.state.tick)) unit.hp = 0;
  if (unit.hp <= 0) return;
  const mods = modsOf(unit);
  live(w, unit, mods);
  if (unit.hp <= 0 || mods.stunned) { unit.swing = -1; return; }
  unit.cool = Math.max(0, unit.cool - mods.pace);
  if (mods.hexed) stray(w, unit, mods);
  else if (unit.swing >= 0) swing(w, unit, mods);
  else decide(w, unit, mods);
}

/** Whoever is bewitched walks on, and can do nothing else. */
function stray(w: World, unit: Unit, mods: Readonly<Mods>): void {
  unit.swing = -1;
  if (!mods.rooted) advance(w, unit, null, mods.move);
}

/** Health, mana, and statuses that run out. */
function live(w: World, unit: Unit, mods: Readonly<Mods>): void {
  const { regen = 0, mana } = unitDef(unit);
  if (mana) unit.mana = Math.min(mana.most, unit.mana + mana.regen / TICKS);
  if (mods.health < 0) take(w, unit, -mods.health / TICKS, poisoner(w, unit));
  if (unit.hp > 0) mend(unit, regen + Math.max(0, mods.health));
  if (unit.statuses.length > 0) forget(unit, w.state.tick);
  if (isLow(unit)) happen(w, 'low', unit);
}

const isLow = ({ hp, most }: Unit) => hp > 0 && hp < most * LOW;
const mend = (unit: Unit, health: number) => { if (health > 0 && unit.hp < unit.most) unit.hp = Math.min(unit.most, unit.hp + health / TICKS); };

function poisoner(w: World, unit: Unit) {
  const by = unit.statuses.find((s) => s.kind === 'poison')?.by ?? 0;
  return { id: 0, kind: 'poison', owner: by, team: w.state.players[by].team };
}

/** The blow has begun and only has to land. */
function swing(w: World, unit: Unit, mods: Readonly<Mods>): void {
  unit.swing -= mods.pace;
  if (unit.swing >= 0) return;
  unit.swing = -1;
  const target = w.living(unit.target);
  if (!target || !isFoe(target, unit.team)) return;
  if (reaches(unit, target, SLACK)) release(w, unit, target);
}

function reaches(unit: Unit, target: Target, slack = 0): boolean {
  const def = unitDef(unit);
  return gap(unit.x, unit.y, def.radius, target) <= weaponOf(def, target).range + slack;
}

function decide(w: World, unit: Unit, mods: Readonly<Mods>): void {
  if ((w.state.tick + unit.id) % 5 === 0 && cast(w, unit)) return;
  const target = watch(w, unit);
  if (!target || !reaches(unit, target)) {
    if (!mods.rooted && unitDef(unit).speed > 0) advance(w, unit, target, mods.move);
    return;
  }
  unit.stuck = 0;
  face(unit, target);
  if (unit.cool <= 0) begin(w, unit, weaponOf(unitDef(unit), target));
}

function begin(w: World, unit: Unit, attack: Attack): void {
  unit.cool = ticks(attack.cooldown);
  unit.swing = windUp(attack);
  w.events.push({ type: 'swing', id: unit.id });
}

function face(unit: Unit, to: Target): void {
  const dx = to.x - unit.x, dy = to.y - unit.y, length = Math.sqrt(dx * dx + dy * dy);
  if (length > 0) { unit.fx = dx / length; unit.fy = dy / length; }
}

function worthIt(unit: Unit, target: Target): boolean {
  const def = unitDef(unit), attack = weaponOf(def, target), far = gap(unit.x, unit.y, def.radius, target);
  return isFoe(target, unit.team) && canHit(attack, target) && far <= Math.max(SIGHT, attack.range) + CHASE && !isTooNear(attack, far);
}

/** The target it has, or a better one. Not everybody looks in the same tick. */
function watch(w: World, unit: Unit): Target | null {
  let target = w.byId.get(unit.target) ?? null;
  if (target && !worthIt(unit, target)) target = null;
  const settled = target !== null && !isBuilding(target) && reaches(unit, target);
  if (!settled && (w.state.tick + unit.id) % LOOK_EVERY === 0) target = findTarget(w, unit);
  unit.target = target?.id ?? 0;
  return target;
}

/** Walks, and gives up on a target it cannot get nearer to. */
function advance(w: World, unit: Unit, target: Target | null, speed: number): void {
  const { x, y } = unit, { radius } = unitDef(unit), far = target ? gap(x, y, radius, target) : 0;
  walk(w, unit, target, speed);
  if (!target) { unit.stuck = 0; return; }
  const nearer = far - gap(unit.x, unit.y, radius, target), wanted = (unitDef(unit).speed * speed) / TICKS;
  unit.stuck = nearer < wanted * 0.2 || (x === unit.x && y === unit.y) ? unit.stuck + 1 : Math.max(0, unit.stuck - 2);
  if (unit.stuck >= STUCK_AFTER) giveUp(w, unit, target);
}

function giveUp(w: World, unit: Unit, target: Target): void {
  unit.stuck = 0;
  unit.shunned = target.id;
  unit.shunUntil = w.state.tick + SHUN_FOR;
  unit.target = 0;
}
