import { expect, it } from 'vitest';
import { newBuilding } from '../src/sim/build';
import type { Game } from '../src/sim/game';
import type { Building } from '../src/sim/state';
import { rich } from './helpers';

function stand(game: Game, team: number, kind: string, x: number): Building {
  const b = newBuilding({ id: game.world.id(), owner: team, team, kind, x, y: 9, half: 1 });
  b.building = 0;
  game.world.addBuilding(b);
  return b;
}

/** Both sides have one building besides their castles, and the shell has just left the bombard. */
function fired(kind = 'bombard') {
  const game = rich(3), from = stand(game, 1, kind, 73), tower = stand(game, 0, 'watchtower', 11);
  for (let i = 0; i < 20 * 16 && game.state.shells.length === 0; i++) game.tick();
  return { game, from, tower };
}
const healthOf = (game: Game) => game.state.buildings.filter((b) => b.team === 0).reduce((sum, b) => sum + b.hp, 0);

it('a shell flies for a while before it does harm, so that one sees where it comes from', () => {
  const { game, from } = fired(), whole = healthOf(game), [shell] = game.state.shells;
  expect(shell).toMatchObject({ fromX: from.x, fromY: from.y, team: 1 });
  for (let i = 0; i < 20; i++) { game.tick(); expect(healthOf(game)).toBeGreaterThanOrEqual(whole); }
  game.takeEvents();
  while (game.state.shells.length > 0) game.tick();
  expect(game.takeEvents()).toContainEqual(expect.objectContaining({ type: 'blast', kind: 'bombard', x: shell.x, y: shell.y }));
  expect(healthOf(game)).toBeLessThan(whole);
});

it('a shell in the air lands even when what fired it is gone', () => {
  const { game, from } = fired(), whole = healthOf(game);
  from.hp = 0;
  for (let i = 0; i < 60; i++) game.tick();
  expect(game.state.shells.length).toBe(0);
  expect(healthOf(game)).toBeLessThan(whole);
});
