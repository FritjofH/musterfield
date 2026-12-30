import { UNITS } from '../factions';
import { aidOf } from './aid';
import type { Building, Spot, Unit } from './state';
import { inflict } from './status';
import type { World } from './world';

export function spawnUnit(w: World, kind: string, owner: number, x: number, y: number): Unit {
  const def = UNITS[kind], { team } = w.state.players[owner], face = team === 0 ? 1 : -1;
  const unit: Unit = {
    id: w.id(), kind, owner, team, x, y, ox: x, oy: y, fx: face, fy: 0, hp: def.hp, most: def.hp, statuses: [], target: 0, cool: 0, swing: -1,
    mana: def.mana?.start ?? 0, spells: (def.traits?.spells ?? []).map(() => 0), hidden: def.traits?.stealth !== undefined, moving: false, stuck: 0, shunned: 0, shunUntil: 0,
    rested: (def.traits?.moments ?? []).map(() => 0), ramp: 0, rampOn: 0, ends: 0, weak: 1, copied: false,
  };
  w.addUnit(unit);
  return unit;
}

/** The free cell beside a building from which the enemy is nearest. */
export function doorOf(w: World, b: Building): Spot {
  const flow = w.flows[w.state.teams.length - 1 - b.team], edge = b.half + 1;
  let best = { x: b.x, y: b.y }, least = Infinity;
  for (let r = b.y - edge; r < b.y + edge; r++) for (let c = b.x - edge; c < b.x + edge; c++) {
    if (w.ground.at(c, r) !== 0) continue;
    const far = flow.far[c + r * w.ground.width];
    if (far < least) { least = far; best = { x: c + 0.5, y: r + 0.5 }; }
  }
  return best;
}

export function spawnFrom(w: World, b: Building, kind: string): void {
  const at = UNITS[kind].flying ? b : doorOf(w, b);
  const unit = spawnUnit(w, kind, b.owner, at.x, at.y);
  for (const { toughen = 0, inflict: list = [] } of aidOf(w, b).newborn) {
    unit.most += toughen;
    unit.hp += toughen;
    for (const status of list) inflict(w, unit, status, b.owner);
  }
  w.events.push({ type: 'spawn', id: unit.id, from: b.id });
}
