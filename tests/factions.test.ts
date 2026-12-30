import { describe, expect, it } from 'vitest';
import { BUILDINGS, FACTIONS, menuOf, UNITS } from '../src/factions';
import { autoplay } from '../src/sim/autoplay';
import { traitLines } from '../src/ui/describe';

const all = Object.values(FACTIONS);

it('no two factions use the same key', () => {
  for (const what of ['units', 'buildings'] as const) {
    const keys = all.flatMap((f) => Object.keys(f[what]));
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  }
});

describe.each(all.map((f) => [f.name, f] as const))('%s', (_, faction) => {
  const units = Object.values(faction.units), buildings = Object.values(faction.buildings);
  it('has a menu that fits the number keys', () => expect(menuOf(faction.id).length).toBeLessThanOrEqual(9 + 5));
  it('has every role that an army needs', () => {
    const roles = [...units, ...buildings].map((d) => d.role);
    for (const role of ['melee', 'ranged', 'siege', 'air', 'caster', 'tower', 'special'] as const) expect(roles, role).toContain(role);
  });
  it('can hit flyers early', () => expect(menuOf(faction.id).some((k) => BUILDINGS[k].gold <= 200 && UNITS[BUILDINGS[k].unit ?? '']?.attack.hits.air)).toBe(true));
  it('has a good answer to every common armour', () => {
    const types = new Set(units.map((u) => u.attack.type));
    for (const type of ['normal', 'pierce', 'magic', 'siege'] as const) expect(types, type).toContain(type);
  });
  it('names units and upgrades that exist', () => {
    const upgrades = buildings.flatMap((b) => b.upgrades ?? []), sent = buildings.flatMap((b) => (b.unit ? [b.unit] : []));
    for (const u of upgrades) expect(faction.buildings[u]?.upgradeOnly, u).toBe(true);
    for (const b of Object.keys(faction.buildings).filter((k) => faction.buildings[k].upgradeOnly)) expect(upgrades, b).toContain(b);
    for (const u of sent) expect(Object.keys(faction.units)).toContain(u);
    const made = units.flatMap((u) => [u.traits?.convert, ...(u.traits?.spells ?? []).map((s) => s.raise)]).filter((k) => k && k !== 'ally');
    for (const k of made) expect(Object.keys(faction.units)).toContain(k);
  });
  it('tells about everything in words', () => {
    for (const d of [...units, ...buildings]) { expect(d.name && d.text).toBeTruthy(); expect(traitLines(d.traits).join()).not.toMatch(/undefined|NaN/); }
  });
  it('plays a match to its end without breaking a rule', () => {
    for (const seed of [1, 2]) expect(autoplay(seed, [{ faction: faction.id, style: 'counter' }, { faction: 'kingdom', style: 'counter' }], 20).state.winner).not.toBeNull();
  });
});
