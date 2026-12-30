import { TICKS, ticks } from '../data/balance';
import { BUILDINGS, UNITS } from '../factions';
import { aidOf } from './aid';
import { type Source, hurt, lucky } from './damage';
import { struck } from './moments';
import { between, isBuilding, type Shot, type Spot, type Unit } from './state';
import { modsOf } from './status';
import { canHit, weaponOf } from './targeting';
import type { Attack, Line, Proc, Traits } from './types';
import { flies, gap, guardOf, isFoe, sizeOf, type Target, type World } from './world';
import { work } from './work';
import { lay } from './zones';

interface Fighter { attack?: Attack; other?: Attack; traits?: Traits }
const fighterOf = (kind: string): Fighter => UNITS[kind] ?? BUILDINGS[kind];

/** A blow or shot on its way to one body. */
interface Blow { by: Source; traits: Traits; attack: Attack; damage: number; ranged: boolean }

const sourceOf = (body: Target): Source => ({ id: body.id, kind: body.kind, owner: body.owner, team: body.team });

/** Every enemy of a team around a place, buildings too, in a fixed order. */
export function foesAround(w: World, team: number, { x, y }: Spot, radius: number): Target[] {
  const list: Target[] = [];
  const collect = (body: Target) => { if (isFoe(body, team) && gap(x, y, 0, body) <= radius) list.push(body); };
  w.hash.near(x, y, radius + 1, collect);
  for (const b of w.state.buildings) collect(b);
  return list;
}

/** Lets go of a blow that was begun before. */
export function release(w: World, from: Target, to: Target): void {
  const fighter = fighterOf(from.kind), { traits = {} } = fighter;
  if (!fighter.attack || misses(w, from)) return;
  const attack = weaponOf({ attack: fighter.attack, other: fighter.other }, to), damage = force(w, from, to, attack), more = traits.multishot ? others(w, from, to, attack).slice(0, traits.multishot) : [];
  for (const target of [to, ...more]) {
    if (attack.shot) shoot(w, from, target, { damage, second: attack === fighter.other });
    else land(w, { by: sourceOf(from), traits, attack, damage, ranged: false }, target);
  }
  if (attack.once && !isBuilding(from)) Object.assign(from, { hp: 0, ends: w.state.tick });
}

/** Whoever cannot see strikes beside the mark. */
function misses(w: World, from: Target): boolean {
  const { blind } = modsOf(from);
  if (blind <= 0 || !lucky(w, blind)) return false;
  w.events.push({ type: 'missed', id: from.id });
  return true;
}

/** How hard it strikes this time. The first blow gives away whoever was hidden. */
function force(w: World, from: Target, to: Target, attack: Attack): number {
  const { crit, stealth = 0, ramp } = fighterOf(from.kind).traits ?? {};
  let damage = between(w.state, attack.damage) * modsOf(from).power;
  if (crit && lucky(w, crit.chance)) damage *= crit.times;
  if (isBuilding(from)) return damage * (1 + aidOf(w, from).power) * guardOf(w.state, from);
  if (from.hidden) { damage += stealth; from.hidden = false; }
  if (ramp) damage += rampUp(from, to, ramp);
  return damage * from.weak;
}

function rampUp(from: Unit, to: Target, { add, most }: NonNullable<Traits['ramp']>): number {
  from.ramp = from.rampOn === to.id ? Math.min(most, from.ramp + add) : 0;
  from.rampOn = to.id;
  return from.ramp;
}

function others(w: World, from: Target, to: Target, attack: Attack): Target[] {
  return foesAround(w, from.team, from, attack.range + 1).filter((t) => t !== to && canHit(attack, t));
}

function shoot(w: World, from: Target, to: Target, load: Pick<Shot, 'damage' | 'second'>): void {
  const shot: Shot = { id: w.id(), kind: from.kind, by: from.id, owner: from.owner, team: from.team, to: to.id, x: from.x, y: from.y, tx: to.x, ty: to.y, ...load, left: fighterOf(from.kind).traits?.bounce?.targets ?? 1, hit: [] };
  w.state.shots.push(shot);
  w.events.push({ type: 'shot', id: shot.id, kind: shot.kind });
}

/** What a blow counts against buildings and flyers, and once against all else. */
function preying({ raze = 1, hunts = 1 }: Traits, to: Target): number {
  if (isBuilding(to)) return raze;
  return flies(to) ? hunts : 1;
}

/** Everything that follows when a blow reaches its target. */
function land(w: World, blow: Blow, to: Target): void {
  const { traits, attack, by } = blow;
  if (evades(w, to)) return;
  if (blow.ranged) reflect(w, blow, to);
  const done = hurt(w, to, blow.damage * preying(traits, to), attack.type, by, blow.ranged);
  splash(w, blow, to, to);
  cleave(w, blow, to);
  goOn(w, blow, to);
  for (const proc of traits.procs ?? []) if (lucky(w, proc.chance)) trigger(w, by, proc, to);
  burnMana(w, blow, to);
  drink(w, by.id, done, traits.leech ?? 0);
  if (!blow.ranged) prick(w, by.id, done, to);
  struck(w, to, by.id);
}

function evades(w: World, { kind }: Target): boolean {
  const chance = fighterOf(kind).traits?.evade;
  return chance ? lucky(w, chance) : false;
}

/** A shield may send a shot back to whoever fired it. Towers and castles are spared, or they would wear themselves down. */
function reflect(w: World, { by, damage, attack }: Blow, from: Target): void {
  const chance = fighterOf(from.kind).traits?.guard?.reflect;
  if (!chance || !lucky(w, chance)) return;
  const shooter = w.byId.get(by.id);
  if (shooter && !isBuilding(shooter)) hurt(w, shooter, damage, attack.type, sourceOf(from), true);
}

/** Thorns give a share of a melee blow back. */
function prick(w: World, striker: number, done: number, from: Target): void {
  const share = (fighterOf(from.kind).traits?.guard?.thorns ?? 0) + modsOf(from).thorns, body = w.living(striker);
  if (share <= 0 || !body) return;
  if (!isBuilding(body)) hurt(w, body, done * share, 'chaos', sourceOf(from));
}

function burnMana(w: World, { by, traits: { manaBurn } }: Blow, to: Target): void {
  if (!manaBurn || isBuilding(to)) return;
  const burnt = Math.min(to.mana, manaBurn.amount);
  to.mana -= burnt;
  if (burnt > 0) hurt(w, to, burnt * manaBurn.times, 'spell', by);
}

function drink(w: World, id: number, done: number, share: number): void {
  const body = w.living(id);
  if (!body) return;
  const total = share + modsOf(body).leech;
  if (total > 0) body.hp = Math.min(body.most, body.hp + done * total);
}

/** Damage in rings around a place. The main target has had its part already. */
export function splash(w: World, { by, traits, attack, damage, ranged }: Blow, at: Spot, main?: Target): void {
  const rings = traits.splash;
  if (!rings) return;
  for (const foe of foesAround(w, by.team, at, rings.quarter)) {
    if (foe === main || !canHit(attack, foe)) continue;
    hurt(w, foe, damage * shareAt(rings, gap(at.x, at.y, 0, foe)), attack.type, by, ranged);
  }
}

function shareAt(rings: NonNullable<Traits['splash']>, far: number): number {
  if (far <= rings.full) return 1;
  return far <= rings.half ? rings.halfShare : rings.quarterShare;
}

function cleave(w: World, { by, traits, attack, damage }: Blow, main: Target): void {
  if (!traits.cleave) return;
  const { radius, share } = traits.cleave, beside = foesAround(w, by.team, main, radius).filter((foe) => foe !== main && !isBuilding(foe));
  for (const foe of beside) if (canHit(attack, foe)) hurt(w, foe, damage * share, attack.type, by);
}

/** The blow goes on behind its target. */
function goOn(w: World, { by, traits: { line }, attack, damage, ranged }: Blow, to: Target): void {
  if (!line) return;
  for (const foe of inLine(w, by, to, line)) if (canHit(attack, foe)) hurt(w, foe, damage * line.share, attack.type, by, ranged);
}

/** Every enemy behind the first, seen from whoever strikes. */
export function inLine(w: World, by: Source, to: Target, { length, width }: Line, attack: Attack['type'] = 'spell'): Target[] {
  const from = w.byId.get(by.id) ?? { x: to.x + (by.team === 0 ? -1 : 1), y: to.y }, dx = to.x - from.x, dy = to.y - from.y, far = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / far, uy = dy / far;
  w.events.push({ type: 'line', from: { x: from.x, y: from.y }, to: { x: to.x + ux * length, y: to.y + uy * length }, width, attack });
  return foesAround(w, by.team, to, length).filter((foe) => {
    const x = foe.x - to.x, y = foe.y - to.y, ahead = x * ux + y * uy;
    return foe !== to && ahead >= 0 && ahead <= length && Math.abs(x * uy - y * ux) <= width / 2 + sizeOf(foe);
  });
}

function trigger(w: World, by: Source, proc: Proc, to: Target): void {
  if (proc.chain) { chain(w, by, to, { damage: proc.damage ?? 0, ...proc.chain }); return; }
  if (proc.lasts) { lay(w, by, to, proc, { radius: proc.radius ?? 1, lasts: proc.lasts }); return; }
  for (const foe of around(w, by, proc, to)) work(w, { by, to: foe, like: w.living(by.id) }, proc);
}

function around(w: World, by: Source, { radius, line }: Proc, to: Target): Target[] {
  if (line) return [to, ...inLine(w, by, to, line)];
  return radius ? alike(w, by.team, to, radius) : [to];
}

/** Those around who fly as it does, or walk as it does. */
const alike = (w: World, team: number, to: Target, radius: number) => foesAround(w, team, to, radius).filter((f) => flies(f) === flies(to));

const JUMP = 4;
function chain(w: World, by: Source, first: Target, { damage, targets, loss }: NonNullable<Proc['chain']> & { damage: number }): void {
  const hit = new Set<Target>();
  for (let at: Target | undefined = first, left = targets, now = damage; at && left > 0; left--, now *= 1 - loss) {
    hit.add(at);
    hurt(w, at, now, 'spell', by);
    const from: Target = at;
    at = nearestOf(foesAround(w, by.team, from, JUMP).filter((f) => !hit.has(f) && !isBuilding(f)), from);
    if (at) w.events.push({ type: 'chain', from: { x: from.x, y: from.y }, to: { x: at.x, y: at.y } });
  }
}

function nearestOf(list: Target[], from: Target): Target | undefined {
  let best: Target | undefined, least = Infinity;
  for (const body of list) {
    const far = gap(from.x, from.y, 0, body);
    if (far < least) { least = far; best = body; }
  }
  return best;
}

export function moveShots(w: World): void {
  const { shots } = w.state;
  let kept = 0;
  for (let i = 0; i < shots.length; i++) if (fly(w, shots[i])) shots[kept++] = shots[i];
  shots.length = kept;
}

/** Moves one shot, and returns whether it is still on its way. */
function fly(w: World, shot: Shot): boolean {
  const { attack: first, other } = fighterOf(shot.kind), attack = shot.second ? other : first, target = w.byId.get(shot.to);
  if (!attack?.shot) return false;
  if (target && !attack.lobbed) { shot.tx = target.x; shot.ty = target.y; }
  const dx = shot.tx - shot.x, dy = shot.ty - shot.y, far = Math.sqrt(dx * dx + dy * dy), step = attack.shot / TICKS;
  if (far > step) {
    shot.x += (dx / far) * step;
    shot.y += (dy / far) * step;
    return true;
  }
  shot.x = shot.tx;
  shot.y = shot.ty;
  return arrive(w, shot, attack, target);
}

function blowOf(shot: Shot, attack: Attack): Blow {
  const { traits = {} } = fighterOf(shot.kind);
  return { by: { id: shot.by, kind: shot.kind, owner: shot.owner, team: shot.team }, traits, attack, damage: shot.damage, ranged: true };
}

function arrive(w: World, shot: Shot, attack: Attack, target: Target | undefined): boolean {
  const blow = blowOf(shot, attack), { traits } = blow;
  if (traits.splash) w.events.push({ type: 'blast', x: shot.x, y: shot.y, radius: traits.splash.half, kind: shot.kind });
  const meets = target !== undefined && isFoe(target, shot.team) && !attack.lobbed;
  if (meets) land(w, blow, target);
  else splash(w, blow, shot);
  return traits.bounce !== undefined && target !== undefined && bounce(w, shot, attack, traits.bounce);
}

function bounce(w: World, shot: Shot, attack: Attack, { loss, radius }: NonNullable<Traits['bounce']>): boolean {
  shot.hit.push(shot.to);
  shot.left--;
  if (shot.left <= 0) return false;
  const next = foesAround(w, shot.team, shot, radius).find((f) => !shot.hit.includes(f.id) && canHit(attack, f));
  if (!next) return false;
  shot.to = next.id;
  shot.damage *= 1 - loss;
  return true;
}

/** How long before the end of its cooldown a fighter begins to strike. */
export const windUp = (attack: Attack) => Math.min(ticks(0.4), Math.round(ticks(attack.cooldown) * 0.35));
