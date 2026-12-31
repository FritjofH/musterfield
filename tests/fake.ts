import { vi } from 'vitest';

/** Just enough of a browser to open a page and click in it. */
export class Fake extends EventTarget {
  constructor(readonly tag = '') { super(); }
  children: Fake[] = [];
  dataset = {};
  contains(): boolean { return false; }
  text = '';
  style = {};
  isConnected = true;
  innerHTML = '';
  setAttribute(): void {}
  append(...list: (Fake | string)[]): void { for (const c of list) if (typeof c === 'string') this.text += c; else this.children.push(c); }
  replaceChildren(...list: (Fake | string)[]): void { this.text = ''; this.children = []; this.append(...list); }
  get all(): string { return [this.text, ...this.children.map((c) => c.all)].join(' '); }
  remove(): void { this.isConnected = false; }
  focus(): void {}
  matches(): boolean { return false; }
  get content(): { firstElementChild: Fake } { return { firstElementChild: new Fake() }; }
  /** The button that shows this text. */
  button(text: string): Fake | undefined { return this.children.map((c) => c.button(text)).find(Boolean) ?? (this.tag === 'button' && this.all.includes(text) ? this : undefined); }
  click(text: string): void { this.button(text)!.dispatchEvent(new Event('click')); }
  find(text: string): Fake | undefined { return this.text === text ? this : this.children.map((c) => c.find(text)).find(Boolean); }
}

/** Puts the stand-in where a page looks for its browser. Returns the element that pages are opened in. */
export function fakePage(): Fake {
  const ui = new Fake();
  vi.stubGlobal('Node', Fake);
  vi.stubGlobal('document', { createElement: (tag: string) => new Fake(tag), getElementById: () => ui, activeElement: null });
  vi.stubGlobal('addEventListener', () => {});
  vi.stubGlobal('removeEventListener', () => {});
  return ui;
}
