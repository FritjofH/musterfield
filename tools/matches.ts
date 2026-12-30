/** Plays one matchup and prints a line per match. Started by `tools/simulate.mjs`. A side is written as faction:style. */
import { autoplay, type BotSeat } from '../src/sim/autoplay';

const [a, b, first, count] = [process.argv[2], process.argv[3], Number(process.argv[4]), Number(process.argv[5])];
const seat = (text: string): BotSeat => { const [faction, style] = text.split(':'); return { faction, style: style as BotSeat['style'] }; };

for (let seed = first; seed < first + count; seed++) {
  // Every other match they change sides.
  const swapped = seed % 2 === 0, seats: [BotSeat, BotSeat] = swapped ? [seat(b), seat(a)] : [seat(a), seat(b)];
  const crowd: number[] = [];
  try {
    const { state } = autoplay(seed, seats, 100, undefined, (g) => crowd.push(g.state.units.length)), won = (state.winner === 1) === swapped, me = Number(swapped);
    console.log(JSON.stringify({
      match: `${a} ${b}`, seed, won, left: state.winner === 0, minutes: state.tick / 1200, crowd: crowd.slice(60).reduce((a, b) => a + b, 0) / Math.max(1, crowd.length - 60), peak: Math.max(...crowd), rescues: state.players.map((p) => 1 - p.rescues),
      dealt: state.players[me].dealt, other: state.players[1 - me].dealt, spent: state.players.map((p) => p.spent),
      built: [me, 1 - me].map((p) => state.buildings.filter((o) => o.owner === p).map((o) => o.kind)),
    }));
  } catch (error) { console.log(JSON.stringify({ match: `${a} ${b}`, seed, broken: String(error) })); }
}
