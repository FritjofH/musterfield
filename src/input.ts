import { cardOf, type Deed, deedOf, MOVES } from './keys';
import type { FieldCamera } from './render/camera';
import { pageIsOpen } from './ui/dom';

export interface InputActions {
  tap(x: number, y: number, touch: boolean, again: boolean): void;
  hover(x: number, y: number): void;
  cancel(): void;
  card(key: string): void;
  deed(deed: Deed): void;
}

const DRAGS_AFTER = 7;
interface Finger { x: number; y: number; moved: boolean }

/** Those belong to the browser. */
const isShortcut = (e: KeyboardEvent) => e.metaKey || e.ctrlKey || e.altKey;

/** Mouse, touch and keys on the field. A drag moves the field, a tap or click acts, and two fingers zoom. */
export class Input {
  /** When anything was last touched, in milliseconds. */
  last = 0;
  private readonly fingers = new Map<number, Finger>();
  private readonly held = new Set<string>();

  constructor(private readonly canvas: HTMLCanvasElement, private readonly field: FieldCamera, private readonly actions: InputActions) {
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', (e) => this.up(e));
    canvas.addEventListener('pointercancel', (e) => this.fingers.delete(e.pointerId));
    canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); actions.cancel(); });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.touch(); field.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004), field.boardAt(e.clientX, e.clientY) ?? undefined); }, { passive: false });
    addEventListener('keydown', (e) => this.key(e));
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => { this.held.clear(); this.fingers.clear(); });
  }

  private touch(): void { this.last = performance.now(); }

  private down(e: PointerEvent): void {
    this.touch();
    if (e.button === 2) return;
    this.canvas.setPointerCapture(e.pointerId);
    this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: false });
  }

  private move(e: PointerEvent): void {
    this.touch();
    const finger = this.fingers.get(e.pointerId);
    if (!finger) { this.actions.hover(e.clientX, e.clientY); return; }
    if (!finger.moved && Math.hypot(e.clientX - finger.x, e.clientY - finger.y) < DRAGS_AFTER) return;
    finger.moved = true;
    if (this.fingers.size === 2) this.pinch(e);
    else this.drag(finger, e);
    finger.x = e.clientX;
    finger.y = e.clientY;
  }

  private drag(from: Finger, e: PointerEvent): void {
    const a = this.field.boardAt(from.x, from.y), b = this.field.boardAt(e.clientX, e.clientY);
    if (a && b) this.field.pan(a.x - b.x, a.y - b.y, true);
  }

  private pinch(e: PointerEvent): void {
    const [a, b] = [...this.fingers], moved = a[0] === e.pointerId ? a[1] : b[1], other = moved === a[1] ? b[1] : a[1];
    const before = Math.hypot(moved.x - other.x, moved.y - other.y), after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
    other.moved = true;
    if (after > 10) this.field.zoom(before / after, this.field.boardAt((e.clientX + other.x) / 2, (e.clientY + other.y) / 2) ?? undefined);
  }

  private up(e: PointerEvent): void {
    const finger = this.fingers.get(e.pointerId);
    this.fingers.delete(e.pointerId);
    if (finger && !finger.moved) this.actions.tap(e.clientX, e.clientY, e.pointerType === 'touch', e.shiftKey);
  }

  private key(e: KeyboardEvent): void {
    if (pageIsOpen() || isShortcut(e)) return;
    this.touch();
    // Space would press the button that was clicked last.
    if (this.press(e)) e.preventDefault();
  }

  /** Returns whether the key means anything here. */
  private press({ code, repeat }: KeyboardEvent): boolean {
    if (MOVES[code]) { this.held.add(code); return true; }
    if (repeat) return false;
    const card = cardOf(code), deed = deedOf(code);
    if (card) this.actions.card(card);
    else if (deed) this.actions.deed(deed);
    return card !== null || Boolean(deed);
  }

  /** Moves the camera by the keys that are held. */
  update(dt: number): void {
    if (this.held.size === 0) return;
    this.touch();
    const step = this.field.far * 0.9 * dt;
    for (const code of this.held) this.field.pan(MOVES[code][0] * step, MOVES[code][1] * step);
  }
}
