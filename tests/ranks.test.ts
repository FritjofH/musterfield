import { expect, it } from 'vitest';
import { FACTIONS, UNITS, BUILDINGS } from '../src/factions';
import { autoplay } from '../src/sim/autoplay';
import { BASE } from '../src/sim/bots/styles';

const near = (kind: string) => UNITS[BUILDINGS[kind].unit ?? '']?.attack.range < 1.5;

/** The share of its soldiers' gold that a bot has in close combat after five minutes, when it likes one of the two kinds five times as much. */
function shareNear(faction: string, likesNear: boolean): number {
  const kinds = Object.keys(FACTIONS[faction].buildings).filter((k) => BUILDINGS[k].unit), likes = Object.fromEntries(kinds.map((k) => [k, near(k) === likesNear ? 5 : 1]));
  const { state } = autoplay(1, [{ faction, style: { ...BASE, likes } }, { faction: 'kingdom', style: 'counter' }], 200, 20 * 300), own = state.buildings.filter((b) => b.owner === 0 && BUILDINGS[b.kind].unit);
  return own.reduce((n, b) => n + (near(b.kind) ? b.gold : 0), 0) / own.reduce((n, b) => n + b.gold, 0);
}

it('a bot puts somebody in front of its shooters, and somebody who shoots behind its fighters', () => {
  const names = Object.keys(FACTIONS), mean = (likesNear: boolean) => names.reduce((n, f) => n + shareNear(f, likesNear), 0) / names.length;
  expect(mean(false)).toBeGreaterThan(0.1);
  expect(mean(true)).toBeLessThan(0.9);
  expect(mean(true)).toBeGreaterThan(0.5);
}, 30000);
