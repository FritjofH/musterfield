import { DurableObject } from 'cloudflare:workers';
import { type FromRelay, type Hello, makeCode, readCode, readMessage, readRules, type Stamped, type ToRelay } from '../../src/net/messages';
import { Bucket } from './bucket';
import { guarded } from './faults';
import { BEAT_MS, newRoom, Room, wake, type Saved } from './room';

const DAY = 24 * 60 * 60 * 1000;
/** Messages a player may send in a second, and how many can be saved up. */
const RATE = 20, BURST = 60;
/** Pings make a sound for the partner. The page sends no more than one a second. */
const PINGS = 1, PING_BURST = 10;
/** Connections to one room, also those that have not said who they are. */
const MOST_SOCKETS = 12, HELLO_MS = 10_000;
type Allowance = 'ping' | 'rest';
/** What a connection remembers while the room sleeps. */
interface Tag { key: string | null; since: number }
const tagOf = (ws: WebSocket) => ws.deserializeAttachment() as Tag;
const tag = (ws: WebSocket, key: string | null) => ws.serializeAttachment({ key, since: Date.now() } satisfies Tag);

const dice = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

/** One room. It sleeps while nobody sends anything, without losing the connections. */
export class GameRoom extends DurableObject<Env> {
  private room: Room | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly allowance = new Map<WebSocket, Record<Allowance, Bucket>>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    guarded('wake-room', () => {
      const saved = ctx.storage.kv.get<Saved>('room');
      if (saved) this.open(wake(saved, this.moves('ORDER BY n DESC LIMIT 1')[0]));
    });
  }

  private moves(which: string, ...values: number[]) {
    return this.ctx.storage.sql.exec<{ move: string }>(`SELECT move FROM moves ${which}`, ...values).toArray().map((r) => JSON.parse(r.move) as Stamped);
  }

  private open(saved: Saved) {
    const { storage } = this.ctx;
    this.room = new Room(saved, {
      send: (key, message) => this.sockets(key).forEach((ws) => ws.send(JSON.stringify(message satisfies FromRelay))),
      here: () => new Set(this.sockets().map((ws) => tagOf(ws).key!)),
      save: (s) => storage.kv.put('room', s),
      append: (m) => { storage.sql.exec('INSERT INTO moves (n, move) VALUES (?, ?)', m.n, JSON.stringify(m)); },
      movesFrom: (n) => this.moves('WHERE n >= ? ORDER BY n', n),
      forget: () => { storage.sql.exec('DELETE FROM moves'); },
      seed: () => Math.floor(dice() * 2 ** 31),
      clock: (on) => this.clock(on),
      close: (key) => this.sockets(key).forEach((ws) => this.turnAway(ws, 'You were removed from this room.')),
    });
  }

  /** The open connections of players who said hello, or those of one player. */
  private sockets(key?: string) {
    return this.ctx.getWebSockets().filter((ws) => {
      const owner = tagOf(ws).key;
      return ws.readyState === WebSocket.OPEN && owner !== null && (key === undefined || owner === key);
    });
  }

  private clock(on: boolean) {
    if (on === (this.timer !== null)) return;
    if (this.timer) clearInterval(this.timer);
    this.timer = on ? setInterval(() => guarded('clock', () => this.room?.beat()), BEAT_MS) : null;
  }

  /** False when the code is taken. */
  async create(...args: Parameters<typeof newRoom>): Promise<boolean> { return guarded('create-room', () => this.begin(...args)); }

  private async begin(...args: Parameters<typeof newRoom>): Promise<boolean> {
    if (this.room) return false;
    const saved = newRoom(...args);
    // Only here: a guessed code must not leave anything behind.
    this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS moves (n INTEGER PRIMARY KEY, move TEXT NOT NULL)');
    this.ctx.storage.kv.put('room', saved);
    this.open(saved);
    await this.ctx.storage.setAlarm(Date.now() + DAY);
    return true;
  }

  override async fetch(): Promise<Response> { return guarded('join-room', () => this.admit()); }

  private admit(): Response {
    if (!this.room) return new Response('No such room', { status: 404 });
    this.closeSilent();
    if (this.ctx.getWebSockets().length >= MOST_SOCKETS) return new Response('Too many connections', { status: 429 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    tag(server, null);
    return new Response(null, { status: 101, webSocket: client });
  }

  override webSocketMessage(ws: WebSocket, text: string | ArrayBuffer) { guarded('message', () => this.hear(ws, text)); }

  private hear(ws: WebSocket, text: string | ArrayBuffer) {
    const message = readMessage(text), allowed = this.allowed(ws, message?.t === 'ping' ? 'ping' : 'rest');
    const understood = allowed && message && this.take(ws, message);
    if (!understood) ws.close(1008, 'Not understood');
  }

  /** False when the message makes no sense now: one hello for each connection, or a single one could take every seat. */
  private take(ws: WebSocket, message: ToRelay): boolean {
    const { key } = tagOf(ws);
    if (message.t === 'hello') {
      if (key === null) this.greet(ws, message);
      return key === null;
    }
    if (key !== null) this.room?.handle(key, message);
    return key !== null;
  }

  private greet(ws: WebSocket, message: Hello) {
    const before = this.sockets(message.key);
    tag(ws, message.key);
    const refused = this.room ? this.room.hello(message, before.length > 0) : 'This room is gone.';
    if (refused) { this.turnAway(ws, refused); return; }
    // A reload can be faster than the end of the old connection.
    for (const old of before) { tag(old, null); old.close(1000, 'Opened elsewhere'); }
  }

  private turnAway(ws: WebSocket, why: string) {
    tag(ws, null);
    ws.send(JSON.stringify({ t: 'no', why } satisfies FromRelay));
    ws.close(1000, 'Refused');
  }

  /** Frees the places of connections that never said who they are. */
  private closeSilent() {
    for (const ws of this.ctx.getWebSockets()) {
      const { key, since } = tagOf(ws);
      if (key === null && Date.now() - since > HELLO_MS) ws.close(1008, 'No hello');
    }
  }

  private allowed(ws: WebSocket, kind: Allowance) {
    const buckets = this.allowance.get(ws) ?? { ping: new Bucket(PINGS, PING_BURST), rest: new Bucket(RATE, BURST) };
    this.allowance.set(ws, buckets);
    return buckets[kind].take();
  }

  override webSocketClose(ws: WebSocket) {
    guarded('goodbye', () => this.drop(ws));
    // Browsers wait for this answer. It fails when the connection is gone already.
    try { ws.close(1000); } catch { /* Then nobody waits. */ }
  }
  override webSocketError(ws: WebSocket) { guarded('goodbye', () => this.drop(ws)); }

  private drop(ws: WebSocket) {
    const { key } = tagOf(ws);
    tag(ws, null);
    this.allowance.delete(ws);
    if (key) this.room?.gone(key);
  }

  override async alarm() { await guarded('alarm', () => this.expire()); }

  /** A day later the room goes, unless somebody is still in it. */
  private async expire() {
    if (this.sockets().length > 0) { await this.ctx.storage.setAlarm(Date.now() + DAY); return; }
    this.room = null;
    await this.ctx.storage.deleteAll();
  }
}

function originAllowed(origin: string | null, env: Env): boolean {
  if (origin === env.PAGE) return true;
  // Only `npm run dev` sets this.
  if (!env.LOCAL) return false;
  try { return ['localhost', '127.0.0.1'].includes(new URL(origin ?? '').hostname); } catch { return false; }
}

/** One home connection has a whole /64 of IPv6 addresses, so those count as one. */
export function visitor(address: string | null): string {
  if (!address?.includes(':')) return address ?? 'local';
  const [head, tail] = address.split('::'), left = head.split(':').filter(Boolean), right = tail?.split(':').filter(Boolean) ?? [];
  const groups = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return groups.slice(0, 4).join(':');
}

const roomOf = (env: Env, code: string) => env.ROOMS.get(env.ROOMS.idFromName(code));

const LONGEST_REQUEST = 200;

/** Stricter limits for what costs the relay something. */
async function heavy(request: Request, env: Env): Promise<Response | null> {
  if (!(await env.CREATE.limit({ key: visitor(request.headers.get('CF-Connecting-IP')) })).success) return new Response('Too many requests', { status: 429 });
  return Number(request.headers.get('Content-Length') ?? Infinity) > LONGEST_REQUEST ? new Response('Too large', { status: 413 }) : null;
}

async function createRoom(request: Request, env: Env): Promise<Response> {
  const refused = await heavy(request, env);
  if (refused) return refused;
  const rules = readRules(await request.json().catch(() => null));
  if (!rules) return new Response('Bad request', { status: 400 });
  for (let tries = 0; tries < 5; tries++) {
    const code = makeCode(dice);
    if (await roomOf(env, code).create(code, rules, 0)) return Response.json({ code });
  }
  return new Response('No free code', { status: 503 });
}

function join(url: URL, request: Request, env: Env): Response | Promise<Response> {
  const code = readCode(url.pathname), joins = request.headers.get('Upgrade') === 'websocket';
  // Not the address that was asked for: Cloudflare writes it down next to an error.
  return code && joins ? roomOf(env, code).fetch(new Request('https://room/', request)) : new Response('Not found', { status: 404 });
}

const ROUTES: [method: string, path: RegExp, run: (url: URL, request: Request, env: Env) => Response | Promise<Response>][] = [
  ['POST', /^\/rooms$/, (_, request, env) => createRoom(request, env)],
  ['GET', /^\/rooms\/[\w-]+$/, join],
];

function route(request: Request, env: Env): Response | Promise<Response> {
  const url = new URL(request.url), found = ROUTES.find(([method, path]) => method === request.method && path.test(url.pathname));
  return found ? found[2](url, request, env) : new Response('Not found', { status: 404 });
}

async function answer(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('Origin');
  if (!originAllowed(origin, env)) return new Response('Not allowed', { status: 403 });
  const { success } = await env.LIMIT.limit({ key: visitor(request.headers.get('CF-Connecting-IP')) });
  if (!success) return new Response('Too many requests', { status: 429 });
  const cors = { 'Access-Control-Allow-Origin': origin!, 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin', 'X-Content-Type-Options': 'nosniff' };
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
  const response = await route(request, env);
  if (response.status === 101) return response;
  const open = new Response(response.body, response);
  for (const [name, value] of Object.entries(cors)) open.headers.set(name, value);
  return open;
}

export default {
  async fetch(request, env): Promise<Response> {
    try { return await answer(request, env); } catch {
      // A room has written its error down as a code. Others are not: next to them would stand the address that was asked for.
      return new Response('Something went wrong', { status: 500 });
    }
  },
} satisfies ExportedHandler<Env>;
