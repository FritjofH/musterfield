import './ui/base.css';
import './ui/hud.css';
import { App } from './app';
import { brokenRules } from './sim/check';
import { fingerprint } from './sim/fingerprint';
import type { StyleName } from './sim/bots/styles';
import { art } from './render/art';
import { relayAddress } from './net/link';
import { readCode } from './net/messages';
import { TITLE } from './title';

const loading = document.getElementById('loading')!;
// The title shows the Kingdom. The others come while the player chooses.
await art.load(['kingdom'], (share) => loading.style.setProperty('--share', String(share)));
loading.remove();
document.title = TITLE;
const app = new App(document.getElementById('view') as HTMLCanvasElement);

// For looking at one certain match: ?a=rush&b=air&seed=3&skip=400&mine=kingdom&theirs=kingdom. `a=me` plays it.
const ask = new URLSearchParams(location.search);
if (ask.has('a')) {
  const bot = (key: string) => { const name = ask.get(key) ?? 'normal'; return name === 'me' ? null : (name as StyleName); };
  const match = await app.start({ seed: Number(ask.get('seed') ?? 1), seats: ['mine', 'theirs'].map((key, team) => ({ team, faction: ask.get(key) ?? 'kingdom' })), bots: [bot('a'), bot('b')] });
  for (let i = 0; i < Number(ask.get('skip') ?? 0) * 20; i++) match.step();
  match.game.takeEvents();
}
const invited = relayAddress() ? readCode(location.hash) : null;
if (invited) void app.rejoin(invited);
/** For the console: `castle.check()` lists broken rules, and should be empty. */
Object.assign(globalThis, { castle: { app, check: () => brokenRules(app.match.game), fingerprint: () => fingerprint(app.match.game.state) } });
if (import.meta.env.DEV && ask.has('show')) await (await import('./show')).show(app, ask.get('show')!);
