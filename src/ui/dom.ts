type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown>;

/** Small element builder: `h('button', { class: 'primary', onclick: fn }, 'Play')`. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

/** Turn trusted markup, such as our own icons, into an element. */
export function markup(html: string): Element {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild!;
}

const openPages: HTMLElement[] = [];
export const pageIsOpen = () => openPages.length > 0;

/** Only the top page can be focused or clicked. */
function updateInert() {
  const top = openPages[openPages.length - 1];
  for (const el of document.getElementById('ui')!.children) (el as HTMLElement).inert = top !== undefined && el !== top;
}

/** Opens a page over the game. Escape, the close button and a click outside close it. Returns its close function. */
export function openPage(title: string, content: Node, options: { width?: string; onClose?: () => void } = {}): () => void {
  const before = document.activeElement as HTMLElement | null;
  const close = () => {
    if (!page.isConnected) return;
    page.remove();
    openPages.splice(openPages.indexOf(page), 1);
    updateInert();
    removeEventListener('keydown', onKey, true);
    before?.focus?.();
    options.onClose?.();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || page !== openPages[openPages.length - 1]) return;
    e.stopPropagation();
    close();
  };
  const closeButton = h('button', { class: 'icon', 'aria-label': 'Close', onclick: close }, '✕');
  const page = h('div', { class: 'page', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, style: options.width && `--page-width:${options.width}` },
    h('div', { class: 'panel' }, h('header', {}, h('h2', {}, title), closeButton), h('div', { class: 'content' }, content)));
  page.addEventListener('pointerdown', (e) => { if (e.target === page) close(); });
  document.getElementById('ui')!.append(page);
  openPages.push(page);
  updateInert();
  addEventListener('keydown', onKey, true);
  closeButton.focus();
  return close;
}
