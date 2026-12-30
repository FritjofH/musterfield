/** Plays matches of two against two between bots, or one against one to compare, and prints a line per match. Started by `tools/pairs.mjs`. */
import { FACTIONS } from '../src/factions';
import { autoplay } from '../src/sim/autoplay';
import { random } from '../src/sim/state';

const [first, count, players = 4] = process.argv.slice(2).map(Number), all = Object.keys(FACTIONS);
for (let seed = first; seed < first + count; seed++) {
  const dice = { rng: seed * 7919 }, seats = Array.from({ length: players }, () => ({ faction: all[Math.floor(random(dice) * all.length)], style: 'hard' as const })), crowd: number[] = [];
  let last = performance.now(), slowest = 0;
  try {
    const { state } = autoplay(seed, seats, 100, undefined, (game) => {
      const now = performance.now();
      slowest = Math.max(slowest, (now - last) / 100);
      last = now;
      crowd.push(game.state.units.length);
    });
    console.log(JSON.stringify({ seed, winner: state.winner, factions: seats.map((s) => s.faction), minutes: state.tick / 1200, peak: Math.max(...crowd), slowest, timber: state.players.map((p) => Math.round(p.timber)) }));
  } catch (error) { console.log(JSON.stringify({ seed, broken: String(error) })); }
}
