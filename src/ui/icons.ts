import type { ArmorType, AttackType } from '../sim/types';
import { markup } from './dom';

/** Our own small signs. Shape and colour both tell them apart. */
const ATTACK: Record<AttackType, [color: string, path: string]> = {
  normal: ['#e8d5b0', 'M4 20l3-1 11-11 1-4-4 1L4 16zM5 13l6 6'],
  pierce: ['#ffd060', 'M4 20L18 6m0 0h-6m6 0v6M4 20l1-4m-1 4l4-1'],
  magic: ['#6cc4ff', 'M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z'],
  siege: ['#ff9a4a', 'M12 5a7 7 0 1 0 .1 0M9 9l3 2 3-2m-6 6l3-1 3 2'],
  hero: ['#fff0a0', 'M4 18h16l1-11-5 4-4-7-4 7-5-4z'],
  chaos: ['#ff6a4a', 'M12 3c1 4 6 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 2-3-1-6 1-10z'],
  spell: ['#c0a8ff', 'M12 4a8 8 0 1 0 8 8M12 8a4 4 0 1 0 4 4'],
};
const ARMOR: Record<ArmorType, [color: string, path: string]> = {
  light: ['#b8e07a', 'M8 4c-4 5-3 12 4 16 7-4 8-11 4-16l-4 3z'],
  medium: ['#e0b070', 'M5 5l7-2 7 2v7c0 4-3 7-7 9-4-2-7-5-7-9zM5 11h14'],
  heavy: ['#c4d0dc', 'M5 5l7-2 7 2v7c0 4-3 7-7 9-4-2-7-5-7-9zM12 3v18M5 11h14'],
  unarmored: ['#d8c8b8', 'M9 3h6l5 5-3 3v10H7V11L4 8z'],
  hero: ['#fff0a0', 'M5 6l7-3 7 3v6c0 4-3 7-7 9-4-2-7-5-7-9zM12 8l1.4 3h3l-2.4 2 1 3-3-2-3 2 1-3-2.4-2h3z'],
  divine: ['#fff8d8', 'M12 3v4m0 10v4M3 12h4m10 0h4M6 6l3 3m6 6l3 3M6 18l3-3m6-6l3-3'],
  fortified: ['#d0b48a', 'M4 21V8h3v3h3V8h4v3h3V8h3v13zM10 21v-5h4v5'],
};
const OTHER = {
  gold: ['#ffd24a', 'M12 5a7 7 0 1 0 .1 0M12 8a4 4 0 1 0 .1 0'], timber: ['#c89a62', 'M3 9l12-4 6 3v7L9 20l-6-4zM3 9l6 3m0 0l12-4M9 12v8'],
  income: ['#9fe06a', 'M4 18l5-6 4 3 7-9m0 0h-5m5 0v5'], rescue: ['#fff3b0', 'M12 2v6m0 0L7 5m5 3l5-3M4 21a8 8 0 0 1 16 0zM8 21a4 4 0 0 1 8 0'], health: ['#ff7a6a', 'M12 20C4 14 3 10 5 7c2-3 6-2 7 1 1-3 5-4 7-1 2 3 1 7-7 13z'],
  pause: ['#f6ecd6', 'M8 5v14M16 5v14'], play: ['#f6ecd6', 'M7 4l12 8-12 8z'], gear: ['#f6ecd6', 'M10.4 5.2L10.6 2.5L13.4 2.5L13.6 5.2L15.7 6L17.7 4.3L19.7 6.3L18 8.3L18.8 10.4L21.5 10.6L21.5 13.4L18.8 13.6L18 15.7L19.7 17.7L17.7 19.7L15.7 18L13.6 18.8L13.4 21.5L10.6 21.5L10.4 18.8L8.3 18L6.3 19.7L4.3 17.7L6 15.7L5.2 13.6L2.5 13.4L2.5 10.6L5.2 10.4L6 8.3L4.3 6.3L6.3 4.3L8.3 6zM12 9.1a2.9 2.9 0 1 0 .1 0z'], help: ['#f6ecd6', 'M8 9a4 4 0 1 1 5 4c-1 .5-1 1-1 2.500M12 19v.5'],
  flying: ['#a8e0ff', 'M3 14c4-8 8-8 9-2 1-6 5-6 9 2-4-3-7-2-9 2-2-4-5-5-9-2z'], range: ['#d8d0c0', 'M3 12h18M3 12l3-3m-3 3l3 3m15-3l-3-3m3 3l-3 3'], speed: ['#d8d0c0', 'M4 7l6 5-6 5M12 7l6 5-6 5'], menu: ['#f6ecd6', 'M4 7h16M4 12h16M4 17h16'], sound: ['#f6ecd6', 'M4 9v6h4l5 4V5L8 9zM16 9c2 2 2 4 0 6'],
} as const;
export type Sign = keyof typeof OTHER;

const draw = ([color, path]: readonly [string, string], label: string, size: number) =>
  markup(`<svg class="sign" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}33" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="${label}"><path d="${path}"/></svg>`);

export const sign = (name: Sign, size = 20, label = '') => draw(OTHER[name], label, size);
export const attackSign = (type: AttackType, size = 20) => draw(ATTACK[type], `${ATTACK_NAMES[type]} attack`, size);
export const armorSign = (type: ArmorType, size = 20) => draw(ARMOR[type], `${ARMOR_NAMES[type]} armour`, size);
export const attackColor = (type: AttackType) => ATTACK[type][0];
export const armorColor = (type: ArmorType) => ARMOR[type][0];

export const ATTACK_NAMES: Record<AttackType, string> = { normal: 'Blade', pierce: 'Pierce', magic: 'Magic', siege: 'Siege', hero: 'Holy', chaos: 'Chaos', spell: 'Spell' };
export const ARMOR_NAMES: Record<ArmorType, string> = { light: 'Light', medium: 'Medium', heavy: 'Heavy', unarmored: 'Cloth', hero: 'Noble', divine: 'Ethereal', fortified: 'Walls' };
