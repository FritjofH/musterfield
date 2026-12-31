import { createRoom, Link } from '../net/link';
import { myName, seatHere, storeName } from '../net/me';
import { isName, NAME, readCode, type Rules, SAMPLE_CODE } from '../net/messages';
import { h } from './dom';

const PLAIN_RULES: Rules = { size: 2, rich: false, legends: true };

function nameField(): { root: HTMLElement; take(): string } {
  const hint = `${NAME.shortest} to ${NAME.longest} letters or digits`;
  const input = h('input', { type: 'text', name: 'player', value: myName(), required: true, maxlength: NAME.longest, autocomplete: 'nickname', spellcheck: 'false' });
  const check = () => input.setCustomValidity(isName(input.value.trim()) ? '' : `Use ${hint}.`);
  input.addEventListener('input', check);
  check();
  return { root: h('label', { class: 'field' }, 'Your name', input, h('small', { class: 'dim' }, `${hint}. Others in the room see it.`)), take: () => { const name = input.value.trim(); storeName(name); return name; } };
}

/** Whoever reloads the page in the middle of a match gets straight back in. */
export async function backInto(code: string): Promise<Link | null> {
  return seatHere(code) && isName(myName()) ? Link.join(code, myName()).catch(() => null) : null;
}

function codeIn(text: string): string {
  const found = readCode(text);
  if (!found) throw new Error(`A code is a word and six digits, such as ${SAMPLE_CODE}.`);
  return found;
}

const button = (name: string, onclick: () => void, first: boolean) => h('button', { type: 'button', class: first ? 'primary large' : '', onclick }, name);

const invited = (code: string, join: () => void, create: () => void) => [
  h('div', { class: 'code' }, h('span', { class: 'dim' }, 'Room'), h('output', {}, code)), button('Join', join, true), h('div', { class: 'or' }, h('span', { class: 'dim' }, 'Or start your own:'), button('Make a room', create, false))];

const bothWays = (codeInput: HTMLElement, join: () => void, create: () => void) => [h('div', { class: 'two' },
  h('section', {}, h('h3', {}, 'Invite friends'), h('p', { class: 'dim' }, 'You choose the rules. Bots take the seats that stay free.'), button('Make a room', create, true)),
  h('section', {}, h('h3', {}, 'Join a friend'), h('p', { class: 'dim' }, 'With the code of their room, or its link.'), h('div', { class: 'row' }, codeInput, button('Join', join, false))))];

interface Joining { code: string | null; problem?: string; entered(link: Link): void; back(): void }

/** Joins a room by its code, or makes a new one. Whoever comes by a friend's link only has to say their name. */
export function joinPage({ code, problem = '', entered, back }: Joining): HTMLElement {
  const name = nameField(), trouble = h('p', { class: 'no', role: 'alert' }, problem);
  const codeInput = h('input', { type: 'text', name: 'code', placeholder: SAMPLE_CODE, value: code ?? '', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Code of the room' });
  const enter = async (find: () => string | Promise<string>) => {
    trouble.textContent = '';
    if (!form.reportValidity()) return;
    form.inert = true;
    try {
      const link = await Link.join(await find(), name.take());
      if (form.isConnected) entered(link); else link.close();
    } catch (e) { trouble.textContent = (e as Error).message; }
    form.inert = false;
  };
  const join = () => void enter(() => codeIn(codeInput.value)), create = () => void enter(() => createRoom(PLAIN_RULES));
  const ways = code !== null ? invited(code, join, create) : bothWays(codeInput, join, create);
  const form = h('form', { class: 'join panel', onsubmit: (e: Event) => { e.preventDefault(); if (codeInput.value.trim()) join(); else create(); } }, name.root, ...ways, trouble);
  return h('main', { class: 'title setup' }, h('header', {}, h('button', { onclick: back }, '← Back'), h('h2', {}, code !== null ? 'You are invited' : 'Play online')), form);
}
