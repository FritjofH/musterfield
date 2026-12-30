import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { build } from 'vite';

/** Bundles a tool written in TypeScript, since bundled code runs several times as fast as vite-node does. Calls `use` with the file. */
export async function bundled(source, use) {
  const dir = join(tmpdir(), `musterfield-${basename(source, '.ts')}-${process.pid}`);
  await build({ configFile: false, publicDir: false, logLevel: 'error', build: { ssr: source, outDir: dir, rollupOptions: { output: { entryFileNames: 'tool.mjs' } } } });
  try { return await use(join(dir, 'tool.mjs')); } finally { rmSync(dir, { recursive: true }); }
}
