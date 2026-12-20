import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'dist-electron');

fs.mkdirSync(OUT_DIR, { recursive: true });

await Promise.all([
  esbuild.build({
    entryPoints: [path.join(__dirname, 'main.ts')],
    outfile: path.join(OUT_DIR, 'main.cjs'),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    external: ['electron'],
    sourcemap: false,
  }),
  esbuild.build({
    entryPoints: [path.join(__dirname, 'preload.ts')],
    outfile: path.join(OUT_DIR, 'preload.cjs'),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    external: ['electron'],
    sourcemap: false,
  }),
]);

console.log('[electron] Compiled dist-electron/main.cjs and dist-electron/preload.cjs');
