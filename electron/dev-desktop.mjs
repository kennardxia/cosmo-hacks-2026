import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// 1. Compile main + preload
execFileSync(process.execPath, [path.join(__dirname, 'build-electron.mjs')], {
  cwd: ROOT,
  stdio: 'inherit',
});

// 2. Start Vite dev server
const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
const vite = spawn(process.execPath, [viteBin, '--port', '5173', '--strictPort'], {
  cwd: ROOT,
  stdio: 'inherit',
});

// 3. Wait for http://localhost:5173 then launch Electron
async function waitReady(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

await waitReady('http://localhost:5173');

const electronPkg = await import('electron');
const electronPath = String(electronPkg.default);
const childEnv = { ...process.env, VITE_DEV_SERVER_URL: 'http://localhost:5173' };
delete childEnv.ELECTRON_RUN_AS_NODE;
const appProc = spawn(electronPath, ['.'], {
  cwd: ROOT,
  stdio: 'inherit',
  env: childEnv,
});

appProc.on('exit', (code) => {
  vite.kill();
  process.exit(code ?? 0);
});

process.on('SIGINT', () => {
  appProc.kill();
  vite.kill();
  process.exit(0);
});
