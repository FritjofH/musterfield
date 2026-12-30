/** Opens models with three.js outside a browser. Pictures are read by `png.ts`, since there is no canvas here. */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { type Picture, readPng } from './png';

interface Json {
  images?: { uri?: string; bufferView?: number }[];
  textures?: { source: number }[];
  buffers: { uri?: string }[];
  bufferViews: { byteOffset?: number; byteLength: number; buffer: number }[];
  materials?: { name?: string; pbrMetallicRoughness?: { baseColorTexture?: { index: number; extensions?: { KHR_texture_transform?: { offset?: number[]; scale?: number[] } } } } }[];
  extensionsUsed?: string[];
  extensionsRequired?: string[];
}
export interface Skin { picture: Picture; offset: number[]; scale: number[] }
export interface Model { scene: THREE.Object3D; clips: THREE.AnimationClip[]; skins: Map<string, Skin> }

function split(file: Buffer): { json: Json; bin: Buffer } {
  if (file.toString('latin1', 0, 4) !== 'glTF') return { json: JSON.parse(file.toString('utf8')) as Json, bin: Buffer.alloc(0) };
  const size = file.readUInt32LE(12);
  return { json: JSON.parse(file.toString('utf8', 20, 20 + size)) as Json, bin: file.subarray(28 + size) };
}

const embedded = (uri: string) => Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64');
const fetched = (uri: string, folder: string) => (uri.startsWith('data:') ? embedded(uri) : readFileSync(join(folder, decodeURIComponent(uri))));
const pictures = new Map<string, Picture>();

function skinsOf(json: Json, buffers: Buffer[], folder: string, path: string): Map<string, Skin> {
  const skins = new Map<string, Skin>();
  for (const { name = '', pbrMetallicRoughness: pbr } of json.materials ?? []) {
    const texture = pbr?.baseColorTexture;
    if (!texture) continue;
    const source = json.textures![texture.index].source, image = json.images![source], key = image.uri && !image.uri.startsWith('data:') ? join(folder, image.uri) : `${path}#${source}`;
    if (!pictures.has(key)) {
      const view = image.bufferView === undefined ? null : json.bufferViews[image.bufferView];
      pictures.set(key, readPng(view ? buffers[view.buffer].subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength) : fetched(image.uri!, folder)));
    }
    const { offset = [0, 0], scale = [1, 1] } = texture.extensions?.KHR_texture_transform ?? {};
    skins.set(name, { picture: pictures.get(key)!, offset, scale });
  }
  return skins;
}

export async function open(path: string): Promise<Model> {
  if (!existsSync(path)) throw new Error(`There is no ${path}`);
  const folder = dirname(path), { json, bin } = split(readFileSync(path)), buffers = json.buffers.map((b) => (b.uri ? fetched(b.uri, folder) : bin)), skins = skinsOf(json, buffers, folder, path);
  // Without pictures, so that nothing asks for a browser.
  for (const m of json.materials ?? []) m.pbrMetallicRoughness = { ...m.pbrMetallicRoughness, baseColorTexture: undefined, metallicRoughnessTexture: undefined } as never;
  for (const m of json.materials ?? []) Object.assign(m, { normalTexture: undefined, emissiveTexture: undefined, occlusionTexture: undefined });
  const plain = { ...json, images: undefined, textures: undefined, extensionsUsed: undefined, extensionsRequired: undefined, buffers: buffers.map((b, i) => ({ ...json.buffers[i], uri: `data:application/octet-stream;base64,${b.toString('base64')}` })) };
  const { scene, animations } = await new GLTFLoader().parseAsync(JSON.stringify(plain), '');
  return { scene, clips: animations, skins };
}

/** three.js takes dots and other signs out of names. */
export const named = (name: string) => THREE.PropertyBinding.sanitizeNodeName(name);
