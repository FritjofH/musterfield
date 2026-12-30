/** All that a player can do. Anything that comes from outside goes through `readCommand` first. */
export type Command =
  | { type: 'build'; kind: string; x: number; y: number }
  | { type: 'upgrade'; id: number; kind: string }
  | { type: 'sell'; id: number }
  | { type: 'rescue'; x: number; y: number }
  | { type: 'yield' };

const whole = (v: unknown) => Number.isSafeInteger(v), real = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const word = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length < 40;
const SHAPES: Record<Command['type'], Record<string, (v: unknown) => boolean>> = {
  build: { kind: word, x: whole, y: whole }, upgrade: { id: whole, kind: word }, sell: { id: whole }, rescue: { x: real, y: real }, yield: {},
};

/** A command from an unknown value, with nothing in it that does not belong there, or null. */
export function readCommand(value: unknown): Command | null {
  if (typeof value !== 'object' || value === null) return null;
  const given = value as Record<string, unknown>, type = given.type;
  if (typeof type !== 'string' || !Object.hasOwn(SHAPES, type)) return null;
  const shape = Object.entries(SHAPES[type as Command['type']]);
  if (!shape.every(([key, fits]) => fits(given[key]))) return null;
  return Object.fromEntries([['type', type], ...shape.map(([key]) => [key, given[key]])]) as unknown as Command;
}
