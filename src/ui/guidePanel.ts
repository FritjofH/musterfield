import type { Hint } from '../guide';
import { h } from './dom';

/** Shows what the guide says, and rings the part of the screen that it is about. */
export class GuidePanel {
  private readonly count = h('small', { class: 'dim' });
  private readonly text = h('p', {});
  private readonly next: HTMLElement;
  readonly root: HTMLElement;
  private ringed: Element | null = null;

  constructor(next: () => void, leave: () => void) {
    this.next = h('button', { class: 'primary', onclick: next }, 'Go on');
    this.root = h('div', { class: 'guide panel', role: 'status' }, this.count, this.text, h('div', {}, this.next, h('button', { onclick: leave }, 'Play without help')));
  }

  show(hint: Hint | null): void {
    this.root.hidden = hint === null;
    this.ring(hint?.at ? document.querySelector(hint.at) : null);
    if (!hint) return;
    this.count.textContent = `${hint.step} of ${hint.of}`;
    if (this.text.textContent !== hint.text) this.text.textContent = hint.text;
    this.next.hidden = !hint.next;
  }

  private ring(el: Element | null): void {
    if (el === this.ringed) return;
    this.ringed?.classList.remove('ringed');
    el?.classList.add('ringed');
    this.ringed = el;
  }
}
