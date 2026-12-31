import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoomInfo, SeatInfo } from '../src/net/messages';
import { pickFaction } from '../src/ui/factionPicker';
import { roomPlan } from '../src/ui/lobby';
import { SetupPage } from '../src/ui/setupPage';
import { soloPlan } from '../src/ui/soloSetup';
import { titlePage } from '../src/ui/titlePage';
import { PLAIN, type Start } from '../src/variants';
import { Fake, fakePage } from './fake';

let ui: Fake;
beforeEach(() => { ui = fakePage(); });
const asFake = (el: HTMLElement) => el as unknown as Fake;

describe('a match against bots', () => {
  const plan = (start: Partial<Start> = {}) => { const set = vi.fn(), play = vi.fn(); return { set, play, plan: soloPlan({ ...PLAIN, ...start }, set, play) }; };

  it('has one card per player, partners on the same side', () => {
    expect(plan().plan.cards.map((c) => [c.team, c.who])).toEqual([[0, 'You'], [1, 'Opponent']]);
    expect(plan({ size: 4 }).plan.cards.map((c) => [c.team, c.who])).toEqual([[0, 'You'], [1, 'Opponent'], [0, 'Partner'], [1, 'Opponent']]);
  });
  it('changes only the bot whose card it is', () => {
    const { set, plan: { cards } } = plan({ size: 4 });
    cards[2].setLevel!('hard');
    const [first, , third] = PLAIN.others;
    expect(set).toHaveBeenCalledWith({ others: [first, { faction: 'any', level: 'hard' }, third] });
  });
  it('names the rules that are on even while they are folded away', () => {
    const page = new SetupPage(() => {});
    page.show(plan({ rich: true, rounds: 3 }).plan);
    expect(asFake(page.root).button('More rules')!.all).toContain('Best of three, Rich start');
  });
});

describe('a room', () => {
  const free: SeatInfo = { team: 1, faction: 'any', bot: 'normal', name: null, here: false, ready: true, pauses: 3 };
  const room = (part: Partial<RoomInfo> = {}): RoomInfo => ({ code: 'RAVEN-482107', match: 0, phase: 'lobby', seed: 1, rules: { size: 4, rich: false, legends: true }, host: 0, pausedBy: null, seats: [
    { ...free, team: 0, name: 'Anna' }, { ...free, name: 'Bob', ready: false }, { ...free, team: 0 }, free], ...part });

  it('lets whoever leads change the rules and the bots, and remove others', () => {
    const send = vi.fn(), plan = roomPlan(room(), 0, send);
    plan.setSize!(2);
    plan.cards[3].setLevel!('hard');
    plan.cards[1].deed!.run();
    expect(send.mock.calls.map(([m]) => m)).toEqual([{ t: 'rules', rules: { size: 2, rich: false, legends: true } }, { t: 'bot', seat: 3, bot: 'hard', faction: 'any' }, { t: 'remove', seat: 1 }]);
    expect(plan.go).toMatchObject({ name: 'Start', run: null, note: 'Waiting for Bob to be ready.' });
  });
  it('lets a guest choose only their own faction and seat', () => {
    const send = vi.fn(), plan = roomPlan(room(), 1, send);
    expect(plan.setSize).toBeNull();
    expect(plan.cards.map((c) => [c.setFaction !== undefined, c.setLevel !== undefined, c.deed?.name])).toEqual([[false, false, undefined], [true, false, undefined], [false, false, 'Sit here'], [false, false, 'Sit here']]);
    plan.go.run!();
    expect(send).toHaveBeenCalledWith({ t: 'ready', ready: true });
  });
  it('shows a guest no way to change the rules', () => {
    const page = new SetupPage(() => {});
    page.show(roomPlan(room({ rules: { size: 4, rich: true, legends: true } }), 1, () => {}));
    expect(asFake(page.root).button('More rules')).toBeUndefined();
    expect(asFake(page.root).all).toContain('Two against two · Rich start');
  });
  it('starts when everybody is ready', () => {
    const send = vi.fn(), all = room();
    all.seats[1].ready = true;
    roomPlan(all, 0, send).go.run!();
    expect(send).toHaveBeenCalledWith({ t: 'start' });
  });
});

it('the picker gives back the faction that was clicked, and closes', () => {
  const pick = vi.fn();
  pickFaction({ team: 0, now: 'kingdom', same: false, pick });
  expect(ui.all).not.toContain('The same as you');
  ui.click('Beasts');
  expect(pick).toHaveBeenCalledExactlyOnceWith('beasts');
  expect(ui.children[0].isConnected).toBe(false);
});

it('the title offers the guided match first to whoever is new, and online play only where there is a relay', () => {
  const ways = { play: vi.fn(), online: null, learn: vi.fn(), watch: vi.fn(), roster: vi.fn(), help: vi.fn() }, root = asFake(titlePage(ways, true));
  expect(root.button('Guided first match')).toBeDefined();
  expect(root.button('Play online')).toBeUndefined();
  root.click('Play');
  expect(ways.play).toHaveBeenCalledOnce();
});
