import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { type Packed, read } from './pack';

export interface Part { geometry: THREE.BufferGeometry; material: THREE.MeshLambertMaterial }
export type GroundMap = 'grass' | 'dirt' | 'grass-normal' | 'dirt-normal';
const MAPS: GroundMap[] = ['grass', 'dirt', 'grass-normal', 'dirt-normal'];

/** Packed files store numbers as small integers, which cannot be moved or scaled in place. */
export function toFloats(from: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): THREE.BufferAttribute {
  const values = Float32Array.from({ length: from.count * from.itemSize }, (_, i) => from.getComponent(Math.floor(i / from.itemSize), i % from.itemSize));
  return new THREE.BufferAttribute(values, from.itemSize);
}

function unpack(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) if (geometry.hasAttribute(name)) g.setAttribute(name, toFloats(geometry.getAttribute(name)));
  return g.setIndex(geometry.index);
}

/** The same look without shine, at a fraction of the cost per pixel. Leaves are cut out of their texture. */
function matte({ name, map, color, transparent, alphaTest }: THREE.MeshStandardMaterial): THREE.MeshLambertMaterial {
  const cutOut = map !== null && (transparent || alphaTest > 0);
  return new THREE.MeshLambertMaterial({ name, map, color, alphaTest: cutOut ? 0.4 : 0, side: cutOut || name === 'Grass' ? THREE.DoubleSide : THREE.FrontSide });
}

function staticParts(root: THREE.Object3D): Part[] {
  const parts: Part[] = [];
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    parts.push({ geometry: unpack(o.geometry).applyMatrix4(o.matrixWorld), material: matte(o.material as THREE.MeshStandardMaterial) });
  });
  return parts;
}

/** Loaded art. Everything here may be missing: each user has a simple shape to fall back on. */
class Art {
  private readonly models = new Map<string, THREE.Object3D>();
  private readonly packed = new Map<string, Packed>();
  private readonly maps = new Map<GroundMap, THREE.Texture>();
  private readonly asked = new Map<string, Promise<void>>();
  private readonly loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private readonly base = `${import.meta.env.BASE_URL}art/`;

  /** Loads the packs of factions by name, each once, and the ground with what grows on it. */
  async load(packs: string[], onProgress: (share: number) => void = () => {}): Promise<void> {
    const jobs = [this.once('nature', () => this.nature()), ...packs.map((p) => this.once(p, () => this.pack(p))), ...MAPS.map((m) => this.once(m, () => this.map2(m)))];
    let done = 0;
    await Promise.all(jobs.map((job) => job.then(() => onProgress(++done / jobs.length))));
  }

  private once(name: string, job: () => Promise<void>): Promise<void> {
    let running = this.asked.get(name);
    if (!running) this.asked.set(name, (running = job().catch((e: unknown) => console.warn(`Art ${name} is missing, using simple shapes instead.`, e))));
    return running;
  }

  private async pack(name: string): Promise<void> {
    const answer = await fetch(`${this.base}${name}.pack`);
    if (!answer.ok || !answer.body) throw new Error(String(answer.status));
    for (const item of read(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())) this.packed.set(item.name, item);
  }

  private async nature(): Promise<void> {
    const { scene } = await this.loader.loadAsync(`${this.base}nature.glb`);
    for (const child of [...scene.children]) this.models.set(child.name, child);
  }

  private async map2(name: GroundMap): Promise<void> {
    const map = await new THREE.TextureLoader().loadAsync(`${this.base}${name}.webp`);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    this.maps.set(name, map);
  }

  /** The model of a unit or building. */
  of(kind: string): Packed | null { return this.packed.get(kind) ?? null; }
  model(name: string | undefined): THREE.Object3D | null { return (name && this.models.get(name)) || null; }
  map(name: GroundMap): THREE.Texture | null { return this.maps.get(name) ?? null; }

  /** A still model standing on the ground, centred, `width` cells wide. Null when it did not load. */
  fitted(name: string, width: number): Part[] | null {
    const model = this.models.get(name);
    if (!model) return null;
    const parts = staticParts(model), box = new THREE.Box3();
    for (const p of parts) { p.geometry.computeBoundingBox(); box.union(p.geometry.boundingBox!); }
    const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3()), scale = width / Math.max(size.x, size.z);
    for (const p of parts) p.geometry.translate(-center.x, -box.min.y, -center.z).scale(scale, scale, scale);
    return parts;
  }
}

export const art = new Art();
