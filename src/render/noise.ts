/** A fixed "random" number from 0 to 1 for looks only, so the scene is the same every time. */
export const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/** Lattice points along one side of the noise texture, which repeats after that many units. */
export const NOISE_PERIOD = 32;

/** Smooth random blobs as pixels. Reading them is far cheaper than working them out for every pixel on screen. */
export function noisePixels(size = 256): Uint8Array<ArrayBuffer> {
  const px = new Uint8Array(size * size), ease = (t: number) => t * t * (3 - 2 * t);
  const point = (x: number, y: number) => hash((y % NOISE_PERIOD) * NOISE_PERIOD + (x % NOISE_PERIOD) + 0.5);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  for (let i = 0; i < px.length; i++) {
    const u = ((i % size) / size) * NOISE_PERIOD, v = (Math.floor(i / size) / size) * NOISE_PERIOD, x = Math.floor(u), y = Math.floor(v), s = ease(u - x);
    px[i] = 255 * mix(mix(point(x, y), point(x + 1, y), s), mix(point(x, y + 1), point(x + 1, y + 1), s), ease(v - y));
  }
  return px;
}

/** What the graphics card reads from the pixels at this place, in lattice units. */
export function readNoise(px: Uint8Array, u: number, v: number): number {
  const size = Math.sqrt(px.length), at = (t: number) => (t / NOISE_PERIOD) * size - 0.5, wrap = (t: number) => ((t % size) + size) % size;
  const x = Math.floor(at(u)), y = Math.floor(at(v)), s = at(u) - x, t = at(v) - y;
  const pixel = (dx: number, dy: number) => px[wrap(y + dy) * size + wrap(x + dx)];
  return (pixel(0, 0) * (1 - s) + pixel(1, 0) * s) * (1 - t) + (pixel(0, 1) * (1 - s) + pixel(1, 1) * s) * t;
}
