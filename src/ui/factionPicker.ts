import { FACTIONS } from '../factions';
import { ANY, SAME } from '../variants';
import { h, openPage } from './dom';

export const factionName = (faction: string): string => (faction === SAME ? 'The same as you' : FACTIONS[faction]?.name ?? 'Random');
const TEXTS: Record<string, string> = { [ANY]: 'Drawn anew for every match.', [SAME]: 'Both lead the same faction.' };
export const factionText = (faction: string): string => FACTIONS[faction]?.text ?? TEXTS[faction] ?? '';

/** The castle of a faction in the colour of a team, or a question mark while nobody knows which it will be. */
export function castleOf(faction: string, team: number): HTMLElement {
  if (!(faction in FACTIONS)) return h('span', { class: 'castle-picture unknown', 'aria-hidden': 'true' }, faction === SAME ? '=' : '?');
  return h('span', { class: 'castle-picture' }, h('img', { src: `${import.meta.env.BASE_URL}art/castles/${faction}-${team}.webp`, alt: '' }));
}

export interface Picking { team: number; now: string; /** Whether "the same as you" makes sense here. */ same: boolean; pick(faction: string): void }

/** All factions as pictures. Tells about the one that is pointed at. Returns how to close it. */
export function pickFaction({ team, now, same, pick }: Picking): () => void {
  const about = h('p', { class: 'about', 'aria-live': 'polite' }), tell = (faction: string) => about.replaceChildren(h('b', {}, factionName(faction)), ' ', factionText(faction));
  const tile = (faction: string) => h('button', {
    class: faction === now ? 'tile chosen' : 'tile', 'aria-pressed': String(faction === now), onclick: () => { close(); pick(faction); },
    onpointerenter: () => tell(faction), onfocus: () => tell(faction), onpointerleave: () => tell(now),
  }, castleOf(faction, team), h('span', {}, factionName(faction)));
  const close = openPage('Choose a faction', h('div', { class: 'picker' }, about, h('div', { class: 'tiles' }, ...Object.keys(FACTIONS).map(tile), tile(ANY), same && tile(SAME))), { width: '900px' });
  tell(now);
  return close;
}
