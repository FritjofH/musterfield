import type { Match } from '../match';
import { Lobby } from '../ui/lobby';
import { forgetSeat } from './me';
import type { Link } from './link';
import type { RoomInfo } from './messages';
import { OnlineMatch, setupFor } from './online';

/** What a session needs from the rest of the page. */
export interface Stage {
  /** Shows the page of the room in place of whatever was there. */
  room(page: HTMLElement): void;
  /** Loads what a match needs and shows it. */
  enter(match: Match): Promise<void>;
  tell(text: string): void;
  ping(x: number, y: number): void;
  /** The match was played again from its start, so nothing on the screen is right any more. */
  rebuilt(): void;
  /** The way out: to the title, with a reason if it was not the player's own wish. */
  left(why: string | null): void;
}

/** The room as part of the address, so that a reload or a sent link leads back to it. */
export const showInAddress = (code: string | null) => history.replaceState(null, '', code ? `#${code}` : location.pathname + location.search);

/** Everything between joining a room and leaving it: the room, a match, and perhaps another one. */
export class Session {
  private match: OnlineMatch | null = null;
  private loaded = false;
  private readonly lobby: Lobby;
  /** The player has seen the end of a match and wants to go on. */
  private goesOn = false;

  constructor(private readonly link: Link, private readonly stage: Stage) {
    this.lobby = new Lobby(link, () => this.leave());
    link.progress = () => this.match?.progress ?? { match: 0, moves: 0, tick: 0 };
    link.listener = {
      room: (room) => this.follow(room),
      moves: (number, list, tick) => { if (this.match?.number === number) this.match.hear(list, tick); },
      tick: (tick) => this.match?.clock(tick),
      again: () => this.match?.again(),
      ping: (_, x, y) => stage.ping(x, y),
      online: (on) => { if (on) this.tellLoaded(); else this.match?.lost(); },
      gone: (why) => this.end(why),
    };
    showInAddress(link.code);
    this.follow(link.room!);
  }

  private follow(room: RoomInfo): void {
    if (room.phase !== 'lobby' && room.match !== this.match?.number) { void this.begin(room); return; }
    if (room.phase === 'over' && this.goesOn) this.link.send({ t: 'lobby' });
    // Others may go back to the room while this player still looks at the results.
    if (!this.goesOn && this.match) return;
    this.lobby.show(room);
    this.stage.room(this.lobby.root);
  }

  private async begin(room: RoomInfo): Promise<void> {
    const { link, stage } = this;
    const match = new OnlineMatch(link, room.match, setupFor(room), {
      refused: (why) => stage.tell(why), rebuilt: () => stage.rebuilt(),
      apart: () => stage.tell('This match does not run the same for everybody any more. What you see may differ from what others see.'),
    });
    this.match = match;
    this.goesOn = this.loaded = false;
    this.lobby.hide();
    await stage.enter(match);
    if (this.match !== match) return;
    this.loaded = true;
    this.tellLoaded();
  }

  private tellLoaded(): void { if (this.loaded) this.link.send({ t: 'loaded' }); }

  /** From the end of a match back to the room. */
  again(): void {
    this.goesOn = true;
    this.follow(this.link.room!);
  }

  leave(): void {
    this.link.send({ t: 'leave' });
    this.end(null);
  }

  private end(why: string | null): void {
    this.match = null;
    this.lobby.hide();
    this.link.close();
    // Whoever opened this seat in another tab still needs it.
    if (why === null) forgetSeat(this.link.code);
    showInAddress(null);
    this.stage.left(why);
  }
}
