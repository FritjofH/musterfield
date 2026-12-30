import * as THREE from 'three';
import { TEAM_COLORS } from './looks';
import type { Structures } from './structures';

const SIZE = 144;

/** Small pictures of buildings for the menu, drawn once with the models of the match itself. */
export function portraits(renderer: THREE.WebGLRenderer, structures: Structures, kinds: string[], lookOf: (kind: string) => string, material: THREE.Material, team = 0): Record<string, string> {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50), target = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4, colorSpace: THREE.SRGBColorSpace }), sun = new THREE.DirectionalLight('#fff0d0', 3.4);
  sun.position.set(-3, 5, 4);
  scene.add(sun, new THREE.HemisphereLight('#d8e8ff', '#7f7f5c', 2.2));
  const out: Record<string, string> = {}, before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
  renderer.setClearAlpha(0);
  for (const kind of kinds) {
    const mesh = new THREE.InstancedMesh(structures.shape(lookOf(kind)), material, 1), high = structures.heightOf(lookOf(kind));
    mesh.setMatrixAt(0, new THREE.Matrix4().makeRotationY(-0.5));
    mesh.setColorAt(0, new THREE.Color(TEAM_COLORS[team]));
    scene.add(mesh);
    const far = Math.max(high, 1.9) * 2.5;
    camera.position.set(far * 0.35, high * 0.5 + far * 0.42, far * 0.85);
    camera.lookAt(0, high * 0.45, 0);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    out[kind] = toPicture(renderer, target);
    scene.remove(mesh);
    mesh.dispose();
  }
  renderer.setRenderTarget(before);
  renderer.setClearAlpha(alpha);
  target.dispose();
  return out;
}

function toPicture(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget): string {
  const px = new Uint8Array(SIZE * SIZE * 4), canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')!, image = new ImageData(SIZE, SIZE);
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, px);
  canvas.width = canvas.height = SIZE;
  // The graphics card counts rows from below.
  for (let y = 0; y < SIZE; y++) image.data.set(px.subarray((SIZE - 1 - y) * SIZE * 4, (SIZE - y) * SIZE * 4), y * SIZE * 4);
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
