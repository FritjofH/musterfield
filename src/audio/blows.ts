import type { Blow } from './sounds';

const GAP = 55, SMASH_GAP = 160;
/** How much harder a blow must be to cut in before the gap is over. */
const CUTS_IN = 0.2;
const weight = (b: Blow) => b.power + Number(b.crit);

/** Chooses which blows are heard. In a busy fight dozens land at once; the hardest win. */
export class Blows {
  private waiting: Blow[] = [];
  private last = { at: -Infinity, weight: 0 };
  private smashed = -Infinity;

  add(blow: Blow) { this.waiting.push(blow); }

  /** The hardest blow since the last call, unless one about as hard was just heard. */
  take(now: number): Blow | null {
    const best = this.waiting.reduce<Blow | null>((a, b) => (a && weight(a) >= weight(b) ? a : b), null);
    this.waiting = [];
    if (!best) return null;
    const blow = { ...best, crit: best.crit && now - this.smashed >= SMASH_GAP };
    if (now - this.last.at < GAP && weight(blow) < this.last.weight + CUTS_IN) return null;
    this.last = { at: now, weight: weight(blow) };
    if (blow.crit) this.smashed = now;
    return blow;
  }
}

/** Loudness of a hit from the share of a typical creature's health it takes: 0.1% is a scratch, all of it a killing blow. */
export const powerOf = (share: number) => Math.min(1, Math.max(0, 1 + Math.log10(Math.max(share, 1e-9)) / 3));
