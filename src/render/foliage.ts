import * as THREE from 'three';
import { art, type Part } from './art';
import { Pool } from './pool';
import { Thinned } from './thinned';

const time = { value: 0 };
export const blowWind = (seconds: number) => { time.value = seconds; };

/** Bends the top of a plant in the wind. The root stays where it is. */
function swaying(material: THREE.MeshLambertMaterial, amount: number) {
  const m = material.clone();
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float gust = uTime * 1.3 + instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.22;
      transformed.xz += vec2(sin(gust) + 0.4 * sin(gust * 2.7), cos(gust * 0.8)) * position.y * ${amount.toFixed(3)};
      #endif`);
  };
  m.customProgramCacheKey = () => `sway${amount}`;
  return m;
}

export interface PropStyle {
  width: number; sway?: number; shadows?: boolean;
  /** Multiplies the colours, strongest part first; above 1 brightens. */
  tint?: readonly [number, number, number];
}

/** Lights leaves as one soft mass instead of thousands of separate flakes. */
function softenNormals(geometry: THREE.BufferGeometry) {
  geometry.computeBoundingSphere();
  const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal'), { center } = geometry.boundingSphere!, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).sub(center).normalize().multiplyScalar(0.8);
    v.y += 0.7;
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
}

/** Many copies of one model that stay where they are. Shows nothing when the model did not load. */
export class Props {
  private readonly parts: Thinned[];
  constructor(name: string, { width, sway = 0, tint, shadows = false }: PropStyle, max: number, scene: THREE.Object3D) {
    const styled = ({ geometry, material }: Part) => {
      const m = sway > 0 ? swaying(material, sway) : material.clone();
      const leafy = sway > 0 && !material.name.startsWith('Bark');
      if (leafy) softenNormals(geometry);
      if (leafy && tint) m.color.setRGB(...tint);
      const pool = new Pool(geometry, m, max, scene, shadows);
      pool.mesh.receiveShadow = true;
      return new Thinned(pool);
    };
    this.parts = (art.fitted(name, width) ?? []).map(styled);
  }
  add(at: THREE.Matrix4) { for (const p of this.parts) p.add(at); }
  show(view: THREE.Frustum | null) { for (const p of this.parts) p.show(view); }
}
