import { ticks } from '../data/balance';
import { UNITS } from '../factions';
import { hurt, type Source } from './damage';
import { spawnUnit } from './spawn';
import { isBuilding, type Spot, type Unit } from './state';
import { inflict, isHarmful } from './status';
import type { Effect, Summon } from './types';
import { type Target, unitDef, type World } from './world';

const isLegend = (unit: Unit) => unitDef(unit).traits?.legend === true;
/** Soldiers that are no legends can be killed at once and made to change sides. */
const isCommon = (body: Target): body is Unit => !isBuilding(body) && !isLegend(body);
/** Copies are never copied again, and nobody who is only there for a while. */
const mayBeCopied = (body: Target): body is Unit => isCommon(body) && !body.copied && body.ends === 0;

/** Where the first, second and further bodies appear around a place. */
const PLACES = [[0, 0], [0.7, 0.4], [-0.6, 0.6], [0.5, -0.7], [-0.7, -0.4], [1.2, -0.2], [-0.1, 1.2]];

/** Who does something to whom. */
export interface Act { by: Source; to: Target; /** Whom a copy looks like, when that is not `to`. */ like?: Target }

type Steps = { [K in keyof Effect]?: (w: World, act: Act, value: NonNullable<Effect[K]>) => void };

/** What may kill comes first. */
const HARM: Steps = {
  damage: (w, { by, to }, damage) => { hurt(w, to, damage, 'spell', by); },
  burns: burn,
  kills: (w, { by, to }) => { if (isCommon(to)) hurt(w, to, to.hp * 10, 'chaos', by); },
};
/** What is done only to somebody who is still alive. */
const CHANGE: Steps = {
  heal: (_, { to }, heal) => { to.hp = Math.min(to.most, to.hp + heal); },
  purge: (_, { by, to }) => { to.statuses = to.statuses.filter((s) => isHarmful(s) !== (by.team === to.team)); },
  turns: (w, { by, to }) => { if (isCommon(to)) turn(w, by, to); },
  inflict: (w, { by, to }, list) => { for (const status of list) inflict(w, to, status, by.owner); },
};
const inOrder = (steps: Steps) => Object.entries(steps) as [keyof Effect, (w: World, act: Act, value: unknown) => void][];
const HARMS = inOrder(HARM), CHANGES = inOrder(CHANGE);

/** Does all that an effect does to one body. */
export function work(w: World, act: Act, effect: Effect): void {
  const { to } = act;
  for (const [what, step] of HARMS) if (effect[what]) step(w, act, effect[what]);
  if (to.hp > 0) for (const [what, step] of CHANGES) if (effect[what]) step(w, act, effect[what]);
  if (effect.summon) answer(w, act, effect.summon);
}

function answer(w: World, { by, to, like = to }: Act, call: Summon): void {
  const spared = call.ifKilled === true && to.hp > 0;
  if (!spared) summon(w, by, to, { ...call, like });
}

function burn(w: World, { by, to }: Act, { most, times }: NonNullable<Effect['burns']>): void {
  if (isBuilding(to)) return;
  const burnt = Math.min(to.mana, most);
  to.mana -= burnt;
  if (burnt > 0) hurt(w, to, burnt * times, 'spell', by);
}

/** From now on it fights for the other side. */
function turn(w: World, { owner, team }: Source, unit: Unit): void {
  Object.assign(unit, { owner, team, target: 0, swing: -1 });
  w.events.push({ type: 'turned', id: unit.id, x: unit.x, y: unit.y });
}

/** Calls up bodies around a place. */
export function summon(w: World, by: Source, at: Spot, call: Summon & { like?: Target }): void {
  const model = call.unit === 'copy' && call.like && mayBeCopied(call.like) ? call.like : null, kind = model?.kind ?? call.unit;
  if (!UNITS[kind]) return;
  for (let i = 0; i < (call.count ?? 1); i++) {
    const born = spawnUnit(w, kind, by.owner, ...placeOf(w, at, i));
    born.weak = call.weak ?? 1;
    born.ends = call.lasts ? w.state.tick + ticks(call.lasts) : 0;
    if (model) resemble(born, model);
    w.events.push({ type: 'spawn', id: born.id, from: by.id });
  }
}

/** Whoever stands up again from death does so with half of its health. */
const resemble = (born: Unit, { most, hp }: Unit) => Object.assign(born, { copied: true, most, hp: hp > 0 ? hp : most / 2 });

function placeOf({ board }: World, { x, y }: Spot, i: number): [number, number] {
  const [dx, dy] = PLACES[i % PLACES.length];
  return [inside(x + dx, board.width), inside(y + dy, board.height)];
}
const inside = (at: number, size: number) => Math.max(0.4, Math.min(size - 0.4, at));

/** Whether an effect would do anything to this one. */
export function suits(effect: Effect, team: number, body: Target): boolean {
  if (isBuilding(body)) return true;
  if (effect.summon?.unit === 'copy' && !mayBeCopied(body)) return false;
  return !isSpared(effect, body) && (doesMore(effect) || findsSomething(effect, team, body));
}

const isSpared = ({ kills, turns }: Effect, body: Unit) => (kills ?? turns ?? false) && isLegend(body);
const doesMore = ({ damage, heal, inflict: list, purge, burns }: Effect) => [damage, heal, list].some(Boolean) || !(purge ?? burns);
const findsSomething = ({ purge, burns }: Effect, team: number, body: Unit) => (purge === true && body.statuses.some((s) => isHarmful(s) === (body.team === team))) || (burns !== undefined && body.mana > 0);
