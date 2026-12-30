import { TICKS } from '../data/balance';
import { BUILDINGS, UNITS } from '../factions';
import { SELL_SHARE } from '../data/balance';
import { whyNever, whyNotYet } from '../sim/limits';
import type { Match } from '../match';
import type { Game } from '../sim/game';
import { type Building, isBuilding, type Unit } from '../sim/state';
import { attackRows, buildingRows, priceOf, unitRows } from './describe';
import { h } from './dom';

export interface InspectorActions { upgrade(id: number, kind: string): void; sell(id: number): void; close(): void }

/** What is selected, or what the pointer rests on in the menu. */
export class Inspector {
  readonly root = h('aside', { class: 'inspector panel', hidden: true });
  private key = '';

  constructor(private readonly actions: InspectorActions) {}

  update(match: Match, selected: number | null, kind: string | null): void {
    const { game } = match, me = match.watching ? null : match.me;
    const body = selected === null ? undefined : game.world.byId.get(selected);
    const never = kind && me !== null ? whyNever(game.state, me, kind) : null, key = kind ? `${kind}${never}` : (body ? `${body.id}${body.kind}${Math.ceil(body.hp)}${isBuilding(body) ? `${Math.ceil(body.timer / TICKS)}${body.building > 0}${body.statuses.length}${this.poor(game, me, body)}` : ''}` : '');
    if (key === this.key) return;
    this.key = key;
    this.root.hidden = key === '';
    if (kind) this.root.replaceChildren(h('h3', {}, BUILDINGS[kind].name), priceOf(kind), ...(never ? [h('div', { class: 'no' }, never)] : []), ...buildingRows(kind));
    else if (body) this.root.replaceChildren(...(isBuilding(body) ? this.building(game, me, body) : this.unit(body)));
  }

  private poor(game: Game, me: number | null, b: Building): string { return me === null ? '' : (BUILDINGS[b.kind].upgrades ?? []).map((u) => whyNotYet(game.state, me, u, b)).join(); }

  private head(name: string, team: number): HTMLElement {
    return h('div', { class: 'head' }, h('h3', { class: `side${team}` }, name), h('button', { class: 'icon small', 'aria-label': 'Close', onclick: this.actions.close }, '✕'));
  }

  private unit(unit: Unit): HTMLElement[] {
    const def = UNITS[unit.kind];
    return [this.head(def.name, unit.team), h('p', { class: 'dim' }, def.text), ...unitRows(def, unit.hp, unit.most)];
  }

  private building(game: Game, me: number | null, b: Building): HTMLElement[] {
    const def = BUILDINGS[b.kind], mine = b.owner === me && b.kind !== 'castle';
    return [
      this.head(def.name, b.team), h('div', { class: 'dim' }, `${Math.ceil(b.hp)} / ${b.most} health`, b.building > 0 ? ' · being built' : ''),
      ...(b.kind === 'castle' ? [h('p', { class: 'dim' }, def.text), ...attackRows(def.attack!)] : buildingRows(b.kind)),
      ...(b.statuses.some((s) => s.kind === 'stun') ? [h('div', { class: 'bad' }, 'Locked in ice: does nothing for now')] : []),
      ...(def.unit && b.building === 0 ? [h('div', { class: 'next' }, `${def.or ? 'Next soldier' : `Next ${UNITS[def.unit].name}`} in ${Math.ceil(b.timer / TICKS)} s`)] : []),
      ...(mine ? [h('div', { class: 'deeds' }, ...(def.upgrades ?? []).map((u, i) => this.upgrade(game, b, u, i)), h('button', { onclick: () => this.actions.sell(b.id) }, `Sell for ${Math.floor(b.gold * SELL_SHARE)} `, h('kbd', {}, 'X')))] : []),
    ];
  }

  private upgrade(game: Game, b: Building, kind: string, i: number): HTMLElement {
    const { unit, name, text } = BUILDINGS[kind], no = b.building > 0 ? 'It is still being built.' : whyNotYet(game.state, b.owner, kind, b);
    return h('button', { class: 'primary', disabled: no !== null, title: no ?? text, onclick: () => this.actions.upgrade(b.id, kind) }, `${unit ? UNITS[unit].name : name} `, priceOf(kind), h('kbd', {}, ['U', 'I'][i] ?? ''), h('small', { class: no ? 'no' : '' }, no ?? text));
  }
}
