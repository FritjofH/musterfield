import { Bot } from './bots/bot';
import type { Style } from './bots/plan';
import type { StyleName } from './bots/styles';
import { brokenRules } from './check';
import { Game, type Setup } from './game';

export interface BotSeat { faction: string; style: StyleName | Style }

/** No match may last longer than this; the twilight ends them all well before. */
export const LONGEST = 30 * 60 * 20;

/** Lets bots play one match to its end, one or two per team, in turn left and right. Throws when a rule breaks or the match never ends. */
export function autoplay(seed: number, seats: BotSeat[], checkEvery = 100, until = LONGEST, seen: (game: Game) => void = () => {}, rules: Setup['rules'] = {}): Game {
  const game = Game.start({ seed, seats: seats.map(({ faction }, i) => ({ team: i % 2, faction })), rules }), bots = seats.map(({ style }, i) => new Bot(game, i, style));
  while (game.state.winner === null && game.state.tick < until) {
    // All of them think before anybody acts, so that no bot can answer a move of the same moment.
    const moves = bots.map((bot) => bot.move());
    moves.forEach((move, i) => { if (move) game.dispatch(i, move); });
    game.tick();
    game.world.events.length = 0;
    if (game.state.tick % checkEvery !== 0) continue;
    seen(game);
    const broken = brokenRules(game);
    if (broken.length > 0) throw new Error(`Tick ${game.state.tick}: ${broken.join(', ')}`);
  }
  if (game.state.winner === null && until === LONGEST) throw new Error('The match never ended.');
  return game;
}
