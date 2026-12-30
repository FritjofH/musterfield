import { FACTIONS } from '../factions';
import type { Match } from '../match';
import { TEAM_NAMES } from '../render/looks';

/** What to call a side: `mine` or `other` when you play, and its colour and faction when you only watch. */
export function sideName(match: Match, seat: number, mine: string, other: string): string {
  const { team, faction } = match.game.state.players[seat];
  if (match.watching) return `${TEAM_NAMES[team]} · ${FACTIONS[faction].name}`;
  return seat === match.me ? mine : other;
}
