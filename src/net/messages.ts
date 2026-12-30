import type { StyleName } from '../sim/bots/styles';
import { type Command, readCommand } from '../sim/command';

/** Raise this when the messages change. Whether two players have the same rules of the game is told by `rules` in their hello. */
export const PROTOCOL = 1;
export const NAME = { shortest: 2, longest: 14 };
export const LEVELS = ['easy', 'normal', 'hard'] as const satisfies StyleName[];
export type Level = (typeof LEVELS)[number];
export type Size = 2 | 4;

/** What the relay says about a player: a bot plays for them, or they play again. In a match that is a command like any other, so it happens everywhere at the same tick. */
export type Absence = { type: 'away' } | { type: 'back' };
/** Something that was done, by whom and when. `n` counts them from 0. */
export interface Stamped { n: number; tick: number; seat: number; move: Command | Absence }

export interface Rules { size: Size; rich: boolean; legends: boolean }
/** A place in a room. Where nobody sits, a bot plays. */
export interface SeatInfo { team: number; faction: string; bot: Level; name: string | null; here: boolean; ready: boolean; /** How often this player can still pause. */ pauses: number }
export type Phase = 'lobby' | 'playing' | 'over';
/** `match` counts the matches played in this room. `host` is the seat of whoever decides, `pausedBy` that of whoever stopped the clock. */
export interface RoomInfo { code: string; match: number; phase: Phase; seed: number; rules: Rules; host: number; pausedBy: number | null; seats: SeatInfo[] }

export interface Hello { t: 'hello'; v: number; rules: string; name: string; key: string; /** Only when nobody is connected with that key. */ spare: boolean; /** What is known already. */ match: number; moves: number; tick: number }
export type ToRelay =
  | Hello
  /** Sits down somewhere else. */
  | { t: 'sit'; seat: number }
  | { t: 'faction'; faction: string }
  | { t: 'ready'; ready: boolean }
  /** Back to the room after a match. */
  | { t: 'lobby' }
  /** These are for the host only. */
  | { t: 'bot'; seat: number; bot: Level; faction: string }
  | { t: 'rules'; rules: Rules }
  | { t: 'remove'; seat: number }
  | { t: 'start' }
  /** Everything for this match is there, so that its clock can begin. */
  | { t: 'loaded' }
  | { t: 'do'; command: Command }
  | { t: 'print'; tick: number; print: string }
  | { t: 'pause'; paused: boolean }
  /** Shows a place to the partner. */
  | { t: 'ping'; x: number; y: number }
  | { t: 'over' }
  | { t: 'leave' };

export type FromRelay =
  | { t: 'room'; room: RoomInfo; you: number }
  | { t: 'moves'; match: number; list: Stamped[]; tick: number }
  | { t: 'tick'; tick: number }
  | { t: 'ping'; seat: number; x: number; y: number }
  /** This copy went its own way: play it again from the moves. */
  | { t: 'again' }
  | { t: 'no'; why: string };

type Check = (v: unknown) => boolean;
const whole = (min: number, max: number): Check => (v) => Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max;
const within = (min: number, max: number): Check => (v) => typeof v === 'number' && v >= min && v <= max;
const like = (form: RegExp): Check => (v) => typeof v === 'string' && form.test(v);
const fits = (v: unknown, shape: Record<string, Check>): boolean => typeof v === 'object' && v !== null && Object.entries(shape).every(([key, ok]) => ok((v as Record<string, unknown>)[key]));

const FAR = 1e9, flag: Check = (v) => typeof v === 'boolean', seat = whole(0, 3), faction = like(/^[a-z]{2,20}$/), level: Check = (v) => (LEVELS as readonly unknown[]).includes(v);
export const isName = like(new RegExp(`^[\\p{L}\\p{N}](?:[\\p{L}\\p{N} ]{0,${NAME.longest - 2}}[\\p{L}\\p{N}])$`, 'u'));

const SHAPES: Record<ToRelay['t'], Record<string, Check>> = {
  hello: { v: whole(0, FAR), rules: like(/^[\w-]{1,40}$/), name: isName, key: like(/^[\w-]{16,64}$/), spare: flag, match: whole(0, FAR), moves: whole(0, FAR), tick: whole(0, FAR) },
  sit: { seat }, faction: { faction }, ready: { ready: flag }, bot: { seat, bot: level, faction },
  rules: { rules: (v) => readRules(v) !== null },
  remove: { seat }, start: {}, lobby: {}, loaded: {}, do: { command: (v) => readCommand(v) !== null },
  print: { tick: whole(1, FAR), print: like(/^[0-9a-f]{8}$/) }, pause: { paused: flag }, ping: { x: within(-10, 200), y: within(-10, 200) }, over: {}, leave: {},
};

/** What kind of match a room is for, or null when that makes no sense. Anything else in it is left out. */
export function readRules(v: unknown): Rules | null {
  if (!fits(v, { size: (n) => n === 2 || n === 4, rich: flag, legends: flag })) return null;
  const { size, rich, legends } = v as Rules;
  return { size, rich, legends };
}

/** The longest message a player may send. */
const LONGEST = 600;

/** Reads what a player sent. Null for anything that is not a proper message. */
export function readMessage(text: unknown): ToRelay | null {
  if (typeof text !== 'string' || text.length > LONGEST) return null;
  let v: unknown;
  try { v = JSON.parse(text); } catch { return null; }
  const kind = (v as { t?: unknown } | null)?.t;
  return typeof kind === 'string' && Object.hasOwn(SHAPES, kind) && fits(v, SHAPES[kind as ToRelay['t']]) ? (v as ToRelay) : null;
}

const WORDS = ['ANVIL', 'ARROW', 'BANNER', 'BELL', 'CASTLE', 'DRAGON', 'FALCON', 'HAMMER', 'LANTERN', 'RAVEN', 'SHIELD', 'TOWER'];
/** An example of a code, for those who have to type one. */
export const SAMPLE_CODE = 'RAVEN-482107';
/** A code that is easy to say out loud. Ten million of them make guessing hopeless. `dice` gives numbers from 0 up to 1. */
export const makeCode = (dice: () => number) => `${WORDS[Math.floor(dice() * WORDS.length)]}-${100_000 + Math.floor(dice() * 900_000)}`;

/** Finds the code in what somebody typed or pasted, also without the dash or as a whole link. */
export function readCode(text: string): string | null {
  const found = /([a-z]+)[\s-]*(\d{6})\s*$/i.exec(text.trim()), word = found?.[1].toUpperCase();
  return found && WORDS.includes(word!) ? `${word}-${found[2]}` : null;
}
