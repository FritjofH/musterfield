import { TICKS } from '../data/balance';
import { BUILDINGS, UNITS } from '../factions';
import { SELL_SHARE } from '../data/balance';
import { whyNever, whyNotYet } from '../sim/limits';
import type { Match } from '../match';
import type { Game } from '../sim/game';
import { type Building, type GameState, isBuilding, type Unit } from '../sim/state';
import type { Attack } from '../sim/types';
import { attackRows, buildingRows, priceOf, unitRows } from './describe';
import { h } from './dom';
import { guardOf } from '../sim/world';
import { playerName } from './sides';

export interface InspectorActions { upgrade(id: number, kind: string): void; sell(id: number): void; close(): void }

/** What is selected or chosen, or what the mouse rests on in the menu. On small screens the details are folded away. */
export class Inspector {
  readonly root = h('aside', { class: 'inspector panel', hidden: true });
  private key = '';
  /** What it is about, and whether its details are folded out. */
  private subject = '';
  private unfolded = false;

  constructor(private readonly actions: InspectorActions) {}

  update(match: Match, selected: number | null, held: string | null, looked: string | null = null): void {
    const kind = held ?? looked;
    const me = match.watching ? null : match.me, body = selected === null ? undefined : match.game.world.byId.get(selected);
    this.about(kind ?? String(body?.id ?? ''));
    if (kind) this.card(match.game, me, kind, held !== null);
    else if (!body) this.fill('', () => []);
    else if (isBuilding(body)) this.fill(this.keyOf(match.game, me, body), () => this.building(match, me, body));
    else this.fill(`${body.id}${body.kind}${Math.ceil(body.hp)}`, () => this.unit(body));
  }

  private about(subject: string): void {
    if (subject !== this.subject) this.unfolded = false;
    this.subject = subject;
  }

  /** Draws only when something has changed. */
  private fill(key: string, draw: () => HTMLElement[]): void {
    if (key === this.key) return;
    this.key = key;
    this.root.hidden = key === '';
    this.root.replaceChildren(...draw());
  }

  /** A kind of building in the menu. */
  private card(game: Game, me: number | null, kind: string, chosen: boolean): void {
    const never = me === null ? null : whyNever(game.state, me, kind);
    this.fill(`${kind}${never}${chosen}`, () => [chosen ? this.head(BUILDINGS[kind].name, '', true) : h('h3', {}, BUILDINGS[kind].name), priceOf(kind), ...(never ? [h('div', { class: 'no' }, never)] : []), ...(chosen ? this.folded(buildingRows(kind)) : buildingRows(kind))]);
  }

  private keyOf(game: Game, me: number | null, b: Building): string {
    return [b.id, b.kind, Math.ceil(b.hp), Math.ceil(b.timer / TICKS), b.building > 0, b.statuses.length, this.poor(game, me, b)].join();
  }

  private poor(game: Game, me: number | null, b: Building): string { return me === null ? '' : (BUILDINGS[b.kind].upgrades ?? []).map((u) => whyNotYet(game.state, me, u, b)).join(); }

  /** All lines but the first stay away on small screens until the button in the head brings them. */
  private folded([first, ...others]: HTMLElement[]): HTMLElement[] {
    return [first, h('div', { class: this.unfolded ? 'others' : 'others away' }, ...others)];
  }

  private head(name: string, side: string, folds: boolean): HTMLElement {
    const flip = () => { this.unfolded = !this.unfolded; this.key = ''; };
    return h('div', { class: 'head' }, h('h3', { class: side }, name),
      folds && h('button', { class: 'unfold', 'aria-expanded': String(this.unfolded), onclick: flip }, this.unfolded ? 'Less' : 'Details'),
      h('button', { class: 'icon small', 'aria-label': 'Close', onclick: this.actions.close }, '✕'));
  }

  private unit(unit: Unit): HTMLElement[] {
    const def = UNITS[unit.kind];
    return [this.head(def.name, `side${unit.team}`, false), h('p', { class: 'dim' }, def.text), ...unitRows(def, unit.hp, unit.most)];
  }

  private building(match: Match, me: number | null, b: Building): HTMLElement[] {
    const def = BUILDINGS[b.kind];
    return [
      this.head(def.name, `side${b.team}`, b.kind !== 'castle'), ...builderOf(match, b), h('div', { class: 'dim' }, `${Math.ceil(b.hp)} / ${b.most} health`, b.building > 0 ? ' · being built' : ''),
      ...(b.kind === 'castle' ? [h('p', { class: 'dim' }, def.text), ...attackRows(castleAttack(match.game.state, b))] : this.folded(buildingRows(b.kind))),
      ...(b.statuses.some((s) => s.kind === 'stun') ? [h('div', { class: 'bad' }, 'Locked in ice: does nothing for now')] : []),
      ...nextOf(b), ...(b.owner === me && b.kind !== 'castle' ? [this.deeds(match.game, b)] : []),
    ];
  }

  private deeds(game: Game, b: Building): HTMLElement {
    return h('div', { class: 'deeds' }, ...(BUILDINGS[b.kind].upgrades ?? []).map((u, i) => this.upgrade(game, b, u, i)), h('button', { onclick: () => this.actions.sell(b.id) }, `Sell for ${Math.floor(b.gold * SELL_SHARE)} `, h('kbd', {}, 'X')));
  }

  private upgrade(game: Game, b: Building, kind: string, i: number): HTMLElement {
    const { unit, name, text } = BUILDINGS[kind], no = b.building > 0 ? 'It is still being built.' : whyNotYet(game.state, b.owner, kind, b);
    return h('button', { class: 'primary', disabled: no !== null, title: no ?? text, onclick: () => this.actions.upgrade(b.id, kind) }, `${unit ? UNITS[unit].name : name} `, priceOf(kind), h('kbd', {}, ['U', 'I'][i] ?? ''), h('small', { class: no ? 'no' : '' }, no ?? text));
  }
}

function castleAttack(state: GameState, castle: Building): Attack {
  const attack = BUILDINGS.castle.attack!, times = guardOf(state, castle);
  return { ...attack, damage: [attack.damage[0] * times, attack.damage[1] * times] };
}

/** With partners it matters whose a building is. */
function builderOf(match: Match, { kind, owner }: Building): HTMLElement[] {
  if (match.setup.seats.length <= 2 || kind === 'castle') return [];
  return [h('div', { class: 'dim' }, `Built by ${owner === match.me && !match.watching ? 'you' : playerName(match, owner)}`)];
}

function nextOf({ kind, building, timer }: Building): HTMLElement[] {
  const { unit, or } = BUILDINGS[kind];
  return unit && building === 0 ? [h('div', { class: 'next' }, `${or ? 'Next soldier' : `Next ${UNITS[unit].name}`} in ${Math.ceil(timer / TICKS)} s`)] : [];
}
