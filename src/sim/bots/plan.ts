import { BUILDINGS } from '../../factions';
import { incomeOf } from '../economy';
import type { Game } from '../game';
import { sendsArchers, strikesUp } from '../sends';
import type { Building } from '../state';
import type { BuildingDef, UnitDef } from '../types';
import { type Army, armyOf, costOf, defsOf, openness, shareOf, valueAgainst, valueAgainstWalls } from './scout';
import { climbWorth, saves, specialWorth, towerWorth } from './timber';

/** How a bot weighs its choices. The strategies differ in these numbers only. */
export interface Style {
  /** How much the units that the enemy sends out count, from 0 (not at all) to 1. */
  counters: number;
  /** Treasuries it wants by each minute. */
  treasury: (minute: number) => number;
  /** Towers it wants when it is behind. */
  towers: number;
  /** Gold share it is willing to put in siege. */
  siege: number;
  /** How much it likes upgrades more than new buildings. */
  upgrades: number;
  /** What it likes, by role. */
  taste: Partial<Record<string, number>>;
  /** What it likes, by building. */
  likes?: Partial<Record<string, number>>;
  /** How much it wants a mixed army, from 0 (not at all) to 1. */
  variety: number;
  /** Seconds between two looks at the match. */
  every: number;
  /** Seconds it takes to think after it has built something. Its gold lies idle meanwhile. */
  rest: number;
  /** How far its estimates are off, as a share. */
  slips: number;
  /** Whether it saves up for its rescue, and how many enemies near the castle it takes. */
  rescueAt: number;
}

export interface Option { kind: string; on?: Building; worth: number }

const mine = (game: Game, player: number) => game.state.buildings.filter((b) => b.owner === player);
const goldIn = (list: Building[], holds: (d: BuildingDef) => boolean) => list.reduce((sum, b) => sum + (holds(BUILDINGS[b.kind]) ? b.gold : 0), 0);

/** Everything the bot could want next, with how much. `roll` gives numbers from 0 to 1. */
export function options(game: Game, player: number, style: Style, roll: () => number): Option[] {
  const { state } = game, me = state.players[player], own = mine(game, player), enemy = armyOf(game, 1 - me.team), army = armyOf(game, me.team);
  const minute = state.tick / 1200, list: Option[] = [], slip = () => 1 + (roll() * 2 - 1) * style.slips, view: View = { style, enemy, army, own, minute, legends: state.rules.legends };
  for (const kind of Object.keys(defsOf(me.faction)).filter((k) => !BUILDINGS[k].upgradeOnly)) list.push({ kind, worth: worthOf(kind, view) * slip() });
  for (const on of own.filter((b) => b.building === 0)) for (const kind of BUILDINGS[on.kind].upgrades ?? []) list.push({ kind, on, worth: worthOf(kind, view, on.kind) * style.upgrades * slip() });
  if (wantsTreasury(view, incomeOf(state, player))) list.push({ kind: 'treasury', worth: 100 });
  return list;
}

function wantsTreasury(view: View, income: number): boolean {
  if (saves(view) || income <= 12) return false;
  return view.own.filter((b) => b.kind === 'treasury').length < view.style.treasury(view.minute);
}

export interface View { style: Style; enemy: Army; army: Army; own: Building[]; minute: number; legends: boolean }

function worthOf(kind: string, view: View, before?: string): number {
  const def = BUILDINGS[kind], taste = (view.style.taste[def.role] ?? 1) * (view.style.likes?.[kind] ?? 1);
  if (def.role === 'tower') return towerWorth(view) * taste;
  if (def.role === 'special') return specialWorth(kind, view) * taste;
  if (def.legend) return climbWorth(view) * taste;
  return unitWorth(kind, view, before) * taste * needOf(def, view) * varied(def, view);
}

/** One kind of soldier alone is easy to answer, so more of the same is worth less. */
function varied(def: BuildingDef, { own, style }: View): number {
  const all = goldIn(own, (d) => d.unit !== undefined);
  return all === 0 ? 1 : 1 - style.variety * (goldIn(own, (d) => d.unit === def.unit) / all);
}

/** What it does against what the enemy has, as far as this bot looks at the enemy, and against walls when nobody else is in the way. */
function unitWorth(kind: string, { style, enemy, army }: View, before?: string): number {
  const open = openness(army, enemy) * style.counters;
  const value = (k: string) => (1 - style.counters + valueAgainst(BUILDINGS[k], enemy) * style.counters) * (1 - open) + valueAgainstWalls(k) * open;
  if (!before) return value(kind);
  // An upgrade gives the new for the old, and only the difference is paid for.
  const old = costOf(before), all = costOf(kind);
  return (value(kind) * all - value(before) * old) / (all - old);
}

/** An army needs somebody in front, somebody who shoots from behind them, somebody who breaks buildings, and somebody who can shoot up. */
function needOf(def: BuildingDef, view: View): number {
  const alarm = alarmOver(def, view), front = shareOf(view.army, (u) => u.attack.range < 1.5), behind = shareOf(view.army, (u) => u.attack.range >= 1.5);
  switch (def.role) {
    case 'antiair': return shareOf(view.enemy, flies) * 4 * view.style.counters + alarm - 1;
    case 'siege': return wantsSiege(view) ? 1.6 : 0.2;
    case 'melee': case 'support': return front < 0.35 ? 1.6 : lacks(behind);
    default: return (front < 0.25 ? 0.3 : 1 / lacks(behind)) * alarm;
  }
}

/** What more of those in front is worth, by the share of the army that is behind them. */
const lacks = (behind: number) => (behind < 0.25 ? 0.4 : 1);

const flies = (u: UnitDef) => u.flying === true;

/** Nobody leaves flyers alone for long: they win by themselves against an army that cannot reach them. */
function alarmOver(def: BuildingDef, { enemy, army }: View): number {
  const flyers = shareOf(enemy, flies), up = shareOf(army, strikesUp);
  return sendsArchers(def) && up < flyers ? 1 + (flyers - up) * 2.5 : 1;
}

function wantsSiege({ style, enemy, army, own }: View): boolean {
  const most = openness(army, enemy) > 0.5 ? Math.max(0.3, style.siege) : style.siege;
  return goldIn(own, (d) => d.role === 'siege') < most * goldIn(own, () => true);
}
