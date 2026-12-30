import { SPECIALS_MOST } from '../../data/balance';
import { BUILDINGS } from '../../factions';
import { isLegend, isSpecial } from '../limits';
import type { Building } from '../state';
import type { View } from './plan';

/** Minutes after which it saves for a legendary building, builds one, and climbs to a legendary soldier. */
const SAVES_AT = 7.5, BUILDS_AT = 8, CLIMBS_AT = 7, SPECIALS_AT = 5;

const count = (own: Building[], counts: (kind: string) => boolean) => own.filter((b) => counts(b.kind)).length;
const isMonument = (kind: string) => isLegend(kind) && BUILDINGS[kind].role === 'special';

/** Whether it keeps its timber for a legend. */
export const saves = ({ own, minute, legends }: View) => legends && minute > SAVES_AT && count(own, isMonument) === 0;

/** Towers come one by one, as the enemy grows. */
export function towerWorth(view: View): number {
  const wanted = view.style.towers * Math.min(1, view.minute / 8) - 0.5;
  return !saves(view) && count(view.own, (k) => BUILDINGS[k].role === 'tower') < wanted ? 2 : 0;
}

/** Special buildings one by one, each kind once before any comes twice, and a legend when the match has gone on for a while. */
export function specialWorth(kind: string, view: View): number {
  const { own, minute } = view, had = count(own, (k) => k === kind);
  if (isLegend(kind)) return minute > BUILDS_AT && had === 0 ? 4 : 0;
  const waits = saves(view) || minute <= SPECIALS_AT;
  return !waits && count(own, isSpecial) < Math.min(SPECIALS_MOST, minute / 4) ? 3 / (1 + had) : 0;
}

export const climbWorth = ({ minute }: View) => (minute > CLIMBS_AT ? 3 : 0);
