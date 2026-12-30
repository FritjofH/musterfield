import type { AttackType } from '../sim/types';
import { between, type Instrument, note } from './instrument';

/** One hit that may be heard. `power` runs from 0 to 1. */
export interface Blow { power: number; crit: boolean; attack: AttackType }

export type SoundName = 'pick' | 'build' | 'built' | 'sell' | 'refuse' | 'income' | 'death' | 'loose' | 'cast' | 'blast' | 'ruin' | 'rescue';

const chord = (i: Instrument, steps: number[], gap: number, gain: number, decay: number) => steps.forEach((s, n) => i.glass(note(s), { at: n * gap, gain, decay }));

export const SOUNDS: Record<SoundName, (i: Instrument) => void> = {
  pick: (i) => i.glass(note(12), { gain: 0.05, decay: 0.12 }),
  build: (i) => { for (const at of [0, 0.15, 0.29]) i.clip('wood', { at, gain: 0.4, rate: between(0.75, 1) }); i.clip('stone', { gain: 0.25, rate: 0.8 }); },
  built: (i) => chord(i, [7, 10], 0.09, 0.08, 0.5),
  sell: (i) => { i.clip('wood', { gain: 0.35, rate: 0.7 }); i.grit(700, { gain: 0.16, decay: 0.4 }, 150); chord(i, [15, 17], 0.06, 0.04, 0.2); },
  refuse: (i) => i.hum(note(1), { gain: 0.2, decay: 0.16 }),
  income: (i) => i.glass(note(16), { gain: 0.025, decay: 0.2 }),
  death: (i) => { i.clip('body', { gain: 0.42, rate: between(0.6, 0.75) }); i.clip('flesh', { at: 0.05, gain: 0.2, rate: 0.7 }); i.thump(105, { at: 0.04, gain: 0.14, decay: 0.13 }); },
  loose: (i) => i.grit(between(1800, 2600), { gain: 0.05, decay: 0.09 }, 700),
  cast: (i) => { i.grit(300, { gain: 0.3, decay: 0.6, attack: 0.06 }, 1500); i.thump(80, { at: 0.12, gain: 0.25, decay: 0.3 }); },
  blast: (i) => { i.clip('stone', { gain: 0.8, rate: 0.5 }); i.thump(52, { gain: 0.75, decay: 0.45 }); i.grit(300, { gain: 0.35, decay: 0.6 }, 80); },
  ruin: (i) => { i.thump(44, { gain: 0.8, decay: 0.9 }); for (const at of [0, 0.11, 0.25, 0.42, 0.6]) i.clip(at === 0.25 ? 'wood' : 'stone', { at, gain: 0.7, rate: between(0.42, 0.7) }); i.grit(260, { gain: 0.4, decay: 1.2 }, 70); },
  rescue: (i) => { i.thump(48, { gain: 0.9, decay: 1.4 }); i.grit(200, { gain: 0.4, decay: 1.6, attack: 0.02 }, 3000); chord(i, [5, 10, 12, 15, 20], 0.05, 0.16, 2.2); },
};

/** How a blow sounds, by what struck. Each has a hard edge, a body and a low push, which is what gives it weight. */
const BLOWS: Record<'blade' | 'arrow' | 'magic' | 'stone', (i: Instrument, gain: number) => void> = {
  blade: (i, gain) => { i.clip('steel', { gain: gain * 0.55, rate: between(0.72, 0.95) }); i.clip('body', { at: 0.012, gain: gain * 1.3, rate: between(0.8, 1) }); i.thump(130, { gain: gain * 0.4, decay: 0.09 }); },
  arrow: (i, gain) => { i.clip('flesh', { gain: gain * 0.8, rate: between(0.95, 1.15) }); i.clip('wood', { gain: gain * 0.4, rate: 1.2 }); i.thump(150, { gain: gain * 0.2, decay: 0.06 }); },
  magic: (i, gain) => { i.grit(1400, { gain: gain * 1.4, decay: 0.3, attack: 0.012 }, 220); i.clip('body', { at: 0.03, gain: gain * 0.9, rate: 0.75 }); i.thump(120, { at: 0.02, gain: gain * 0.35, decay: 0.16 }); },
  stone: (i, gain) => { i.clip('stone', { gain: gain * 1.3, rate: between(0.6, 0.75) }); i.clip('body', { gain: gain * 0.9, rate: 0.65 }); i.thump(95, { gain: gain * 0.6, decay: 0.26 }); },
};
const VOICE: Record<AttackType, keyof typeof BLOWS> = { normal: 'blade', hero: 'blade', chaos: 'blade', pierce: 'arrow', magic: 'magic', spell: 'magic', siege: 'stone' };

export function strike(i: Instrument, { power, crit, attack }: Blow): void {
  const gain = 0.14 + power * 0.4;
  BLOWS[VOICE[attack]](i, gain);
  // A blow that hurts most gets more weight, not more noise.
  if (crit) { i.clip('metal', { gain: gain * 0.6, rate: 0.6 }); i.clip('body', { at: 0.02, gain: gain * 0.9, rate: 0.6 }); i.thump(88, { gain: gain * 0.5, decay: 0.22 }); }
}
