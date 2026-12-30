const QUICK = 5, SLOW = 45, LEAST = 60, HOLD = 22;

/** Feels how hot the fighting is, compared to how this match has been lately, so that the music follows the ups and downs and not just the clock. */
export class Heat {
  battle = false;
  private quick = 0;
  private slow = 0;
  private since = Infinity;

  /** `damage` was done in the last `dt` seconds; `siege` tells whether a castle was struck. */
  feel(damage: number, siege: boolean, dt: number): boolean {
    if (dt <= 0) return this.battle;
    const rate = damage / dt;
    this.quick += (rate - this.quick) * (1 - Math.exp(-dt / QUICK));
    this.slow += (rate - this.slow) * (1 - Math.exp(-dt / SLOW));
    this.since += dt;
    // Both kinds of music get their time, or it would flicker.
    if (this.since >= HOLD || (siege && !this.battle)) this.turn(siege || (this.quick > LEAST && this.quick > this.slow * (this.battle ? 0.8 : 1.25)));
    return this.battle;
  }

  private turn(battle: boolean): void {
    if (battle === this.battle) return;
    this.battle = battle;
    this.since = 0;
  }
}
