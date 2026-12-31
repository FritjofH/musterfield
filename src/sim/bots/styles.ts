import { ticks } from '../../data/balance';
import type { GameState } from '../state';
import type { Style } from './plan';

export const BASE: Style = { counters: 0.6, treasury: (m) => (m > 5 ? 1 + Math.floor((m - 5) / 4) : 0), towers: 2, siege: 0.2, upgrades: 1.2, taste: {}, variety: 0.9, every: 1, rest: 0, slips: 0.15, rescueAt: 10 };

/** Strategies to measure the game with, and the three levels that people play against. */
export const STYLES = {
  /** All gold into soldiers that fight at once. */
  rush: { ...BASE, counters: 0.7, treasury: () => 0, siege: 0.25, upgrades: 0.9, taste: { melee: 1.4, ranged: 1.2 } },
  /** Treasuries early, and towers until they pay off. */
  economy: { ...BASE, treasury: (m: number) => (m > 2 ? 1 + Math.floor(m / 3) : 0), towers: 3 },
  /** Always the best answer to what the enemy sends. */
  counter: { ...BASE, counters: 1, slips: 0.05 },
  /** The strongest upgrades and flyers. */
  air: { ...BASE, taste: { air: 1.5, antiair: 1.2 } },
  /** Towers and shells. */
  fortress: { ...BASE, towers: 5, siege: 0.3, taste: { siege: 1.3 } },
  /** Mostly engines, behind a thin line. */
  siege: { ...BASE, siege: 0.65, variety: 0.2, taste: { siege: 4 } },
  easy: { ...BASE, counters: 0, variety: 0, treasury: () => 0, every: 5, rest: 22, slips: 0.9, upgrades: 0.6, rescueAt: Infinity },
  normal: { ...BASE, counters: 0.25, variety: 0.4, every: 3, rest: 9, slips: 0.4, upgrades: 1, rescueAt: 14 },
  hard: { ...BASE, counters: 1, every: 0.5, slips: 0.03, rescueAt: 9 },
} satisfies Record<string, Style>;

export type StyleName = keyof typeof STYLES;

/** The seconds in which a bot spends a rich start without its pauses, and how often it looks at the match meanwhile. */
const OPENING = 10, HASTE = 0.5;

export const paceOf = (style: Style, { tick, rules }: GameState): Pick<Style, 'every' | 'rest'> =>
  rules.rich && tick < ticks(OPENING) ? { every: Math.min(HASTE, style.every), rest: 0 } : style;
