import { expect, it } from 'vitest';
import { Heat } from '../src/audio/heat';

const during = (heat: Heat, seconds: number, rate: number, siege = false) => { const seen: boolean[] = []; for (let t = 0; t < seconds; t += 0.05) seen.push(heat.feel(rate * 0.05, siege, 0.05)); return seen; };
const turns = (seen: boolean[]) => seen.filter((v, i) => i > 0 && v !== seen[i - 1]).length;

it('turns to battle when the fighting swells, and calms down after it', () => {
  const heat = new Heat();
  during(heat, 60, 100);
  during(heat, 30, 20);
  expect(heat.battle).toBe(false);
  during(heat, 12, 900);
  expect(heat.battle).toBe(true);
  during(heat, 40, 50);
  expect(heat.battle).toBe(false);
});

it('turns to battle at once when a castle is struck', () => {
  const heat = new Heat();
  during(heat, 25, 10);
  expect(heat.battle).toBe(false);
  heat.feel(10, true, 0.05);
  expect(heat.battle).toBe(true);
});

it('does not flicker, and stands still while the match does', () => {
  const heat = new Heat(), seen: boolean[] = [];
  for (let i = 0; i < 60; i++) seen.push(...during(heat, 2, i % 2 ? 900 : 0));
  expect(turns(seen)).toBeLessThanOrEqual(5);
  const { battle } = heat;
  for (let i = 0; i < 100; i++) heat.feel(0, false, 0);
  expect(heat.battle).toBe(battle);
});
