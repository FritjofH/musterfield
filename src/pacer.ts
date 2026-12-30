import type { Settings } from './settings';

/** Pictures a second while nothing moves. */
const STILL = 10;
const LIVELY: Record<Settings['rate'], number> = { saving: 30, smooth: 60, full: Infinity };
/** Seconds after the last touch of mouse or keys in which the camera may still move. */
const SETTLED = 1.5;
/** Screens are never quite on time. */
const SLACK_MS = 1;

export interface Activity { moving: boolean; focused: boolean; sinceInput: number }

/** Every picture costs battery, so there are no more of them than the player would notice. */
export function rateFor(rate: Settings['rate'], { moving, focused, sinceInput }: Activity): number {
  if (focused && (moving || sinceInput < SETTLED)) return LIVELY[rate];
  // Seen beside another window it is still watched. A window that is covered draws nothing at all.
  return moving ? Math.min(LIVELY.smooth, LIVELY[rate]) : STILL;
}

/** Picks which refreshes of the screen get a new picture. */
export class Pacer {
  private next = 0;

  due(now: number, limit: number): boolean {
    if (now < this.next - SLACK_MS) return false;
    const step = 1000 / limit;
    // Counted from when it was due, so that screens of any speed come out at the limit on average.
    this.next = now - this.next > step ? now + step : this.next + step;
    return true;
  }
}
