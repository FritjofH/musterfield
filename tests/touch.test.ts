import { beforeEach, expect, it, vi } from 'vitest';
import { menuOf } from '../src/factions';
import { LocalMatch } from '../src/match';
import { BuildMenu } from '../src/ui/buildMenu';
import { Inspector } from '../src/ui/inspector';
import { type Fake, fakePage } from './fake';

const FIRST = menuOf('kingdom')[0];
beforeEach(() => { fakePage(); });

const rest = (pointerType: string) => {
  const look = vi.fn(), menu = new BuildMenu('kingdom', {}, () => {}, look), card = (menu.root as unknown as Fake).children[0];
  card.dispatchEvent(Object.assign(new Event('pointerenter'), { pointerType }));
  card.dispatchEvent(new Event('focus'));
  return look;
};

const shown = (held: string | null, looked: string | null) => {
  const actions = { upgrade: vi.fn(), sell: vi.fn(), close: vi.fn() }, inspector = new Inspector(actions);
  const match = new LocalMatch({ seed: 5, seats: [{ team: 0, faction: 'kingdom' }, { team: 1, faction: 'undead' }], bots: [null, 'easy'] });
  const draw = () => inspector.update(match, null, held, looked), root = inspector.root as unknown as Fake;
  draw();
  return { actions, root, draw };
};

it('a mouse that rests on a building in the menu shows its details; a finger leaves none behind', () => {
  expect(rest('mouse')).toHaveBeenCalledWith(FIRST);
  expect(rest('touch')).not.toHaveBeenCalled();
});

it('the details of a chosen building can be closed', () => {
  const { root, actions } = shown(FIRST, null);
  root.click('✕');
  expect(actions.close).toHaveBeenCalledOnce();
});

it('details that follow the mouse need no button to close them', () => {
  expect(shown(null, FIRST).root.button('✕')).toBeUndefined();
});

it('the details fold out and in, also when they are drawn again', () => {
  const { root, draw } = shown(FIRST, null);
  root.click('Details');
  draw();
  expect(root.button('Less')).toBeDefined();
  root.click('Less');
  draw();
  expect(root.button('Details')).toBeDefined();
});
