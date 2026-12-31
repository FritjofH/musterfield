import type { Level } from '../net/messages';

/** How good a bot is, in words. */
export const LEVELS: Record<Level, { name: string; text: string }> = {
  easy: { name: 'Squire', text: 'Builds slowly and does not look at what you send.' },
  normal: { name: 'Captain', text: 'A sound economy, and answers you now and then.' },
  hard: { name: 'Warlord', text: 'Counters what you build and saves its rescue for the right moment.' },
};
