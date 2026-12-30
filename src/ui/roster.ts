import { BUILDINGS, FACTIONS, menuOf, UNITS } from '../factions';
import { LOOKS } from '../factions/looks';
import type { Role } from '../sim/types';
import { Stage } from '../render/stage';
import { styled } from '../render/structures';
import { buildingRows, priceOf } from './describe';
import { h, openPage } from './dom';
import { rivals, SENT } from './rivals';

/** The buildings of a faction as they are bought: each with its upgrades behind it. */
export const familyOf = (faction: string): { kind: string; from: string | null }[] => menuOf(faction).flatMap((kind) => line(kind, null));
const line = (kind: string, from: string | null): { kind: string; from: string | null }[] => [{ kind, from }, ...(BUILDINGS[kind].upgrades ?? []).flatMap((u) => line(u, kind))];

/** What a building is that sends nobody out. */
const KINDS: Partial<Record<Role, string>> = { tower: 'Defends your ground', special: 'Works from afar', economy: 'More gold' };
const nameOf = (kind: string) => { const { unit, name } = BUILDINGS[kind]; return unit ? UNITS[unit].name : name; };

/** Everybody who can be sent out, to look at in peace. `picturesOf` gives small pictures of buildings, once their faction has loaded. */
export function rosterPage(first: string, picturesOf: (faction: string, kinds: string[]) => Promise<Record<string, string>>): void {
  const stage = new Stage(LOOKS), tabs = h('div', { class: 'tabs', role: 'tablist' }), list = h('div', { class: 'kin' }), facts = h('div', { class: 'facts' });
  let faction = first, turn = 0;

  const open = (next: string, kind?: string) => {
    faction = next;
    const mine = ++turn, family = familyOf(faction);
    tabs.replaceChildren(...Object.values(FACTIONS).map((f) => h('button', { role: 'tab', 'aria-selected': String(f.id === faction), class: f.id === faction ? 'chosen' : '', onclick: () => open(f.id) }, f.name)));
    void picturesOf(faction, family.map((f) => f.kind)).then((pictures) => {
      // Another faction may have been chosen while this one loaded.
      if (mine !== turn) return;
      list.replaceChildren(...family.map(({ kind: k, from }) => h('button', { class: from ? 'kin-card later' : 'kin-card', 'data-kind': k, onclick: () => show(k) }, h('img', { src: pictures[k], alt: '' }), h('span', {}, h('b', {}, nameOf(k)), h('small', {}, from ? `Upgrade · ${BUILDINGS[k].name}` : BUILDINGS[k].unit ? BUILDINGS[k].name : KINDS[BUILDINGS[k].role])))));
      show(kind ?? family[0].kind);
    });
  };

  const show = (kind: string) => {
    const def = BUILDINGS[kind];
    for (const card of list.children) card.classList.toggle('chosen', (card as HTMLElement).dataset.kind === kind);
    stage.show(styled(kind, faction), def.unit ?? null);
    facts.replaceChildren(h('h3', {}, nameOf(kind)), h('div', { class: 'dim' }, def.name, ' ', priceOf(kind)), ...buildingRows(kind), ...(def.unit ? against(def.unit) : []));
  };

  const against = (unit: string) => {
    const { beats, fears } = rivals(unit), row = (title: string, tone: string, those: typeof SENT) => h('div', { class: 'rivals' }, h('b', { class: tone }, title), ...those.map((s) => h('button', { onclick: () => open(s.faction, s.kind), title: FACTIONS[s.faction].name }, UNITS[s.unit].name)));
    return [beats.length > 0 && row('Beats', 'good', beats), fears.length > 0 && row('Beaten by', 'bad', fears)].filter((el) => el !== false);
  };

  openPage('The factions', h('div', { class: 'roster' }, tabs, list, h('div', { class: 'shown' }, stage.canvas), facts), { width: '1060px', onClose: () => { turn++; stage.close(); } });
  open(faction);
}
