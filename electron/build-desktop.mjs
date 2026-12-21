import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// Keep build caches & temp files inside dist-electron/.cache on the project drive
// so packaging succeeds even if the Windows C: drive is low on free space.
const localCache = path.join(ROOT, 'dist-electron', '.cache');
const localTmp = path.join(localCache, 'tmp');
fs.mkdirSync(localTmp, { recursive: true });

const buildEnv = {
  ...process.env,
  ELECTRON: '1',
  ELECTRON_CACHE: path.join(localCache, 'electron'),
  ELECTRON_BUILDER_CACHE: path.join(localCache, 'electron-builder'),
  APPDATA: path.join(localCache, 'appdata'),
  LOCALAPPDATA: path.join(localCache, 'localappdata'),
  TEMP: localTmp,
  TMP: localTmp,
};
delete buildEnv.ELECTRON_RUN_AS_NODE;

console.log('[desktop:build] 1/3 Compiling Electron main & preload...');
execFileSync(process.execPath, [path.join(__dirname, 'build-electron.mjs')], {
  cwd: ROOT,
  stdio: 'inherit',
  env: buildEnv,
});

console.log('[desktop:build] 2/3 Building offline Vite renderer (base="./")...');
const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
execFileSync(process.execPath, [viteBin, 'build'], {
  cwd: ROOT,
  stdio: 'inherit',
  env: buildEnv,
});

console.log('[desktop:build] 3/3 Packaging Windows portable & installer .exe via electron-builder...');
const builderCli = path.join(ROOT, 'node_modules', 'electron-builder', 'cli.js');
execFileSync(process.execPath, [builderCli, '--win', '--config', 'electron-builder.yml'], {
  cwd: ROOT,
  stdio: 'inherit',
  env: buildEnv,
});

console.log('[desktop:build] Done! Check release/ folder.');
