import * as THREE from 'three';

const WIDTH = 1024;

/** A direction in one small number: five bits for each side of an octahedron unfolded into a square. */
export function packNormal(x: number, y: number, z: number): number {
  const sum = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let u = x / sum, v = z / sum;
  if (y < 0) [u, v] = [(1 - Math.abs(v)) * (u >= 0 ? 1 : -1), (1 - Math.abs(u)) * (v >= 0 ? 1 : -1)];
  return Math.round((u * 0.5 + 0.5) * 31) * 32 + Math.round((v * 0.5 + 0.5) * 31);
}

/** Every pose of every clip of one figure, four numbers per vertex: where it is, and which way it faces. */
export function poseTexture(poses: Float32Array[]): THREE.DataTexture {
  const texels = poses[0].length / 4, height = Math.ceil((poses.length * texels) / WIDTH), data = new Uint16Array(WIDTH * height * 4);
  poses.forEach((pose, row) => { for (let i = 0; i < pose.length; i++) data[row * pose.length + i] = THREE.DataUtils.toHalfFloat(pose[i]); });
  const texture = new THREE.DataTexture(data, WIDTH, height, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.needsUpdate = true;
  return texture;
}

const PARS = (vertices: number) => /* glsl */ `#include <common>
attribute vec4 iPlace, iPose, iTint;
attribute float aTeam;
uniform highp sampler2D uPoses;
varying float vFlash;
vec4 poseAt(float row) { int i = int(row) * ${vertices} + gl_VertexID; return texelFetch(uPoses, ivec2(i % ${WIDTH}, i / ${WIDTH}), 0); }
vec3 unpackNormal(float n) {
  float a = floor(n / 32.0 + 0.001);
  vec2 f = vec2(a, n - a * 32.0) / 31.0 * 2.0 - 1.0;
  vec3 d = vec3(f.x, 1.0 - abs(f.x) - abs(f.y), f.y);
  if (d.y < 0.0) d.xz = (1.0 - abs(d.zx)) * vec2(d.x >= 0.0 ? 1.0 : -1.0, d.z >= 0.0 ? 1.0 : -1.0);
  return normalize(d);
}
vec3 turned(vec3 v) { float c = cos(iPlace.w), s = sin(iPlace.w); return vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s); }`;

/** Draws all units of a kind in one call: the graphics card picks the pose, turns it and puts it in its place. */
export function posedMaterial(poses: Float32Array[]): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true }), uPoses = { value: poseTexture(poses) }, vertices = poses[0].length / 4;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPoses = uPoses;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', PARS(vertices))
      .replace('#include <beginnormal_vertex>', 'vec4 from = poseAt(iPose.x), to = poseAt(iPose.y);\nvec3 objectNormal = turned(normalize(mix(unpackNormal(from.w), unpackNormal(to.w), iPose.z)));')
      .replace('#include <begin_vertex>', 'vec3 still = mix(from.xyz, to.xyz, iPose.z);\nvec3 transformed = turned(still * iPose.w) + iPlace.xyz;\n// Darker toward the feet, which ties the figures to the ground.\nfloat grey = dot(vColor.rgb, vec3(0.3, 0.59, 0.11));\nvColor.rgb = mix(vColor.rgb, iTint.rgb * (0.35 + grey * 1.1), aTeam) * (0.72 + 0.4 * smoothstep(0.0, 0.8, still.y));\nvFlash = iTint.a;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFlash;')
      .replace('#include <opaque_fragment>', 'float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);\noutgoingLight += diffuseColor.rgb * rim * 0.5 + vec3(vFlash);\n#include <opaque_fragment>');
  };
  material.customProgramCacheKey = () => `posed${vertices}`;
  return material;
}
