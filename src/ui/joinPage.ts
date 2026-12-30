import { createRoom, Link } from '../net/link';
import { myName, seatHere, storeName } from '../net/me';
import { isName, NAME, readCode, type Rules, SAMPLE_CODE } from '../net/messages';
import { h, openPage } from './dom';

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

/** Joins a room by its code, or makes a new one. */
export function joinPage({ code, problem = '', entered }: { code: string | null; problem?: string; entered(link: Link): void }): void {
  const name = nameField(), trouble = h('p', { class: 'no', role: 'alert' }, problem);
  const codeInput = h('input', { type: 'text', name: 'code', placeholder: SAMPLE_CODE, value: code ?? '', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Code of the room' });
  const enter = async (find: () => string | Promise<string>) => {
    trouble.textContent = '';
    if (!form.reportValidity()) return;
    form.inert = true;
    try {
      const link = await Link.join(await find(), name.take());
      if (form.isConnected) { close(); entered(link); } else link.close();
    } catch (e) { trouble.textContent = (e as Error).message; }
    form.inert = false;
  };
  const join = () => enter(() => codeIn(codeInput.value)), create = () => enter(() => createRoom(PLAIN_RULES));
  const [joins, makes] = code === null ? ['', 'primary'] : ['primary', ''];
  const form = h('form', { class: 'join', onsubmit: (e: Event) => { e.preventDefault(); void (codeInput.value.trim() ? join() : create()); } },
    name.root,
    h('section', {}, h('h3', {}, 'Join a room'), h('div', { class: 'row' }, codeInput, h('button', { type: 'button', class: joins, onclick: () => void join() }, 'Join'))),
    h('section', {}, h('h3', {}, 'Or make a new one'), h('p', { class: 'dim' }, 'Then you choose the rules, one against one or two against two, and invite others. Bots take the seats that stay free.'), h('button', { type: 'button', class: makes, onclick: () => void create() }, 'Make a room')),
    trouble);
  const close = openPage('Play online', form, { width: '520px' });
}
