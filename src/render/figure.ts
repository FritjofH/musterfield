import * as THREE from 'three';
import type { UnitDef } from '../sim/types';
import { art } from './art';
import { ROLE_HEIGHT, STRIDE, type UnitLook } from './looks';
import type { ClipName, Packed } from './pack';
import { packNormal, posedMaterial } from './poses';
import { simpleUnit } from './simple';

export interface Clip { from: number; count: number; seconds: number; loops: boolean }
export interface Figure { geometry: THREE.BufferGeometry; material: THREE.Material; clips: Partial<Record<ClipName, Clip>>; height: number; width: number; stride: number; lands: number; aloft: number }

/** Where every corner is in one frame, and which way it faces. */
function posed({ position, normal, joints, weights, matrices, vertices, bones }: Packed, frame: number): Float32Array {
  const out = new Float32Array(vertices * 4), from = frame * bones * 12;
  for (let i = 0; i < vertices; i++) {
    const x = position[i * 3], y = position[i * 3 + 1], z = position[i * 3 + 2], u = normal[i * 4], v = normal[i * 4 + 1], q = normal[i * 4 + 2], n = [0, 0, 0];
    for (let k = i * 4; k < i * 4 + 4; k++) {
      if (weights[k] === 0) continue;
      const w = weights[k] / 255, m = from + joints[k] * 12;
      for (let axis = 0; axis < 3; axis++) {
        const a = matrices[m + axis], b = matrices[m + 3 + axis], c = matrices[m + 6 + axis];
        out[i * 4 + axis] += w * (a * x + b * y + c * z + matrices[m + 9 + axis]);
        n[axis] += w * (a * u + b * v + c * q);
      }
    }
    out[i * 4 + 3] = packNormal(n[0], n[1], n[2]);
  }
  return out;
}

/** The colours of a packed model, and what of it belongs to the team. */
export function painted({ color, vertices, index }: Packed): THREE.BufferGeometry {
  const rgb = new Float32Array(vertices * 3), team = new Float32Array(vertices), c = new THREE.Color();
  for (let i = 0; i < vertices; i++) {
    c.setRGB(color[i * 4] / 255, color[i * 4 + 1] / 255, color[i * 4 + 2] / 255, THREE.SRGBColorSpace).toArray(rgb, i * 3);
    team[i] = color[i * 4 + 3] / 255;
  }
  return new THREE.BufferGeometry().setAttribute('color', new THREE.BufferAttribute(rgb, 3)).setAttribute('aTeam', new THREE.BufferAttribute(team, 1)).setIndex(new THREE.BufferAttribute(index, 1));
}

function widthOf(pose: Float32Array): number {
  let least = Infinity, most = -Infinity;
  for (let i = 2; i < pose.length; i += 4) { least = Math.min(least, pose[i]); most = Math.max(most, pose[i]); }
  return most - least;
}

/** Stands it on the ground, as tall as it should be. */
function fit(pose: Float32Array, height: number): { width: number } {
  const box = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0; i < pose.length; i += 4) box.expandByPoint(v.fromArray(pose, i));
  const c = box.getCenter(new THREE.Vector3()), scale = height / (box.max.y - box.min.y);
  for (let i = 0; i < pose.length; i += 4) {
    pose[i] = (pose[i] - c.x) * scale;
    pose[i + 1] = (pose[i + 1] - box.min.y) * scale;
    pose[i + 2] = (pose[i + 2] - c.z) * scale;
  }
  return { width: (box.max.z - box.min.z) * scale };
}

/** Works out which way every corner faces, and packs that beside its place. */
function addNormals(pose: Float32Array, index: THREE.BufferAttribute): void {
  const count = pose.length / 4, groups = sameSpots(pose), sums = new Float32Array(count * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const [p, q, r] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    a.fromArray(pose, p * 4); b.fromArray(pose, q * 4); c.fromArray(pose, r * 4);
    b.sub(a).cross(c.sub(a));
    for (const corner of [p, q, r]) { sums[groups[corner] * 3] += b.x; sums[groups[corner] * 3 + 1] += b.y; sums[groups[corner] * 3 + 2] += b.z; }
  }
  for (let i = 0; i < count; i++) pose[i * 4 + 3] = packNormal(sums[groups[i] * 3], sums[groups[i] * 3 + 1], sums[groups[i] * 3 + 2]);
}

/** Corners in the same place belong together, or every face would have hard edges. */
function sameSpots(pose: Float32Array): Uint32Array {
  const seen = new Map<string, number>(), groups = new Uint32Array(pose.length / 4);
  for (let i = 0; i < groups.length; i++) {
    const key = `${pose[i * 4].toFixed(3)},${pose[i * 4 + 1].toFixed(3)},${pose[i * 4 + 2].toFixed(3)}`, known = seen.get(key);
    if (known === undefined) seen.set(key, i);
    groups[i] = known ?? i;
  }
  return groups;
}

function recorded(kind: string, look: UnitLook): Figure | null {
  const packed = art.of(kind);
  if (!packed) return null;
  const geometry = painted(packed), poses: Float32Array[] = [], clips: Figure['clips'] = {};
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(packed.vertices * 3), 3)).setAttribute('normal', new THREE.BufferAttribute(new Float32Array(packed.vertices * 3), 3));
  for (const { name, frames, seconds } of packed.clips) {
    clips[name] = { from: poses.length, count: frames, seconds, loops: name === 'idle' || name === 'walk' };
    for (let i = 0; i < frames; i++) poses.push(posed(packed, poses.length));
  }
  return { geometry, material: posedMaterial(poses), clips, height: look.height, width: Math.min(widthOf(poses[0]), look.height * 1.2), stride: look.stride ?? STRIDE, lands: look.lands ?? 0.45, aloft: look.aloft ?? 0 };
}

/** A stiff figure for when there is no art. */
function plain(def: UnitDef, height: number): Figure {
  const geometry = simpleUnit(def.role), p = geometry.getAttribute('position'), pose = new Float32Array(p.count * 4), v = new THREE.Vector3();
  geometry.setIndex([...Array(p.count).keys()]);
  for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).toArray(pose, i * 4);
  const { width } = fit(pose, height);
  addNormals(pose, geometry.index!);
  return { geometry, material: posedMaterial([pose]), clips: {}, height, width, stride: 0.6, lands: 0.45, aloft: def.flying ? 1.9 : 0 };
}

export function buildFigure(kind: string, def: UnitDef, look: UnitLook | undefined): Figure {
  return (look && recorded(kind, look)) ?? plain(def, look?.height ?? ROLE_HEIGHT[def.role] ?? 0.95);
}
