/**
 * Packs the art of all factions: `npm run art -- <folder with the raw art> [faction]`. Each model becomes one light mesh with its
 * colours and soft shade in the corners, plus the poses of its bones. The result is in `public/art` and is part of the repo; the raw art is not.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { ALL_LOOKS } from '../src/factions/looks';
import type { BuildingLook, ModelLook, UnitLook } from '../src/render/looks';
import { type ClipName, FRAMES, type Packed, type PackedClip, write } from '../src/render/pack';
import { type Model, named, open } from './gltf';
import { colorsOf, openness } from './paint';

Object.assign(globalThis, { self: globalThis, ProgressEvent: class {} });
const [raw, only] = process.argv.slice(2).filter((a) => a !== '--'), UNIT_TRIANGLES = 3800, BUILDING_TRIANGLES = 5000;
/** Most art comes from outside; what we made ourselves lies beside this file. */
const source = (file: string) => (file.startsWith('own/') ? join('tools', file) : join(raw, file));
const RIG = 'kaykit-character-animations/Animations/gltf/Rig_Medium/Rig_Medium_', SHARED = ['MovementBasic', 'CombatRanged', 'CombatMelee', 'General', 'Special'].map((n) => `${RIG}${n}.glb`);

const shared: THREE.AnimationClip[] = [];
await MeshoptSimplifier.ready;
for (const file of SHARED) shared.push(...(await open(source(file))).clips);

/** Corners of all parts in one list, each with the bones that move it. */
class Soup {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly color: number[] = [];
  readonly joints: number[] = [];
  readonly weights: number[] = [];
  readonly index: number[] = [];
  /** Which corners belong to the body, and not to what it holds. */
  readonly body: boolean[] = [];
  readonly bones: { node: THREE.Object3D; inverse: THREE.Matrix4 }[] = [];
  private readonly known = new Map<string, number>();

  bone(node: THREE.Object3D, inverse: THREE.Matrix4): number {
    const key = `${node.uuid}${inverse.elements.map((v) => v.toFixed(4)).join()}`, at = this.known.get(key);
    if (at !== undefined) return at;
    this.known.set(key, this.bones.length);
    return this.bones.push({ node, inverse }) - 1;
  }

  add(mesh: THREE.Mesh, model: Model, look: ModelLook, body: boolean): void {
    const g = mesh.geometry, p = g.getAttribute('position'), first = this.position.length / 3, v = new THREE.Vector3(), turn = new THREE.Matrix3(), skinned = mesh instanceof THREE.SkinnedMesh ? mesh : null;
    this.color.push(...colorsOf(mesh, model, look));
    if (!g.hasAttribute('normal')) g.computeVertexNormals();
    if (skinned) turn.getNormalMatrix(skinned.bindMatrix);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      if (skinned) v.applyMatrix4(skinned.bindMatrix);
      this.position.push(v.x, v.y, v.z);
      v.fromBufferAttribute(g.getAttribute('normal'), i).applyMatrix3(turn).normalize();
      this.normal.push(v.x, v.y, v.z);
      this.body.push(body);
    }
    if (skinned) this.bind(skinned, p.count);
    else this.fix(mesh, p.count);
    for (const i of g.index ? Array.from(g.index.array) : Array(p.count).keys()) this.index.push(first + i);
  }

  /** A part without bones moves as one piece. */
  private fix(mesh: THREE.Mesh, count: number): void {
    const whole = this.bone(mesh, new THREE.Matrix4());
    for (let i = 0; i < count; i++) { this.joints.push(whole, whole, whole, whole); this.weights.push(1, 0, 0, 0); }
  }

  /** Notes which bones move each corner, and how much. */
  private bind({ geometry, skeleton }: THREE.SkinnedMesh, count: number): void {
    const joints = geometry.getAttribute('skinIndex'), weights = geometry.getAttribute('skinWeight');
    for (let i = 0; i < count; i++) for (let k = 0; k < 4; k++) {
      const joint = joints.getComponent(i, k), weight = weights.getComponent(i, k);
      this.joints.push(weight > 0 ? this.bone(skeleton.bones[joint], skeleton.boneInverses[joint]) : 0);
      this.weights.push(weight);
    }
  }

  matrices(): THREE.Matrix4[] { return this.bones.map(({ node, inverse }) => new THREE.Matrix4().multiplyMatrices(node.matrixWorld, inverse)); }

  /** Where all corners are right now. */
  posed(matrices = this.matrices()): Float32Array {
    const out = new Float32Array(this.position.length), v = new THREE.Vector3(), sum = new THREE.Vector3();
    for (let i = 0; i < out.length / 3; i++) {
      sum.set(0, 0, 0);
      for (let k = 0; k < 4; k++) if (this.weights[i * 4 + k] > 0) sum.addScaledVector(v.fromArray(this.position, i * 3).applyMatrix4(matrices[this.joints[i * 4 + k]]), this.weights[i * 4 + k]);
      sum.toArray(out, i * 3);
    }
    return out;
  }
}

function partsOf(scene: THREE.Object3D, without?: RegExp): THREE.Mesh[] {
  const list: THREE.Mesh[] = [];
  scene.traverse((o) => { if (o instanceof THREE.Mesh && !without?.test(o.name)) list.push(o); });
  return list;
}

/** Fewer triangles, with the same outline and colours. Corners that nobody uses any more are dropped. */
function lighten(soup: Soup, posed: Float32Array, target: number): { index: Uint32Array; keep: number[] } {
  const same = new Map<string, number>(), to = soup.body.map((_, i) => {
    const key = [...posed.subarray(i * 3, i * 3 + 3)].map((v) => v.toFixed(4)).join() + soup.color.slice(i * 4, i * 4 + 4).map((v) => Math.round(v * 24)).join() + soup.normal.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * 6)).join() + soup.joints[i * 4];
    if (!same.has(key)) same.set(key, i);
    return same.get(key)!;
  });
  let index: Uint32Array = Uint32Array.from(soup.index, (i) => to[i]);
  index = Uint32Array.from(Array.from({ length: index.length / 3 }, (_, t) => [...index.subarray(t * 3, t * 3 + 3)]).filter(([a, b, c]) => a !== b && b !== c && a !== c).flat());
  if (index.length / 3 > target) [index] = MeshoptSimplifier.simplifyWithAttributes(index, posed, 3, Float32Array.from(soup.color), 4, [0.5, 0.5, 0.5, 0.5], null, target * 3, 0.02, ['Prune']);
  const place = new Map<number, number>(), keep: number[] = [];
  index = index.map((i) => { if (!place.has(i)) { place.set(i, keep.length); keep.push(i); } return place.get(i)!; });
  return { index, keep };
}

/** Darker and a little warmer in the folds. */
function shaded(color: number[], open: number): number[] {
  const shade = 0.42 + 0.62 * Math.min(1, open * 1.15) ** 1.2;
  return [color[0] * shade, color[1] * shade ** 1.12, color[2] * shade ** 1.2, color[3]].map((v) => Math.max(0, Math.min(255, Math.round(v * 255))));
}

function finish(name: string, soup: Soup, posed: Float32Array, { triangles, ground }: { triangles: number; ground: boolean }): Packed & { posed: Float32Array; body: boolean[] } {
  const { index, keep } = lighten(soup, posed, triangles), pick = (list: ArrayLike<number>, n: number) => keep.flatMap((i) => Array.from({ length: n }, (_, k) => list[i * n + k])), at = Float32Array.from(pick(posed, 3)), open = openness(at, index, ground);
  if (keep.length > 65535) throw new Error(`${name} has too many corners.`);
  const color = pick(soup.color, 4);
  return {
    name, vertices: keep.length, triangles: index.length / 3, bones: soup.bones.length, clips: [], posed: at, body: keep.map((i) => soup.body[i]), index: Uint16Array.from(index), position: Float32Array.from(pick(soup.position, 3)),
    color: Uint8Array.from(keep.flatMap((_, i) => shaded(color.slice(i * 4, i * 4 + 4), open[i]))), normal: Int8Array.from(keep.flatMap((i) => [...soup.normal.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * 127)), 0])), joints: Uint8Array.from(pick(soup.joints, 4)), weights: Uint8Array.from(pick(soup.weights, 4), (w) => Math.round(w * 255)), matrices: new Float32Array(0),
  };
}

/** Clips for what has none: parts that turn. */
function swinging(name: string, { seconds, swings }: { seconds: number; swings: { node: string; axis: 'x' | 'y' | 'z'; degrees: number[] }[] }, scene: THREE.Object3D): THREE.AnimationClip {
  const tracks = swings.flatMap(({ node, axis, degrees }) => {
    const found: THREE.Object3D[] = [];
    scene.traverse((o) => { if (o.name.replace(/_\d+$/, '') === named(node)) found.push(o); });
    if (found.length === 0) throw new Error(`No part ${node}`);
    const turn = new THREE.Vector3(Number(axis === 'x'), Number(axis === 'y'), Number(axis === 'z'));
    return found.map((o) => new THREE.QuaternionKeyframeTrack(`${o.uuid}.quaternion`, degrees.map((_, i) => (seconds * i) / (degrees.length - 1)), degrees.flatMap((d) => o.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(turn, (d * Math.PI) / 180)).toArray())));
  });
  return new THREE.AnimationClip(name, seconds, tracks);
}

function clipOf(look: UnitLook, name: ClipName, model: Model): THREE.AnimationClip | null {
  const wanted = (look.clips as Record<string, unknown>)[name];
  if (!wanted) return null;
  if (typeof wanted !== 'string') return swinging(name, wanted as never, model.scene);
  const clip = [...model.clips, ...shared].find((c) => c.name === wanted || c.name.endsWith(`|${wanted}`));
  if (!clip) throw new Error(`No clip ${wanted} in ${look.file}: ${model.clips.map((c) => c.name).join(', ')}`);
  return look.flaps ? flapping(clip, look.flaps, model.scene) : clip;
}

/** The same clip, with the wings beating as often as fits. */
function flapping(clip: THREE.AnimationClip, { seconds, swings }: NonNullable<UnitLook['flaps']>, scene: THREE.Object3D): THREE.AnimationClip {
  const beats = Math.max(1, Math.round(clip.duration / seconds)), again = swings.map((s) => ({ ...s, degrees: [...Array.from({ length: beats }, () => s.degrees.slice(0, -1)).flat(), s.degrees[0]] }));
  return new THREE.AnimationClip(clip.name, clip.duration, [...clip.tracks, ...swinging(clip.name, { seconds: clip.duration, swings: again }, scene).tracks]);
}

type Held = [mesh: THREE.Mesh, from: Model, look: ModelLook];

/** Puts what a unit holds into its hands. */
async function equip(name: string, look: UnitLook, scene: THREE.Object3D): Promise<Held[]> {
  const held: Held[] = [];
  for (const { file, at, size = 1, dyes, upright } of look.holds ?? []) {
    const other = await open(source(file)), slot = scene.getObjectByName(named(at));
    if (!slot) throw new Error(`${name} has no ${at}`);
    held.push(...partsOf(other.scene).map((m) => [m, other, { file, dyes }] as Held));
    slot.add(other.scene);
    other.scene.scale.setScalar(size);
    if (upright) straighten(other.scene, slot, scene, upright);
  }
  return held;
}

/** Undoes how the bone lies when nobody moves it. */
function straighten(part: THREE.Object3D, slot: THREE.Object3D, scene: THREE.Object3D, by: [number, number, number]): void {
  scene.updateMatrixWorld(true);
  const at = new THREE.Vector3().setFromMatrixPosition(slot.matrixWorld).add(new THREE.Vector3(...by));
  slot.matrixWorld.clone().invert().multiply(new THREE.Matrix4().compose(at, new THREE.Quaternion(), part.scale)).decompose(part.position, part.quaternion, part.scale);
}

type Pose = (clip: THREE.AnimationClip | null, share: number) => void;

function poser(scene: THREE.Object3D): Pose {
  const mixer = new THREE.AnimationMixer(scene);
  return (clip, share) => { mixer.stopAllAction(); if (clip) { mixer.clipAction(clip).play(); mixer.setTime(clip.duration * share * 0.999); } scene.updateMatrixWorld(true); };
}

/** Where all bones are right now, without the last row, which is always the same. */
const bonesOf = (soup: Soup, fit: THREE.Matrix4) => soup.matrices().flatMap((m) => { const e = m.premultiply(fit).elements; return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]]; });

/** Every picture of a clip in one list. Those that loop leave out the end, which is the beginning again. */
function film(kind: ClipName, shoot: (share: number) => number[]): number[] {
  const count = FRAMES[kind], last = kind === 'idle' || kind === 'walk' ? count : count - 1;
  return Array.from({ length: count }, (_, i) => shoot(i / last)).flat();
}

function gather(model: Model, look: UnitLook, held: Held[]): Soup {
  const soup = new Soup(), loose = new Set(held.map(([m]) => m));
  for (const mesh of partsOf(model.scene, look.without)) if (!loose.has(mesh)) soup.add(mesh, model, look, true);
  for (const [mesh, from, dyes] of held) soup.add(mesh, from, dyes, false);
  return soup;
}

async function unit(name: string, look: UnitLook): Promise<Packed> {
  const model = await open(source(look.file)), held = await equip(name, look, model.scene), pose = poser(model.scene);
  pose(clipOf(look, 'idle', model), 0);
  const soup = gather(model, look, held), packed = finish(name, soup, soup.posed(), { triangles: look.triangles ?? UNIT_TRIANGLES, ground: false }), fit = fitted(packed, look), frames: number[] = [], clips: PackedClip[] = [];
  for (const kind of Object.keys(FRAMES) as ClipName[]) {
    const clip = clipOf(look, kind, model);
    if (!clip) continue;
    clips.push({ name: kind, frames: FRAMES[kind], seconds: clip.duration });
    frames.push(...film(kind, (share) => { pose(clip, share); return bonesOf(soup, fit); }));
  }
  if (clips.length === 0 || packed.bones > 255) throw new Error(`${name}: ${clips.length} clips, ${packed.bones} bones`);
  return { ...packed, clips, matrices: Float32Array.from(frames) };
}

/** Turns the model to face +x, stands it on the ground and makes it as tall as it should be, not counting what it holds. */
function fitted({ posed, body }: { posed: Float32Array; body: boolean[] }, { height, turns = 1 }: UnitLook): THREE.Matrix4 {
  const box = new THREE.Box3(), v = new THREE.Vector3(), turn = new THREE.Matrix4().makeRotationY((turns * Math.PI) / 2);
  body.forEach((own, i) => { if (own) box.expandByPoint(v.fromArray(posed, i * 3).applyMatrix4(turn)); });
  const scale = height / (box.max.y - box.min.y), c = box.getCenter(new THREE.Vector3());
  return new THREE.Matrix4().makeScale(scale, scale, scale).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z)).multiply(turn);
}

async function building(name: string, look: BuildingLook): Promise<Packed> {
  const soup = new Soup(), place = async (part: ModelLook & { width: number; turn?: number; at?: [number, number, number] }) => {
    const model = await open(source(part.file)), holder = new THREE.Group(), box = new THREE.Box3(), meshes = partsOf(model.scene, part.without);
    model.scene.updateMatrixWorld(true);
    for (const m of meshes) box.expandByObject(m, true);
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), scale = part.width / Math.max(size.x, size.z), [x, y, z] = part.at ?? [0, 0, 0];
    holder.add(model.scene);
    model.scene.position.set(-c.x, -box.min.y, -c.z);
    holder.scale.setScalar(scale);
    holder.rotation.y = part.turn ?? 0;
    holder.position.set(x, y, z);
    holder.updateMatrixWorld(true);
    for (const m of meshes) soup.add(m, model, part, true);
  };
  await place(look);
  for (const extra of look.extras ?? []) await place(extra);
  const posed = soup.posed(), packed = finish(name, soup, posed, { triangles: look.triangles ?? BUILDING_TRIANGLES, ground: true });
  return { ...packed, bones: 0, position: packed.posed, normal: new Int8Array(0), joints: new Uint8Array(0), weights: new Uint8Array(0) };
}

mkdirSync('public/art', { recursive: true });
for (const [faction, looks] of Object.entries(ALL_LOOKS)) {
  if ((only && only !== faction) || Object.keys(looks.units).length === 0) continue;
  const items = [...(await Promise.all(Object.entries(looks.units).map(([name, look]) => unit(name, look)))), ...(await Promise.all(Object.entries(looks.buildings).map(([name, look]) => building(name === 'castle' || name === 'treasury' ? `${name}@${faction}` : name, look))))];
  const packed = gzipSync(write(items), { level: 9 });
  writeFileSync(`public/art/${faction}.pack`, packed);
  console.log(`${faction}: ${items.length} models, ${Math.round(packed.length / 1024)} KB. ${items.map((i) => `${i.name} ${i.triangles}`).join(', ')}`);
}
