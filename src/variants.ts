import { FACTIONS } from './factions';
import type { MatchSetup } from './match';
import type { StyleName } from './sim/bots/styles';

/** What a player chooses before a match. */
export interface Start { level: StyleName; mine: string; theirs: string; rounds: 1 | 3; rich: boolean; legends: boolean }
/** Choices that stand in for a faction: one by lot, or the same as the other side. */
export const ANY = 'any', SAME = 'same';
export const PLAIN: Start = { level: 'easy', mine: 'kingdom', theirs: ANY, rounds: 1, rich: false, legends: true };

/** The match that somebody chose. Whatever is left to chance is drawn anew each time. */
export function setupOf({ level, mine, theirs, rich, legends }: Start, seed: number, chance: () => number = Math.random): MatchSetup {
  const all = Object.keys(FACTIONS), drawn = (choice: string) => (choice === ANY ? all[Math.floor(chance() * all.length)] : choice in FACTIONS ? choice : all[0]);
  const own = drawn(mine), enemy = theirs === SAME ? own : drawn(theirs);
  return { seed, seats: [own, enemy].map((faction, team) => ({ team, faction })), rules: { rich, legends }, bots: [null, level] };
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
