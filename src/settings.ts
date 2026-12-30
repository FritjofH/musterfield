export interface Settings {
  /** Volumes run from 0 to 1. */
  sound: number;
  music: number;
  muted: boolean;
  quality: 'low' | 'medium' | 'high';
  /** How often the picture is redrawn, which is what drains a battery. */
  rate: 'saving' | 'smooth' | 'full';
  screenShake: boolean;
  /** Health bars on everyone, or only on those who are hurt. */
  allBars: boolean;
  /** The panel that compares both armies. */
  scout: boolean;
}

const KEY = 'musterfield.settings';
const DEFAULTS: Settings = { sound: 0.6, music: 0.35, muted: false, quality: 'high', rate: 'smooth', screenShake: true, allBars: false, scout: true };

const volume = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback);
const flag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);
const QUALITIES = ['low', 'medium', 'high'] as const, RATES = ['saving', 'smooth', 'full'] as const;
const oneOf = <T extends string>(all: readonly T[], value: unknown, fallback: T) => all.find((known) => known === value) ?? fallback;

function validate(raw: unknown, fallback: Settings): Settings {
  const from = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<keyof Settings, unknown>;
  return {
    sound: volume(from.sound, fallback.sound), music: volume(from.music, fallback.music), muted: flag(from.muted, fallback.muted),
    quality: oneOf(QUALITIES, from.quality, fallback.quality), rate: oneOf(RATES, from.rate, fallback.rate),
    screenShake: flag(from.screenShake, fallback.screenShake), allBars: flag(from.allBars, fallback.allBars), scout: flag(from.scout, fallback.scout),
  };
}

function load(): Settings {
  try { return validate(JSON.parse(localStorage.getItem(KEY) ?? 'null'), DEFAULTS); } catch { return { ...DEFAULTS }; }
}

export const settings: Settings = load();
const listeners = new Set<(s: Settings) => void>();

export function changeSettings(patch: Partial<Settings>): void {
  Object.assign(settings, validate(patch, settings));
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private windows can refuse storage. The change still holds for this visit.
  }
  for (const listener of [...listeners]) listener(settings);
}

/** Calls the listener after each change, not at once. Returns a function that stops it. */
export function onSettings(listener: (s: Settings) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
