import type { Unit } from './state';

const CELL = 2;

/** Which units stand where, so that nobody has to look at all of them. Filled anew every tick, always in the same order. */
export class Hash {
  private readonly wide: number;
  private readonly high: number;
  private readonly cells: Unit[][];
  /** How many of each cell's places count. Emptying the lists themselves would throw their memory away twice in every tick. */
  private readonly counts: Int32Array;

  constructor(width: number, height: number) {
    this.wide = Math.ceil(width / CELL);
    this.high = Math.ceil(height / CELL);
    this.cells = Array.from({ length: this.wide * this.high }, () => []);
    this.counts = new Int32Array(this.cells.length);
  }

  fill(units: Unit[]): void {
    this.counts.fill(0);
    for (const unit of units) {
      const at = this.column(unit.x) + this.row(unit.y) * this.wide;
      this.cells[at][this.counts[at]++] = unit;
    }
  }

  /** Every unit whose middle may be this near; the caller measures. */
  near(x: number, y: number, reach: number, visit: (unit: Unit) => void): void {
    const left = this.column(x - reach), right = this.column(x + reach), top = this.row(y - reach), bottom = this.row(y + reach);
    for (let r = top; r <= bottom; r++) for (let c = left; c <= right; c++) {
      const at = c + r * this.wide, cell = this.cells[at];
      for (let i = 0; i < this.counts[at]; i++) visit(cell[i]);
    }
  }

  private column(x: number): number { return Math.max(0, Math.min(this.wide - 1, Math.floor(x / CELL))); }
  private row(y: number): number { return Math.max(0, Math.min(this.high - 1, Math.floor(y / CELL))); }
}
