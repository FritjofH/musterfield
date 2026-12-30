import { expect, it } from 'vitest';
import { board } from '../src/render/place';
import { Ground } from '../src/render/ground';
import { newBuilding } from '../src/sim/build';

it('keeps bare earth away from the rim of its map, which is drawn on and on outside the field', () => {
  const ground = new Ground(), { width, height, plot } = board, half = plot / 2;
  const corners = [[half, half], [half, height - half], [width - half, half], [width - half, height - half], [width / 2, half], [half, height / 4]];
  ground.setBuildings(corners.map(([x, y], id) => newBuilding({ id, owner: 0, team: 0, kind: 'watchtower', x, y, half })));
  const { data, width: w, height: h } = ground.mask.image as unknown as { data: Uint8Array; width: number; height: number }, rim: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x === 0 || y === 0 || x === w - 1 || y === h - 1) rim.push(data[(y * w + x) * 4], data[(y * w + x) * 4 + 1]);
  expect(Math.max(...rim)).toBe(0);
  expect(data.some((v) => v > 150)).toBe(true);
});
