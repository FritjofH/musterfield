import { type Board, PLAINS } from '../data/board';

/** The board of the match that is shown. It lies in the middle of the scene: x to the right, y of the board toward the camera. Everyone who imports these sees them change. */
export let board: Board = PLAINS, MID_X = board.width / 2, MID_Z = board.height / 2;
export function setBoard(next: Board): void {
  board = next;
  MID_X = next.width / 2;
  MID_Z = next.height / 2;
}

export const TURN = Math.PI * 2;
/** The angle that turns something facing +x toward (x, y) on the board. */
export const yawOf = (x: number, y: number) => Math.atan2(-y, x);

/** The nearer way round from one angle to another, a part of it. */
export function turnTo(from: number, to: number, part: number): number {
  const off = ((((to - from) % TURN) + TURN * 1.5) % TURN) - Math.PI;
  return from + off * part;
}
