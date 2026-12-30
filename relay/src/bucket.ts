/** Lets `rate` things through in a second, and `burst` at once after a quiet spell. */
export class Bucket {
  private left: number;
  private at = Date.now();

  constructor(private readonly rate: number, private readonly burst: number) { this.left = burst; }

  take(): boolean {
    const now = Date.now();
    this.left = Math.min(this.burst, this.left + ((now - this.at) / 1000) * this.rate) - 1;
    this.at = now;
    return this.left >= 0;
  }
}
