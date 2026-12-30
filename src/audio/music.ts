export type Piece = 'title' | 'victory' | 'defeat' | `${string}-calm` | `${string}-battle`;

/** Seconds in which a piece runs into its own beginning. */
const OVERLAP = 3, LOOKS_EVERY = 500;
const ONCE: Piece[] = ['victory', 'defeat'];

/** One piece, streamed. Two copies take turns, so that it goes round without a gap. */
class Track {
  private readonly level: GainNode;
  private readonly copies: { el: HTMLAudioElement; gain: GainNode }[];
  private now = 0;
  private rests: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly ctx: AudioContext, output: AudioNode, url: string, once: boolean) {
    this.level = new GainNode(ctx, { gain: 0 });
    this.level.connect(output);
    this.copies = (once ? [0] : [0, 1]).map(() => {
      const el = new Audio(url), gain = new GainNode(ctx, { gain: 1 });
      el.preload = 'none';
      ctx.createMediaElementSource(el).connect(gain).connect(this.level);
      return { el, gain };
    });
  }

  play(seconds: number): void {
    clearTimeout(this.rests);
    this.level.gain.setTargetAtTime(1, this.ctx.currentTime, seconds / 3);
    // It goes on from where it was, so that one hears more than its beginning.
    this.copies[this.now].el.play().catch(() => {});
  }

  rest(seconds: number): void {
    clearTimeout(this.rests);
    this.level.gain.setTargetAtTime(0, this.ctx.currentTime, seconds / 3);
    this.rests = setTimeout(() => { for (const { el } of this.copies) el.pause(); }, seconds * 1500);
  }

  /** Starts the other copy when this one is near its end. */
  turn(): void {
    const { el, gain } = this.copies[this.now], other = this.copies[1 - this.now];
    if (!other || !(el.duration - el.currentTime < OVERLAP)) return;
    this.now = 1 - this.now;
    other.el.currentTime = 0;
    other.gain.gain.cancelScheduledValues(0);
    other.gain.gain.setValueAtTime(0, this.ctx.currentTime);
    other.gain.gain.setTargetAtTime(1, this.ctx.currentTime, OVERLAP / 4);
    gain.gain.setTargetAtTime(0, this.ctx.currentTime, OVERLAP / 3);
    other.el.play().catch(() => {});
  }
}

/** Plays one piece at a time, and lets the next one grow out of it. */
export class Musician {
  private readonly tracks = new Map<Piece, Track>();
  private piece: Piece | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly ctx: AudioContext, private readonly output: AudioNode, private readonly folder: string) {}

  play(piece: Piece | null, seconds = 2.5): void {
    if (piece === this.piece) return;
    if (this.piece) this.trackOf(this.piece).rest(seconds);
    this.piece = piece;
    clearInterval(this.timer);
    if (!piece) return;
    const track = this.trackOf(piece);
    track.play(seconds);
    this.timer = setInterval(() => track.turn(), LOOKS_EVERY);
  }

  private trackOf(piece: Piece): Track {
    let track = this.tracks.get(piece);
    if (!track || ONCE.includes(piece)) this.tracks.set(piece, (track = track && this.piece === piece ? track : new Track(this.ctx, this.output, `${this.folder}${piece}.m4a`, ONCE.includes(piece))));
    return track;
  }
}
