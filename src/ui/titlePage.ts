import { TITLE } from '../title';
import { h } from './dom';

export interface TitleWays { play(): void; /** Null where this copy of the game knows no relay. */ online: (() => void) | null; learn(): void; watch(): void; roster(): void; help(): void }

/** The first page: only where to go. Whoever has never played is offered the guided match first. */
export function titlePage({ play, online, learn, watch, roster, help }: TitleWays, isNew: boolean): HTMLElement {
  const large = (name: string, onclick: () => void, first = false) => h('button', { class: first ? 'primary large' : 'large', onclick }, name), small = (name: string, onclick: () => void) => h('button', { class: 'quiet', onclick }, name);
  return h('main', { class: 'title first' }, h('h1', {}, TITLE), h('p', { class: 'motto' }, 'Two castles. You build, they march.'),
    h('nav', { class: 'ways' }, isNew && large('Guided first match', learn, true), large('Play', play, !isNew), online && large('Play online', online)),
    h('nav', { class: 'asides' }, !isNew && small('Guided match', learn), small('The factions', roster), small('How to play', help), small('Watch two bots', watch)));
}
