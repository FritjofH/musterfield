import { BUILDINGS } from '../src/factions';
import { autoplay } from '../src/sim/autoplay';
const [f, n] = [process.argv[2], Number(process.argv[3])], first: Record<string, number[]> = {}, count = [0, 0];
for (let seed = 1; seed <= n; seed++) {
  const seen = new Set<string>();
  const g = autoplay(seed, [{ faction: f, style: 'hard' }, { faction: f, style: 'hard' }], 200, undefined, (game) => { for (const b of game.state.buildings) if ((BUILDINGS[b.kind].role === 'special' || BUILDINGS[b.kind].legend) && !seen.has(b.owner + b.kind)) { seen.add(b.owner + b.kind); (first[b.kind] ??= []).push(game.state.tick / 1200); } });
  count[0] += g.state.tick / 1200;
}
console.log(f, 'mean minutes', (count[0] / n).toFixed(1), Object.entries(first).map(([k, v]) => `${k} ${Math.round(v.length / n / 2 * 100)}% at ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)}`).join(', '));
