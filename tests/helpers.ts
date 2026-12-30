import { Game } from '../src/sim/game';

export const duel = (seed = 1) => Game.start({ seed, seats: [{ team: 0, faction: 'kingdom' }, { team: 1, faction: 'kingdom' }] });

export function run(game: Game, seconds: number): void {
  for (let i = 0; i < seconds * 20; i++) game.tick();
}

export function rich(seed = 1): Game {
  const game = duel(seed);
  for (const p of game.state.players) { p.gold = 1e6; p.timber = 1e6; }
  return game;
}
