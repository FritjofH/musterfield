import type { App } from './app';
import { FACTIONS } from './factions';
import { newBuilding } from './sim/build';
import { spawnUnit } from './sim/spawn';

/** Lines up everything that a faction has, to judge how it looks: `?show=kingdom`. For development only. */
export async function show(app: App, faction: string): Promise<void> {
  await app.start({ seed: 1, seats: [{ team: 0, faction }, { team: 1, faction }], bots: [null, 'easy'] });
  app.match.paused = true;
  const { world } = app.match.game, { units, buildings } = FACTIONS[faction];
  Object.keys(units).forEach((kind, i) => { for (const team of [0, 1]) spawnUnit(world, kind, team, 32 + i * 2.2, team === 0 ? 15 : 17.5); });
  [...Object.keys(buildings), 'treasury'].forEach((kind, i) => { for (const team of [0, 1]) { const b = newBuilding({ id: world.id(), owner: team, team, kind, x: 29 + i * 2.6, y: team === 0 ? 11 : 21, half: 1 }); b.building = 0; world.addBuilding(b); } });
  app.view.field.goTo(40, 16, 22, true);
}
