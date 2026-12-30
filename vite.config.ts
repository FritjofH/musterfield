import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

/** A number that changes with every rule and every value of the game, so that only players with the same ones meet. */
function rulesOf(...folders: string[]): string {
  const hash = createHash('sha256'), files = folders.flatMap((f) => readdirSync(f, { recursive: true, encoding: 'utf8' }).map((name) => `${f}/${name}`.replaceAll('\\', '/')));
  for (const file of files.filter((f) => f.endsWith('.ts') && !f.endsWith('looks.ts')).sort()) hash.update(file).update(readFileSync(file));
  return hash.digest('hex').slice(0, 16);
}

/** What the published page may load and talk to. The models of trees and plants are unpacked by a small piece of WebAssembly. The interface sets styles from code, so those stay open. */
const relay = process.env.VITE_RELAY ?? '';
const POLICY = [
  "default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'", "font-src 'self' data:", "img-src 'self' data: blob:", "media-src 'self' blob:",
  `connect-src 'self' data: blob: ${relay} ${relay.replace(/^http/, 'ws')}`.trim(), "base-uri 'none'", "form-action 'none'",
].join('; ');

export default defineConfig({
  // Everything is loaded by relative address, so the page works in any folder.
  base: './',
  define: { __RULES__: JSON.stringify(rulesOf('src/sim', 'src/data', 'src/factions')) },
  test: { testTimeout: 60_000 },
  server: { port: 5230, strictPort: true },
  preview: { port: 5231, strictPort: true },
  plugins: [{
    name: 'policy', apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY }, injectTo: 'head-prepend' },
      { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' },
    ],
  }],
});
