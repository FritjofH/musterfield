import { isName } from './messages';

/** Who is playing on this device, and their seats in rooms. */
const NAME_KEY = 'musterfield.name', SEATS_KEY = 'musterfield.seats', MOST_SEATS = 8;
interface Seat { code: string; key: string }

const read = (store: () => Storage, key: string) => { try { return store().getItem(key); } catch { return null; } };
const write = (store: () => Storage, key: string, value: string) => { try { store().setItem(key, value); } catch { /* Blocked: it is asked for again next time. */ } };
const device = () => localStorage, tab = () => sessionStorage;

export function myName(): string {
  const name = read(device, NAME_KEY);
  return isName(name) ? name! : '';
}
export const storeName = (name: string) => write(device, NAME_KEY, name);

function seats(): Seat[] {
  try {
    const list: unknown = JSON.parse(read(device, SEATS_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((s: Partial<Seat> | null): s is Seat => typeof s?.code === 'string' && typeof s.key === 'string') : [];
  } catch { return []; }
}

/** The seat this tab has in a room. Two tabs are two players, so that one computer can try a game for two. */
export const seatHere = (code: string) => read(tab, `${SEATS_KEY}.${code}`);

/** Keys to try for a room, best first: this tab's own, or a new one, and then those of tabs that may be closed by now. */
export function keysFor(code: string): { key: string; spare: boolean }[] {
  const own = seatHere(code) ?? crypto.randomUUID(), old = seats().filter((s) => s.code === code && s.key !== own);
  return [{ key: own, spare: false }, ...old.map(({ key }) => ({ key, spare: true }))];
}

export function storeSeat(code: string, key: string) {
  write(tab, `${SEATS_KEY}.${code}`, key);
  write(device, SEATS_KEY, JSON.stringify([{ code, key }, ...seats().filter((s) => s.key !== key)].slice(0, MOST_SEATS)));
}
export function forgetSeat(code: string) {
  const key = seatHere(code);
  try { tab().removeItem(`${SEATS_KEY}.${code}`); } catch { /* Then there was none. */ }
  write(device, SEATS_KEY, JSON.stringify(seats().filter((s) => s.key !== key)));
}
