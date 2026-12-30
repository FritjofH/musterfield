/** The parts of the relay where an error can come up. */
const PLACES = ['create-room', 'wake-room', 'join-room', 'message', 'goodbye', 'clock', 'alarm'] as const;
export type Place = (typeof PLACES)[number];

const KINDS = ['Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError'];
/** What Cloudflare sets on errors of its own. */
const FLAGS = [['overloaded', 'Overloaded'], ['retryable', 'Interrupted']] as const;
const CODE = new RegExp(`^(${PLACES.join('|')}) (${[...KINDS, ...FLAGS.map(([, kind]) => kind), 'Other'].join('|')}) \\d{1,7}:\\d{1,7}$`);

export const isFaultCode = (text: string) => CODE.test(text);

/**
 * All that is ever written down about an error: the place, the kind, and the line and column in the uploaded code.
 * Never its message, which can quote what a player sent: a name, or a text meant for whoever reads the log.
 */
export function faultCode(place: Place, error: unknown): string {
  const { name, message, stack } = Object(error) as Record<string, unknown>;
  const flag = FLAGS.find(([key]) => (Object(error) as Record<string, unknown>)[key] === true);
  const kind = flag?.[1] ?? KINDS.find((k) => k === name) ?? 'Other';
  const [, line = '0', column = '0'] = /:(\d{1,7}):(\d{1,7})\)?$/m.exec(String(stack ?? '').replace(String(message), '')) ?? [];
  return `${place} ${kind} ${line}:${column}`;
}

/** Writes the code down, as Cloudflare does not for an error on its way to another part of the relay, and gives the error to throw on. Cloudflare writes down the message of one that nobody catches. */
function fault(place: Place, error: unknown): Error {
  if (error instanceof Error && isFaultCode(error.message)) return new Error(error.message);
  const code = faultCode(place, error);
  console.error(code);
  return new Error(code);
}

/** Runs something, and lets no error out with more in it than its code. Only for rooms: what is written down while a page asks for something gets the address it asked for next to it. */
export function guarded<T>(place: Place, run: () => T): T {
  try {
    const result = run();
    return result instanceof Promise ? (result.catch((e: unknown) => { throw fault(place, e); }) as T) : result;
  } catch (e) { throw fault(place, e); }
}
