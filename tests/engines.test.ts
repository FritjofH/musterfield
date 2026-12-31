import { describe, expect, it } from 'vitest';
import { armorShare, DAMAGE } from '../src/data/damage';
import { UNITS } from '../src/factions';

const ARMORS = ['light', 'medium', 'heavy', 'unarmored'] as const;
const engines = Object.entries(UNITS).filter(([, u]) => u.role === 'siege' && u.attack.range > 5);

describe('engines far behind the front', () => {
  it('do little to soldiers and much to buildings', () => {
    for (const armor of ARMORS) expect(DAMAGE.siege[armor], armor).toBeLessThanOrEqual(0.5);
    expect(DAMAGE.siege.fortified).toBeGreaterThan(1.6);
  });
  it.each(engines)('%s does less with what it leaves behind than with the hit itself', (_, { attack, traits }) => {
    const hit = ((attack.damage[0] + attack.damage[1]) / 2) * DAMAGE.siege.medium * armorShare(4);
    for (const { chance, damage = 0, lasts = 1 } of traits?.procs ?? []) expect(chance * damage * lasts).toBeLessThan(hit);
  });
});
