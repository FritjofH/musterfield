import { defineConfig } from 'vitest/config';

/** What the published page may load and talk to. The models of trees and plants are unpacked by a small piece of WebAssembly. The interface sets styles from code, so those stay open. */
const POLICY = [
  "default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'", "font-src 'self' data:", "img-src 'self' data: blob:", "media-src 'self' blob:",
  "connect-src 'self' data: blob:", "base-uri 'none'", "form-action 'none'",
].join('; ');

export default defineConfig({
  // Everything is loaded by relative address, so the page works in any folder.
  base: './',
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
