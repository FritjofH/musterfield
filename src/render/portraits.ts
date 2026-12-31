import * as THREE from 'three';
import { TEAM_COLORS } from './looks';
import type { Structures } from './structures';

const SIZE = 144;
export interface Picturing { team?: number; size?: number; /** How far the camera steps back, for what is wide. */ back?: number }

/** Small pictures of buildings for the menu, drawn once with the models of the match itself. */
export function portraits(renderer: THREE.WebGLRenderer, structures: Structures, kinds: string[], lookOf: (kind: string) => string, material: THREE.Material, { team = 0, size = SIZE, back = 1 }: Picturing = {}): Record<string, string> {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50), target = new THREE.WebGLRenderTarget(size, size, { samples: 4, colorSpace: THREE.SRGBColorSpace }), sun = new THREE.DirectionalLight('#fff0d0', 3.4);
  sun.position.set(-3, 5, 4);
  scene.add(sun, new THREE.HemisphereLight('#d8e8ff', '#7f7f5c', 2.2));
  const out: Record<string, string> = {}, before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
  renderer.setClearAlpha(0);
  for (const kind of kinds) {
    const mesh = new THREE.InstancedMesh(structures.shape(lookOf(kind)), material, 1), high = structures.heightOf(lookOf(kind));
    mesh.setMatrixAt(0, new THREE.Matrix4().makeRotationY(-0.5));
    mesh.setColorAt(0, new THREE.Color(TEAM_COLORS[team]));
    scene.add(mesh);
    const far = Math.max(high, 1.9) * 2.5 * back;
    camera.position.set(far * 0.35, high * 0.5 + far * 0.42, far * 0.85);
    camera.lookAt(0, high * 0.45, 0);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    out[kind] = toPicture(renderer, target, size);
    scene.remove(mesh);
    mesh.dispose();
  }
  renderer.setRenderTarget(before);
  renderer.setClearAlpha(alpha);
  target.dispose();
  return out;
}

function toPicture(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, size: number): string {
  const px = new Uint8Array(size * size * 4), canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')!, image = new ImageData(size, size);
  renderer.readRenderTargetPixels(target, 0, 0, size, size, px);
  canvas.width = canvas.height = size;
  // The graphics card counts rows from below.
  for (let y = 0; y < size; y++) image.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
