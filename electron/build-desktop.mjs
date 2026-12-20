import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

console.log('[desktop:build] 1/3 Compiling Electron main & preload...');
execFileSync(process.execPath, [path.join(__dirname, 'build-electron.mjs')], {
  cwd: ROOT,
  stdio: 'inherit',
});

console.log('[desktop:build] 2/3 Building offline Vite renderer (base="./")...');
const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
execFileSync(process.execPath, [viteBin, 'build'], {
  cwd: ROOT,
  stdio: 'inherit',
  env: { ...process.env, ELECTRON: '1' },
});

console.log('[desktop:build] 3/3 Packaging Windows portable & installer .exe via electron-builder...');
const builderCli = path.join(ROOT, 'node_modules', 'electron-builder', 'cli.js');
execFileSync(process.execPath, [builderCli, '--win', '--config', 'electron-builder.yml'], {
  cwd: ROOT,
  stdio: 'inherit',
});

console.log('[desktop:build] Done! Check release/ folder.');
