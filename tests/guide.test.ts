import { expect, it } from 'vitest';
import { BUILDINGS, FACTIONS } from '../src/factions';
import { answerOf, Guide } from '../src/guide';
import { LocalMatch } from '../src/match';
import { SENT, rivals } from '../src/ui/rivals';
import { familyOf } from '../src/ui/roster';

const begin = (faction = 'kingdom') => new LocalMatch({ seed: 9, seats: [{ team: 0, faction }, { team: 1, faction: 'kingdom' }], bots: [null, 'easy'] });

/** Does what the guide asks, as a player would, and returns every text on the way. */
function follow(match: LocalMatch, limit = 20 * 60 * 8): { texts: string[]; guide: Guide } {
  const guide = new Guide(), texts: string[] = [], { state } = match.game;
  let held: string | null = null, selected: number | null = null, y = 7;
  const mine = () => state.buildings.filter((b) => b.owner === 0 && b.kind !== 'castle');
  for (let i = 0; i < limit && !guide.over; i++) {
    const hint = guide.update({ match, held, selected });
    if (!hint) break;
    if (texts[texts.length - 1] !== hint.text) texts.push(hint.text);
    const tick = state.tick;
    if (!guide.holds) { match.step(); continue; }
    if (hint.next) guide.next();
    else if (hint.at?.startsWith('.menu')) held = familyOf(state.players[0].faction).filter((f) => !f.from)[Number(/\((\d+)\)/.exec(hint.at)![1]) - 1].kind;
    else if (held) { expect(match.submit({ type: 'build', kind: held, x: 15, y })).toBeNull(); held = null; y += 2; }
    else if (hint.at === '.inspector .deeds') { const b = mine().find((m) => m.id === selected)!; expect(match.submit({ type: 'upgrade', id: b.id, kind: BUILDINGS[b.kind].upgrades!.find((u) => BUILDINGS[u].gold <= state.players[0].gold)! })).toBeNull(); }
    else selected = mine().find((b) => b.building === 0 && b.id !== selected && BUILDINGS[b.kind].upgrades && hint.text.includes(BUILDINGS[b.kind].name))!.id;
    expect(state.tick).toBe(tick);
  }
  return { texts, guide };
}

it.each(Object.keys(FACTIONS))('leads a new player of %s through to the end, while the match waits', (faction) => {
  const { texts, guide } = follow(begin(faction));
  expect(guide.over).toBe(true);
  expect(guide.holds).toBe(false);
  expect(texts.length).toBeGreaterThan(9);
  for (const text of texts) expect(text).not.toMatch(/undefined|null|NaN/);
});

it('does not run on while the player does nothing', () => {
  const match = begin(), guide = new Guide();
  for (let i = 0; i < 50; i++) guide.update({ match, held: null, selected: null });
  expect(guide.holds).toBe(true);
  expect(guide.update({ match, held: null, selected: null })!.step).toBe(1);
});

it('suggests something that can be built from the menu', () => {
  const match = begin();
  while (match.game.state.buildings.every((b) => b.owner !== 1 || b.kind === 'castle')) match.step();
  expect(BUILDINGS[answerOf({ match, held: null, selected: null })].upgradeOnly).toBeFalsy();
});

it('shows every building of every faction', () => {
  for (const { id, buildings } of Object.values(FACTIONS)) expect(new Set(familyOf(id).map((f) => f.kind))).toEqual(new Set([...Object.keys(buildings), 'treasury']));
});

it('names somebody who beats each soldier, or the game would have no answer to it', () => {
  for (const { unit } of SENT) expect(rivals(unit).fears.length, unit).toBeGreaterThan(0);
});

it('sends the player back when another building is selected than the one that can be made better', () => {
  const match = begin('elements'), guide = new Guide(), { state } = match.game;
  for (let i = 0; i < 7; i++) guide.next();
  const [cheap, dear] = familyOf('elements').filter((f) => !f.from && BUILDINGS[f.kind].upgrades).sort((a, b) => BUILDINGS[BUILDINGS[a.kind].upgrades![0]].gold - BUILDINGS[BUILDINGS[b.kind].upgrades![0]].gold).map((f) => f.kind);
  state.players[0].gold = 5000;
  [dear, cheap].forEach((kind, i) => expect(match.submit({ type: 'build', kind, x: 15, y: 7 + i * 2 })).toBeNull());
  for (let i = 0; i < 20 * 60; i++) match.game.tick();
  state.players[0].gold = BUILDINGS[BUILDINGS[cheap].upgrades![0]].gold;
  const wrong = state.buildings.find((b) => b.kind === dear)!.id, right = state.buildings.find((b) => b.kind === cheap)!.id;
  expect(guide.update({ match, held: null, selected: wrong })!.text).toContain(BUILDINGS[cheap].name);
  expect(guide.update({ match, held: null, selected: right })).toMatchObject({ at: '.inspector .deeds' });
});
