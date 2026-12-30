import * as THREE from 'three';
import { expect, it } from 'vitest';
import { Ghosts } from '../src/render/ghosts';

it('ordered buildings are shown while nothing is in hand', () => {
  // This used to stop the picture for the rest of the match.
  const ghosts = new Ghosts(() => new THREE.BufferGeometry()), one = { kind: 'spire', faction: 'kingdom', x: 11, y: 3, fits: true };
  const seen = () => ghosts.root.children.filter((m) => m.visible).length;
  const counts = ([[null, [one]], [null, []], [one, [one, one]], [one, []], [null, [one]]] as const).map(([hand, orders]) => { ghosts.show(hand, orders, 0); return seen(); });
  expect(counts).toEqual([1, 0, 3, 1, 1]);
});
