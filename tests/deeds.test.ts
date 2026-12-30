import { limitWord } from '../src/ui/words';
import { describe, expect, it } from 'vitest';
import { LEGENDS_MOST, SPECIALS_MOST } from '../src/data/balance';
import { BUILDINGS, FACTIONS, UNITS } from '../src/factions';
import { newBuilding } from '../src/sim/build';
import { perform } from '../src/sim/deeds';
import type { Game } from '../src/sim/game';
import { spawnUnit } from '../src/sim/spawn';
import type { Deed } from '../src/sim/types';
import { rich, run } from './helpers';

/** One finished building of the first player, and what it does right now. */
function doing(deed: Omit<Deed, 'every'>, game = rich(4)) {
  const b = newBuilding({ id: game.world.id(), owner: 0, team: 0, kind: 'bombard', x: 11, y: 5, half: 1 });
  b.building = 0;
  game.world.addBuilding(b);
  return { game, now: () => { game.world.hash.fill(game.state.units); return perform(game.world, b, { every: 5, ...deed } as Deed); } };
}
const at = (game: Game, kind: string, owner: number, x: number, y = 16) => spawnUnit(game.world, kind, owner, x, y);

describe('what special buildings do', () => {
  it('waits when there is nobody to do it to', () => {
    expect(doing({ aim: 'enemy', damage: 100 }).now()).toBe(false);
    expect(doing({ aim: 'hurtAlly', heal: 100 }).now()).toBe(false);
  });
  it('hurts enemies in a circle, never its own soldiers', () => {
    const { game, now } = doing({ aim: 'enemy', radius: 2, damage: 100 }), foes = [at(game, 'militia', 1, 40), at(game, 'militia', 1, 41)], own = at(game, 'militia', 0, 40.5, 16.5);
    expect(now()).toBe(true);
    for (const foe of foes) expect(foe.hp).toBeLessThan(foe.most);
    expect(own.hp).toBe(own.most);
  });
  it('finds flyers only, when it is made for them', () => {
    const { game, now } = doing({ aim: 'flyer', damage: 100 }), walks = at(game, 'militia', 1, 40), flies = at(game, 'skyrider', 1, 50);
    now();
    expect([walks.hp === walks.most, flies.hp < flies.most]).toEqual([true, true]);
  });
  it('heals and strengthens those who are hurt', () => {
    const { game, now } = doing({ aim: 'hurtAlly', radius: 2, heal: 50, inflict: [{ kind: 'armor', value: 6, seconds: 6 }] }), own = at(game, 'militia', 0, 30);
    own.hp = 10;
    expect(now()).toBe(true);
    expect(own.hp).toBe(60);
    expect(own.statuses[0]).toMatchObject({ kind: 'armor', value: 6 });
  });
  it('stops a building of the enemy for a while', () => {
    const { game, now } = doing({ aim: 'building', inflict: [{ kind: 'stun', value: 1, seconds: 10 }] }), hall = newBuilding({ id: game.world.id(), owner: 1, team: 1, kind: 'musterHall', x: 73, y: 9, half: 1 });
    hall.building = 0;
    game.world.addBuilding(hall);
    expect(now()).toBe(true);
    const { timer } = hall;
    run(game, 5);
    expect(hall.timer).toBe(timer);
    run(game, 7);
    expect(hall.timer).not.toBe(timer);
  });
  it('never stops or picks a castle', () => expect(doing({ aim: 'building', inflict: [{ kind: 'stun', value: 1, seconds: 10 }] }).now()).toBe(false));
  it('raises the fallen for its own side', () => {
    const { game, now } = doing({ aim: 'corpse', raise: 'risenBones' });
    expect(now()).toBe(false);
    game.world.addCorpse({ id: game.world.id(), kind: 'militia', owner: 1, team: 1, x: 40, y: 16, until: 9999 });
    expect(now()).toBe(true);
    expect(game.state.units).toMatchObject([{ kind: 'risenBones', team: 0 }]);
    expect(game.state.corpses).toEqual([]);
  });
  it('leaves a patch that goes on hurting, and then ends', () => {
    const { game, now } = doing({ aim: 'enemy', radius: 3, damage: 20, lasts: 4 }), foe = at(game, 'yeti', 1, 40);
    now();
    expect(game.state.zones.length).toBe(1);
    expect(foe.hp).toBe(foe.most);
    for (let i = 0; i < 40; i++) { game.tick(); foe.x = 40; foe.y = 16; }
    expect(foe.hp).toBeLessThan(foe.most - 20);
    run(game, 3);
    expect(game.state.zones.length).toBe(0);
  });
  it('reaches everybody, when it says so', () => {
    const { game, now } = doing({ aim: 'allEnemies', damage: 30 }), foes = [at(game, 'militia', 1, 30), at(game, 'skyrider', 1, 70)];
    now();
    for (const foe of foes) expect(foe.hp).toBeLessThan(foe.most);
  });
});

describe('legends', () => {
  const legends = Object.entries(BUILDINGS).filter(([, d]) => d.legend);
  it('there are a soldier and a building in every faction', () => {
    for (const f of Object.values(FACTIONS)) {
      const own = Object.values(f.buildings).filter((d) => d.legend && !(d.upgradeOnly && !d.unit));
      expect(own.map((d) => d.unit !== undefined).sort(), f.name).toEqual([false, true]);
    }
  });
  it('a player can have only one of each, and they take no place from the special buildings', () => {
    const game = rich(), build = (kind: string, x: number, y = 5) => game.dispatch(0, { type: 'build', kind, x, y }), [hall] = legends.filter(([k, d]) => k in FACTIONS.kingdom.buildings && !d.unit).map(([k]) => k);
    expect(LEGENDS_MOST).toBe(1);
    expect(build(hall, 11)).toBeNull();
    expect(limitWord(game.state, 0, hall)).toBe('Built');
    expect(build(hall, 11, 9)).toBe(`You already have your ${BUILDINGS[hall].name}. Only one is allowed.`);
    expect(limitWord(game.state, 0, 'bombard')).toBeNull();
    for (let i = 0; i < SPECIALS_MOST; i++) expect(build('bombard', 11 + i * 2, 23)).toBeNull();
    expect(limitWord(game.state, 0, 'bombard')).toBe('3 of 3');
  });
  it('their soldiers come at the end of a line of upgrades, once', () => {
    const game = rich(), at = [13, 17].map((x) => { game.dispatch(0, { type: 'build', kind: 'priory', x, y: 5 }); return game.state.buildings.at(-1)!; });
    const climb = (id: number, kind: string) => { run(game, 9); return game.dispatch(0, { type: 'upgrade', id, kind }); };
    for (const { id } of at) expect(climb(id, 'chapterHouse')).toBeNull();
    expect(climb(at[0].id, 'dawnSanctum')).toBeNull();
    expect(climb(at[1].id, 'dawnSanctum')).toMatch(/one/i);
  });
  it('their soldiers are not killed at once, and do not change sides', () => {
    for (const [, { unit }] of legends) if (unit) {
      expect(UNITS[unit].traits?.legend, unit).toBe(true);
      const { game, now } = doing({ aim: 'enemy', kills: true }), hero = at(game, unit, 1, 40);
      expect(now()).toBe(false);
      expect(hero.hp).toBe(hero.most);
    }
  });
});
