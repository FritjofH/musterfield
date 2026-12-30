import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Link } from '../src/net/link';

const opened: Socket[] = [];
/** A connection whose other end never confirms that it is closed. */
class Socket {
  static readonly OPEN = 1;
  readyState = 1;
  sent: string[] = [];
  onopen?: () => void;
  onmessage?: (e: { data: string }) => void;
  onclose?: ((e: { code: number }) => void) | null;
  constructor() {
    opened.push(this);
    queueMicrotask(() => { this.onopen?.(); this.onmessage?.({ data: JSON.stringify({ t: 'room', room: { code: 'RAVEN-111111' }, you: 0 }) }); });
  }
  send(text: string): void { this.sent.push(text); }
  close(): void { this.readyState = 2; }
}

beforeEach(() => {
  opened.length = 0;
  vi.useFakeTimers();
  vi.stubGlobal('__RULES__', 'test');
  vi.stubGlobal('WebSocket', Socket);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('comes in anew at once, even if nobody confirms the end of the old connection', async () => {
  const link = await Link.join('RAVEN-111111', 'Anna'), online = vi.fn();
  link.listener = { online };
  link.again();
  await vi.advanceTimersByTimeAsync(1000);
  expect(opened).toHaveLength(2);
  expect(online.mock.calls).toEqual([[false], [true]]);
  expect(link.online).toBe(true);
});

it('does not hear the old connection any more after that', async () => {
  const link = await Link.join('RAVEN-111111', 'Anna'), tick = vi.fn();
  link.listener = { tick };
  link.again();
  opened[0].onmessage?.({ data: '{"t":"tick","tick":5}' });
  opened[0].onclose?.({ code: 1006 });
  await vi.advanceTimersByTimeAsync(20000);
  expect(tick).not.toHaveBeenCalled();
  expect(opened).toHaveLength(2);
});
