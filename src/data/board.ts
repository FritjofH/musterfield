/** A board as data, so that wider ones for more players need no new rules. */
export interface Board {
  width: number;
  height: number;
  /** Buildings stand on this grid. */
  plot: number;
  /** One per team: where its castle stands (the middle of it), and the columns it may build in. */
  sides: { castle: { x: number; y: number }; from: number; to: number }[];
}

export const PLAINS: Board = {
  width: 84, height: 32, plot: 2,
  sides: [{ castle: { x: 6, y: 16 }, from: 0, to: 24 }, { castle: { x: 78, y: 16 }, from: 60, to: 84 }],
};
export const CASTLE_SIZE = 4;
