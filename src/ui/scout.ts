import { DAMAGE } from '../data/damage';
import { UNITS } from '../factions';
import { type Army, armyOf, shareOf, toughness } from '../sim/bots/scout';
import type { Match } from '../match';
import { strikesUp } from '../sim/sends';
import type { ArmorType, AttackType } from '../sim/types';
import { h } from './dom';
import { ARMOR_NAMES, armorColor, armorSign, ATTACK_NAMES, attackColor, attackSign } from './icons';
import { teamName } from './sides';

/** Kinds of soldiers listed for each side. Two factions together have far more. */
const LISTED = 9;
const COUNTERS = ['normal', 'pierce', 'magic'] as const;

/** How an army is made up, by something that its units have, weighed by how much they can take. */
function mixOf<T extends string>(army: Army, what: (kind: string) => T): [T, number][] {
  const sums = new Map<T, number>();
  let whole = 0;
  for (const [kind, many] of army) { const w = many * toughness(UNITS[kind]); whole += w; sums.set(what(kind), (sums.get(what(kind)) ?? 0) + w); }
  return [...sums].map(([k, v]) => [k, v / whole] as [T, number]).sort((a, b) => b[1] - a[1]);
}

/** One sentence about what would help most against what the enemy sends. */
export function advice(mine: Army, theirs: Army): string {
  if (theirs.size === 0) return 'The enemy has no soldiers yet.';
  const flyers = shareOf(theirs, (u) => u.flying === true), up = shareOf(mine, strikesUp);
  if (flyers > 0.2 && up < flyers) return `${Math.round(flyers * 100)}% of them fly, and few of yours can shoot up.`;
  const armor = mixOf(theirs, (k) => UNITS[k].armorType), worth = (t: AttackType) => armor.reduce((sum, [a, share]) => sum + share * DAMAGE[t][a], 0);
  const best = COUNTERS.reduce((a, b) => (worth(b) > worth(a) ? b : a)), [worn, share] = armor[0];
  return `${Math.round(share * 100)}% wear ${ARMOR_NAMES[worn]} armour. ${ATTACK_NAMES[best]} attacks hurt them most.`;
}

/** Both armies side by side, so that one can see why a fight goes as it does. */
export class Scout {
  private readonly body = h('div', { class: 'body' });
  readonly root = h('aside', { class: 'scout panel' }, h('h3', {}, 'Armies'), this.body);
  private last = '';

  update(match: Match): void {
    const { game } = match, { team } = game.state.players[match.me];
    const [mine, theirs] = [team, 1 - team].map((t) => armyOf(game, t)), key = JSON.stringify([match.watching, match.setup.seats, [...mine], [...theirs]]);
    if (key === this.last) return;
    this.last = key;
    this.body.replaceChildren(this.side(teamName(match, team, 'Yours', 'Theirs'), mine, team), this.side(teamName(match, 1 - team, 'Yours', 'Theirs'), theirs, 1 - team), ...(match.watching ? [] : [h('p', { class: 'advice' }, advice(mine, theirs))]));
  }

  private side(title: string, army: Army, team: number): HTMLElement {
    return h('section', {}, h('h4', { class: `side${team}` }, title),
      this.bar(mixOf(army, (k) => UNITS[k].attack.type), (t: AttackType) => [attackSign(t, 14), attackColor(t), ATTACK_NAMES[t]]), this.bar(mixOf(army, (k) => UNITS[k].armorType), (t: ArmorType) => [armorSign(t, 14), armorColor(t), ARMOR_NAMES[t]]),
      h('ul', {}, ...[...army].sort((a, b) => b[1] - a[1]).slice(0, LISTED).map(([kind, many]) => h('li', {}, attackSign(UNITS[kind].attack.type, 14), armorSign(UNITS[kind].armorType, 14), h('span', {}, UNITS[kind].name), h('small', {}, `${many.toFixed(1)}/min`))), army.size > LISTED && h('li', { class: 'dim' }, `and ${army.size - LISTED} other kinds`)));
  }

  private bar<T extends string>(mix: [T, number][], look: (t: T) => [Node, string, string]): HTMLElement {
    return h('div', { class: 'mix' }, ...mix.map(([type, share]) => { const [icon, color, name] = look(type); return h('span', { style: `flex:${share};background:${color}55;border-color:${color}`, title: `${name} ${Math.round(share * 100)}%` }, share > 0.12 && icon); }));
  }
}
