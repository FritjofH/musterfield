import { ticks } from '../data/balance';
import type { Source } from './damage';
import { type Status, isBuilding } from './state';
import type { Inflict, StatusKind } from './types';
import { defOf, type Target, type World } from './world';

/** All that a body is under, added up. */
export interface Mods { move: number; pace: number; power: number; armor: number; leech: number; health: number; blind: number; thorns: number; stunned: boolean; rooted: boolean; hexed: boolean }

const CALM: Readonly<Mods> = { move: 1, pace: 1, power: 1, armor: 0, leech: 0, health: 0, blind: 0, thorns: 0, stunned: false, rooted: false, hexed: false };
const LEAST_SPEED = 0.2;

const APPLY: Record<StatusKind, (m: Mods, value: number) => void> = {
  slow: (m, v) => { m.move -= v; m.pace -= v; },
  haste: (m, v) => { m.pace += v; },
  stun: (m) => { m.stunned = true; },
  root: (m) => { m.rooted = true; },
  poison: (m, v) => { m.health -= v; },
  regen: (m, v) => { m.health += v; },
  armor: (m, v) => { m.armor += v; },
  power: (m, v) => { m.power += v; },
  leech: (m, v) => { m.leech += v; },
  blind: (m, v) => { m.blind += v; },
  hex: (m, v) => { m.hexed = true; m.move -= v; },
  grounded: (m) => { m.rooted = true; },
  thorns: (m, v) => { m.thorns += v; },
  ward: () => {},
};
const HARMFUL: StatusKind[] = ['slow', 'stun', 'root', 'poison', 'blind', 'hex', 'grounded'];
export const isHarmful = ({ kind, value }: { kind: StatusKind; value: number }) => HARMFUL.includes(kind) || value < 0;

export function modsOf(body: Target): Readonly<Mods> {
  if (body.statuses.length === 0) return CALM;
  const mods = { ...CALM };
  for (const { kind, value } of body.statuses) APPLY[kind](mods, value);
  mods.move = Math.max(LEAST_SPEED, mods.move);
  mods.pace = Math.max(LEAST_SPEED, mods.pace);
  mods.power = Math.max(0, mods.power);
  return mods;
}

/** The same kind of status does not add up: the stronger one counts, and an equal one starts over. */
export function inflict(w: World, body: Target, { kind, value, seconds }: Inflict, by: Pick<Source, 'owner' | 'kind'>): void {
  const harms = isHarmful({ kind, value }), steady = harms ? (defOf(body).traits?.steady ?? 1) : 1;
  if (isBuilding(body) && kind !== 'stun') return;
  const status: Status = { kind, value, until: w.state.tick + ticks(seconds * steady), by: by.owner, from: by.kind };
  const at = body.statuses.findIndex((s) => s.kind === kind && isHarmful(s) === harms);
  if (at < 0) body.statuses.push(status);
  else if (Math.abs(value) > Math.abs(body.statuses[at].value)) body.statuses[at] = status;
  else if (value === body.statuses[at].value) body.statuses[at].until = Math.max(body.statuses[at].until, status.until);
}

export function forget(body: Target, tick: number): void {
  const { statuses } = body;
  for (let i = statuses.length - 1; i >= 0; i--) if (statuses[i].until <= tick) statuses.splice(i, 1);
}
