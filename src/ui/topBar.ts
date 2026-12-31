import { INCOME_EVERY, TICKS, TWILIGHT } from '../data/balance';
import { hourOf } from '../sim/buildings';
import { incomeOf } from '../sim/economy';
import type { Match } from '../match';
import { h } from './dom';
import { peopleOf } from './sides';
import { sign } from './icons';

export interface TopActions { pause(): void; speed(): void; settings(): void; help(): void }

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const HOURS = { day: '', dusk: 'Dusk: castles no longer heal', crumble: 'Both castles are crumbling. Finish it!' };

/** Purse, castles, clock and the buttons beside them. */
export class TopBar {
  readonly root: HTMLElement;
  private readonly gold = h('b', {});
  private readonly timber = h('b', {});
  private readonly income = h('b', {});
  private readonly ring = h('i', { class: 'ring' });
  private readonly time = h('span', { class: 'clock' });
  private readonly note = h('div', { class: 'hour', role: 'status' });
  private readonly castles = [0, 1].map((side) => h('div', { class: `castle side${side}` }, h('i', {}), h('span', {})));
  /** Who plays on either side, when others play too. */
  private readonly who = h('div', { class: 'who' });
  private readonly pause: HTMLElement;
  private readonly speed: HTMLElement;
  private last = '';

  constructor(actions: TopActions) {
    const button = (name: Parameters<typeof sign>[0], label: string, onclick: () => void, kind = '') => h('button', { class: `icon ${kind}`, 'aria-label': label, title: label, onclick }, sign(name));
    this.pause = button('pause', 'Pause (Space)', actions.pause);
    this.speed = h('button', { class: 'icon speed', title: 'Speed (+ and −)', 'aria-label': 'Speed', onclick: actions.speed }, '1×');
    this.root = h('header', { class: 'top' },
      h('div', { class: 'panel purse' }, h('span', { title: 'Gold' }, sign('gold'), this.gold), h('span', { title: 'Timber, for towers, special buildings and treasuries' }, sign('timber'), this.timber), h('span', { title: 'Income every ten seconds, after tax' }, this.ring, this.income)),
      h('div', { class: 'panel score' }, this.castles[0], this.time, this.castles[1], this.who, this.note),
      h('div', { class: 'buttons' }, this.pause, this.speed, button('gear', 'Settings', actions.settings), button('help', 'How to play', actions.help, 'help-button')));
  }

  update(match: Match): void {
    const { game, me, paused, speed } = match, people = peopleOf(match), { state } = game, player = state.players[me], seconds = state.tick / TICKS, share = (state.tick % (INCOME_EVERY * TICKS)) / (INCOME_EVERY * TICKS);
    this.ring.style.setProperty('--share', share.toFixed(2));
    const castles = state.teams.map((_, team) => { const c = game.world.castle(team); return [Math.max(0, Math.ceil(c.hp)), c.most]; });
    const key = [Math.floor(player.gold), Math.floor(player.timber), Math.floor(seconds), castles, paused, speed, incomeOf(state, me), people].join();
    if (key === this.last) return;
    this.last = key;
    this.gold.textContent = String(Math.floor(player.gold));
    this.timber.textContent = String(Math.floor(player.timber));
    this.income.textContent = `+${incomeOf(state, me).toFixed(1)}`;
    this.time.textContent = clock(seconds);
    this.note.textContent = HOURS[hourOf(state.tick)];
    this.time.classList.toggle('late', seconds >= TWILIGHT.begins * 60);
    this.time.title = seconds >= TWILIGHT.begins * 60 ? 'Dusk: castles no longer heal, and lose armour' : `At ${TWILIGHT.begins}:00 dusk falls, and castles begin to weaken`;
    castles.forEach(([hp, most], i) => { const [bar, text] = this.castles[i].children as unknown as HTMLElement[]; bar.style.setProperty('--share', String(hp / most)); text.textContent = String(hp); });
    this.who.replaceChildren(...people.map((names, team) => h('span', { class: `side${team}` }, names)));
    this.pause.replaceChildren(sign(paused ? 'play' : 'pause'));
    this.speed.textContent = `${speed}×`;
  }
}
