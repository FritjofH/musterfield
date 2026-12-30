/** Two against two between bots: how long, how many soldiers, how slow. `node tools/pairs.mjs <matches> [cores] [players] [first seed]`: 2 players to compare. */
import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { promisify } from 'node:util';
import { bundled } from './bundle.mjs';

const matches = Number(process.argv[2] ?? 100), cores = Number(process.argv[3] ?? Math.max(1, availableParallelism() - 2)), players = process.argv[4] ?? '4', first = Number(process.argv[5] ?? 1), each = Math.ceil(matches / cores), run = promisify(execFile);
const texts = await bundled('tools/pairs.ts', (tool) => Promise.all(Array.from({ length: cores }, (_, i) => run(process.execPath, [tool, String(first + i * each), String(each), players], { maxBuffer: 1e9 }))));
const lines = texts.flatMap(({ stdout }) => stdout.trim().split('\n').map((l) => JSON.parse(l))), whole = lines.filter((l) => !l.broken);
const spread = (of) => { const list = whole.map(of).sort((a, b) => a - b); return [0.05, 0.5, 0.95].map((q) => list[Math.floor(list.length * q)].toFixed(1)).join(' / '); };
console.log(`${whole.length} matches, ${lines.length - whole.length} broken. At 5, 50 and 95%:\n  minutes ${spread((l) => l.minutes)}, 10-20 in ${Math.round((whole.filter((l) => l.minutes >= 10 && l.minutes <= 20).length / whole.length) * 100)}%\n  most soldiers at once ${spread((l) => l.peak)}\n  slowest five seconds, ms per tick with its bots ${spread((l) => l.slowest)}\n  left won ${Math.round((whole.filter((l) => l.winner === 0).length / whole.length) * 100)}%`);
for (const { seed, broken } of lines.filter((l) => l.broken).slice(0, 5)) console.log(`  seed ${seed}: ${broken}`);
