import type { ChessMoveClass } from '../../types';

export interface EngineEvalResult {
  bestMoveUci: string;
  cp: number; // Always from perspective of side-to-move in the evaluated FEN
  mateIn: number | null;
  depth: number;
}

/**
 * Logistic win-chance conversion (calibrated to Lichess/Chess.com k ≈ 0.00368208).
 */
export function cpToWinChance(cp: number): number {
  const clamped = Math.max(-1200, Math.min(1200, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

export function dropToAccuracy(winChanceDrop: number): number {
  const d = Math.max(0, winChanceDrop);
  const acc = 103.1668 * Math.exp(-0.04354 * d) - 3.1669;
  return Math.max(0, Math.min(100, Math.round(acc)));
}

export function classifyWinChanceDrop(drop: number, isBestExact: boolean): ChessMoveClass {
  if (isBestExact || drop <= 2) return 'best';
  if (drop <= 5.5) return 'good';
  if (drop <= 11) return 'inaccuracy';
  if (drop <= 21) return 'mistake';
  return 'blunder';
}

export function formatEvalLabel(whiteCp: number): string {
  if (Math.abs(whiteCp) >= 9000) {
    const sign = whiteCp > 0 ? '+' : '-';
    const plies = Math.max(1, 10000 - Math.abs(whiteCp));
    return `${sign}M${plies}`;
  }
  const pawns = whiteCp / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

/**
 * Lightweight, 100% offline Stockfish 19 Lite Single-Threaded Web Worker client.
 * Loads unmodified `./stockfish/stockfish-19-lite-single.js` (+ `.wasm` sibling).
 * Zero SharedArrayBuffer or COOP/COEP headers required!
 */
export class StockfishClient {
  private worker: Worker | null = null;
  private readyPromise: Promise<void> | null = null;
  private currentSkill = -1;
  private activeListener: ((line: string) => void) | null = null;
  private terminated = false;

  private ensureWorker(): Promise<void> {
    if (this.terminated) return Promise.reject(new Error('Stockfish client terminated'));
    if (this.readyPromise) return this.readyPromise;

    this.readyPromise = new Promise<void>((resolve, reject) => {
      try {
        const w = new Worker('./stockfish/stockfish-19-lite-single.js');
        this.worker = w;

        const onError = (err: ErrorEvent) => {
          reject(new Error(err.message || 'Stockfish worker failed to load'));
        };
        w.addEventListener('error', onError, { once: true });

        w.onmessage = (ev: MessageEvent) => {
          const line = String(ev.data ?? '').trim();
          if (line === 'uciok') {
            w.postMessage('isready');
          } else if (line === 'readyok') {
            resolve();
          }
          if (this.activeListener) {
            this.activeListener(line);
          }
        };

        w.postMessage('uci');
      } catch (e) {
        reject(e instanceof Error ? e : new Error(String(e)));
      }
    });

    return this.readyPromise;
  }

  async init(): Promise<void> {
    await this.ensureWorker();
  }

  async setSkillLevel(skill: number): Promise<void> {
    const clamped = Math.max(0, Math.min(20, Math.round(skill)));
    await this.ensureWorker();
    if (!this.worker || this.currentSkill === clamped) return;
    const w = this.worker;
    this.currentSkill = clamped;
    await new Promise<void>((resolve) => {
      const prev = this.activeListener;
      const done = window.setTimeout(() => {
        if (this.activeListener === waitReady) this.activeListener = prev;
        resolve();
      }, 1500);
      const waitReady = (line: string) => {
        if (line === 'readyok') {
          window.clearTimeout(done);
          if (this.activeListener === waitReady) this.activeListener = prev;
          resolve();
        }
      };
      this.activeListener = waitReady;
      w.postMessage(`setoption name Skill Level value ${clamped}`);
      w.postMessage('isready');
    });
  }

  /**
   * Estimates approximate ELO playing strength for Stockfish 19 Skill Level 0..20.
   */
  static estimateElo(skill: number): number {
    const s = Math.max(0, Math.min(20, Math.round(skill)));
    return Math.round(1200 + s * 95);
  }

  stop(): void {
    try {
      this.worker?.postMessage('stop');
    } catch {
      // ignore if already terminated
    }
  }

  async evaluateFen(
    fen: string,
    opts: { depth?: number; movetimeMs?: number; skillLevel?: number; maxDepth?: number } = {}
  ): Promise<EngineEvalResult> {
    await this.ensureWorker();
    if (!this.worker || this.terminated) {
      throw new Error('Stockfish worker unavailable');
    }

    if (opts.skillLevel !== undefined) {
      await this.setSkillLevel(opts.skillLevel);
    }

    const w = this.worker;
    const depth = opts.depth ?? 10;

    return new Promise<EngineEvalResult>((resolve, reject) => {
      let lastCp = 0;
      let lastMate: number | null = null;
      let lastDepth = 0;
      let finished = false;

      const timer = window.setTimeout(() => {
        if (!finished) {
          finished = true;
          w.postMessage('stop');
          resolve({ bestMoveUci: '', cp: lastCp, mateIn: lastMate, depth: lastDepth });
        }
      }, Math.max(6000, (opts.movetimeMs ?? 1200) + 5000));

      const cleanup = () => {
        window.clearTimeout(timer);
        if (this.activeListener === listener) {
          this.activeListener = null;
        }
      };

      const listener = (line: string) => {
        if (this.terminated) {
          cleanup();
          reject(new Error('Engine terminated'));
          return;
        }
        if (line.startsWith('info ')) {
          const depthMatch = /\bdepth (\d+)/.exec(line);
          if (depthMatch) lastDepth = Math.max(lastDepth, Number(depthMatch[1]));

          const cpMatch = /\bscore cp (-?\d+)/.exec(line);
          const mateMatch = /\bscore mate (-?\d+)/.exec(line);
          if (mateMatch) {
            const m = Number(mateMatch[1]);
            lastMate = m;
            lastCp = m >= 0 ? 10000 - Math.min(99, Math.abs(m)) : -10000 + Math.min(99, Math.abs(m));
          } else if (cpMatch) {
            lastMate = null;
            lastCp = Number(cpMatch[1]);
          }
        } else if (line.startsWith('bestmove ')) {
          if (finished) return;
          finished = true;
          cleanup();
          const parts = line.split(/\s+/);
          const move = parts[1] && parts[1] !== '(none)' ? parts[1] : '';
          resolve({
            bestMoveUci: move,
            cp: lastCp,
            mateIn: lastMate,
            depth: lastDepth || depth,
          });
        }
      };

      this.activeListener = listener;
      w.postMessage('stop');
      w.postMessage(`position fen ${fen}`);
      if (opts.maxDepth) {
        w.postMessage(`go depth ${opts.maxDepth} movetime ${opts.movetimeMs ?? 600}`);
      } else if (opts.movetimeMs) {
        w.postMessage(`go movetime ${opts.movetimeMs}`);
      } else {
        w.postMessage(`go depth ${depth}`);
      }
    });
  }

  terminate(): void {
    this.terminated = true;
    this.activeListener = null;
    if (this.worker) {
      try {
        this.worker.postMessage('quit');
      } catch {
        // ignore
      }
      this.worker.terminate();
      this.worker = null;
    }
    this.readyPromise = null;
  }
}
