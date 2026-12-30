/** Runs one tool: `node tools/run.mjs tools/crowd.ts 400`. */
import { spawn } from 'node:child_process';
import { bundled } from './bundle.mjs';

process.exitCode = await bundled(process.argv[2], (file) => new Promise((done) => {
  spawn(process.execPath, [file, ...process.argv.slice(3)], { stdio: 'inherit' }).on('close', (code) => done(code ?? 1));
}));
