import places from './clips.json';

/** D minor pentatonic, so that chimes heard together are in tune. */
const SCALE = [0, 3, 5, 7, 10];
export const note = (step: number) => 146.83 * 2 ** (Math.floor(step / 5) + SCALE[((step % 5) + 5) % 5] / 12);
export const between = (low: number, high: number) => low + Math.random() * (high - low);

/** Struck glass rings at uneven overtones: [ratio, loudness, share of the decay]. */
const GLASS = [[1, 1, 1], [2.76, 0.32, 0.5], [5.4, 0.1, 0.22]];

export type ClipName = keyof typeof places;
export interface Tone { at?: number; gain?: number; decay?: number; attack?: number }
export function noiseBuffer(ctx: BaseAudioContext, seconds: number, channels: number, shape: (progress: number) => number) {
  const buffer = ctx.createBuffer(channels, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate);
  for (let c = 0; c < channels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / data.length);
  }
  return buffer;
}

/** Turns notes and recordings into sound on one output. It counts its running sources. */
export class Instrument {
  voices = 0;
  /** All short recordings in a row. Until they have loaded, blows have only their low part. */
  recordings: AudioBuffer | null = null;

  constructor(private readonly ctx: BaseAudioContext, private readonly output: AudioNode, private readonly noise: AudioBuffer) {}

  glass(frequency: number, { at = 0, gain = 0.2, decay = 0.8, attack = 0.003 }: Tone = {}) {
    for (const [ratio, loudness, share] of GLASS)
      this.sine(frequency * ratio, { at, attack, gain: gain * loudness, decay: decay * share });
  }

  /** A round, dark note without overtones that ring. */
  hum(frequency: number, tone: Tone) {
    this.sine(frequency, tone);
    this.sine(frequency * 2, { ...tone, gain: (tone.gain ?? 0.2) * 0.12, decay: (tone.decay ?? 0.5) * 0.5 });
  }

  /** The weight of a blow: too low and too short to be heard as a note. */
  thump(frequency: number, tone: Tone) { this.sine(frequency, tone, frequency * 0.5); }

  /** One of the recordings of a kind, a little different every time. Below 1, `rate` makes it slower, deeper and heavier. */
  clip(name: ClipName, { at = 0, gain = 0.3, rate = 1 }: { at?: number; gain?: number; rate?: number } = {}) {
    if (!this.recordings) return;
    const all = places[name], [from, seconds] = all[Math.floor(Math.random() * all.length)], source = this.ctx.createBufferSource(), speed = rate * between(0.93, 1.07);
    source.buffer = this.recordings;
    source.playbackRate.value = speed;
    const level = this.ctx.createGain(), start = this.ctx.currentTime + at;
    level.gain.value = gain;
    source.connect(level).connect(this.output);
    this.voices++;
    source.onended = () => { this.voices--; level.disconnect(); };
    source.start(start, from, seconds);
  }

  /** A dull knock: a falling low tone with a little grit. */
  stone(frequency: number, { at = 0, gain = 0.4, decay = 0.22 }: Tone = {}) {
    this.sine(frequency, { at, gain, decay }, frequency * 0.55);
    this.grit(frequency * 6, { at, gain: gain * 0.5, decay: decay * 0.4 });
  }

  sine(frequency: number, tone: Tone, slideTo = frequency, wave: OscillatorType = 'sine') {
    const source = this.ctx.createOscillator();
    source.type = wave;
    const start = this.ctx.currentTime + (tone.at ?? 0);
    source.frequency.setValueAtTime(frequency, start);
    if (slideTo !== frequency) source.frequency.exponentialRampToValueAtTime(slideTo, start + (tone.decay ?? 0.5));
    this.sound(source, source, tone, (at) => source.start(at));
  }

  /** Filtered noise, gliding from one pitch to another. */
  grit(frequency: number, tone: Tone, slideTo = frequency) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.9;
    const start = this.ctx.currentTime + (tone.at ?? 0);
    filter.frequency.setValueAtTime(frequency, start);
    if (slideTo !== frequency) filter.frequency.exponentialRampToValueAtTime(slideTo, start + (tone.decay ?? 0.5));
    source.connect(filter);
    // A random part of the noise, or quick blows would sound like a machine.
    this.sound(source, filter, tone, (at) => source.start(at, Math.random() * 0.9));
  }

  private sound(source: AudioScheduledSourceNode, last: AudioNode, { at = 0, gain = 0.2, decay = 0.5, attack = 0.003 }: Tone, begin: (at: number) => void) {
    const start = this.ctx.currentTime + at, end = start + attack + decay;
    const envelope = this.ctx.createGain();
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(gain, start + attack);
    envelope.gain.exponentialRampToValueAtTime(gain * 0.001, end);
    last.connect(envelope).connect(this.output);
    this.voices++;
    source.onended = () => { this.voices--; envelope.disconnect(); };
    begin(start);
    source.stop(end + 0.02);
  }
}
