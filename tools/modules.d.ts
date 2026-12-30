declare module 'three/addons/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    ready: Promise<void>;
    simplifyWithAttributes(index: Uint32Array, position: Float32Array, stride: number, attributes: Float32Array, attributeStride: number, weights: number[], lock: null, target: number, error: number, flags: string[]): [Uint32Array, number];
  };
}
