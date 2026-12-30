/** The packed art: one file per faction with all its models, written by `tools/art.ts`. Everything is one mesh with colours in its corners. */
export type ClipName = 'idle' | 'walk' | 'attack' | 'death';
export const FRAMES: Record<ClipName, number> = { idle: 10, walk: 14, attack: 16, death: 12 };

export interface PackedClip { name: ClipName; frames: number; seconds: number }
interface Header { name: string; vertices: number; triangles: number; bones: number; clips: PackedClip[] }

export interface Packed extends Header {
  position: Float32Array;
  /** Red, green, blue, and how much of the team's colour. */
  color: Uint8Array;
  /** Which way every corner faces, from -127 to 127, with an empty fourth number. Buildings have none, since all their edges are sharp. */
  normal: Int8Array;
  index: Uint16Array;
  joints: Uint8Array;
  weights: Uint8Array;
  /** Twelve numbers per bone and frame: a matrix without its last row, column by column. */
  matrices: Float32Array;
}

type Part = { [K in keyof Packed]: Packed[K] extends ArrayBufferView ? K : never }[keyof Packed];
const LAYOUT: [Part, typeof Float32Array | typeof Uint8Array | typeof Int8Array | typeof Uint16Array, (h: Header) => number][] = [
  ['position', Float32Array, (h) => h.vertices * 3], ['matrices', Float32Array, (h) => h.clips.reduce((n, c) => n + c.frames, 0) * h.bones * 12],
  ['index', Uint16Array, (h) => h.triangles * 3], ['color', Uint8Array, (h) => h.vertices * 4],
  ['normal', Int8Array, (h) => (h.bones > 0 ? h.vertices * 4 : 0)], ['joints', Uint8Array, (h) => (h.bones > 0 ? h.vertices * 4 : 0)], ['weights', Uint8Array, (h) => (h.bones > 0 ? h.vertices * 4 : 0)],
];
const even = (n: number) => Math.ceil(n / 4) * 4;

export function write(items: Packed[]): Uint8Array {
  const head = new TextEncoder().encode(JSON.stringify(items.map(({ name, vertices, triangles, bones, clips }) => ({ name, vertices, triangles, bones, clips }))));
  const parts = items.flatMap((item) => LAYOUT.map(([key]) => item[key] as Float32Array)), start = 4 + even(head.length);
  const out = new Uint8Array(start + parts.reduce((n, p) => n + even(p.byteLength), 0));
  new DataView(out.buffer).setUint32(0, head.length, true);
  out.set(head, 4);
  let at = start;
  for (const p of parts) { out.set(new Uint8Array(p.buffer, p.byteOffset, p.byteLength), at); at += even(p.byteLength); }
  return out;
}

export function read(buffer: ArrayBuffer): Packed[] {
  const size = new DataView(buffer).getUint32(0, true), heads = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size))) as Header[];
  let at = 4 + even(size);
  return heads.map((head) => {
    const item: Record<string, unknown> = { ...head };
    for (const [key, Kind, count] of LAYOUT) { const view = new Kind(buffer, at, count(head)); item[key] = view; at += even(view.byteLength); }
    return item as unknown as Packed;
  });
}
