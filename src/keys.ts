/** Every key and what it does. The input and the help page both read this. */
export type Deed = 'pause' | 'faster' | 'slower' | 'rescue' | 'cancel' | 'upgrade1' | 'upgrade2' | 'sell' | 'home' | 'front' | 'scout' | 'ping' | 'mute';

export const KEYS: { deed: Deed; codes: string[]; shown: string; text: string }[] = [
  { deed: 'pause', codes: ['Space'], shown: 'Space', text: 'Pause. Alone, you can build meanwhile; with others, each has three' },
  { deed: 'faster', codes: ['Equal', 'NumpadAdd', 'Period'], shown: '+', text: 'Faster' },
  { deed: 'slower', codes: ['Minus', 'NumpadSubtract', 'Comma', 'Slash'], shown: '−', text: 'Slower' },
  { deed: 'rescue', codes: ['KeyR'], shown: 'R', text: 'Aim the rescue' },
  { deed: 'upgrade1', codes: ['KeyU'], shown: 'U', text: 'Upgrade what is selected' },
  { deed: 'upgrade2', codes: ['KeyI'], shown: 'I', text: 'The other upgrade, when there are two' },
  { deed: 'sell', codes: ['KeyX', 'Delete'], shown: 'X', text: 'Sell what is selected' },
  { deed: 'home', codes: ['KeyH'], shown: 'H', text: 'Look at your castle' },
  { deed: 'front', codes: ['KeyF'], shown: 'F', text: 'Look at the front' },
  { deed: 'scout', codes: ['KeyT'], shown: 'T', text: 'Show or hide the armies' },
  { deed: 'ping', codes: ['KeyG'], shown: 'G', text: 'Show your partner the place under the pointer' },
  { deed: 'mute', codes: ['KeyM'], shown: 'M', text: 'Sound on or off' },
  { deed: 'cancel', codes: ['Escape'], shown: 'Esc', text: 'Let go of what you hold or have selected' },
];
/** Keys of the building menu: numbers for the first part, and letters for special buildings, whose number differs from faction to faction. */
const SPECIAL_KEYS = ['Z', 'C', 'V', 'B', 'N'];
export function cardKeys(special: boolean[]): string[] {
  let plain = 0, other = 0;
  return special.map((s) => (s ? SPECIAL_KEYS[other++] ?? '' : String(++plain)));
}
export const cardOf = (code: string): string | null => /^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1] ?? SPECIAL_KEYS.find((k) => code === `Key${k}`) ?? null;

export const deedOf = (code: string): Deed | null => KEYS.find((k) => k.codes.includes(code))?.deed ?? null;

/** Keys that move the camera while they are held. */
export const MOVES: Record<string, [x: number, y: number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
