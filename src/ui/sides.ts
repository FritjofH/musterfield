import { FACTIONS } from '../factions';
import type { Match } from '../match';
import { TEAM_NAMES } from '../render/looks';

const factionsOf = (match: Match, team: number) => match.game.state.players.filter((p) => p.team === team).map((p) => FACTIONS[p.faction].name).join(' and ');

/** What to call a side: `mine` or `other` when you play, and its colour and factions when you only watch. */
export function teamName(match: Match, team: number, mine: string, other: string): string {
  if (match.watching) return `${TEAM_NAMES[team]} · ${factionsOf(match, team)}`;
  return team === match.game.state.players[match.me].team ? mine : other;
}

/** What to call somebody: by name where there are names, and else by what they are to you. */
export function playerName({ me, watching, setup: { names }, game: { state: { players } } }: Match, seat: number): string {
  const { team, faction } = players[seat], people = FACTIONS[faction].name;
  if (watching) return `${TEAM_NAMES[team]} · ${people}`;
  if (seat === me) return 'You';
  return names?.[seat] ?? (names || players.length > 2 ? `Bot · ${people}` : 'They');
}

/** The names on either side, or none when nobody else plays. */
export function peopleOf({ shared, away, setup: { names }, game: { state: { teams, players } } }: Match): string[] {
  const name = (seat: number) => (names?.[seat] ? `${names[seat]}${away.has(seat) ? ' (a bot plays)' : ''}` : 'Bot');
  return shared ? teams.map((_, team) => players.flatMap((p, seat) => (p.team === team ? [name(seat)] : [])).join(' · ')) : [];
}
