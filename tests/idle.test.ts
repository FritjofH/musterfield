import { describe, expect, it } from 'vitest';
import { FACTIONS } from '../src/factions';
import { Bot } from '../src/sim/bots/bot';
import { Game } from '../src/sim/game';

describe.each(Object.keys(FACTIONS))('the hard bot as %s', (faction) => {
  it('makes short work of somebody who builds nothing', () => {
    const game = Game.start({ seed: 4, seats: [{ faction: 'kingdom', team: 0 }, { faction, team: 1 }] }), bot = new Bot(game, 1, 'hard');
    while (game.state.winner === null && game.state.tick < 1200 * 15) {
      const command = bot.move();
      if (command) game.dispatch(1, command);
      game.tick();
    }
    expect(game.state.winner).toBe(1);
    expect(game.state.tick / 1200).toBeLessThan(9);
  });
});
