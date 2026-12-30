import { UNITS } from '../factions';
import type { Game } from './game';
import type { GameState } from './state';
import { gap } from './world';

const sound = (n: number) => Number.isFinite(n);

const RULES: [string, (s: GameState, game: Game) => boolean][] = [
  ['nobody owes gold or timber', (s) => s.players.every((p) => p.gold >= -1e-6 && p.timber >= -1e-6 && sound(p.gold))],
  ['every id is used once', (s) => new Set([...s.units, ...s.buildings].map(({ id }) => id)).size === s.units.length + s.buildings.length],
  ['all units are on the board', (s, { world: { board } }) => s.units.every((u) => u.x >= 0 && u.y >= 0 && u.x <= board.width && u.y <= board.height)],
  ['health is sound', (s) => [...s.units, ...s.buildings].every((b) => sound(b.hp) && b.hp > 0 && b.hp <= b.most + 1e-6 || b.kind === 'castle')],
  ['mana is sound', (s) => s.units.every((u) => u.mana >= 0 && u.mana <= (UNITS[u.kind].mana?.most ?? 0) + 1e-6)],
  ['buildings stand on their own ground', (s, { world: { ground } }) => s.buildings.every((b) => ground.at(b.x, b.y) === b.id)],
  ['nobody is walled in', (s, { world: { ground, flows } }) => s.units.every((u) => UNITS[u.kind].flying || ground.at(u.x, u.y) !== 0 || flows.every((flow) => flow.leads(u.x, u.y)))],
  ['the list of bodies is right', (s, { world: { byId } }) => byId.size === s.units.length + s.buildings.length && s.units.every((u) => byId.get(u.id) === u)],
  ['no shot flies for ever', (s) => s.shots.length < 3000],
  ['units do not stand on each other', (s) => heaps(s) <= s.units.length * 0.1 + 4],
];

/** How many ground units have most of their body inside another. */
function heaps(s: GameState): number {
  const ground = s.units.filter((u) => !UNITS[u.kind].flying);
  if (s.tick % 200 !== 0) return 0;
  return ground.filter((a) => ground.some((b) => a.id < b.id && gap(a.x, a.y, 0, b) < -0.25)).length;
}

/** The rules of the game that do not hold. It should be empty. */
export const brokenRules = (game: Game): string[] => RULES.filter(([, holds]) => !holds(game.state, game)).map(([name]) => name);
