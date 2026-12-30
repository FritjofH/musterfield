import * as THREE from 'three';
import type { Board } from '../data/board';
import type { Building } from '../sim/state';
import { art, type GroundMap } from './art';
import { NOISE_PERIOD, noisePixels, readNoise } from './noise';
import { board, MID_X, MID_Z } from './place';

const WORLD = 220, BROAD = 1024, FINE = 8;
/** Cells around the field that the map of bare earth covers too. Its rim is drawn on and on outside, so nothing may reach it. */
const RIM = 4;

/** Flat where the match is played, then hills that never rise high enough to hide it. */
export function groundHeight(x: number, z: number): number {
  const out = Math.hypot(Math.max(0, Math.abs(x) - MID_X - 1), Math.max(0, Math.abs(z) - MID_Z - 1));
  const swell = Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.4) + 0.5 * Math.sin(x * 0.23 - z * 0.19);
  return Math.min(1, out / 9) * swell * 1.1 + out * (z > MID_Z ? 0.02 : 0.12);
}

const PARS = /* glsl */ `
varying vec3 vGround;
uniform sampler2D uMask, uGrass, uDirt, uGrassN, uDirtN, uNoise, uBroad;
uniform vec3 uSun, uMid, uDeep, uDry, uClay, uEarth;
uniform vec4 uGrid, uZone;
float noise2(vec2 p) { return texture2D(uNoise, p / ${NOISE_PERIOD.toFixed(1)}).r; }
float gDirt;`;

/** Broad strokes of colour first, then the photo's light and dark on top: that is what reads as painted. */
const colorOf = ({ width, height, plot }: Board) => /* glsl */ `
{
  vec2 p = vGround.xz, slow = texture2D(uBroad, p / ${WORLD.toFixed(1)} + 0.5).rg;
  float stroke = noise2(p * vec2(1.6, 2.3) + slow.r * 4.0), far = texture2D(uGrass, p.yx * 0.047).r;
  float blades = texture2D(uGrass, p * 0.21).r * 0.5 + far * 0.5, broad = slow.r + (far - 0.5) * 0.5;
  vec3 grass = mix(uDeep, uMid, smoothstep(0.2, 0.55, broad + (stroke - 0.5) * 0.3));
  grass = mix(grass, uSun, smoothstep(0.5, 0.85, broad + (stroke - 0.5) * 0.35));
  grass = mix(grass, uDry, smoothstep(0.72, 0.95, slow.g) * 0.45);
  grass *= 0.52 + blades * 1.25;
  vec2 cell = (p + vec2(${MID_X.toFixed(1)}, ${MID_Z.toFixed(1)})) / vec2(${width.toFixed(1)}, ${height.toFixed(1)});
  vec2 inside = step(vec2(0.0), cell) * step(cell, vec2(1.0));
  vec2 mask = texture2D(uMask, (p + vec2(${(MID_X + RIM).toFixed(1)}, ${(MID_Z + RIM).toFixed(1)})) / vec2(${(width + RIM * 2).toFixed(1)}, ${(height + RIM * 2).toFixed(1)})).rg;
  float edge = mask.r + (blades - 0.5) * 0.45 + (stroke - 0.5) * 0.3;
  gDirt = smoothstep(0.42, 0.62, edge) * step(0.02, mask.r);
  grass *= 1.0 - 0.3 * smoothstep(0.1, 0.42, edge) * step(0.02, mask.r);
  // Most of the ground is grass, so soil is worked out only where it shows. Inside a branch the slopes have to be given.
  vec2 dx = dFdx(p), dy = dFdy(p);
  if (gDirt > 0.0) {
    float soil = textureGrad(uDirt, p * 0.17, dx * 0.17, dy * 0.17).r * 0.5 + textureGrad(uDirt, p.yx * 0.06, dx.yx * 0.06, dy.yx * 0.06).r * 0.5;
    grass = mix(grass, mix(uEarth, uClay, smoothstep(0.25, 0.75, soil * 0.6 + stroke * 0.4)) * (0.5 + soil * 0.95), gDirt);
  }
  diffuseColor.rgb = grass * (1.0 - 0.45 * mask.g);
  // The grid of plots, only while building.
  vec2 at = p + vec2(${MID_X.toFixed(1)}, ${MID_Z.toFixed(1)}), line = abs(fract(at / ${plot.toFixed(1)} + 0.5) - 0.5) * ${plot.toFixed(1)};
  float zone = step(uZone.x, at.x) * step(at.x, uZone.y) * inside.y * uGrid.z;
  float grid = 1.0 - smoothstep(0.02, 0.06, min(line.x, line.y)), near = 0.25 + 0.75 * (1.0 - smoothstep(3.0, 11.0, distance(p, uGrid.xy)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.95, 0.75), zone * (grid * near * 0.45 + 0.05));
}`;

const NORMAL = /* glsl */ `
{
  vec2 at = vGround.xz, dx = dFdx(at), dy = dFdy(at);
  vec3 bump = texture2D(uGrassN, at * 0.21).xyz;
  if (gDirt > 0.0) bump = mix(bump, textureGrad(uDirtN, at * 0.17, dx * 0.17, dy * 0.17).xyz, gDirt);
  bump = bump * 2.0 - 1.0;
  normal = normalize(normal + (viewMatrix * vec4(bump.x, 0.0, -bump.y, 0.0)).xyz * 0.55);
}`;

/** The slow changes of colour, worked out once for the whole ground. */
function broadTexture(noise: Uint8Array): THREE.DataTexture {
  const px = new Uint8Array(BROAD * BROAD * 2);
  for (let i = 0; i < BROAD * BROAD; i++) {
    const x = (((i % BROAD) + 0.5) / BROAD - 0.5) * WORLD, y = ((Math.floor(i / BROAD) + 0.5) / BROAD - 0.5) * WORLD;
    px[i * 2] = readNoise(noise, x * 0.13, y * 0.13) * 0.6 + readNoise(noise, x * 0.37 + 7, y * 0.37 + 7) * 0.4;
    px[i * 2 + 1] = readNoise(noise, x * 0.21 + 31, y * 0.21 + 31);
  }
  const texture = new THREE.DataTexture(px, BROAD, BROAD, THREE.RGFormat);
  Object.assign(texture, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, needsUpdate: true });
  return texture;
}

/** The same for every board, and slow to make. */
let shared: { noise: THREE.DataTexture; broad: THREE.DataTexture } | null = null;
function strokes(): { noise: THREE.DataTexture; broad: THREE.DataTexture } {
  if (shared) return shared;
  const pixels = noisePixels(), noise = new THREE.DataTexture(pixels, 256, 256, THREE.RedFormat);
  Object.assign(noise, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
  return (shared = { noise, broad: broadTexture(pixels) });
}

/** The ground of one board. Another board needs another one. */
export class Ground {
  readonly mesh: THREE.Mesh;
  private readonly wide = (board.width + RIM * 2) * FINE;
  private readonly high = (board.height + RIM * 2) * FINE;
  private readonly pixels = new Uint8Array(this.wide * this.high * 4);
  private readonly road: Uint8Array;
  /** Where the earth is bare (red), and where it lies in shade (green). */
  readonly mask = new THREE.DataTexture(this.pixels, this.wide, this.high);
  private readonly grid = new THREE.Vector4();
  private readonly zone = new THREE.Vector4();

  constructor() {
    this.mask.magFilter = this.mask.minFilter = THREE.LinearFilter;
    this.mesh = new THREE.Mesh(this.geometry(), this.material());
    this.mesh.receiveShadow = true;
    // Drawn after what stands on it, so hidden ground costs nothing.
    this.mesh.renderOrder = 1;
    this.road = this.wearRoad();
  }

  /** Raises every texel near a place, in cells, to at least the value of a soft round brush. */
  private dab(channel: number, x: number, y: number, radius: number, soft: number, most = 1): void {
    const { pixels: px, wide, high } = this;
    const r = (radius + soft) * FINE, cx = (x + RIM) * FINE, cy = (y + RIM) * FINE;
    for (let py = Math.max(0, Math.floor(cy - r)); py <= Math.min(high - 1, Math.ceil(cy + r)); py++) for (let qx = Math.max(0, Math.floor(cx - r)); qx <= Math.min(wide - 1, Math.ceil(cx + r)); qx++) {
      const d = Math.hypot(qx + 0.5 - cx, py + 0.5 - cy) / FINE, value = Math.min(1, Math.max(0, (radius + soft - d) / soft)) * most * 255, i = (py * wide + qx) * 4 + channel;
      if (value > px[i]) px[i] = value;
    }
  }

  /** The way between the castles, trodden bare. */
  private wearRoad(): Uint8Array {
    const [a, b] = board.sides.map((s) => s.castle);
    for (let t = 0; t <= 1; t += 0.006) {
      const x = a.x + (b.x - a.x) * t, sway = Math.sin(t * 17) * 0.8 + Math.sin(t * 41) * 0.35, middle = Math.sin(t * Math.PI);
      this.dab(0, x, a.y + sway, 1.5 + middle * 1.3, 1.8);
    }
    for (const { castle } of board.sides) this.dab(0, castle.x, castle.y, 3.2, 2);
    return this.pixels.slice();
  }

  private geometry(): THREE.BufferGeometry {
    const g = new THREE.PlaneGeometry(WORLD, WORLD, 160, 160).rotateX(-Math.PI / 2), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setY(i, groundHeight(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    return g;
  }

  private material(): THREE.Material {
    const grey = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1), map = (name: GroundMap) => ({ value: art.map(name) ?? grey }), color = (hex: string) => ({ value: new THREE.Color(hex) });
    grey.needsUpdate = true;
    const { noise, broad } = strokes();
    const uniforms = {
      uNoise: { value: noise }, uBroad: { value: broad }, uMask: { value: this.mask }, uGrid: { value: this.grid }, uZone: { value: this.zone },
      uGrass: map('grass'), uDirt: map('dirt'), uGrassN: map('grass-normal'), uDirtN: map('dirt-normal'),
      uSun: color('#93a552'), uMid: color('#5f8443'), uDeep: color('#3f673b'), uDry: color('#b3a35c'), uClay: color('#c09a6c'), uEarth: color('#86653f'),
    };
    const material = new THREE.MeshLambertMaterial();
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${colorOf(board)}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${NORMAL}`);
    };
    // The shader holds the size of the board, and would otherwise be taken over from the last one.
    material.customProgramCacheKey = () => `ground ${board.width} ${board.height}`;
    return material;
  }

  /** Bare earth and shade around everything that is built. */
  setBuildings(list: Building[]): void {
    this.pixels.set(this.road);
    for (const { x, y, half } of list) { this.dab(0, x, y, half * 0.9, 1.1, 0.75); this.dab(1, x, y, half * 0.8, 0.7); }
    this.mask.needsUpdate = true;
  }

  /** The grid shows around this spot, in the columns one may build in; null fades it out. */
  setGrid(at: { x: number; y: number } | null, side: number, dt: number): void {
    if (at) { this.grid.x = at.x - MID_X; this.grid.y = at.y - MID_Z; this.zone.set(board.sides[side].from, board.sides[side].to, 0, 0); }
    this.grid.z = THREE.MathUtils.damp(this.grid.z, at ? 1 : 0, 9, dt);
  }
}
