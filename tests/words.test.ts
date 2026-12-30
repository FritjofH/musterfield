import { expect, it } from 'vitest';
import { deedLines, sendsWords, traitLines } from '../src/ui/describe';
import type { BuildingDef, Traits } from '../src/sim/types';

const HOUSE: BuildingDef = { name: 'House', text: '', role: 'special', gold: 1, timber: 0, yields: 0, hp: 1, armor: 0, buildTime: 0 };
const TRAITS: Traits = {
  hunts: 1.5, line: { length: 3, width: 1, share: 0.5 }, ramp: { add: 5, most: 50 }, guard: { block: 8, thorns: 0.3 }, crit: { chance: 0.2, times: 0.5 }, stealth: 0,
  auras: [{ radius: 4, side: 'enemy', kind: 'slow', value: 0.2, only: 'air' }],
  procs: [{ chance: 0.2, summon: { unit: 'copy', weak: 0.5, lasts: 9 } }, { chance: 1, radius: 1, lasts: 3, damage: 9 }, { chance: 0.5, chain: { targets: 4, loss: 0.1 }, damage: 40 }],
  spells: [{ name: 'Net', cooldown: 8, mana: 0, range: 7, aim: 'flyer', times: 5, inflict: [{ kind: 'grounded', value: 1, seconds: 5 }] }, { name: 'Beam', cooldown: 8, mana: 0, range: 7, aim: 'enemy', line: { length: 6, width: 1, share: 1 }, damage: 90 }],
  moments: [{ when: 'death', to: 'self', summon: { unit: 'militia', count: 2 } }, { when: 'struck', to: 'other', near: 1.5, chance: 0.4, rests: 3, damage: 20 }, { when: 'struck', to: 'self', leap: 4 }, { when: 'kill', to: 'foes', radius: 2, inflict: [{ kind: 'blind', value: 0.5, seconds: 3 }] }],
};

it('tells every new trait in words', () => expect(traitLines(TRAITS)).toMatchInlineSnapshot(`
  [
    "Does 50% more damage to flyers.",
    "Blows go on through all in a line of 3 cells, for 50%.",
    "Each further blow at the same target does 5 more, up to 50.",
    "Stops 8 of every blow.",
    "Gives back 30% of melee damage.",
    "20% of attacks do only 50% of the damage.",
    "Unseen until it strikes.",
    "Enemies in the air within 4 cells: slows by 20%.",
    "20% chance: calls up a copy at 50% strength for 9 s.",
    "100% chance on all within 1 cells for 3 s: 9 spell damage a second.",
    "50% chance: 40 spell damage that jumps to 4 enemies.",
    "Net every 8 s on 5 flyers at once: pulls flyers to the ground for 5 s.",
    "Beam every 8 s on all in a line of 6 cells: 90 spell damage.",
    "When it dies: calls up 2 Militia.",
    "When it is struck from nearby (40% chance), on whoever struck: 20 spell damage, at most every 3 s.",
    "When it is struck: leaps back.",
    "When it kills, on enemies within 2 cells: blinds, so that 50% of blows miss for 3 s.",
  ]
`));

it('tells what buildings do in words', () => {
  const say = (more: Partial<BuildingDef>) => deedLines({ ...HOUSE, ...more });
  expect([
    say({ deed: { every: 20, aim: 'enemy', turns: true } }), say({ deed: { every: 20, aim: 'enemy', wave: 6, damage: 90, only: 'ground' } }), say({ deed: { every: 20, aim: 'enemy', kills: true, kin: true } }),
    say({ deed: { every: 20, aim: 'enemy', lots: [{ weight: 1, damage: 100 }, { weight: 3 }] } }), say({ deed: { every: 20, aim: 'ally', kills: true, hurries: 5 } }), say({ deed: { every: 20, aim: 'home', summon: { unit: 'militia', count: 3, lasts: 20 } } }),
    say({ boost: { radius: 5, hurry: 0.2, power: 0.3, armor: 4, newborn: { toughen: 40 } } }), say({ grants: [{ when: 'death', to: 'self', summon: { unit: 'copy' } }] }),
    [sendsWords({ ...HOUSE, unit: 'militia', with: ['militia'] }), sendsWords({ ...HOUSE, unit: 'militia', or: ['trebuchet'] }), sendsWords({ ...HOUSE, unit: 'militia' })],
  ].flat()).toMatchInlineSnapshot(`
    [
      "Every 20 s, a random enemy: makes it change sides.",
      "Every 20 s, a random enemy on the ground, a wave 6 cells wide rolls through: 90 spell damage.",
      "Every 20 s, a random enemy and all of its kind: kills outright.",
      "Every 20 s, a random enemy: one of these: 25% 100 spell damage; 75% nothing.",
      "Every 20 s, one of yours: kills outright, your other special buildings wait 5 s less.",
      "Every 20 s, at its door: calls up 3 Militia for 20 s.",
      "Your buildings within 5 cells: special ones wait 20% less, towers do 30% more damage, 4 armour, new soldiers have 40 more health.",
      "All your soldiers: When it dies: calls up a copy.",
      "2 × Militia",
      "one of Militia, Trebuchet",
      "a Militia",
    ]
  `);
});
