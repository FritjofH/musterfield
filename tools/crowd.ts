/** How long a tick takes with many units on the board, and whether any of them stands still for no reason: `npm run crowd -- 400`. */
import { UNITS } from '../src/factions';
import { fingerprint } from '../src/sim/fingerprint';
import { Game } from '../src/sim/game';
import { spawnUnit } from '../src/sim/spawn';
import { random, type Unit } from '../src/sim/state';

const many = Number(process.argv[2] ?? 400), LASTS = 2400, kinds = Object.keys(UNITS);

function battle(seed: number) {
  const game = Game.start({ seed, seats: [{ team: 0, faction: 'kingdom' }, { team: 1, faction: 'kingdom' }] }), { state, world } = game;
  for (const b of state.buildings) { b.most = b.hp = 1e9; }
  for (const [x, y] of [[13, 15], [13, 17], [13, 11], [17, 21], [19, 13], [21, 9]]) for (const p of [0, 1]) {
    state.players[p].gold = 1e6;
    game.dispatch(p, { type: 'build', kind: 'musterHall', x: p ? 84 - x : x, y });
  }
  const times: number[] = [], since = new Map<number, { x: number; y: number; at: number; hp: number }>(), idle: string[] = [];
  for (let t = 0; t < LASTS; t++) {
    for (const owner of [0, 1]) for (let n = state.units.filter((u) => u.owner === owner).length; n < many / 2; n++) {
      const x = 9 + random(state) * (t ? 6 : 26);
      spawnUnit(world, kinds[Math.floor(random(state) * kinds.length)], owner, owner ? 84 - x : x, t ? (random(state) < 0.5 ? 3 : 29) : 2 + random(state) * 28);
    }
    const began = performance.now();
    game.tick();
    times.push(performance.now() - began);
    for (const u of state.units) watch(u, t);
    game.takeEvents();
  }
  /** Standing for 12 seconds without a target in reach. */
  function watch(u: Unit, t: number) {
    const was = since.get(u.id);
    if (!was || Math.abs(u.x - was.x) + Math.abs(u.y - was.y) > 1 || u.swing >= 0 || u.cool > 0) { since.set(u.id, { x: u.x, y: u.y, at: t, hp: u.hp }); return; }
    if (t - was.at === 240) idle.push(`${u.kind} #${u.id} team ${u.team} at ${u.x.toFixed(1)},${u.y.toFixed(1)} t=${t} target ${world.byId.get(u.target)?.kind ?? '-'}`);
  }
  times.sort((a, b) => a - b);
  return { times, idle, end: fingerprint(state) };
}

const { times, idle, end } = battle(1), at = (share: number) => times[Math.floor(times.length * share)].toFixed(2);
console.log(`${many} units: median ${at(0.5)} ms, 95% ${at(0.95)} ms, worst ${at(0.9999)} ms per tick (budget 2 ms)`);
console.log(`${idle.length} units stood idle for 12 s`);
for (const line of idle.slice(0, 12)) console.log(`  ${line}`);
console.log(`same again: ${battle(1).end === end ? 'yes' : 'NO'} (${end})`);
