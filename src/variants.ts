import { FACTIONS } from './factions';
import type { MatchSetup } from './match';
import { type Level, LEVELS } from './net/messages';

export interface Rival { faction: string; level: Level }
/** What a player chooses before a match. `others` are the bots of the other seats: first the opponent, then a partner and a second opponent for two against two. */
export interface Start { size: 2 | 4; mine: string; others: [Rival, Rival, Rival]; rounds: 1 | 3; rich: boolean; legends: boolean }
/** Choices that stand in for a faction: one by lot, or the same as the player's own. */
export const ANY = 'any', SAME = 'same';
const SOMEBODY: Rival = { faction: ANY, level: 'easy' };
export const PLAIN: Start = { size: 2, mine: 'kingdom', others: [SOMEBODY, SOMEBODY, SOMEBODY], rounds: 1, rich: false, legends: true };

const partOf = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});
const oneOf = <T>(v: unknown, known: readonly T[], otherwise: T): T => (known.includes(v as T) ? (v as T) : otherwise);

function readRival(v: unknown): Rival {
  const { faction, level } = partOf(v);
  return { faction: oneOf(faction, [...Object.keys(FACTIONS), ANY, SAME], ANY) as string, level: oneOf(level, LEVELS, SOMEBODY.level) };
}

/** Makes sense of what was remembered, also by older versions, which knew only one opponent. */
export function readStart(v: unknown): Start {
  const { size, mine, others, level, theirs, rounds, rich, legends } = partOf(v), list: unknown[] = Array.isArray(others) ? others : [{ faction: theirs, level }];
  return {
    size: oneOf(size, [2, 4] as const, 2), mine: oneOf(mine, [...Object.keys(FACTIONS), ANY], PLAIN.mine) as string, others: [readRival(list[0]), readRival(list[1]), readRival(list[2])],
    rounds: oneOf(rounds, [1, 3] as const, 1), rich: rich === true, legends: legends !== false,
  };
}

/** The match that somebody chose. Whatever is left to chance is drawn anew each time. */
export function setupOf({ size, mine, others, rich, legends }: Start, seed: number, chance: () => number = Math.random): MatchSetup {
  const all = Object.keys(FACTIONS), drawn = (choice: string) => (choice === ANY ? all[Math.floor(chance() * all.length)] : choice in FACTIONS ? choice : all[0]);
  const own = drawn(mine), rivals = others.slice(0, size - 1);
  const factions = [own, ...rivals.map(({ faction }) => (faction === SAME ? own : drawn(faction)))];
  return { seed, seats: factions.map((faction, seat) => ({ team: seat % 2, faction })), rules: { rich, legends }, bots: [null, ...rivals.map((r) => r.level)] };
}

/** One round or several. Whoever has won more than half of them has won. */
export class Series {
  readonly wins = [0, 0];

  constructor(readonly rounds: number) {}

  add(team: number): void { this.wins[team]++; }
  get winner(): number | null { const team = this.wins.findIndex((n) => n > this.rounds / 2); return team < 0 ? null : team; }
  /** Which round it is, or will be next. */
  get round(): number { return this.wins[0] + this.wins[1] + 1; }
}
