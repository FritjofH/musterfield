import { SPECIALS_MOST, TWILIGHT } from '../data/balance';
import { BUILDINGS, UNITS } from '../factions';
import { KEYS } from '../keys';
import type { Match, Sample } from '../match';
import { TEAM_COLORS, TEAM_NAMES } from '../render/looks';
import { changeSettings, type Settings, settings } from '../settings';
import { hourOf } from '../sim/buildings';
import type { Series } from '../variants';
import { DAMAGE } from '../data/damage';
import { ARMORS } from './describe';
import { h, markup, openPage } from './dom';
import { ARMOR_NAMES, armorSign, ATTACK_NAMES, attackSign } from './icons';
import { playerName } from './sides';

const slider = (label: string, key: 'sound' | 'music') => h('label', { class: 'setting' }, label, h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: settings[key], oninput: (e: Event) => changeSettings({ [key]: Number((e.target as HTMLInputElement).value) }) }));
const toggle = (label: string, key: 'muted' | 'screenShake' | 'allBars' | 'scout') => h('label', { class: 'setting' }, label, h('input', { type: 'checkbox', checked: settings[key], onchange: (e: Event) => changeSettings({ [key]: (e.target as HTMLInputElement).checked }) }));
const select = (label: string, key: 'quality' | 'rate', options: [string, string][]) => h('label', { class: 'setting' }, label, h('select', { onchange: (e: Event) => changeSettings({ [key]: (e.target as HTMLSelectElement).value } as Partial<Settings>) }, ...options.map(([v, text]) => h('option', { value: v, selected: settings[key] === v }, text))));

export function settingsPage(leave: (() => void) | null): void {
  const then = (next: () => void) => () => { close(); next(); };
  const close = openPage('Settings', h('div', { class: 'settings' },
    slider('Effects', 'sound'), slider('Music', 'music'), toggle('Silent', 'muted'),
    select('Picture', 'quality', [['low', 'Simple: no shadows'], ['medium', 'Good'], ['high', 'Sharpest']]), select('Pictures per second', 'rate', [['saving', '30: saves battery'], ['smooth', '60: smooth'], ['full', 'As many as the screen can show']]),
    toggle('Shake at heavy blows', 'screenShake'), toggle('Health bars on everyone', 'allBars'), toggle('Show the armies panel', 'scout'),
    h('button', { class: 'narrow-only', onclick: then(helpPage) }, 'How to play'),
    leave && h('button', { onclick: then(leave) }, 'Leave this match')), { width: '520px' });
}

export function helpPage(): void {
  const attacks = ['normal', 'pierce', 'magic', 'siege', 'hero', 'chaos'] as const, armors = ARMORS.filter((a) => a !== 'divine' && a !== 'hero');
  const cell = (share: number) => h('td', { class: share >= 1.5 ? 'good' : share <= 0.8 ? 'bad' : '' }, `${Math.round(share * 100)}`);
  openPage('How to play', h('div', { class: 'help' },
    h('p', {}, 'Bring down the enemy castle. Your buildings send out soldiers by themselves; they march, and fight whatever they meet. You decide what to build, and where.'),
    h('ul', {},
      h('li', {}, h('b', {}, 'Every building raises your income'), ', most of all those that send soldiers. Towers hardly do.'),
      h('li', {}, h('b', {}, 'Gold spent on soldiers comes back as timber'), ', which pays for towers, special buildings and treasuries.'),
      h('li', {}, h('b', {}, 'A treasury'), ' brings no soldiers now, but a quarter more income from then on.'),
      h('li', {}, h('b', {}, 'Watch the armies panel.'), ' It shows what the enemy sends, what that wears, and which attack hurts it most. Golden sparks are hits with an advantage.'),
      h('li', {}, h('b', {}, 'On your own side'), ' your soldiers hit harder and take less, and a building that falls gives back part of its price. A lost battle is not a lost match.'),
      h('li', {}, h('b', {}, 'Special buildings'), ` work across the whole field. You can have ${SPECIALS_MOST} at most.`),
      h('li', {}, h('b', {}, 'Legends'), ' cost much timber, and you can have only one of each: a golden building, and a soldier at the end of a line of upgrades.'),
      h('li', {}, h('b', {}, 'The rescue'), ' strikes down every enemy in a circle, once in a match. When it hits nobody it comes back after three minutes.'),
      h('li', {}, h('b', {}, 'At dusk'), ', after twelve minutes, castles stop healing and grow weaker, and fighting on your own side helps less and less. No match lasts for ever.')),
    h('h3', {}, 'Damage by armour, in percent'),
    h('table', {}, h('tr', {}, h('th', {}), ...armors.map((a) => h('th', {}, armorSign(a), h('br'), ARMOR_NAMES[a]))), ...attacks.map((t) => h('tr', {}, h('th', {}, attackSign(t), ` ${ATTACK_NAMES[t]}`), ...armors.map((a) => cell(DAMAGE[t][a]))))),
    h('h3', {}, 'Keys'),
    h('dl', {}, ...[['1–9', 'Choose a building. Hold Shift to place several'], ['WASD', 'Move. You can also drag the field, and zoom with the wheel or two fingers'], ...KEYS.map((k) => [k.shown, k.text])].flatMap(([key, text]) => [h('dt', {}, h('kbd', {}, key)), h('dd', {}, text)]))), { width: '760px' });
}

/** Two lines over the length of the match. */
function curve(title: string, samples: Sample[], key: keyof Sample): HTMLElement {
  const W = 320, H = 90, most = Math.max(1, ...samples.flatMap((s) => s[key])), line = (team: number) => samples.map((s, i) => `${((i / Math.max(1, samples.length - 1)) * W).toFixed(1)},${(H - 4 - (s[key][team] / most) * (H - 8)).toFixed(1)}`).join(' ');
  return h('figure', {}, h('figcaption', {}, title), markup(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">${[0, 1].map((t) => `<polyline fill="none" stroke="${TEAM_COLORS[t]}" stroke-width="2.5" points="${line(t)}"/>`).join('')}</svg>`));
}

const nameOf = (kind: string) => UNITS[kind]?.name ?? BUILDINGS[kind]?.name ?? 'Rescue';
const isShared = ({ game }: Match, team: number) => game.state.players.filter((p) => p.team === team).length > 1;
const amount = (damage: number) => Math.round(damage).toLocaleString('en');

function ledger(match: Match, seat: number): HTMLElement {
  const { dealt, kills, team } = match.game.state.players[seat], counts = ([kind]: [string, number]) => kind !== 'castle' || !isShared(match, team);
  const list = Object.entries(dealt).filter(counts).sort((a, b) => b[1] - a[1]).slice(0, 7), most = list[0]?.[1] ?? 1;
  return h('section', {}, h('h3', { class: `side${team}` }, playerName(match, seat)), h('table', { class: 'ledger' }, h('tr', {}, h('th', {}), h('th', {}, 'Damage'), h('th', {}, 'Kills')),
    ...list.map(([kind, damage]) => h('tr', {}, h('th', {}, nameOf(kind)), h('td', { style: `--share:${damage / most}` }, amount(damage)), h('td', {}, String(kills[kind] ?? 0))))));
}

/** The castle of partners belongs to neither of them alone. */
function sharedCastle({ me, watching, game: { state: { players } } }: Match, team: number): HTMLElement {
  const { dealt, kills } = players.find((p) => p.team === team)!, whose = watching ? `${TEAM_NAMES[team]}'s` : players[me].team === team ? 'Your' : 'Their';
  return h('p', { class: `shared side${team}` }, `${whose} shared castle: ${amount(dealt.castle ?? 0)} damage, ${kills.castle ?? 0} kills`);
}

/** The players of one's own side, then the others, and below each pair what the two share. */
function ledgers(match: Match): HTMLElement[] {
  const { players } = match.game.state, mine = players[match.me].team, seats = seatsInOrder(match);
  return [mine, 1 - mine].flatMap((team) => [...seats.filter((seat) => players[seat].team === team).map((seat) => ledger(match, seat)), ...(isShared(match, team) ? [sharedCastle(match, team)] : [])]);
}

/** One's own side first, and oneself before a partner. */
function seatsInOrder({ me, game: { state: { players } } }: Match): number[] {
  const rank = (seat: number) => (seat === me ? 0 : players[seat].team === players[me].team ? 1 : 2);
  return players.map((_, seat) => seat).sort((a, b) => rank(a) - rank(b));
}

/** What the button says that goes on. */
export const onwards = (series: Series) => (series.rounds > 1 && series.winner === null ? `Round ${series.round}` : 'Again');

function scoreOf({ rounds, wins, winner }: Series, mine: number): string {
  const score = `${wins[mine]} : ${wins[1 - mine]}`;
  return winner === null ? `Best of ${rounds}: ${score}` : `${winner === mine ? 'You win' : 'They win'} the best of ${rounds}, ${score}`;
}

/** What can come after a match. `shut` is called when the page is closed without a choice. */
export interface WaysOn { again(): void; leave(): void; shut(): void }

/** A castle that still stands was given up. */
function howItEnded({ game: { state, world }, watching, me }: Match): string {
  const loser = 1 - (state.winner ?? 0), fell = world.castle(loser).hp <= 0, mine = state.players[me].team === loser;
  if (watching) return fell ? `The ${TEAM_NAMES[loser].toLowerCase()} castle fell` : `${TEAM_NAMES[loser]} gave up`;
  if (mine) return fell ? 'Your castle fell' : 'You gave up';
  return fell ? 'The enemy castle fell' : 'The enemy gave up';
}

export function endPage(match: Match, series: Series, { again, leave, shut }: WaysOn): void {
  let next = shut;
  const go = (way: () => void) => () => { next = way; close(); };
  const { state } = match.game, won = state.winner === state.players[match.me].team, title = match.watching ? `${TEAM_NAMES[state.winner ?? 0]} wins` : won ? 'Victory' : 'Defeat';
  const close = openPage(title, h('div', { class: 'end' },
    series.rounds > 1 ? h('p', { class: 'score' }, scoreOf(series, state.players[match.me].team)) : '',
    h('p', {}, `${howItEnded(match)} after ${Math.floor(state.tick / 1200)} minutes and ${Math.floor((state.tick / 20) % 60)} seconds.`),
    hourOf(state.tick) === 'crumble' ? h('p', {}, `Both castles had been crumbling since minute ${TWILIGHT.crumbles}, equally fast. The one with less health left falls first.`) : '',
    h('div', { class: 'curves' }, curve('Strength of what is sent out', match.samples, 'army'), curve('Income', match.samples, 'income')), h('div', { class: 'ledgers' }, ...ledgers(match)),
    h('div', { class: 'go' }, h('button', { class: 'primary', onclick: go(again) }, onwards(series)), h('button', { onclick: go(leave) }, 'To the title'))), { width: '760px', onClose: () => next() });
}
