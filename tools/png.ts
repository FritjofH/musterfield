/** Reads PNG pictures: eight bits a channel, not interlaced, which is what the art comes in. And writes plain ones. */
import { crc32, deflateSync, inflateSync } from 'node:zlib';

export interface Picture { width: number; height: number; data: Uint8Array }

const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

function chunks(file: Buffer): { type: string; body: Buffer }[] {
  const list = [];
  for (let at = 8; at < file.length;) {
    const size = file.readUInt32BE(at);
    list.push({ type: file.toString('latin1', at + 4, at + 8), body: file.subarray(at + 8, at + 8 + size) });
    at += size + 12;
  }
  return list;
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

const FILTERS = [() => 0, (a: number) => a, (_: number, b: number) => b, (a: number, b: number) => (a + b) >> 1, paeth];

function unfilter(raw: Buffer, height: number, stride: number, step: number): Uint8Array {
  const out = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const guess = FILTERS[raw[y * (stride + 1)]], from = y * (stride + 1) + 1, to = y * stride;
    for (let i = 0; i < stride; i++) out[to + i] = raw[from + i] + guess(i >= step ? out[to + i - step] : 0, y > 0 ? out[to + i - stride] : 0, i >= step && y > 0 ? out[to + i - stride - step] : 0);
  }
  return out;
}

/** Always gives red, green, blue and alpha. */
export function readPng(file: Buffer): Picture {
  const list = chunks(file), head = list[0].body, width = head.readUInt32BE(0), height = head.readUInt32BE(4), kind = head[9], n = CHANNELS[kind];
  if (head[8] !== 8 || head[12] !== 0) throw new Error('Only pictures with eight bits a channel, not interlaced.');
  const palette = list.find((c) => c.type === 'PLTE')?.body, raw = inflateSync(Buffer.concat(list.filter((c) => c.type === 'IDAT').map((c) => c.body)));
  const px = unfilter(raw, height, width * n, n), data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const at = i * n, rgb = palette ? [...palette.subarray(px[at] * 3, px[at] * 3 + 3)] : n < 3 ? [px[at], px[at], px[at]] : [px[at], px[at + 1], px[at + 2]];
    data.set([...rgb, n === 4 ? px[at + 3] : 255], i * 4);
  }
  return { width, height, data };
}

function chunk(type: string, body: Buffer): Buffer {
  const head = Buffer.concat([Buffer.from(type), body]), size = Buffer.alloc(4), check = Buffer.alloc(4);
  size.writeUInt32BE(body.length);
  check.writeUInt32BE(crc32(head));
  return Buffer.concat([size, head, check]);
}

/** A picture out of red, green and blue. */
export function writePng(rgb: Buffer, width: number, height: number): Buffer {
  const head = Buffer.alloc(13), rows = Array.from({ length: height }, (_, y) => Buffer.concat([Buffer.from([0]), rgb.subarray(y * width * 3, (y + 1) * width * 3)]));
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 2], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
}
