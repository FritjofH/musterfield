import { BUILDINGS, menuOf, UNITS } from '../factions';
import { whyNotYet } from '../sim/limits';
import type { GameState } from '../sim/state';
import { cardKeys } from '../keys';
import { priceOf } from './describe';
import { h } from './dom';
import { limitWord } from './words';
import { armorSign, attackSign, sign } from './icons';

/** The row of buildings. One key each, and what they send out at a glance. */
export class BuildMenu {
  readonly root: HTMLElement;
  readonly kinds: string[];
  private readonly keys: string[];
  private readonly cards: HTMLElement[];
  private last = '';

  constructor(faction: string, pictures: Record<string, string>, choose: (kind: string) => void, look: (kind: string | null) => void) {
    this.kinds = menuOf(faction);
    const special = this.kinds.map((k) => BUILDINGS[k].role === 'special');
    this.keys = cardKeys(special);
    this.cards = this.kinds.map((kind, i) => {
      const def = BUILDINGS[kind], unit = def.unit ? UNITS[def.unit] : null, attack = unit?.attack ?? def.attack;
      return h('button', { class: `card${def.legend ? ' legend' : ''}${special[i] && !special[i - 1] ? ' parts' : ''}`, 'aria-label': `${def.name}, ${def.gold} gold`, onclick: () => choose(kind), onpointerenter: () => look(kind), onpointerleave: () => look(null), onfocus: () => look(kind), onblur: () => look(null) },
        h('kbd', {}, this.keys[i]), pictures[kind] ? h('img', { src: pictures[kind], alt: '', draggable: 'false' }) : null, h('span', { class: 'name' }, unit?.name ?? def.name),
        h('span', { class: 'types' }, attack ? attackSign(attack.type, 15) : def.strike ? attackSign(def.strike.type, 15) : sign(def.role === 'special' ? 'rescue' : 'income', 15), unit && armorSign(unit.armorType, 15), unit?.flying && sign('flying', 15)), priceOf(kind));
    });
    this.root = h('nav', { class: 'menu panel', 'aria-label': 'Buildings' }, ...this.cards);
  }

  /** What a key stands for in this menu. */
  kindOf(key: string): string | null { return this.kinds[this.keys.indexOf(key)] ?? null; }

  update(state: GameState, me: number, chosen: string | null): void {
    const poor = this.kinds.map((k) => whyNotYet(state, me, k) !== null), full = this.kinds.map((k) => limitWord(state, me, k)), key = `${poor}${full}${chosen}`;
    if (key === this.last) return;
    this.last = key;
    this.cards.forEach((card, i) => { card.classList.toggle('poor', poor[i]); card.toggleAttribute('data-full', full[i] !== null); if (full[i]) card.dataset.full = full[i]!; card.classList.toggle('chosen', this.kinds[i] === chosen); });
  }
}
