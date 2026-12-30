/**
 * Many bot matches at once: `node tools/simulate.mjs <matches> <side,side,…>`, with sides such as kingdom:rush. Every side meets every other
 * one, or itself when there is only one. The margin is what 95 of 100 such runs stay within. `--units` also lists who did the damage.
 */
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { bundled } from './bundle.mjs';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), matches = Number(args[0]), sides = args[1].split(','), CHUNK = Math.min(20, Math.ceil(matches / 5));
const pairs = sides.length === 1 ? [[sides[0], sides[0]]] : sides.flatMap((a, i) => sides.slice(i + 1).map((b) => [a, b]));
const jobs = pairs.flatMap(([a, b]) => Array.from({ length: Math.ceil(matches / CHUNK) }, (_, i) => [a, b, i * CHUNK + 1, Math.min(CHUNK, matches - i * CHUNK)]));
const lines = [], began = Date.now();

const play = (file, job) => new Promise((done, fail) => {
  const child = spawn(process.execPath, [file, ...job.map(String)], { stdio: ['ignore', 'pipe', 'inherit'] });
  let text = '';
  child.stdout.on('data', (part) => { text += part; });
  child.on('close', (code) => { lines.push(...text.trim().split('\n').map((l) => JSON.parse(l))); if (code === 0) done(); else fail(new Error(`Failed: ${job.join(' ')}`)); });
});
await bundled('tools/matches.ts', async (file) => {
  const worker = async () => { while (jobs.length > 0) await play(file, jobs.shift()); };
  // Two cores stay free, so that the computer can still be used.
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 2) }, worker));
});

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length, percent = (v) => `${(v * 100).toFixed(1)}%`;
const whole = lines.filter((l) => !l.broken), broken = lines.filter((l) => l.broken), quantile = (list, q) => [...list].sort((a, b) => a - b)[Math.floor(list.length * q)];
console.log(`${'match'.padEnd(40)} n     first wins      left wins  minutes 5% / half / 95%   10-20 min`);
for (const [a, b] of pairs) {
  const own = whole.filter((l) => l.match === `${a} ${b}`);
  if (own.length === 0) { console.log(`${a} - ${b}: no match was played to its end. ${broken.find((l) => l.match === `${a} ${b}`)?.broken ?? ''}`); continue; }
  const won = mean(own.map((l) => Number(l.won))), minutes = own.map((l) => l.minutes);
  const margin = 1.96 * Math.sqrt((won * (1 - won)) / own.length), length = [0.05, 0.5, 0.95].map((q) => quantile(minutes, q).toFixed(1)).join(' / ');
  console.log(`${`${a} - ${b}`.padEnd(40)} ${String(own.length).padEnd(5)} ${`${percent(won)} ±${(margin * 100).toFixed(1)}`.padEnd(15)} ${percent(mean(own.map((l) => Number(l.left)))).padEnd(10)} ${length.padEnd(25)} ${percent(mean(minutes.map((m) => Number(m >= 10 && m <= 20))))}`);
}
for (const side of sides.length > 2 ? sides : []) {
  const own = whole.filter((l) => l.match.split(' ').includes(side)), won = own.filter((l) => (l.match.split(' ')[0] === side) === l.won).length;
  console.log(`  ${side.padEnd(38)} wins ${percent(won / own.length)} of all`);
}
console.log(`Units on the field after minute 5: ${mean(whole.map((l) => l.crowd)).toFixed(0)} on average, ${mean(whole.map((l) => l.peak)).toFixed(0)} at the most`);
if (process.argv.includes('--units')) listUnits();
console.log(`${broken.length} broken matches, ${Math.round((Date.now() - began) / 1000)} s`);
for (const b of broken.slice(0, 10)) console.log(`  ${b.match} seed ${b.seed}: ${b.broken}`);

/** Share of all damage, how many of them stand at the end, and how often the side that has more of them wins. */
function listUnits() {
  const dealt = {}, count = {}, ahead = {};
  for (const { dealt: a, other: b, built: [mine, theirs], won } of whole) {
    for (const [kind, damage] of [...Object.entries(a), ...Object.entries(b)]) dealt[kind] = (dealt[kind] ?? 0) + damage;
    for (const kind of new Set([...mine, ...theirs])) {
      const m = mine.filter((k) => k === kind).length, t = theirs.filter((k) => k === kind).length;
      count[kind] = (count[kind] ?? 0) + m + t;
      if (m !== t) (ahead[kind] ??= []).push(Number((m > t) === won));
    }
  }
  const all = Object.values(dealt).reduce((a, b) => a + b, 0);
  console.log(Object.entries(dealt).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${percent(v / all)}`).join('  '));
  for (const [kind, n] of Object.entries(count).sort((a, b) => b[1] - a[1])) console.log(`  ${kind.padEnd(16)} ${(n / whole.length / 2).toFixed(1).padStart(5)} per side at the end; more of them wins ${ahead[kind] ? percent(mean(ahead[kind])) : '-'}`);
}
