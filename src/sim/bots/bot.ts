import { RESCUE, ticks } from '../../data/balance';
import { BUILDINGS } from '../../factions';
import { whyNever, whyNotYet } from '../limits';
import type { Command } from '../command';
import type { Game } from '../game';
import { random, type Unit } from '../state';
import { gap } from '../world';
import { type Option, options, type Style } from './plan';
import { siteFor } from './site';
import { paceOf, STYLES, type StyleName } from './styles';

/** How likely it is to think again about what it saves for, per second. More often, and it only ever buys what is cheap. */
const FORGETS = 0.02;

/** Plays one seat. It has its own dice, so that watching a bot think never changes the match. */
export class Bot {
  private readonly dice: { rng: number };
  private readonly style: Style;
  private next = 0;
  /** What it saves up for. */
  private wish: Option | null = null;

  constructor(private readonly game: Game, private readonly player: number, style: StyleName | Style) {
    this.style = typeof style === 'string' ? STYLES[style] : style;
    this.dice = { rng: (game.state.seed * 31 + player * 7919 + 1) >>> 0 };
    this.next = ticks(1 + random(this.dice) * 3);
  }

  /** What it does in this tick, or null. */
  move(): Command | null {
    const { state } = this.game;
    if (state.tick < this.next || state.winner !== null) return null;
    const { every, rest } = paceOf(this.style, state);
    this.next = state.tick + ticks(every);
    const move = this.help() ?? this.grow();
    if (move) this.next += ticks(rest);
    return move;
  }

  /** The rescue, when many enemies are at the gate or the castle is about to fall. */
  private help(): Command | null {
    const { state, world } = this.game, me = state.players[this.player], castle = world.castle(me.team);
    if (me.rescues < 1 || this.style.rescueAt === Infinity) return null;
    const near = state.units.filter((u) => u.team !== me.team && gap(castle.x, castle.y, castle.half, u) < 12);
    const many = near.length >= this.style.rescueAt && castle.hp < castle.most * 0.6, last = near.length >= 3 && castle.hp < castle.most * 0.25;
    return many || last ? { type: 'rescue', ...thickest(near) } : null;
  }

  private grow(): Command | null {
    this.wish = this.still(this.wish) ? this.wish : this.choose();
    if (!this.wish || whyNotYet(this.game.state, this.player, this.wish.kind, this.wish.on)) return null;
    const { kind, on } = this.wish;
    this.wish = null;
    if (on) return { type: 'upgrade', id: on.id, kind };
    const site = siteFor(this.game, this.player, kind);
    return site && { type: 'build', kind, ...site };
  }

  /** A wish is given up when it has gone, or now and then, since the enemy changes. */
  private still(wish: Option | null): wish is Option {
    return wish !== null && (!wish.on || this.game.world.byId.get(wish.on.id) === wish.on) && random(this.dice) > FORGETS * this.style.every;
  }

  /** The best thing it can have before long. */
  private choose(): Option | null {
    const me = this.game.state.players[this.player], soon = (kind: string) => me.timber >= BUILDINGS[kind].timber;
    const list = options(this.game, this.player, this.style, () => random(this.dice)).filter((o) => o.worth > 0 && soon(o.kind) && whyNever(this.game.state, this.player, o.kind, o.on) === null);
    return list.reduce<Option | null>((best, o) => (!best || o.worth > best.worth ? o : best), null);
  }
}

/** The place that catches most of them. */
function thickest(units: Unit[]): { x: number; y: number } {
  const caught = (at: Unit) => units.filter((u) => gap(at.x, at.y, 0, u) <= RESCUE.radius).length;
  const { x, y } = units.reduce((best, u) => (caught(u) > caught(best) ? u : best));
  return { x, y };
}
