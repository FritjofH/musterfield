const WINDOW = 15;
/** Frames that count as one, because a limit can make short and long ones take turns. */
const GROUP = 6;
const SLOW_MS = 1000 / 55;
/** A gap this long is a hidden tab or a hitch, not a slow graphics card. */
const GAP_MS = 200;
/** A coarser picture has to make frames at least this much shorter to be worth it. */
const WORTH_IT = 0.93;

/**
 * Calls `onSlow` when a typical frame in a window is slower than 55 fps. When that did not help, as when
 * the system caps the frame rate to save power, it calls `onUseless` once and then leaves things alone.
 */
export class FrameWatch {
  private times: number[] = [];
  private group: number[] = [];
  private before: number | null = null;
  private done = false;
  constructor(private readonly onSlow: () => void, private readonly onUseless: () => void) {}

  add(ms: number) {
    if (this.done) return;
    if (ms > GAP_MS) { this.times = []; this.group = []; return; }
    this.group.push(ms);
    if (this.group.length < GROUP) return;
    this.times.push(this.group.reduce((sum, t) => sum + t) / GROUP);
    this.group = [];
    if (this.times.length < WINDOW) return;
    // The middle frame, so that a few hitches do not count as slow drawing.
    this.judge(this.times.sort((a, b) => a - b)[Math.floor(WINDOW / 2)]);
    this.times = [];
  }

  private judge(typical: number) {
    if (this.before !== null && typical > this.before * WORTH_IT) {
      this.done = true;
      this.onUseless();
      return;
    }
    const slow = typical > SLOW_MS;
    this.before = slow ? typical : null;
    if (slow) this.onSlow();
  }
}
