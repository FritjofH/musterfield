/** Colours in the corners of a mesh instead of a picture, and the soft shade where parts meet. */
import * as THREE from 'three';
import type { Dye, ModelLook } from '../src/render/looks';
import type { Model, Skin } from './gltf';

const texel = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 }, wanted = { h: 0, s: 0, l: 0 };

function sample({ picture: { width, height, data }, offset, scale }: Skin, u: number, v: number): THREE.Color {
  const wrap = (t: number) => t - Math.floor(t), x = Math.min(width - 1, Math.floor(wrap(u * scale[0] + offset[0]) * width)), y = Math.min(height - 1, Math.floor(wrap(v * scale[1] + offset[1]) * height)), i = (y * width + x) * 4;
  return texel.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, THREE.SRGBColorSpace);
}

const within = (v: number, range?: [number, number]) => !range || (v >= range[0] && v <= range[1]);
const hueWithin = (h: number, range?: [number, number]) => within(h, range) || within(h + 1, range);

function fits(dye: Dye, part: string, material: string): boolean {
  return (!dye.part || dye.part.test(part)) && (!dye.material || dye.material.test(material)) && hueWithin(hsl.h, dye.hue) && within(hsl.s, dye.strong) && within(hsl.l, dye.bright);
}

/** Gives red, green, blue and the share of the team's colour for each corner, from 0 to 1, in the colour space of screens. */
export function colorsOf(mesh: THREE.Mesh, { skins }: Model, { dyes = [], light = 1, vivid = 1 }: ModelLook): Float32Array {
  const material = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial, skin = skins.get(material.name), uv = mesh.geometry.getAttribute('uv');
  const count = mesh.geometry.getAttribute('position').count, out = new Float32Array(count * 4), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    c.copy(material.color);
    if (skin && uv) c.multiply(sample(skin, uv.getX(i), uv.getY(i)));
    c.getHSL(hsl, THREE.SRGBColorSpace);
    const dye = dyes.find((d) => fits(d, mesh.name, material.name));
    if (dye && dye.to !== 'team') { new THREE.Color(dye.to).getHSL(wanted, THREE.SRGBColorSpace); c.setHSL(wanted.h, wanted.s, wanted.l * (0.45 + hsl.l * 1.1), THREE.SRGBColorSpace); }
    else c.setHSL(hsl.h, Math.min(1, hsl.s * vivid), hsl.l, THREE.SRGBColorSpace);
    c.multiplyScalar(light).getRGB(hsl as never, THREE.SRGBColorSpace);
    const { r, g, b } = hsl as unknown as THREE.RGB;
    out.set([r, g, b, Number(dye?.to === 'team')], i * 4);
  }
  return out;
}

const RAYS = 40, REACH = 0.32;

/** How open every corner is to the sky and to its surroundings, from 0 to 1. Found by looking around from it in many directions. */
export function openness(position: Float32Array, index: ArrayLike<number>, ground: boolean): Float32Array {
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(position, 3)).setIndex([...Array.from(index)]);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!, size = box.getSize(new THREE.Vector3()), reach = Math.max(size.x, size.y, size.z) * REACH, normal = geometry.getAttribute('normal'), grid = new Grid(position, index, box, reach / 4), out = new Float32Array(position.length / 3);
  const n = new THREE.Vector3(), d = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < out.length; i++) {
    n.fromBufferAttribute(normal, i);
    o.fromArray(position, i * 3).addScaledVector(n, reach * 0.012);
    let open = 0, all = 0;
    for (let k = 0; k < RAYS; k++) {
      // Evenly spread over a ball, and turned to the side of the surface.
      const y = 1 - (2 * k + 1) / RAYS, r = Math.sqrt(1 - y * y), a = k * 2.399963;
      d.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const facing = d.dot(n);
      if (facing <= 0.05) continue;
      all += facing;
      const far = Math.min(grid.hit(o, d, reach), ground && d.y < 0 ? (o.y - box.min.y) / -d.y : reach);
      open += facing * Math.min(1, far / reach);
    }
    out[i] = all > 0 ? open / all : 1;
  }
  return out;
}

/** Triangles by the boxes that they lie in, so that a look around does not try them all. */
class Grid {
  private readonly cells = new Map<number, number[]>();
  private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3(); private readonly c = new THREE.Vector3(); private readonly at = new THREE.Vector3();
  private readonly ray = new THREE.Ray();

  constructor(private readonly position: Float32Array, private readonly index: ArrayLike<number>, private readonly box: THREE.Box3, private readonly size: number) {
    for (let t = 0; t < index.length; t += 3) {
      const span = new THREE.Box3().setFromPoints([0, 1, 2].map((k) => new THREE.Vector3().fromArray(position, index[t + k] * 3))), lo = this.cell(span.min), hi = this.cell(span.max);
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) this.put(this.key(x, y, z), t);
    }
  }

  private put(key: number, triangle: number): void {
    const list = this.cells.get(key);
    if (list) list.push(triangle);
    else this.cells.set(key, [triangle]);
  }

  private cell(p: THREE.Vector3): number[] { return [p.x - this.box.min.x, p.y - this.box.min.y, p.z - this.box.min.z].map((v) => Math.floor(v / this.size)); }
  private key(x: number, y: number, z: number): number { return (x + 8) + (y + 8) * 64 + (z + 8) * 4096; }

  /** How far one can look. */
  hit(o: THREE.Vector3, d: THREE.Vector3, reach: number): number {
    let best = reach, last = -1;
    this.ray.set(o, d);
    for (let far = 0; far < best; far += this.size * 0.45) {
      const [x, y, z] = this.cell(this.at.copy(o).addScaledVector(d, far)), key = this.key(x, y, z);
      if (key === last) continue;
      last = key;
      for (const t of this.cells.get(key) ?? []) best = Math.min(best, this.farTo(t));
    }
    return best;
  }

  /** How far the ray goes until it meets a triangle. */
  private farTo(t: number): number {
    this.a.fromArray(this.position, this.index[t] * 3); this.b.fromArray(this.position, this.index[t + 1] * 3); this.c.fromArray(this.position, this.index[t + 2] * 3);
    const at = this.ray.intersectTriangle(this.a, this.b, this.c, false, this.at);
    return at ? at.distanceTo(this.ray.origin) : Infinity;
  }
}
