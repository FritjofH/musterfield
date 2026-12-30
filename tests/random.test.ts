import { expect, it } from 'vitest';
import { BUILDINGS } from '../src/factions';
import { brokenRules } from '../src/sim/check';
import type { Command } from '../src/sim/command';
import { readCommand } from '../src/sim/command';
import { fingerprint } from '../src/sim/fingerprint';
import { random } from '../src/sim/state';
import { rich } from './helpers';

const kinds = [...Object.keys(BUILDINGS), 'nonsense'];

it.each([1, 2, 3])('3000 random commands break no rule, and a refused one changes nothing (%i)', (seed) => {
  const game = rich(seed), dice = { rng: seed * 99 }, upTo = (n: number) => Math.floor(random(dice) * n), pick = <T>(list: T[]) => list[upTo(list.length)];
  const any = (): Command => pick<() => Command>([
    () => ({ type: 'build', kind: pick(kinds), x: upTo(44) * 2 - 1, y: upTo(18) * 2 - 1 }), () => ({ type: 'build', kind: pick(kinds), x: upTo(90) - 3, y: upTo(36) - 2 }),
    () => ({ type: 'upgrade', id: pick(game.state.buildings).id, kind: pick(kinds) }), () => ({ type: 'sell', id: upTo(4) ? -1 : pick(game.state.buildings).id }),
    () => ({ type: 'rescue', x: upTo(84), y: upTo(32) }),
  ])();
  for (let i = 0; i < 3000 && game.state.winner === null; i++) {
    const before = i % 10 === 0 ? fingerprint(game.state) : '', refused = game.dispatch(upTo(3), any());
    if (refused && before) expect(fingerprint(game.state)).toBe(before);
    if (i % 3 === 0) game.tick();
    if (i % 60 === 0) expect(brokenRules(game)).toEqual([]);
  }
});

it('commands from outside are read with care', () => {
  expect(readCommand({ type: 'build', kind: 'musterHall', x: 3, y: 5, more: 1 })).toEqual({ type: 'build', kind: 'musterHall', x: 3, y: 5 });
  for (const bad of [null, 3, 'build', {}, { type: 'constructor' }, { type: 'build', kind: 4, x: 1, y: 1 }, { type: 'rescue', x: NaN, y: 1 }, { type: 'sell' }]) expect(readCommand(bad)).toBeNull();
});
