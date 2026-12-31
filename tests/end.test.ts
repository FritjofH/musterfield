import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalMatch } from '../src/match';
import type { StyleName } from '../src/sim/bots/styles';
import { newBuilding } from '../src/sim/build';
import { Inspector } from '../src/ui/inspector';
import { endPage } from '../src/ui/pages';
import { Scout } from '../src/ui/scout';
import { Series } from '../src/variants';
import { type Fake, fakePage } from './fake';

let ui: Fake;
beforeEach(() => { ui = fakePage(); });

const open = (bots: (StyleName | null)[] = [null, 'easy'], series = new Series(1)) => {
  const match = new LocalMatch({ seed: 5, seats: [{ team: 0, faction: 'kingdom' }, { team: 1, faction: 'undead' }], bots }), ways = { again: vi.fn(), leave: vi.fn(), shut: vi.fn() };
  match.game.state.winner = 0;
  endPage(match, series, ways);
  return { match, ways, click: (text: string) => ui.find(text)!.dispatchEvent(new Event('click')) };
};

const endedBy = (hp: number) => {
  const match = new LocalMatch({ seed: 5, seats: [{ team: 0, faction: 'kingdom' }, { team: 1, faction: 'undead' }], bots: [null, 'easy'] });
  match.game.world.castle(1).hp = hp;
  match.game.state.winner = 0;
  endPage(match, new Series(1), { again: vi.fn(), leave: vi.fn(), shut: vi.fn() });
  return ui.all;
};

it('says a castle fell only when it did, and otherwise who gave up', () => {
  expect(endedBy(0)).toContain('The enemy castle fell after');
  ui = fakePage();
  expect(endedBy(900)).toContain('The enemy gave up after');
});

it('closing the end page tells the game, so that it can show another way on', () => {
  const { ways, click } = open();
  click('✕');
  expect(ways.shut).toHaveBeenCalledOnce();
});

it.each([['Again', 'again'], ['To the title', 'leave']] as const)('%s does just that', (text, way) => {
  const { ways, click } = open();
  click(text);
  expect(ways[way]).toHaveBeenCalledOnce();
  expect(ways.shut).not.toHaveBeenCalled();
});

it('between rounds it shows the score and leads to the next one', () => {
  const series = new Series(3);
  series.add(0);
  const { ways, click } = open(undefined, series);
  expect(ui.all).toContain('Best of 3: 1 : 0');
  click('Round 2');
  expect(ways.again).toHaveBeenCalledOnce();
  series.add(0);
  open(undefined, series);
  expect(ui.all).toContain('You win the best of 3, 2 : 0');
  expect(ui.find('Again')).toBeDefined();
});

const YOU = /\b(you|yours?|they|theirs|enemy)\b/i;
/** Both places that name the sides: the results, and the armies during the match. */
const texts = (bots: (StyleName | null)[]) => {
  const { match } = open(bots), scout = new Scout();
  scout.update(match);
  return [ui.all, (scout.root as unknown as Fake).all];
};

it('names both sides when bots play each other, for neither is yours', () => {
  for (const text of texts(['hard', 'easy'])) {
    expect(text).not.toMatch(YOU);
    expect(text).toContain('Blue · Kingdom');
    expect(text).toContain('Red · Undead');
  }
});

it('says yours and theirs when you play', () => {
  const [results, armies] = texts([null, 'easy']);
  expect(results).toMatch(/\bYou\b.*\bThey\b/);
  expect(armies).toMatch(/\bYours\b.*\bTheirs\b/);
});

describe('a building of the first seat', () => {
  const look = (bots: (StyleName | null)[]) => {
    const { match } = open(bots), { game } = match, b = newBuilding({ id: game.world.id(), owner: 0, team: 0, kind: 'watchtower', x: 11, y: 11, half: 1 }), panel = new Inspector({ upgrade: () => {}, sell: () => {}, close: () => {} });
    b.building = 0;
    game.state.winner = null;
    game.world.addBuilding(b);
    panel.update(match, b.id, null);
    return { match, id: b.id, text: (panel.root as unknown as Fake).all };
  };

  it('is not yours to sell when you only watch', () => {
    const { match, id, text } = look(['hard', 'easy']);
    expect(text).toContain('Watchtower');
    expect(text).not.toContain('Sell');
    expect(match.submit({ type: 'sell', id })).not.toBeNull();
    expect(match.game.world.byId.has(id)).toBe(true);
  });

  it('is yours to sell when you play', () => {
    const { match, id, text } = look([null, 'easy']);
    expect(text).toContain('Sell');
    expect(match.submit({ type: 'sell', id })).toBeNull();
  });
});

it('partners see their shared castle once, below both, and not as the work of one of them', () => {
  const faction = 'kingdom', match = new LocalMatch({ seed: 5, seats: [0, 1, 0, 1].map((team) => ({ team, faction })), bots: [null, 'easy', 'easy', 'easy'] }), { state } = match.game;
  state.winner = 0;
  Object.assign(state.players[0], { dealt: { castle: 9000, militia: 70 }, kills: { castle: 12 } });
  endPage(match, new Series(1), { again: vi.fn(), leave: vi.fn(), shut: vi.fn() });
  expect(ui.all).toContain('Your shared castle: 9,000 damage, 12 kills');
  expect(ui.all).toContain('Their shared castle: 0 damage, 0 kills');
  expect(ui.find('Castle')).toBeUndefined();
});
it('whoever plays alone sees the castle in the list', () => {
  const { match } = open();
  match.game.state.players[0].dealt.castle = 9000;
  ui = fakePage();
  endPage(match, new Series(1), { again: vi.fn(), leave: vi.fn(), shut: vi.fn() });
  expect(ui.find('Castle')).toBeDefined();
  expect(ui.all).not.toContain('shared castle');
});
