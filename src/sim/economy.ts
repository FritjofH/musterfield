import { BASE_INCOME, INCOME_EVERY, TAX_LEAST_KEPT, TAX_STEP, ticks, TREASURY_FADE } from '../data/balance';
import { BUILDINGS } from '../factions';
import type { GameState, Player } from './state';
import type { World } from './world';

/** What is left of an income after tax. The more one has, the less of the last part is kept. */
export function taxed(income: number): number {
  let kept = 0;
  for (let step = 0, left = income; left > 0; step++, left -= TAX_STEP) kept += Math.min(TAX_STEP, left) * Math.max(TAX_LEAST_KEPT, 1 - step / 10);
  return kept;
}

/** Income before tax. */
export function rawIncome(state: GameState, player: number): number {
  let income = BASE_INCOME, treasuries = 0;
  for (const b of state.buildings) if (b.owner === player && b.building === 0) {
    income += b.income;
    if (BUILDINGS[b.kind].treasury) treasuries++;
  }
  let share = 1;
  for (let i = 0, more = BUILDINGS.treasury.treasury ?? 0; i < treasuries; i++, more *= 1 - TREASURY_FADE) share += more;
  return income * share;
}

export const incomeOf = (state: GameState, player: number) => taxed(rawIncome(state, player));

export function earn(player: Player, gold: number): void {
  player.gold += gold;
  player.earned += gold;
}

export function payIncome(w: World): void {
  if (w.state.tick % ticks(INCOME_EVERY) !== 0) return;
  w.state.players.forEach((player, i) => {
    const gold = Math.round(incomeOf(w.state, i) * 10) / 10;
    earn(player, gold);
    w.events.push({ type: 'income', player: i, gold });
  });
}
