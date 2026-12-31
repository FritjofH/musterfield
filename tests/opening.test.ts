import { describe, expect, it } from 'vitest';
import { ticks } from '../src/data/balance';
import { Bot } from '../src/sim/bots/bot';
import type { StyleName } from '../src/sim/bots/styles';
import { Game } from '../src/sim/game';

/** The seconds at which a bot spends gold in the first minute. */
function buys(level: StyleName, rich: boolean, seed: number): { at: number[]; left: number } {
  const game = Game.start({ seed, seats: [{ team: 0, faction: 'kingdom' }, { team: 1, faction: 'undead' }], rules: { rich, legends: true } }), bot = new Bot(game, 0, level), me = game.state.players[0], at: number[] = [];
  let left = 0;
  while (game.state.tick < ticks(60)) {
    const { gold } = me, move = bot.move();
    if (move) game.dispatch(0, move);
    if (me.gold < gold) at.push(game.state.tick / ticks(1));
    if (game.state.tick === ticks(10)) left = me.gold;
    game.tick();
  }
  return { at, left };
}

describe('a rich start', () => {
  it.each(['easy', 'normal', 'hard'] as const)('is spent by a bot (%s) in the first ten seconds', (level) => {
    for (const seed of [1, 2, 3]) expect(buys(level, true, seed).left).toBeLessThan(500);
  });
  it('leaves the pauses of a bot as they are after that', () => {
    const later = buys('easy', true, 1).at.filter((s) => s > 10);
    for (let i = 1; i < later.length; i++) expect(later[i] - later[i - 1]).toBeGreaterThanOrEqual(22);
  });
  it('changes nothing for a bot in a regular match', () => {
    const { at } = buys('easy', false, 1);
    expect(at.length).toBeGreaterThan(0);
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(22);
  });
});
