import { expect, it } from 'vitest';
import { FACTIONS } from '../src/factions';
import { autoplay } from '../src/sim/autoplay';

const PARTS = 4;

/** Plays whole matches with every fourth faction. They are divided over files, because files run at the same time. */
export function playsOut(part: number): void {
  it.each(Object.keys(FACTIONS).filter((_, i) => i % PARTS === part))('%s plays matches to their end without breaking a rule', (faction) => {
    for (const seed of [1, 2]) expect(autoplay(seed, [{ faction, style: 'counter' }, { faction: 'kingdom', style: 'counter' }], 20).state.winner).not.toBeNull();
  });
}
