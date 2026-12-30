import { LEGENDS_MOST, SPECIALS_MOST } from '../data/balance';
import { BUILDINGS } from '../factions';
import type { Building, GameState, Player } from './state';

export const isLegend = (kind: string) => BUILDINGS[kind].legend === true;
/** Legends have a limit of their own. */
export const isSpecial = (kind: string) => BUILDINGS[kind].role === 'special' && !isLegend(kind);

export function whyNotAfford(player: Player, kind: string): string | null {
  const { gold, timber } = BUILDINGS[kind];
  if (player.gold < gold) return 'Not enough gold.';
  return player.timber < timber ? 'Not enough timber.' : null;
}

/** Why a player cannot have this building now, wherever it would stand or whatever it would be made from, or null. */
export function whyNotYet(state: GameState, player: number, kind: string, instead?: Building): string | null {
  return whyNever(state, player, kind, instead) ?? whyNotAfford(state.players[player], kind);
}

/** Why no more of a kind may be had, however rich one is, or null. Special buildings and legends are few, and some matches have no legends. */
export function whyNever({ buildings, rules }: GameState, player: number, kind: string, instead?: Building): string | null {
  const had = (counts: (kind: string) => boolean) => buildings.filter((b) => b.owner === player && b.hp > 0 && b !== instead && counts(b.kind)).length;
  if (isLegend(kind)) return whyNoLegend(rules.legends, kind, had((k) => k === kind));
  return isSpecial(kind) && had(isSpecial) >= SPECIALS_MOST ? `You already have ${SPECIALS_MOST} special buildings, and more are not allowed.` : null;
}

function whyNoLegend(allowed: boolean, kind: string, had: number): string | null {
  if (!allowed) return 'This is a match without legends.';
  return had >= LEGENDS_MOST ? `You already have your ${BUILDINGS[kind].name}. Only one is allowed.` : null;
}
