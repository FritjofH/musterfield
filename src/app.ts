import { RESCUE } from './data/balance';
import { board } from './render/place';
import { relayAddress } from './net/link';
import { Session, showInAddress } from './net/session';
import { backInto, joinPage } from './ui/joinPage';
import { FACTIONS, menuOf, BUILDINGS } from './factions';
import { LOOKS } from './factions/looks';
import { Guide } from './guide';
import { FrameWatch } from './frameWatch';
import { Input } from './input';
import type { Deed } from './keys';
import { audio } from './audio';
import { art } from './render/art';
import { LocalMatch, type Match, type MatchSetup } from './match';
import { Pacer, rateFor } from './pacer';
import { type Ghost, View } from './render/view';
import { changeSettings, onSettings, settings } from './settings';
import { whyNotHere } from './sim/build';
import { whyNever, whyNotYet } from './sim/limits';

import type { GameEvent } from './sim/world';
import { BuildMenu } from './ui/buildMenu';
import { h, pageIsOpen } from './ui/dom';
import { sign } from './ui/icons';
import { GuidePanel } from './ui/guidePanel';
import { Inspector } from './ui/inspector';
import { endPage, helpPage, onwards, settingsPage } from './ui/pages';
import { rosterPage } from './ui/roster';
import { Scout } from './ui/scout';
import { isNew, remember, remembered, soloSetup } from './ui/soloSetup';
import { titlePage } from './ui/titlePage';
import { TopBar } from './ui/topBar';
import { PLAIN, Series, setupOf, type Start } from './variants';

const SPEEDS = [1, 2, 3], WORD_LASTS = 2600, END_AFTER = 2600;
const DEMO: MatchSetup = { seed: 5, seats: [{ team: 0, faction: 'kingdom' }, { team: 1, faction: 'kingdom' }], bots: ['hard', 'air'] };
const anySeed = () => Math.floor(Math.random() * 2 ** 31);

/** Ties the match, the picture and the interface together. */
export class App {
  readonly view: View;
  match: Match;
  private readonly input: Input;
  private readonly ui = document.getElementById('ui')!;
  private readonly topBar: TopBar;
  private readonly inspector: Inspector;
  private readonly scout = new Scout();
  private readonly word = h('div', { class: 'word', role: 'status' });
  private readonly confirm = h('div', { class: 'confirm', hidden: true });
  /** The ways on when the end page has been closed. */
  private readonly after = h('div', { class: 'after panel', hidden: true });
  /** What holds the match up, such as a lost connection. */
  private readonly notice = h('div', { class: 'notice panel', role: 'status', hidden: true });
  /** The room this page is in, if any. */
  private session: Session | null = null;
  /** The match whose end was shown. */
  private ended: Match | null = null;
  private series = new Series(1);
  /** What comes after a match when the player goes on. */
  private again: () => void = () => {};
  private guide: Guide | null = null;
  private readonly guidePanel = new GuidePanel(() => this.guide?.next(), () => this.endGuide());
  private readonly rescue: HTMLButtonElement;
  private menu: BuildMenu | null = null;
  /** The page in front of the demonstration, while no match is played: the title, or one that sets up a match. */
  private title: HTMLElement | null = null;
  /** Where Escape and Back lead from there. */
  private back: (() => void) | null = null;
  private demo: Match | null = null;
  private last = performance.now();
  private readonly pacer = new Pacer();
  private readonly watch: FrameWatch;
  /** What the player holds, looks at and has selected. */
  private held: string | null = null;
  private aiming = false;
  private pointer: { x: number; y: number } | null = null;
  private looked: string | null = null;
  private selected: number | null = null;
  private readonly pictures = new Map<string, Record<string, string>>();
  private forget: ReturnType<typeof setTimeout> | undefined;

  constructor(canvas: HTMLCanvasElement) {
    this.view = new View(canvas, LOOKS);
    this.watch = new FrameWatch(() => this.view.lowerResolution(), () => this.view.undoLowerResolution());
    this.topBar = new TopBar({ pause: () => this.deed('pause'), speed: () => this.nextSpeed(), settings: () => this.openSettings(), help: () => this.openHelp() });
    this.inspector = new Inspector({ upgrade: (id, kind) => this.say(this.match.submit({ type: 'upgrade', id, kind }), 'build'), sell: (id) => this.sell(id), close: () => { this.selected = null; } });
    this.rescue = h('button', { class: 'rescue', title: 'Rescue (R): strikes down every enemy in a circle, once in a match', onclick: () => this.deed('rescue') }, sign('rescue', 30), h('span', {}, 'Rescue'));
    this.input = new Input(canvas, this.view.field, { tap: (x, y, touch, again) => this.tap(x, y, touch, again), hover: (x, y) => { this.pointer = this.view.field.boardAt(x, y); }, cancel: () => this.letGo(), card: (key) => this.choose(this.menu?.kindOf(key) ?? null), deed: (d) => this.deed(d) });
    onSettings((s) => { this.view.apply(s); this.scout.root.hidden = !s.scout; });
    this.view.apply(settings);
    this.match = new LocalMatch(DEMO);
    this.showTitle();
    for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => audio.unlock(), { capture: true });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pageIsOpen()) this.back?.(); });
    requestAnimationFrame((now) => this.frame(now));
  }

  private showTitle(): void {
    this.showPage(titlePage({
      play: () => this.setUp(), online: relayAddress() ? () => this.join(null) : null, learn: () => void this.learn(), watch: () => void this.start({ ...DEMO, seed: anySeed(), bots: ['hard', 'hard'] }),
      roster: () => { const { mine } = remembered(); this.openRoster(mine in FACTIONS ? mine : PLAIN.mine); }, help: () => this.openHelp(),
    }, isNew()), null);
  }

  private setUp(): void {
    const back = () => this.showTitle();
    this.showPage(soloSetup({ play: (start) => void this.play(start), back }), back);
  }

  /** Puts a page in front of two bots that fight. They go on while one leads to the next. */
  private showPage(page: HTMLElement, back: (() => void) | null): void {
    this.back = back;
    if (this.title === page) return;
    if (this.match !== this.demo) this.startDemo();
    this.title = page;
    this.ui.replaceChildren(page);
    page.querySelector<HTMLElement>('.primary')?.focus({ preventScroll: true });
    audio.setMood('title');
  }

  private startDemo(): void {
    const demo = (this.demo = new LocalMatch({ ...DEMO, seed: anySeed() }));
    this.begin(demo);
    for (let i = 0; i < 20 * 330 && !demo.over; i++) demo.step();
    demo.game.takeEvents();
    this.view.field.goTo(board.width / 2, board.height / 2 + 2, 30, true);
  }

  /** Plays a round. Who wins the series, or plays only one, begins a new one. What is left to the lot is drawn for every round. */
  private async play(start: Start, series = new Series(start.rounds)): Promise<void> {
    await this.start(setupOf(start, anySeed()));
    this.series = series;
    this.again = () => void this.play(start, series.winner === null ? series : undefined);
    if (series.rounds > 1) this.tell(`Round ${series.round}`);
  }

  /** A first match against the easiest bot, with somebody who explains. */
  private async learn(): Promise<void> {
    const start = remembered(), [first, second, third] = PLAIN.others;
    remember(start);
    await this.start(setupOf({ ...PLAIN, mine: start.mine, others: [{ ...first, faction: 'kingdom' }, second, third] }, anySeed()));
    this.guide = new Guide();
    this.guidePanel.root.hidden = false;
  }

  /** Loads what the factions look like, starts the match and shows what is needed to play it. */
  async start(setup: MatchSetup): Promise<LocalMatch> {
    const match = new LocalMatch(setup);
    await this.enter(match, () => void this.start({ ...setup, seed: anySeed() }));
    return match;
  }

  private async enter(match: Match, again: () => void): Promise<void> {
    await art.load(match.setup.seats.map((s) => s.faction));
    this.begin(match);
    this.series = new Series(1);
    this.again = again;
    this.title = this.back = null;
    const { me, watching, game } = match, { faction, team } = game.state.players[me];
    this.topBar.root.classList.toggle('watching', watching);
    this.topBar.root.classList.toggle('shared', match.shared);
    this.menu = watching ? null : new BuildMenu(faction, this.picturesOf(faction, team), (kind) => this.choose(kind), (kind) => { this.looked = kind; });
    this.scout.root.hidden = !settings.scout;
    this.ui.replaceChildren(this.topBar.root, this.scout.root, this.inspector.root, this.word, this.notice, this.confirm, this.after, this.guidePanel.root, ...(this.menu ? [this.menu.root, this.rescue] : []));
    if (watching) this.view.field.goTo(board.width / 2, board.height / 2, 44, true);
    else this.deed('home', true);
    audio.setMood({ faction });
  }

  /** Lets the player choose a room. With a code, that of somebody who sent it or from before a reload. */
  async rejoin(code: string): Promise<void> {
    const link = await backInto(code);
    if (link) this.openSession(link);
    else this.join(code);
  }
  private join(code: string | null, problem?: string): void {
    const back = () => { showInAddress(null); this.showTitle(); };
    this.showPage(joinPage({ code, problem, back, entered: (link) => this.openSession(link) }), back);
  }

  private openSession(link: ConstructorParameters<typeof Session>[0]): void {
    this.session = new Session(link, {
      room: (page) => this.showPage(page, () => this.leave()), enter: (match) => this.enter(match, () => this.session?.again()), tell: (text) => this.say(text), rebuilt: () => { this.selected = null; this.view.clear(); },
      ping: (x, y) => { this.view.ping(x, y); audio.play('pick'); },
      left: (why) => { this.session = null; if (why) this.join(null, why); else this.showTitle(); },
    });
  }

  private leave(): void { if (this.session) this.session.leave(); else this.showTitle(); }

  private begin(match: Match): void {
    const { setup } = match;
    this.match = match;
    if (match.game.world.board !== board) this.view.layOut(match.game.world.board);
    this.after.hidden = true;
    this.endGuide();
    this.letGo();
    this.selected = null;
    this.view.clear();
    const factions = setup.seats.map((s) => s.faction), all = [...new Set(factions)].map((f) => FACTIONS[f]);
    this.view.prepare({ units: all.flatMap((f) => Object.keys(f.units)), buildings: all.flatMap((f) => Object.keys(f.buildings)) }, factions);
  }

  private endGuide(): void {
    this.guide = null;
    this.guidePanel.show(null);
  }

  private picturesOf(faction: string, team: number): Record<string, string> {
    let known = this.pictures.get(faction);
    if (!known) this.pictures.set(faction, (known = this.view.portraits(menuOf(faction), faction, { team })));
    return known;
  }

  private openSettings(): void { this.hold(() => settingsPage(this.title ? null : () => this.leave())); }
  private openRoster(faction: string): void { this.hold(() => rosterPage(faction, async (f, kinds) => { await art.load([f]); return this.view.portraits(kinds, f); })); }
  private openHelp(): void { this.hold(helpPage); }

  /** The match waits while a page is open, unless others play too; `waiting` sees to that. */
  private hold(open: () => void): void { this.letGo(); open(); }

  private say(text: string | null, done?: Parameters<typeof audio.play>[0]): void {
    if (!text) { if (done) audio.play(done); return; }
    audio.play('refuse');
    this.tell(text);
  }

  /** Shows a few words for a moment. */
  private tell(text: string): void {
    this.word.textContent = text;
    clearTimeout(this.forget);
    this.forget = setTimeout(() => { this.word.textContent = ''; }, WORD_LASTS);
  }

  private choose(kind: string | null): void {
    if (!kind || !this.playing) return;
    const same = this.held === kind;
    this.letGo();
    if (same) return;
    const never = whyNever(this.match.game.state, this.match.me, kind);
    if (never) { this.say(never); return; }
    this.selected = null;
    this.held = kind;
    audio.play('pick');
  }

  private letGo(): void {
    if (this.held === null && !this.aiming) this.selected = null;
    this.held = null;
    this.aiming = false;
    this.confirm.hidden = true;
  }

  private sell(id: number): void {
    this.say(this.match.submit({ type: 'sell', id }), 'sell');
    this.selected = null;
  }

  private nextSpeed(): void { if (this.match.shared) return; this.match.speed = SPEEDS[(SPEEDS.indexOf(this.match.speed) + 1) % SPEEDS.length]; }

  private deed(deed: Deed, atOnce = false): void {
    if (this.title) return;
    const { match } = this, step = (by: number) => { if (!match.shared) match.speed = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, SPEEDS.indexOf(match.speed) + by))]; };
    const DEEDS: Record<Deed, () => void> = {
      pause: () => { this.say(match.pause(!match.paused)); }, faster: () => step(1), slower: () => step(-1), cancel: () => this.letGo(), mute: () => changeSettings({ muted: !settings.muted }), scout: () => changeSettings({ scout: !settings.scout }), ping: () => this.ping(),
      rescue: () => this.aim(), upgrade1: () => this.upgrade(0), upgrade2: () => this.upgrade(1), sell: () => { if (this.mine()) this.sell(this.selected!); }, home: () => this.goHome(atOnce), front: () => this.goToFront(),
    };
    DEEDS[deed]();
  }

  private ping(): void {
    if (this.pointer && this.match.ping(this.pointer.x, this.pointer.y)) this.view.ping(this.pointer.x, this.pointer.y);
  }

  private goHome(atOnce: boolean): void {
    const { castle } = board.sides[this.match.game.state.players[this.match.me].team];
    this.view.field.goTo(castle.x + (castle.x < board.width / 2 ? 9 : -9), castle.y, 32, atOnce);
  }

  /** Where the armies meet: between the foremost of both. */
  private goToFront(): void {
    const { units } = this.match.game.state, xs = [0, 1].map((team) => units.filter((u) => u.team === team).map((u) => u.x));
    const ends = [Math.max(board.sides[0].castle.x, ...xs[0]), Math.min(board.sides[1].castle.x, ...xs[1])];
    this.view.field.goTo((ends[0] + ends[1]) / 2, board.height / 2, 28);
  }

  private aim(): void {
    if (this.match.watching) return;
    const was = this.aiming;
    this.letGo();
    if (was) return;
    if (this.match.game.state.players[this.match.me].rescues < 1) return this.say('Your rescue is spent.');
    this.selected = null;
    this.aiming = true;
  }

  private mine() {
    const body = this.selected === null ? undefined : this.match.game.world.byId.get(this.selected);
    return body && 'half' in body && body.owner === this.match.me && body.kind !== 'castle' && !this.match.watching ? body : null;
  }

  private upgrade(i: number): void {
    const b = this.mine(), kind = b && BUILDINGS[b.kind].upgrades?.[i];
    if (b && kind) this.say(this.match.submit({ type: 'upgrade', id: b.id, kind }), 'build');
  }

  /** The middle of the plot under a place on the board. */
  private plot({ x, y }: { x: number; y: number }): { x: number; y: number } {
    const snap = (v: number) => Math.floor(v / board.plot) * board.plot + board.plot / 2;
    return { x: snap(x), y: snap(y) };
  }

  private tap(x: number, y: number, touch: boolean, again: boolean): void {
    const at = this.view.field.boardAt(x, y);
    if (this.title || !at) return;
    this.pointer = at;
    if (this.held) return touch ? this.askTouch(() => this.place(false)) : this.place(again);
    if (this.aiming) return touch ? this.askTouch(() => this.strike()) : this.strike();
    this.select(x, y, at);
  }

  /** A finger hides what it points at, so on touch one taps, looks, and then agrees. */
  private askTouch(go: () => void): void {
    this.confirm.replaceChildren(h('button', { class: 'primary', onclick: go }, this.aiming ? 'Strike here' : 'Build here'), h('button', { onclick: () => this.letGo() }, 'Cancel'));
    this.confirm.hidden = false;
  }

  private place(again: boolean): void {
    if (!this.held || !this.pointer) return;
    const no = this.match.submit({ type: 'build', kind: this.held, ...this.plot(this.pointer) });
    this.say(no, 'build');
    if (no === null && !again) this.letGo();
  }

  private strike(): void {
    if (!this.pointer) return;
    this.say(this.match.submit({ type: 'rescue', ...this.pointer }));
    this.letGo();
  }

  private select(x: number, y: number, at: { x: number; y: number }): void {
    const { world } = this.match.game, b = world.ground.at(at.x, at.y);
    this.selected = this.view.unitAt(x, y) ?? (b > 0 ? b : null);
    if (this.selected !== null) audio.play('pick');
  }

  private ghost(): Ghost | null {
    const { match, held, pointer } = this;
    if (!held || !pointer) return null;
    const at = this.plot(pointer), { world, state } = match.game;
    return { kind: held, faction: state.players[match.me].faction, ...at, fits: whyNotHere(world, match.me, at.x, at.y) === null && whyNotYet(state, match.me, held) === null };
  }

  private frame(now: number): void {
    requestAnimationFrame((next) => this.frame(next));
    const ms = now - this.last, running = this.match.running && !this.waiting;
    if (!this.isDue(now)) return;
    this.last = now;
    const dt = Math.min(0.1, ms / 1000);
    if (running && this.isTelling) this.watch.add(ms);
    this.input.update(dt);
    if (!this.waiting) this.match.advance(dt);
    this.handle(this.match.game.takeEvents(), dt * this.pace);
    this.draw(dt);
    if (!this.title) this.refresh();
  }

  /** Whether the time between two pictures says something about the graphics card. */
  private get isTelling(): boolean { return [this.match.notice === null, document.hasFocus(), this.title === null].every(Boolean); }

  private get pace(): number { return this.waiting ? 0 : this.match.pace; }

  private isDue(now: number): boolean {
    const rate = rateFor(this.title && settings.rate === 'full' ? 'smooth' : settings.rate, { moving: this.pace > 0, focused: document.hasFocus(), sinceInput: (now - this.input.last) / 1000 });
    return !document.hidden && this.pacer.due(now, rate);
  }

  private draw(dt: number): void {
    const { me, game, alpha } = this.match, { team } = game.state.players[me], aim = this.aiming && this.pointer ? { ...this.pointer, radius: RESCUE.radius } : null;
    const { players } = game.state, { faction } = players[me], orders = this.match.orders.map((o) => ({ ...o, faction, fits: true }));
    const partner = (owner: number) => players.length > 2 && owner !== me && players[owner].team === team && !this.match.watching;
    this.view.render(game, { dt, pace: this.pace, alpha, side: team, ghost: this.ghost(), orders, partner, aim, selected: this.selected });
  }

  private get playing(): boolean { return !this.match.watching && !this.title; }
  /** The match stands still while a page is open, and while the guide waits for the player. One that others play too does not. */
  private get waiting(): boolean { return (!this.match.shared && pageIsOpen()) || this.guide?.holds === true; }

  private refresh(): void {
    const { match } = this, { game, me } = match, player = game.state.players[me];
    if (this.selected !== null && !game.world.byId.has(this.selected)) this.selected = null;
    this.topBar.update(match);
    this.showNotice(match);
    this.menu?.update(game.state, me, this.held);
    this.inspector.update(match, this.selected, this.held ?? this.looked);
    if (settings.scout) this.scout.update(match);
    if (this.guide) this.explain(this.guide);
    this.rescue.disabled = player.rescues < 1;
    this.rescue.classList.toggle('chosen', this.aiming);
  }

  private explain(guide: Guide): void {
    this.guidePanel.show(guide.update({ match: this.match, held: this.held, selected: this.mine() ? this.selected : null }));
    if (guide.over) this.endGuide();
  }

  private showNotice({ notice }: Match): void {
    this.notice.hidden = notice === null;
    if (notice) this.notice.replaceChildren(notice.text, ...(notice.share === undefined ? [] : [h('progress', { value: notice.share })]));
  }

  private handle(events: GameEvent[], dt: number): void {
    this.view.react(events);
    if (this.title) { if (this.match.over) this.startDemo(); return; }
    audio.react(events, this.match.game.state.teams.map((t) => t.castle), this.view.field.center, this.view.field.far, dt);
    const { match } = this, { winner } = match.game.state;
    if (winner !== null && this.ended !== match) this.finish(match, winner);
  }

  private finish(match: Match, team: number): void {
    this.ended = match;
    this.endGuide();
    this.series.add(team);
    const win = match.watching || team === match.game.state.players[match.me].team;
    audio.setMood(win ? 'victory' : 'defeat');
    const { castle } = board.sides[1 - team];
    this.view.field.goTo(castle.x, castle.y, 26);
    setTimeout(() => { if (this.match === match && !this.title) this.showEnd(match); }, END_AFTER);
  }

  /** Whoever closes the page to look at the field still finds the way on. */
  private showEnd(match: Match): void {
    const { again, series } = this, leave = () => this.leave();
    this.after.hidden = true;
    this.after.replaceChildren(h('button', { class: 'primary', onclick: again }, onwards(series)), h('button', { onclick: () => this.showEnd(match) }, 'Results'), h('button', { onclick: leave }, 'To the title'));
    endPage(match, series, { again, leave, shut: () => { this.after.hidden = false; } });
  }
}

