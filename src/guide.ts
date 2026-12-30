import { BUILDINGS, menuOf, UNITS } from './factions';
import type { Match } from './match';
import { armyOf, valueAgainst } from './sim/bots/scout';
import { whyNotAfford } from './sim/limits';
import type { Building } from './sim/state';
import { feared } from './ui/describe';
import { ARMOR_NAMES, ATTACK_NAMES } from './ui/icons';

/** What the guide knows of the match and of what the player is doing. */
export interface Seen { match: Match; held: string | null; selected: number | null }
/** What to show: `at` picks the part of the screen that it is about, and `next` says whether reading it is enough. */
export interface Hint { text: string; at: string | null; next: boolean; step: number; of: number }

interface Step {
  /** The match runs until this holds; meanwhile `meanwhile` is shown. */
  when?: (seen: Seen) => boolean;
  meanwhile?: string;
  say: (seen: Seen) => string;
  at?: (seen: Seen) => string | null;
  /** What the player must do. Without it, reading is enough. */
  done?: (seen: Seen, before: number) => boolean;
}

const mine = ({ match }: Seen): Building[] => match.game.state.buildings.filter((b) => b.owner === match.me && b.kind !== 'castle');
const menu = ({ match }: Seen) => menuOf(match.game.state.players[match.me].faction);
const card = (seen: Seen, kind: string) => `.menu .card:nth-child(${menu(seen).indexOf(kind) + 1})`;
const nameOf = (kind: string) => { const { unit, name } = BUILDINGS[kind]; return unit ? UNITS[unit].name : name; };
const enemyOf = ({ match }: Seen) => armyOf(match.game, 1 - match.game.state.players[match.me].team);
const canPay = ({ match }: Seen, kind: string) => whyNotAfford(match.game.state.players[match.me], kind) === null;
const built = (seen: Seen, before: number) => mine(seen).length > before;

/** What suits best against what the enemy sends, among what the menu offers. */
export function answerOf(seen: Seen): string {
  const enemy = enemyOf(seen), worth = (kind: string) => valueAgainst(BUILDINGS[kind], enemy);
  return menu(seen).filter((k) => BUILDINGS[k].unit && BUILDINGS[k].role !== 'siege').reduce((a, b) => (worth(b) > worth(a) ? b : a));
}

const upgradable = (seen: Seen) => mine(seen).find((b) => b.building === 0 && (BUILDINGS[b.kind].upgrades ?? []).some((u) => canPay(seen, u)));

function threat(seen: Seen): string {
  const [kind] = [...enemyOf(seen)].sort((a, b) => b[1] - a[1])[0], { name, armorType, flying } = UNITS[kind], fear = feared(armorType);
  return `The enemy sends a ${name}${flying ? ', which flies,' : ''} in ${ARMOR_NAMES[armorType]} armour.${fear.length > 0 ? ` ${fear.map((t) => ATTACK_NAMES[t]).join(' and ')} attacks hurt that most.` : ''} This panel always shows what both sides send.`;
}

const STEPS: Step[] = [
  { say: () => 'This castle is yours. Bring down the one at the other end before yours falls. The match waits for you while I explain.' },
  { say: (s) => `Your buildings send out soldiers by themselves. Choose the ${nameOf(menu(s)[0])}.`, at: (s) => card(s, menu(s)[0]), done: (s, before) => s.held === menu(s)[0] || built(s, before) },
  { say: (s) => (s.held ? 'Now place it on open ground. The nearer the front, the sooner its soldiers get there.' : `Choose the ${nameOf(menu(s)[0])} again, and then place it on open ground.`), at: (s) => (s.held ? null : card(s, menu(s)[0])), done: built },
  { say: () => 'Here are your gold and timber. Gold comes every ten seconds, when the ring is full, and every building makes it a little more. So never let gold lie idle.', at: () => '.purse' },
  { when: ({ match }) => match.game.state.units.some((u) => u.owner === match.me), meanwhile: 'Your building is going up. Its first soldier comes soon.', say: () => 'There goes your first soldier! They find the way and fight by themselves. You decide what to build, and where.' },
  { when: (s) => enemyOf(s).size > 0, meanwhile: 'Let us see what the enemy builds.', say: threat, at: () => '.scout' },
  { when: (s) => enemyOf(s).size > 0 && canPay(s, answerOf(s)), meanwhile: 'Save a little gold now. I will tell you what for.', say: (s) => `A good answer is the ${nameOf(answerOf(s))}. ${s.held ? 'Place it.' : 'Choose it, and place it.'}`, at: (s) => (s.held ? null : card(s, answerOf(s))), done: built },
  { when: (s) => upgradable(s) !== undefined, meanwhile: 'Go on building as you like. When you can pay for an upgrade, I will show you how.', say: (s) => { const b = upgradable(s); return !b || s.selected !== b.id ? `You can make a building better. Click your ${b ? BUILDINGS[b.kind].name : 'building'} on the field.` : 'Now choose the upgrade. It costs less than a new building, and its soldiers are much stronger.'; }, at: (s) => (s.selected !== null && s.selected === upgradable(s)?.id ? '.inspector .deeds' : null), done: (s) => mine(s).some((b) => BUILDINGS[b.kind].upgradeOnly) },
  { say: () => 'If your castle is ever in trouble, use the rescue: it strikes down every enemy in a circle, but only once in a match.', at: () => '.rescue' },
  { say: () => 'That is all you need. Mix your soldiers, answer what the enemy sends, and bring that castle down!' },
];

/** Leads somebody through a first match, one thing at a time. The match stands still while the player reads and acts. */
export class Guide {
  over = false;
  private step = 0;
  private begun = false;
  private before = 0;

  /** Whether the match has to wait for the player. */
  get holds(): boolean { return !this.over && this.begun; }

  /** Follows what happened, and returns what to show now. */
  update(seen: Seen): Hint | null {
    while (!this.over) {
      const { when, done } = STEPS[this.step];
      if (!this.begun && when && !when(seen)) return this.hint(STEPS[this.step].meanwhile ?? '', null, false);
      if (!this.begun) { this.begun = true; this.before = mine(seen).length; }
      if (!done?.(seen, this.before)) return this.hint(STEPS[this.step].say(seen), STEPS[this.step].at?.(seen) ?? null, !done);
      this.next();
    }
    return null;
  }

  next(): void {
    this.begun = false;
    if (++this.step >= STEPS.length) this.over = true;
  }

  private hint(text: string, at: string | null, next: boolean): Hint { return { text, at, next, step: this.step + 1, of: STEPS.length }; }
}
