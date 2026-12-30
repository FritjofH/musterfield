/**
 * How strong is each kind of army, and each soldier for its gold? `node tools/armies.mjs <matches> <file> [first seed]` plays and adds to the
 * file, and `node tools/armies.mjs 0 <file>` only reads it again. `--all` leaves no core free. Likings are drawn by lot, so they cannot come from winning or losing.
 */
import { spawn } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { bundled } from './bundle.mjs';

const matches = Number(process.argv[2]), file = process.argv[3], from = Number(process.argv.slice(4).find((a) => !a.startsWith('--')) ?? 1), CHUNK = 16, began = Date.now();
if (matches > 0) {
  if (from === 1) writeFileSync(file, '');
  const jobs = Array.from({ length: Math.ceil(matches / CHUNK) }, (_, i) => from + i * CHUNK);
  await bundled('tools/armies.ts', (tool) => Promise.all(Array.from({ length: Math.max(1, availableParallelism() - (process.argv.includes('--all') ? 0 : 2)) }, async () => {
    while (jobs.length > 0) await new Promise((done, fail) => {
      const child = spawn(process.execPath, [tool, String(jobs.shift()), String(CHUNK)], { stdio: ['ignore', 'pipe', 'inherit'] });
      let text = '';
      child.stdout.on('data', (part) => { text += part; });
      child.on('close', (code) => { appendFileSync(file, text); if (code === 0) done(); else fail(new Error('A match tool failed.')); });
    });
  })));
}

const lines = readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l)), whole = lines.filter((l) => !l.broken);
const mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1), sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const seats = whole.flatMap((l) => l.sides.map((s, i) => ({ ...s, won: Number(l.winner === i), foe: l.sides[1 - i], minutes: l.minutes, all: sum(s.gold) || 1 })));
const rate = (list) => { const p = mean(list.map((s) => s.won)); return list.length === 0 ? '-' : `${(p * 100).toFixed(0)}±${(196 * Math.sqrt((p * (1 - p)) / list.length)).toFixed(0)}`; };
const names = [...new Set(seats.map((s) => s.faction))].sort(), armies = ['mixed', 'melee', 'ranged', 'magic', 'air', 'siege'], minutes = whole.map((l) => l.minutes).sort((a, b) => a - b);
const table = (title, columns, rows) => { console.log(`\n${title}\n${''.padEnd(12)}${columns.map((c) => c.padEnd(10)).join('')}`); for (const [name, cells] of rows) console.log(name.padEnd(12) + cells.map((c) => c.padEnd(10)).join('')); };

console.log(`${whole.length} matches, ${lines.length - whole.length} broken, minutes 5/50/95%: ${[0.05, 0.5, 0.95].map((q) => minutes[Math.floor(minutes.length * q)].toFixed(1)).join(' / ')}, ${(mean(minutes.map((m) => Number(m >= 10 && m <= 20))) * 100).toFixed(0)}% in 10-20 min`);
table('Row faction beats column faction, %', names, names.map((a) => [a, names.map((b) => (a === b ? '' : rate(seats.filter((s) => s.faction === a && s.foe.faction === b))))]));
table('Wins of each kind of army against other factions and armies, %', armies, [...names.map((f) => [f, armies.map((k) => rate(seats.filter((s) => s.faction === f && s.army === k && s.foe.faction !== f)))]), ['all', armies.map((k) => rate(seats.filter((s) => s.army === k && s.foe.faction !== s.faction)))]]);
table('Row army beats column army, %', armies, armies.map((a) => [a, armies.map((b) => (a === b ? '' : rate(seats.filter((s) => s.army === a && s.foe.army === b))))]));

/** By lot some like a soldier more. How much more often do they win, for each tenth of their gold that goes there instead of elsewhere? */
function worth(list, kind) {
  const n = list.length, share = list.map((s) => (s.gold[kind] ?? 0) / s.all), z = list.map((s) => s.luck[kind]), won = list.map((s) => s.won - mean(list.filter((o) => o.foe.faction === s.foe.faction).map((o) => o.won)));
  const mz = mean(z), ms = mean(share), cov = (v, mv) => mean(v.map((x, i) => (x - mv) * (z[i] - mz))), shift = cov(share, ms), slope = cov(won, 0) / shift;
  const rest = won.map((w, i) => w - slope * (share[i] - ms)), error = Math.sqrt(mean(rest.map((r) => r * r)) * mean(z.map((x) => (x - mz) ** 2)) / n) / Math.abs(shift);
  return { kind, share: ms, points: slope * 10, margin: 19.6 * error, pull: shift };
}
for (const f of names) {
  const list = seats.filter((s) => s.faction === f), kinds = Object.keys(list[0].luck);
  console.log(`\n${f}: building, share of the gold, points of winning for each further 10% of the gold`);
  for (const w of kinds.map((k) => worth(list, k)).sort((a, b) => b.points - a.points)) console.log(`  ${w.kind.padEnd(18)} ${(w.share * 100).toFixed(1).padStart(5)}%   ${(w.points >= 0 ? '+' : '') + w.points.toFixed(1)} ±${w.margin.toFixed(1)}`);
}
console.log(`\n${((Date.now() - began) / 1000).toFixed(0)} s`);
