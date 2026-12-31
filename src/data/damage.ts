import type { ArmorType, AttackType } from '../sim/types';

export const ARMOR_ORDER: ArmorType[] = ['light', 'medium', 'heavy', 'unarmored', 'hero', 'divine', 'fortified'];

const row = (...shares: number[]) => Object.fromEntries(ARMOR_ORDER.map((armor, i) => [armor, shares[i]])) as Record<ArmorType, number>;

/** Share of the damage that gets through. Each of the four common attacks has one prey. */
export const DAMAGE: Record<AttackType, Record<ArmorType, number>> = {
  normal: row(0.8, 1.5, 1, 1.05, 0.6, 0.25, 0.5),
  pierce: row(1.5, 1, 0.8, 1.05, 0.6, 0.25, 0.45),
  magic: row(1, 0.8, 1.5, 1.05, 0.6, 0.25, 0.4),
  siege: row(0.35, 0.35, 0.35, 0.5, 0.3, 0.15, 1.9),
  hero: row(1.1, 1.1, 1.1, 1.1, 0.6, 0.4, 0.6),
  chaos: row(1, 1, 1, 1, 1, 1, 1),
  spell: row(1, 1, 1, 1, 0.7, 0.25, 1),
};

/** Armour below zero lets more through, down to twice the damage. */
export const armorShare = (points: number) => (points >= 0 ? 1 / (1 + 0.06 * points) : Math.min(2, 1 - 0.06 * points));
