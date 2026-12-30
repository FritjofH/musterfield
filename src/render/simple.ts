import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Role } from '../sim/types';

/** One piece of a simple figure: a shape, its colour, and whether it takes the colour of the team. */
function part(shape: THREE.BufferGeometry, color: string, at: [number, number, number], team = 0): THREE.BufferGeometry {
  const g = shape.index ? shape.toNonIndexed() : shape, count = g.getAttribute('position').count, c = new THREE.Color(color);
  g.deleteAttribute('uv');
  g.translate(...at);
  g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: count * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
  g.setAttribute('aTeam', new THREE.BufferAttribute(new Float32Array(count).fill(team), 1));
  return g;
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d), ball = (r: number) => new THREE.SphereGeometry(r, 10, 7), cone = (r: number, h: number) => new THREE.ConeGeometry(r, h, 9);
const tube = (r: number, h: number, sides = 10) => new THREE.CylinderGeometry(r * 0.85, r, h, sides);

const SKIN = '#e0b48c', STEEL = '#b9c3cc', WOOD = '#8a5f38', CLOTH = '#ffffff', DARK = '#3b3340';
const body = (more: THREE.BufferGeometry[]) => [part(tube(0.24, 0.62), CLOTH, [0, 0.42, 0], 1), part(ball(0.17), SKIN, [0, 0.9, 0]), ...more];

/** All face +x and stand on the ground. */
const UNIT: Partial<Record<Role, () => THREE.BufferGeometry[]>> = {
  melee: () => body([part(ball(0.19), STEEL, [-0.02, 0.96, 0]), part(box(0.08, 0.5, 0.4), CLOTH, [0.26, 0.5, 0.2], 1), part(box(0.5, 0.06, 0.06), STEEL, [0.35, 0.6, -0.25])]),
  ranged: () => body([part(cone(0.2, 0.3), CLOTH, [0, 1.05, 0], 1), part(new THREE.TorusGeometry(0.34, 0.03, 5, 10, Math.PI).rotateZ(-Math.PI / 2), WOOD, [0.24, 0.55, 0])]),
  antiair: () => body([part(box(0.7, 0.08, 0.1), WOOD, [0.3, 0.72, 0]), part(box(0.08, 0.06, 0.6), STEEL, [0.45, 0.76, 0])]),
  caster: () => body([part(cone(0.24, 0.5), CLOTH, [0, 1.2, 0], 1), part(tube(0.03, 1.1, 5), WOOD, [0.28, 0.55, 0.2]), part(ball(0.1), '#ffb14a', [0.28, 1.15, 0.2])]),
  support: () => body([part(ball(0.2), '#f3d27a', [0, 0.97, 0]), part(box(0.06, 0.6, 0.45), STEEL, [0.26, 0.5, 0.18]), part(box(0.12, 0.7, 0.12), '#f3d27a', [0.3, 0.75, -0.25])]),
  siege: () => [part(box(1, 0.2, 0.6), WOOD, [0, 0.3, 0]), part(box(0.1, 0.9, 0.1), WOOD, [0, 0.8, 0]), part(box(1.1, 0.09, 0.09), WOOD, [-0.1, 1.2, 0]), part(box(0.3, 0.3, 0.3), DARK, [0.4, 1.05, 0]), part(box(0.5, 0.05, 0.62), CLOTH, [0, 0.43, 0], 1)],
  air: () => [part(ball(0.32).scale(1.4, 0.8, 0.8), '#c89a5c', [0, 0.4, 0]), part(cone(0.14, 0.4).rotateZ(-Math.PI / 2), '#e8c98a', [0.6, 0.55, 0]), part(box(0.45, 0.04, 1), CLOTH, [0, 0.55, 0.6], 1), part(box(0.45, 0.04, 1), CLOTH, [0, 0.55, -0.6], 1)],
};

const STONE = '#b8ad9c', ROOF = '#ffffff';
const house = (w: number, h: number) => [part(box(w, h, w), STONE, [0, h / 2, 0]), part(cone(w * 0.85, h * 0.8).rotateY(Math.PI / 4), ROOF, [0, h * 1.4, 0], 1), part(box(0.4, 0.6, 0.06), DARK, [0, 0.3, w / 2])];
const BUILDING: Partial<Record<Role, () => THREE.BufferGeometry[]>> = {
  castle: () => [part(box(2.6, 2, 2.6), STONE, [0, 1, 0]), ...[-1.4, 1.4].flatMap((x) => [-1.4, 1.4].flatMap((z) => [part(tube(0.55, 3), STONE, [x, 1.5, z]), part(cone(0.7, 1.1), ROOF, [x, 3.5, z], 1)])), part(tube(0.8, 4), STONE, [0, 2, 0]), part(cone(1, 1.6), ROOF, [0, 4.8, 0], 1)],
  tower: () => [part(tube(0.6, 2.4), STONE, [0, 1.2, 0]), part(tube(0.8, 0.4), WOOD, [0, 2.5, 0]), part(cone(0.85, 0.9), ROOF, [0, 3.1, 0], 1)],
  special: () => [part(tube(0.85, 0.5), STONE, [0, 0.25, 0]), part(tube(0.28, 1.4).rotateZ(-0.8), DARK, [0.3, 0.9, 0]), part(box(0.5, 0.1, 1.4), ROOF, [-0.4, 0.55, 0], 1)],
  economy: () => [...house(1.5, 0.9), part(ball(0.3), '#ffd24a', [0.6, 0.3, 0.7]), part(ball(0.22), '#ffd24a', [0.3, 0.2, 0.85])],
  air: () => [part(tube(0.7, 1.9), STONE, [0, 0.95, 0]), part(tube(0.95, 0.2), WOOD, [0, 2, 0]), part(box(0.9, 0.05, 0.9), ROOF, [0, 2.15, 0], 1)],
  caster: () => [part(tube(0.6, 2), '#a79bc4', [0, 1, 0]), part(cone(0.8, 1.5), ROOF, [0, 2.7, 0], 1), part(ball(0.18), '#ffb14a', [0, 3.5, 0])],
  siege: () => [part(box(1.7, 0.8, 1.2), WOOD, [0, 0.4, 0]), part(box(1.8, 0.12, 1.4), ROOF, [0, 0.95, 0], 1), part(ball(0.2), DARK, [0.5, 0.2, 0.8])],
};

export const simpleUnit = (role: Role) => mergeGeometries((UNIT[role] ?? UNIT.melee)!());
export const simpleBuilding = (role: Role) => mergeGeometries((BUILDING[role] ?? (() => house(1.5, 1.1)))());
