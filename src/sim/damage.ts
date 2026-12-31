import { CORPSE_LASTS, HOME_GROUND, RUIN_REFUND, ticks, TWILIGHT } from '../data/balance';
import { armorShare, DAMAGE } from '../data/damage';
import { UNITS } from '../factions';
import { aidOf } from './aid';
import { earn } from './economy';
import { happen } from './moments';
import { spawnUnit } from './spawn';
import { type Building, isBuilding, random, type Unit } from './state';
import { modsOf } from './status';
import type { AttackType } from './types';
import { defOf, type Target, unitDef, type World } from './world';

/** Who does the damage. The body itself may be gone when a shot lands. */
export interface Source { id: number; kind: string; owner: number; team: number }

export const armorTypeOf = (body: Target) => (isBuilding(body) ? 'fortified' : unitDef(body).armorType);

/** The share of a blow that no plating can stop. */
const GETS_THROUGH = 0.2;

/** Takes health and returns how much. `ranged` counts for shields. */
export function hurt(w: World, to: Target, amount: number, type: AttackType, by: Source, ranged = false): number {
  if (to.hp <= 0) return 0;
  const share = DAMAGE[type][armorTypeOf(to)], { spell = 0, ranged: shield = 0, block = 0 } = defOf(to).traits?.guard ?? {}, stands = ground(w, to, by);
  const got = type === 'spell' ? amount * share * (1 - spell) * stands : stopped(amount * share * (armorShare(hardnessOf(w, to)) * (ranged ? 1 - shield : 1)) * stands, block), damage = isBuilding(to) ? got : got / to.weak;
  take(w, to, damage, by);
  w.events.push({ type: 'hit', id: to.id, x: to.x, y: to.y, damage, attack: type, share, building: isBuilding(to) });
  return damage;
}

const stopped = (damage: number, block: number) => (block > 0 ? Math.max(damage * GETS_THROUGH, damage - block) : damage);

/** What it does to a blow where the two stand. */
function ground(w: World, to: Target, by: Source): number {
  const from = w.byId.get(by.id), home = homeGround(w.state.tick), harder = from && !isBuilding(from) && atHome(w, from) ? home : 1;
  return !isBuilding(to) && atHome(w, to) ? harder / home : harder;
}

/** It fades through the dusk. Two equal armies would otherwise stand still until the castles crumble. */
function homeGround(tick: number): number {
  const dusk = (tick / ticks(60) - TWILIGHT.begins) / (TWILIGHT.crumbles - TWILIGHT.begins);
  return 1 + (HOME_GROUND - 1) * (1 - Math.max(0, Math.min(1, dusk)));
}

function atHome(w: World, { team, x }: Unit): boolean {
  const { from, to } = w.board.sides[team];
  return x >= from && x <= to;
}

/** Health that goes without a blow, as from poison. */
export function take(w: World, to: Target, damage: number, by: Source): void {
  const real = Math.min(to.hp, damage), { dealt } = w.state.players[by.owner];
  to.hp -= damage;
  dealt[by.kind] = (dealt[by.kind] ?? 0) + real;
  if (to.hp <= 0) killed(w, to, by);
}

export const armorOf = (body: Target) => defOf(body).armor + modsOf(body).armor;
const hardnessOf = (w: World, body: Target) => armorOf(body) + (isBuilding(body) ? aidOf(w, body).armor - body.worn : 0);

function killed(w: World, body: Target, by: Source): void {
  const { kills } = w.state.players[by.owner];
  if (by.team === body.team) return;
  const heirs = by.kind === 'castle' ? w.state.players.filter((p) => p.team === by.team) : [w.state.players[by.owner]];
  for (const heir of heirs) earn(heir, bountyOf(body) / heirs.length);
  kills[by.kind] = (kills[by.kind] ?? 0) + 1;
  if (!isBuilding(body)) avenge(w, body, w.living(by.id));
}

function bountyOf(body: Target): number {
  if (isBuilding(body)) return Math.round(body.gold * 0.2);
  return body.ends > 0 ? 0 : unitDef(body).bounty;
}

/** What a death does to the dead and to the killer, for better or worse. */
function avenge(w: World, dead: Unit, killer?: Target): void {
  if (killer && !isBuilding(killer)) reward(w, killer, dead);
  happen(w, 'death', dead, killer);
}

function reward(w: World, killer: Unit, dead: Unit): void {
  const { feast, convert } = unitDef(killer).traits ?? {}, { revenge, legend } = unitDef(dead).traits ?? {};
  if (feast) killer.hp = Math.min(killer.most, killer.hp + killer.most * feast);
  const rises = !unitDef(dead).flying && !legend;
  if (convert && rises) spawnUnit(w, convert, killer.owner, dead.x, dead.y);
  happen(w, 'kill', killer, dead);
  if (revenge) hurt(w, killer, revenge, 'chaos', dead);
}

/** Clears away what died in this tick. */
export function bury(w: World): void {
  const { state } = w;
  let kept = 0;
  for (const unit of state.units) {
    if (unit.hp > 0) state.units[kept++] = unit;
    else fall(w, unit);
  }
  state.units.length = kept;
  for (const b of state.buildings.filter(({ hp }) => hp <= 0)) ruin(w, b);
  if (state.tick % 20 === 0) state.corpses = state.corpses.filter((c) => c.until > state.tick);
}

function fall(w: World, unit: Unit): void {
  w.byId.delete(unit.id);
  w.events.push({ type: 'death', unit });
  if (!UNITS[unit.kind].flying && unit.ends === 0) w.addCorpse({ id: w.id(), kind: unit.kind, owner: unit.owner, team: unit.team, x: unit.x, y: unit.y, until: w.state.tick + ticks(CORPSE_LASTS) });
}

function ruin(w: World, building: Building): void {
  w.events.push({ type: 'ruined', building });
  if (w.state.teams[building.team].castle === building.id) return;
  w.state.players[building.owner].gold += Math.round(building.gold * RUIN_REFUND);
  w.removeBuilding(building);
}

export const lucky = (w: World, chance: number) => random(w.state) < chance;
