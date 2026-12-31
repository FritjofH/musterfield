import { describe, expect, it } from 'vitest';
import { BUILDINGS, FACTIONS } from '../src/factions';
import { autoplay } from '../src/sim/autoplay';
import { Game } from '../src/sim/game';
import { ANY, PLAIN, readStart, SAME, Series, setupOf } from '../src/variants';

const seats = [{ team: 0, faction: 'kingdom' }, { team: 1, faction: 'undead' }];
const factionsOf = (mine: string, theirs: string, chance: number) => setupOf({ ...PLAIN, mine, others: [{ faction: theirs, level: 'easy' }, PLAIN.others[1], PLAIN.others[2]] }, 1, () => chance).seats.map((s) => s.faction);

describe('variants of a match', () => {
  it('a rich start gives both sides more, and nothing else', () => {
    const [plain, rich] = [{}, { rich: true }].map((rules) => Game.start({ seed: 1, seats, rules }).state);
    for (const i of [0, 1]) expect([rich.players[i].gold, rich.players[i].timber]).toEqual([plain.players[i].gold * 4, plain.players[i].timber * 4]);
    expect(plain.players[0].gold).toBe(500);
  });
  it('without legends nobody can build or climb to one, and bots do not wait for them', () => {
    const game = Game.start({ seed: 1, seats, rules: { legends: false } });
    for (const p of game.state.players) p.gold = p.timber = 1e6;
    expect(game.dispatch(0, { type: 'build', kind: 'heroesHall', x: 11, y: 5 })).toMatch(/without legends/i);
    let towers = 0;
    autoplay(3, [{ faction: 'kingdom', style: 'hard' }, { faction: 'undead', style: 'hard' }], 100, undefined, (g) => {
      expect(g.state.buildings.filter((b) => BUILDINGS[b.kind].legend)).toEqual([]);
      if (g.state.tick > 9 * 1200) towers = Math.max(towers, g.state.buildings.filter((b) => BUILDINGS[b.kind].role === 'special').length);
    }, { legends: false });
    expect(towers).toBeGreaterThan(0);
  });
  it('a rich match is played to its end like any other', () => {
    const { state } = autoplay(7, [{ faction: 'northern', style: 'hard' }, { faction: 'forest', style: 'normal' }], 100, undefined, undefined, { rich: true });
    expect(state.winner).not.toBeNull();
  });
  it('chooses factions by lot, or the same for both', () => {
    const all = Object.keys(FACTIONS);
    expect(factionsOf('forest', 'undead', 0)).toEqual(['forest', 'undead']);
    expect(factionsOf(ANY, ANY, 0.999)).toEqual([all.at(-1), all.at(-1)]);
    for (const chance of [0, 0.3, 0.6, 0.9]) { const [mine, theirs] = factionsOf(ANY, SAME, chance); expect(theirs).toBe(mine); }
    expect(factionsOf('gone', 'gone', 0)).toEqual([all[0], all[0]]);
  });
  it('two against two gives four seats: you with a bot against two others', () => {
    const others = [{ faction: 'undead', level: 'hard' }, { faction: SAME, level: 'easy' }, { faction: 'elves', level: 'normal' }] as typeof PLAIN.others;
    const { seats: four, bots } = setupOf({ ...PLAIN, size: 4, mine: 'forest', others }, 1);
    expect(four).toEqual([{ team: 0, faction: 'forest' }, { team: 1, faction: 'undead' }, { team: 0, faction: 'forest' }, { team: 1, faction: 'elves' }]);
    expect(bots).toEqual([null, 'hard', 'easy', 'normal']);
  });
  it('still reads what was remembered before there was two against two', () => {
    expect(readStart({ level: 'hard', mine: 'elves', theirs: 'dunes', rounds: 3, rich: true, legends: false })).toEqual({
      size: 2, mine: 'elves', rounds: 3, rich: true, legends: false, others: [{ faction: 'dunes', level: 'hard' }, { faction: ANY, level: 'easy' }, { faction: ANY, level: 'easy' }],
    });
  });
  it('reads back what it remembers, and takes nothing it does not know', () => {
    const start: typeof PLAIN = { ...PLAIN, size: 4, mine: ANY, others: [{ faction: SAME, level: 'normal' }, { faction: 'deep', level: 'hard' }, { faction: ANY, level: 'easy' }] };
    expect(readStart(JSON.parse(JSON.stringify(start)))).toEqual(start);
    for (const odd of [null, 7, 'x', [], {}, { mine: 'gone', size: 9, rounds: 2, others: [{ faction: 'gone', level: 'god' }, null] }]) expect(readStart(odd)).toEqual(PLAIN);
  });
  it('best of three ends with the second win', () => {
    const series = new Series(3);
    series.add(0);
    expect([series.winner, series.round]).toEqual([null, 2]);
    series.add(1);
    expect([series.winner, series.round]).toEqual([null, 3]);
    series.add(1);
    expect([series.winner, series.wins]).toEqual([1, [1, 2]]);
  });
  it('one round ends with the first', () => { const one = new Series(1); one.add(1); expect(one.winner).toBe(1); });
});
