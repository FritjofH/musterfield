import { Blows, powerOf } from './audio/blows';
import { Instrument, noiseBuffer } from './audio/instrument';
import { Heat } from './audio/heat';
import { Musician, type Piece } from './audio/music';
import { type Blow, SOUNDS, strike, type SoundName } from './audio/sounds';
import type { GameEvent } from './sim/world';
import { onSettings, settings } from './settings';

export type { SoundName };
/** What there is to play music for. In a match it depends on who you lead, and on how the fighting goes. */
export type Mood = 'off' | 'title' | 'victory' | 'defeat' | { faction: string };

const FOLDER = `${import.meta.env.BASE_URL}sound/`;

/** Shortest time in ms between two plays of a sound that combat can fire many times a frame. */
const COMBAT_GAP: Partial<Record<SoundName, number>> = { death: 90, loose: 80, cast: 220, blast: 140, built: 200, ruin: 200 };
const OTHER_GAP = 30;
const MAX_VOICES = 40;
/** Combat may not fill every voice, so a horn or a rescue is always heard. */
const MAX_COMBAT_VOICES = 22;

/** Squared, because hearing is not linear: half way should sound like half. */
const level = (volume: number) => (settings.muted ? 0 : volume ** 2 * 1.8);

/** Rounds off what gets past the limiter: untouched up to 0.7, never above 1. */
const SOFT_TOP = Float32Array.from({ length: 1025 }, (_, i) => {
  // The curve covers -1 to 1; anything beyond holds its end value.
  const x = i / 512 - 1, size = Math.abs(x);
  return Math.sign(x) * (size < 0.7 ? size : 0.7 + 0.25 * Math.tanh((size - 0.7) / 0.25));
});

class Engine {
  private readonly soundLevel: GainNode;
  private readonly musicLevel: GainNode;
  /** Between the music and its volume, so that a heavy blow can push the music down for a moment. */
  private readonly duck: GainNode;
  private readonly blows = new Blows();
  private due = false;
  private readonly effects: Instrument;
  private readonly musician: Musician;
  private readonly lastPlayed = new Map<SoundName, number>();
  private mood: Mood = 'off';
  private heat = new Heat();

  constructor(private readonly ctx: AudioContext) {
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -14, ratio: 8, attack: 0.004, release: 0.2 });
    limiter.connect(new WaveShaperNode(ctx, { curve: SOFT_TOP })).connect(ctx.destination);
    const echo = new ConvolverNode(ctx, { buffer: noiseBuffer(ctx, 2.4, 2, (p) => (1 - p) ** 4) });
    const soften = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 2800 });
    echo.connect(soften).connect(limiter);

    const channel = (volume: number, wet: number) => {
      const out = new GainNode(ctx, { gain: level(volume) });
      out.connect(limiter);
      out.connect(new GainNode(ctx, { gain: wet })).connect(echo);
      return out;
    };
    this.soundLevel = channel(settings.sound, 0.18);
    this.musicLevel = channel(settings.music, 0);

    const noise = noiseBuffer(ctx, 1, 1, () => 1);
    this.effects = new Instrument(ctx, this.soundLevel, noise);
    void this.listen();
    this.duck = ctx.createGain();
    this.duck.connect(this.musicLevel);
    this.musician = new Musician(ctx, this.duck, FOLDER);

    this.followSettings();
    onSettings(() => this.followSettings());
    document.addEventListener('visibilitychange', () => this.followTab());
  }

  /** Fetches the short recordings. Without them the game still sounds, only thinner. */
  private async listen(): Promise<void> {
    try { this.effects.recordings = await this.ctx.decodeAudioData(await (await fetch(`${FOLDER}hits.wav`)).arrayBuffer()); } catch { /* It goes on without. */ }
  }

  resume() {
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  private get silent() { return document.hidden || settings.muted || settings.sound === 0; }

  play(name: SoundName) {
    if (this.silent) return;
    const combatGap = COMBAT_GAP[name], now = performance.now();
    if (this.effects.voices >= (combatGap === undefined ? MAX_VOICES : MAX_COMBAT_VOICES)) return;
    if (now - (this.lastPlayed.get(name) ?? -Infinity) < (combatGap ?? OTHER_GAP)) return;
    this.lastPlayed.set(name, now);
    SOUNDS[name](this.effects);
    if (name === 'ruin' || name === 'rescue') this.dip(1);
  }

  /** Blows of one frame are compared before any is heard. */
  hit(blow: Blow) {
    if (this.silent) return;
    this.blows.add(blow);
    if (this.due) return;
    this.due = true;
    queueMicrotask(() => this.land());
  }

  private land() {
    this.due = false;
    const blow = this.blows.take(performance.now());
    if (!blow || this.effects.voices >= (blow.crit ? MAX_VOICES : MAX_COMBAT_VOICES)) return;
    strike(this.effects, blow);
    if (blow.crit) this.dip(0.15);
  }

  /** Pushes the music down for some seconds. */
  private dip(seconds: number) {
    const { gain } = this.duck, now = this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0.35, now, 0.012);
    gain.setTargetAtTime(1, now + seconds, 0.25);
  }

  setMood(mood: Mood) {
    this.mood = mood;
    this.heat = new Heat();
    this.followMood();
  }

  /** Lets the music follow the fighting. */
  feel(damage: number, siege: boolean, dt: number) {
    const before = this.heat.battle;
    if (this.heat.feel(damage, siege, dt) !== before) this.followMood();
  }

  private get piece(): Piece | null {
    if (this.mood === 'off' || document.hidden || settings.muted || settings.music === 0) return null;
    return typeof this.mood === 'string' ? this.mood : `${this.mood.faction}-${this.heat.battle ? 'battle' : 'calm'}`;
  }

  private followMood() { this.musician.play(this.piece, document.hidden ? 0.3 : 2.5); }

  private followSettings() {
    this.soundLevel.gain.setTargetAtTime(level(settings.sound), this.ctx.currentTime, 0.02);
    this.musicLevel.gain.setTargetAtTime(level(settings.music), this.ctx.currentTime, 0.05);
    this.followMood();
  }

  private followTab() {
    this.followMood();
    if (!document.hidden) return this.resume();
    // Leave time for the fade, or the music would click off.
    setTimeout(() => { if (document.hidden) this.ctx.suspend().catch(() => {}); }, 500);
  }
}

/** How near a place is to what the player looks at, from 1 down to 0, where nothing is heard. */
type Near = (x: number, y: number) => number;
const HEARD: Partial<Record<GameEvent['type'], SoundName>> = { spell: 'cast', blast: 'blast' }, ALWAYS: Partial<Record<GameEvent['type'], SoundName>> = { ruined: 'ruin', rescue: 'rescue' };

function land(engine: Engine, { x, y, damage, share, attack }: Extract<GameEvent, { type: 'hit' }>, near: Near): void {
  const close = near(x, y);
  if (close > 0) engine.hit({ power: powerOf(damage / 500) * (0.4 + close * 0.6), crit: share >= 1.5 && damage > 60, attack });
}

function sound(engine: Engine, e: GameEvent, near: Near): void {
  const always = ALWAYS[e.type], heard = HEARD[e.type];
  if (always) engine.play(always);
  else if (e.type === 'hit') land(engine, e, near);
  else if (e.type === 'death') { if (near(e.unit.x, e.unit.y) > 0) engine.play('death'); }
  else if (e.type === 'turned' || (e.type === 'moment' && e.radius > 0)) { if (near(e.x, e.y) > 0) engine.play('cast'); }
  else if (e.type === 'deed') { if (Math.max(near(e.to.x, e.to.y), near(e.from.x, e.from.y)) > 0) engine.play('cast'); }
  else if (heard && 'x' in e && near(e.x, e.y) > 0) engine.play(heard);
}

let engine: Engine | null = null;
let mood: Mood = 'off';

export const audio = {
  /** Call on a user gesture. Safe to call on every one; it also wakes a context the browser has paused. */
  unlock() {
    if (!engine) {
      try {
        engine = new Engine(new AudioContext());
      } catch {
        return;
      }
      engine.setMood(mood);
    }
    engine.resume();
  },
  play(name: SoundName) {
    engine?.play(name);
  },
  /** What happened on the field. What is far from the middle of the picture is not heard. */
  react(events: GameEvent[], castles: number[], center: { x: number; y: number }, far: number, dt: number) {
    if (!engine) return;
    const hits = events.filter((e) => e.type === 'hit'), reach = 7 + far * 0.55, near: Near = (x, y) => Math.max(0, 1 - Math.hypot(x - center.x, y - center.y) / reach);
    engine.feel(hits.reduce((sum, e) => sum + e.damage, 0), hits.some((e) => castles.includes(e.id)), dt);
    for (const e of events) sound(engine, e, near);
  },
  /** A mood set before unlock() starts once sound is unlocked. */
  setMood(next: Mood) {
    mood = next;
    engine?.setMood(next);
  },
};
