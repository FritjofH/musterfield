import { ticks } from '../data/balance';
import { UNITS } from '../factions';
import { doorOf, spawnUnit } from './spawn';
import { type Building, type Corpse, isBuilding, random, type Spot, type Unit } from './state';
import type { BuildingDef, Deed, Effect, Lot } from './types';
import { buildingDef, flies, type Target, type World } from './world';
import { suits, summon, work } from './work';
import { isAmong, lay, roll, warded, within } from './zones';

const HURT = 0.75, WORN = 0.97;

type Mark = Target | Corpse | Spot;
const isCorpse = (mark: Mark): mark is Corpse => 'until' in mark;
const isBody = (mark: Mark): mark is Target => 'hp' in mark;
const HELPS: Deed['aim'][] = ['hurtAlly', 'fightingAlly', 'allAllies', 'ally', 'ownBuilding', 'home'];
/** Whether it is done to one's own. */
export const helps = ({ aim }: Pick<Deed, 'aim'>) => HELPS.includes(aim);

const enemies = (w: World, { team }: Building) => w.state.units.filter((u) => u.team !== team && u.hp > 0 && !u.hidden);
const allies = (w: World, { team }: Building) => w.state.units.filter((u) => u.team === team && u.hp > 0);
const isStopped = (b: Building, tick: number) => b.statuses.some((s) => s.kind === 'stun' && s.until > tick);
const isUp = (b: Building) => b.hp > 0 && b.kind !== 'castle' && b.building === 0;
const shareLeft = (body: Target) => body.hp / body.most;
/** The one that is worst off. */
const worst = <T extends Target>(list: T[]): T[] => (list.length === 0 ? [] : [list.reduce((a, b) => (shareLeft(b) < shareLeft(a) ? b : a))]);

/** All that a deed could be done to. */
const MARKS: Record<Deed['aim'], (w: World, b: Building) => Mark[]> = {
  enemy: enemies,
  hurtEnemy: (w, b) => { const all = enemies(w, b), hurt = all.filter((u) => shareLeft(u) < HURT); return hurt.length > 0 ? worst(hurt) : all; },
  flyer: (w, b) => enemies(w, b).filter(flies),
  ally: (w, b) => w.state.units.filter((u) => u.owner === b.owner && u.hp > 0),
  hurtAlly: (w, b) => allies(w, b).filter((u) => shareLeft(u) < HURT),
  fightingAlly: (w, b) => allies(w, b).filter((u) => u.target !== 0),
  building: (w, { team }) => w.state.buildings.filter((b) => b.team !== team && isUp(b) && !isStopped(b, w.state.tick)),
  ownBuilding: (w, { owner }) => worst(w.state.buildings.filter((b) => b.owner === owner && isUp(b) && shareLeft(b) < WORN)),
  corpse: (w) => w.state.corpses.filter((c) => c.until > w.state.tick),
  home: (w, b) => [doorOf(w, b)],
  allEnemies: enemies,
  allAllies: allies,
};

const isMeant = (deed: Deed, team: number) => (mark: Mark) => !isBody(mark) || isBuilding(mark) || (isAmong(mark, deed.only) && suits(deed, team, mark));

/** Does what the building is there for, and returns whether there was anything to do. */
export function perform(w: World, b: Building, deed: Deed): boolean {
  const marks = MARKS[deed.aim](w, b).filter(isMeant(deed, b.team));
  if (marks.length === 0) return false;
  if (deed.aim === 'allEnemies' || deed.aim === 'allAllies') everywhere(w, b, deed, marks as Unit[]);
  else for (let i = 0; i < (deed.times ?? 1) && marks.length > 0; i++) reach(w, b, deed, marks.splice(Math.floor(random(w.state) * marks.length), 1)[0]);
  if (deed.hurries) hurry(w, b, deed.hurries);
  return true;
}

function show(w: World, { kind, team, x, y }: Building, deed: Deed, to: Spot): void {
  w.events.push({ type: 'deed', kind, team, from: { x, y }, to: { x: to.x, y: to.y }, radius: deed.radius ?? 0, helps: helps(deed) });
}

function everywhere(w: World, b: Building, deed: Deed, units: Unit[]): void {
  show(w, b, deed, b);
  for (const unit of units) touch(w, b, deed, unit);
}

function reach(w: World, b: Building, deed: Deed, mark: Mark): void {
  const { radius = 0, lasts, wave, only } = deed;
  show(w, b, deed, mark);
  if (wave) roll(w, b, b, mark, deed, { wide: wave, only });
  else if (lasts) lay(w, b, mark, deed, { radius: radius || 1, lasts, helps: helps(deed), only });
  else if (isCorpse(mark)) { consume(w, b, deed, mark); beside(w, b, deed, mark); }
  else if (isBody(mark)) { for (const one of kinOf(w, deed, mark)) touch(w, b, deed, one); beside(w, b, deed, mark); }
  else if (deed.summon) summon(w, b, mark, deed.summon);
}

/** It alone, or all enemies of its kind. */
const kinOf = (w: World, { kin }: Deed, mark: Target): Target[] => (kin ? w.state.units.filter((u) => u.kind === mark.kind && u.team === mark.team && u.hp > 0) : [mark]);

function beside(w: World, b: Building, deed: Deed, mark: Mark): void {
  if (!deed.radius) return;
  const own = helps(deed);
  const isOther = (u: Unit) => u !== mark && (u.team === b.team) === own && isAmong(u, deed.only);
  for (const unit of within(w, isOther, mark, deed.radius)) touch(w, b, deed, unit);
}

function consume(w: World, b: Building, { raise }: Deed, corpse: Corpse): void {
  w.state.corpses.splice(w.state.corpses.indexOf(corpse), 1);
  if (raise && UNITS[raise]) w.events.push({ type: 'spawn', id: spawnUnit(w, raise, b.owner, corpse.x, corpse.y).id, from: b.id });
}

function touch(w: World, b: Building, deed: Deed, body: Target): void {
  const guarded = !helps(deed) && !isBuilding(body) && warded(w, b, body);
  if (guarded) return;
  work(w, { by: b, to: body }, deed.lots ? draw(w, deed.lots) : deed);
}

function draw(w: World, lots: Lot[]): Effect {
  let left = random(w.state) * lots.reduce((sum, { weight }) => sum + weight, 0);
  return lots.find(({ weight }) => (left -= weight) < 0) ?? lots[0];
}

/** Other special buildings of the player wait less. Those that hurry others are left out, or they would hurry each other for ever. */
function hurry(w: World, b: Building, seconds: number): void {
  const works = ({ deed, strike }: BuildingDef) => strike !== undefined || (deed !== undefined && !deed.hurries);
  for (const other of w.state.buildings.filter((o) => o.owner === b.owner && o !== b && works(buildingDef(o)))) other.timer = Math.max(1, other.timer - ticks(seconds));
}

