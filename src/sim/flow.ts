import type { Board } from '../data/board';
import type { Spot } from './state';

const STEPS = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]] as const;
export const FAR = 1e9;
const LOOK_AHEAD = 14, WIDTH = 0.36, OUT = 8;

/** What stands in the way: one number per cell, 0 where units can walk and else the id of the building. */
export class Ground {
  readonly cells: Int32Array;
  readonly width: number;
  readonly height: number;

  constructor(board: Board) {
    this.width = board.width;
    this.height = board.height;
    this.cells = new Int32Array(board.width * board.height);
  }

  at(x: number, y: number): number {
    const c = Math.floor(x), r = Math.floor(y);
    return c < 0 || r < 0 || c >= this.width || r >= this.height ? -1 : this.cells[c + r * this.width];
  }

  set(x: number, y: number, half: number, id: number): void {
    for (let r = y - half; r < y + half; r++) for (let c = x - half; c < x + half; c++) this.cells[c + r * this.width] = id;
  }

  /** Whether a body of common width can stand here. `but` does not count as being in the way. */
  free(x: number, y: number, but = 0): boolean {
    return this.open(x - WIDTH, y - WIDTH, but) && this.open(x + WIDTH, y - WIDTH, but) && this.open(x - WIDTH, y + WIDTH, but) && this.open(x + WIDTH, y + WIDTH, but);
  }

  /** Whether the straight line between two places is free. */
  clear({ x, y }: Spot, to: Spot, but = 0): boolean {
    const dx = to.x - x, dy = to.y - y, steps = Math.ceil(Math.sqrt(dx * dx + dy * dy) * 2);
    for (let i = 1; i <= steps; i++) if (!this.free(x + (dx * i) / steps, y + (dy * i) / steps, but)) return false;
    return true;
  }

  private open(x: number, y: number, but: number): boolean {
    const id = this.at(x, y);
    return id === 0 || (but !== 0 && id === but);
  }
}

/** The way to one castle from everywhere. Directions are worked out when somebody first asks. */
export class Flow {
  readonly far: Int32Array;
  private readonly next: Int32Array;
  private readonly dirs: Float64Array;
  private readonly known: Uint8Array;

  constructor(private readonly ground: Ground, private readonly goal: Spot & { id: number }) {
    const size = ground.cells.length;
    this.far = new Int32Array(size).fill(FAR);
    this.next = new Int32Array(size).fill(-1);
    this.dirs = new Float64Array(size * 2);
    this.known = new Uint8Array(size);
    this.measure();
  }

  reaches(x: number, y: number): boolean { return this.far[Math.floor(x) + Math.floor(y) * this.ground.width] < FAR; }

  /** Writes the direction to walk in from here into `out`. */
  toward(x: number, y: number, out: Spot): void {
    const cell = Math.floor(x) + Math.floor(y) * this.ground.width;
    if (this.known[cell] === 0) this.learn(cell);
    out.x = this.dirs[cell * 2];
    out.y = this.dirs[cell * 2 + 1];
  }

  /** Cells by distance, in buckets: distances are small whole numbers. */
  private measure(): void {
    const { cells, width } = this.ground, buckets: number[][] = [[]];
    cells.forEach((id, i) => { if (id === this.goal.id) { this.far[i] = 0; buckets[0].push(i); } });
    for (let d = 0; d < buckets.length; d++) for (const cell of buckets[d] ?? []) if (this.far[cell] === d) this.spread(cell, d, width, buckets);
  }

  private spread(cell: number, d: number, width: number, buckets: number[][]): void {
    const x = cell % width, y = (cell - x) / width;
    for (const [dx, dy, cost] of STEPS) {
      if (!this.passes(x, y, dx, dy)) continue;
      const to = cell + dx + dy * width, far = d + cost;
      if (far >= this.far[to]) continue;
      this.far[to] = far;
      this.next[to] = cell;
      (buckets[far] ??= []).push(to);
    }
  }

  /** Corners are not cut, except the castle's own. */
  private passes(x: number, y: number, dx: number, dy: number): boolean {
    const { ground } = this, open = (c: number, r: number) => { const id = ground.at(c, r); return id === 0 || id === this.goal.id; };
    return ground.at(x + dx, y + dy) === 0 && (dx === 0 || dy === 0 || (open(x + dx, y) && open(x, y + dy)));
  }

  private learn(cell: number): void {
    const { ground, goal } = this, x = (cell % ground.width) + 0.5, y = Math.floor(cell / ground.width) + 0.5;
    const aim = this.far[cell] >= FAR ? this.wayOut(x, y) : ground.clear({ x, y }, goal, goal.id) ? goal : this.furthest(cell, { x, y });
    const dx = aim.x - x, dy = aim.y - y, length = Math.sqrt(dx * dx + dy * dy) || 1;
    this.dirs[cell * 2] = dx / length;
    this.dirs[cell * 2 + 1] = dy / length;
    this.known[cell] = 1;
  }

  /** Whether one can get to the castle from here, even if that means stepping over a building first. */
  leads(x: number, y: number): boolean {
    if (this.reaches(x, y)) return true;
    const out = this.wayOut(Math.floor(x) + 0.5, Math.floor(y) + 0.5);
    return this.reaches(out.x, out.y);
  }

  private leadsOn(x: number, y: number): boolean { return this.ground.at(x, y) === 0 && this.reaches(x, y); }

  /** For those a building was put on top of, or who are walled in: the nearest place from where they can walk again. */
  private wayOut(x: number, y: number): Spot {
    let best = { x, y }, least = Infinity;
    for (let dy = -OUT; dy <= OUT; dy++) for (let dx = -OUT; dx <= OUT; dx++) {
      const far = dx * dx + dy * dy;
      if (far >= least || !this.leadsOn(x + dx, y + dy)) continue;
      least = far;
      best = { x: x + dx, y: y + dy };
    }
    return best;
  }

  /** The last place on the way that can be walked to in a straight line. */
  private furthest(from: number, start: Spot): Spot {
    let aim = start;
    for (let i = 0, cell = this.next[from]; i < LOOK_AHEAD && cell >= 0; i++, cell = this.next[cell]) {
      const at = { x: (cell % this.ground.width) + 0.5, y: Math.floor(cell / this.ground.width) + 0.5 };
      if (i > 0 && !this.ground.clear(start, at, this.goal.id)) break;
      aim = at;
    }
    return aim;
  }
}
