import { CASTLE_REGEN, SHELL_FLIES, TICKS, ticks, TWILIGHT } from '../data/balance';
import { BUILDINGS, UNITS } from '../factions';
import { waitOf } from './aid';
import { pulseOf } from './build';
import { release, splash, windUp } from './combat';
import { perform } from './deeds';
import { spawnFrom } from './spawn';
import { between, type Building, random, type Shell } from './state';
import { forget, inflict, modsOf } from './status';
import { nearestTo } from './targeting';
import type { Attack, BuildingDef, Strike } from './types';
import { buildingDef, gap, isFoe, type Target, unitDef, type World } from './world';

export function runBuildings(w: World): void {
  for (const b of w.state.buildings) if (b.hp > 0) run(w, b);
  moveShells(w);
}

function run(w: World, b: Building): void {
  const mods = modsOf(b), { attack } = buildingDef(b);
  if (b.statuses.length > 0) forget(b, w.state.tick);
  if (b.building > 0) { construct(w, b); return; }
  if (mods.stunned) return;
  if (attack) shootFrom(w, b, attack);
  produce(w, b);
}

/** Sends out a unit or a shell whenever its time has come. */
function produce(w: World, b: Building): void {
  const def = buildingDef(b), pulse = pulseOf(def);
  if (pulse === 0) return;
  b.timer--;
  if (b.timer > 0) return;
  b.timer = ticks(def.unit ? pulse : pulse * waitOf(w, b));
  if (def.unit && UNITS[def.unit]) send(w, b, def);
  if (def.strike) bombard(w, b, def.strike);
  if (def.deed && !perform(w, b, def.deed)) b.timer = LOOKS_AGAIN;
}

/** Ticks until a building that found nothing to do looks again. */
const LOOKS_AGAIN = 10;

function send(w: World, b: Building, { unit = '', with: along = [], or = [] }: BuildingDef): void {
  const all = [unit, ...or], team = or.length > 0 ? [all[Math.floor(random(w.state) * all.length)]] : [unit, ...along];
  for (const kind of team) spawnFrom(w, b, kind);
  const twice = UNITS[unit].traits?.legend ? 0 : w.state.buildings.reduce((sum, o) => sum + (o.owner === b.owner && o.building === 0 && o.hp > 0 ? buildingDef(o).echo ?? 0 : 0), 0);
  if (twice === 0 || random(w.state) >= twice) return;
  for (const kind of team) spawnFrom(w, b, kind);
  w.events.push({ type: 'echo', x: b.x, y: b.y });
}

function construct(w: World, b: Building): void {
  b.building--;
  if (b.building === 0) w.events.push({ type: 'built', id: b.id });
}

function shootFrom(w: World, b: Building, attack: Attack): void {
  b.cool = Math.max(0, b.cool - 1);
  if (b.swing >= 0) { swing(w, b); return; }
  if (b.cool > 0) return;
  const target = keepOrFind(w, b, attack);
  b.target = target?.id ?? 0;
  if (!target) { b.cool = 4; return; }
  b.cool = ticks(attack.cooldown);
  b.swing = Math.floor(windUp(attack) / 2);
}

/** The shot has begun and only has to be let go. */
function swing(w: World, b: Building): void {
  b.swing--;
  if (b.swing >= 0) return;
  const target = w.living(b.target);
  if (target && isFoe(target, b.team)) release(w, b, target);
}

function keepOrFind(w: World, b: Building, attack: Attack): Target | null {
  const now = w.living(b.target);
  return now && isFoe(now, b.team) && gap(b.x, b.y, b.half, now) <= attack.range ? now : nearestTo(w, b, attack);
}

/** What a shell may fall on. */
function aims({ state }: World, team: number, at: Strike['at']): Target[] {
  if (at === 'building') return state.buildings.filter((o) => o.team !== team);
  return state.units.filter((u) => u.team !== team && !unitDef(u).flying);
}

/** Fires a shell at a random enemy, wherever it is. */
function bombard(w: World, { id, kind, owner, team, x, y }: Building, strike: Strike): void {
  const list = aims(w, team, strike.at);
  if (list.length === 0) return;
  const aim = list[Math.floor(random(w.state) * list.length)], off = () => (random(w.state) * 2 - 1) * strike.scatter, offX = off(), offY = off(), { tick } = w.state;
  w.state.shells.push({ by: id, kind, owner, team, to: aim.id, fromX: x, fromY: y, x: aim.x + offX, y: aim.y + offY, offX, offY, damage: between(w.state, strike.damage), fired: tick, lands: tick + ticks(SHELL_FLIES) });
}

/** Shells follow what they were aimed at, and come down when their time is up. */
function moveShells(w: World): void {
  const { state } = w, down = state.shells.filter((s) => s.lands <= state.tick);
  for (const s of state.shells) { const aim = w.living(s.to); if (aim) { s.x = aim.x + s.offX; s.y = aim.y + s.offY; } }
  if (down.length === 0) return;
  state.shells = state.shells.filter((s) => s.lands > state.tick);
  for (const s of down) burst(w, s);
}

function burst(w: World, { by: id, kind, owner, team, x, y, damage }: Shell): void {
  const strike = BUILDINGS[kind].strike as Strike, attack = { type: strike.type, damage: strike.damage, cooldown: strike.every, range: 0, hits: { ground: true, buildings: true } };
  w.events.push({ type: 'blast', x, y, radius: strike.splash.half, kind });
  splash(w, { by: { id, kind, owner, team }, traits: { splash: strike.splash }, attack, damage, ranged: false }, { x, y });
  w.hash.near(x, y, strike.splash.half, (u) => { if (u.team !== team) for (const status of strike.inflict ?? []) inflict(w, u, status, { kind, owner }); });
}

/** What the hour does to castles: 'day', then 'dusk', and in the end they 'crumble'. */
export function hourOf(tick: number): 'day' | 'dusk' | 'crumble' {
  const minute = tick / TICKS / 60;
  if (minute >= TWILIGHT.crumbles) return 'crumble';
  return minute >= TWILIGHT.begins ? 'dusk' : 'day';
}

/** Castles heal by day. After that they lose armour, and in the end they crumble, the weaker one first. */
export function runCastles(w: World): void {
  const minute = w.state.tick / TICKS / 60;
  for (const { castle: id } of w.state.teams) {
    const castle = w.byId.get(id) as Building;
    if (castle.hp > 0) age(castle, minute);
  }
}

function age(castle: Building, minute: number): void {
  if (minute < TWILIGHT.begins) castle.hp = Math.min(castle.most, castle.hp + CASTLE_REGEN / TICKS);
  else castle.worn = Math.floor((minute - TWILIGHT.begins) / TWILIGHT.armorEvery);
  if (minute >= TWILIGHT.crumbles) castle.hp -= (castle.most * TWILIGHT.crumblePerMinute) / 60 / TICKS;
}
