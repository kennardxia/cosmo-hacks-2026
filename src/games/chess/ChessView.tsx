import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Chessboard, type Arrow } from 'react-chessboard';
import {
  ArrowLeft,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Flag,
  RotateCcw,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import type {
  ChessMoveClass,
  ChessMoveReview,
  ChessSavedGame,
  GameSessionResult,
  PlayerProgress,
} from '../../types';
import { sfx } from '../../utils/audio';
import {
  StockfishClient,
  classifyWinChanceDrop,
  cpToWinChance,
  dropToAccuracy,
  formatEvalLabel,
} from './stockfishClient';

interface ChessViewProps {
  progress: PlayerProgress;
  initialReview?: ChessSavedGame | null;
  onSaveReview: (review: ChessSavedGame) => void;
  onLogSession: (session: GameSessionResult) => void;
  onExit: () => void;
}

type DiffPreset = { id: 'easy' | 'medium' | 'hard'; label: string; skill: number; movetime: number };

const DIFF_PRESETS: DiffPreset[] = [
  { id: 'easy', label: 'Easy', skill: 2, movetime: 320 },
  { id: 'medium', label: 'Medium', skill: 8, movetime: 520 },
  { id: 'hard', label: 'Hard', skill: 15, movetime: 780 },
];

const CLASS_META: Record<ChessMoveClass, { label: string; symbol: string; pill: string }> = {
  best: {
    label: 'Best',
    symbol: '!',
    pill: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
  },
  good: {
    label: 'Good',
    symbol: '✓',
    pill: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
  },
  inaccuracy: {
    label: 'Inaccuracy',
    symbol: '?!',
    pill: 'bg-amber-500/18 text-amber-800 dark:text-amber-300 border-amber-500/35',
  },
  mistake: {
    label: 'Mistake',
    symbol: '?',
    pill: 'bg-orange-500/18 text-orange-800 dark:text-orange-300 border-orange-500/35',
  },
  blunder: {
    label: 'Blunder',
    symbol: '??',
    pill: 'bg-rose-500/18 text-rose-700 dark:text-rose-300 border-rose-500/35',
  },
};

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function ChessView({
  initialReview = null,
  onSaveReview,
  onLogSession,
  onExit,
}: ChessViewProps) {
  const [preset, setPreset] = useState<DiffPreset>(DIFF_PRESETS[1]);
  const [customSkill, setCustomSkill] = useState<number>(8);
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>(initialReview?.playerColor ?? 'w');

  // Game history arrays: fens[0] = START_FEN, fens[k] = after ply k (1-based)
  const [fens, setFens] = useState<string[]>(() => {
    if (initialReview && initialReview.moves.length > 0) {
      return [START_FEN, ...initialReview.moves.map((m) => m.fenAfter)];
    }
    return [START_FEN];
  });
  const [sans, setSans] = useState<string[]>(() =>
    initialReview ? initialReview.moves.map((m) => m.san) : []
  );
  const [ucis, setUcis] = useState<string[]>(() =>
    initialReview ? initialReview.moves.map((m) => m.uci) : []
  );
  const [stepIdx, setStepIdx] = useState<number>(() =>
    initialReview ? initialReview.moves.length : 0
  );

  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [engineReady, setEngineReady] = useState(false);
  const [engineStatus, setEngineStatus] = useState<'loading' | 'ready' | 'thinking' | 'error'>(
    'loading'
  );
  const [engineMsg, setEngineMsg] = useState('Loading offline Stockfish 19…');
  const [gameResult, setGameResult] = useState<string | null>(initialReview?.result ?? null);
  const [retryMode, setRetryMode] = useState<{
    targetFen: string;
    mistakeMoveSan: string;
    bestUci: string;
    feedback: string | null;
  } | null>(null);

  // Fast Game Review State
  const [review, setReview] = useState<ChessSavedGame | null>(initialReview);
  const [reviewing, setReviewing] = useState(false);
  const [reviewProgress, setReviewProgress] = useState(0);
  const reviewAbortRef = useRef(false);

  const sfRef = useRef<StockfishClient | null>(null);
  const loggedMatchRef = useRef(false);

  const currentFen = retryMode
    ? retryMode.targetFen
    : fens[Math.min(stepIdx, fens.length - 1)] ?? START_FEN;
  const chessView = useMemo(() => new Chess(currentFen), [currentFen]);
  const liveFen = fens[fens.length - 1];
  const isAtLive = !retryMode && stepIdx === fens.length - 1;

  // Boot Stockfish 19 Lite Single Web Worker once
  useEffect(() => {
    const client = new StockfishClient();
    sfRef.current = client;
    let active = true;
    client
      .init()
      .then(() => {
        if (!active) return;
        setEngineReady(true);
        setEngineStatus('ready');
        setEngineMsg('Ready · Stockfish 19 Offline');
      })
      .catch((err) => {
        if (!active) return;
        setEngineStatus('error');
        setEngineMsg(`Engine error: ${err instanceof Error ? err.message : String(err)}`);
      });
    return () => {
      active = false;
      reviewAbortRef.current = true;
      client.terminate();
      sfRef.current = null;
    };
  }, []);

  const detectOutcome = useCallback((fen: string): string | null => {
    const c = new Chess(fen);
    if (c.isCheckmate()) {
      return c.turn() === 'w' ? 'Black won by checkmate' : 'White won by checkmate';
    }
    if (c.isStalemate()) return 'Draw by stalemate';
    if (c.isInsufficientMaterial()) return 'Draw by insufficient material';
    if (c.isThreefoldRepetition()) return 'Draw by repetition';
    if (c.isDraw()) return 'Draw';
    return null;
  }, []);

  const appendMoveFromFen = useCallback(
    (fromSq: string, toSq: string, promotion = 'q'): string | null => {
      const c = new Chess(liveFen);
      try {
        const mv = c.move({ from: fromSq, to: toSq, promotion });
        if (!mv) return null;
        if (mv.captured) sfx.chessCapture();
        else sfx.chessMove();

        const nextFen = c.fen();
        const uci = `${mv.from}${mv.to}${mv.promotion ?? ''}`;
        setFens((prev) => [...prev, nextFen]);
        setSans((prev) => [...prev, mv.san]);
        setUcis((prev) => [...prev, uci]);
        setStepIdx((prev) => prev + 1);
        setSelectedSquare(null);
        setReview(null);

        const out = detectOutcome(nextFen);
        if (out) {
          setGameResult(out);
          if (!loggedMatchRef.current) {
            loggedMatchRef.current = true;
            const userWon =
              (playerColor === 'w' && out.startsWith('White won')) ||
              (playerColor === 'b' && out.startsWith('Black won'));
            if (userWon) sfx.victory();
            onLogSession({
              id: `chess_${Date.now().toString(36)}`,
              game: 'chess',
              subject: 'cs',
              yearTier: 'y10-11',
              grade: 10,
              deckTitle: `Chess · ${preset.label} (Skill ${customSkill})`,
              weakSpotOnly: false,
              victory: userWon,
              score: userWon ? 250 + customSkill * 15 : 80,
              xpEarned: userWon ? 90 + customSkill * 4 : 35,
              coinsEarned: userWon ? 50 + customSkill * 2 : 18,
              metaNote: out,
              answered: 0,
              correct: 0,
              maxStreak: 0,
              newlyMasteredIds: [],
              missed: [],
              timestamp: Date.now(),
            });
          }
        }
        return nextFen;
      } catch {
        return null;
      }
    },
    [customSkill, detectOutcome, liveFen, onLogSession, playerColor, preset.label]
  );

  // Trigger Stockfish reply whenever it's the AI's turn at the live position
  useEffect(() => {
    if (!engineReady || reviewing || retryMode || gameResult || !isAtLive) return;
    const c = new Chess(liveFen);
    if (c.turn() === playerColor || c.isGameOver()) return;

    let cancelled = false;
    setEngineStatus('thinking');
    setEngineMsg(`Stockfish thinking (Skill ${customSkill})…`);
    const aiDepthCap =
      customSkill <= 2 ? 3 : customSkill <= 6 ? 6 : customSkill <= 12 ? 9 : customSkill <= 16 ? 12 : 16;
    const timer = window.setTimeout(() => {
      sfRef.current
        ?.evaluateFen(liveFen, {
          movetimeMs: preset.movetime,
          skillLevel: customSkill,
          maxDepth: aiDepthCap,
        })
        .then((res) => {
          if (cancelled || !res.bestMoveUci) {
            if (!cancelled) setEngineStatus('ready');
            return;
          }
          const from = res.bestMoveUci.slice(0, 2);
          const to = res.bestMoveUci.slice(2, 4);
          const promo = res.bestMoveUci.slice(4, 5) || 'q';
          appendMoveFromFen(from, to, promo);
          setEngineStatus('ready');
          setEngineMsg('Your turn — drag or click a piece');
        })
        .catch(() => {
          if (!cancelled) {
            setEngineStatus('ready');
            setEngineMsg('Your turn');
          }
        });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    appendMoveFromFen,
    customSkill,
    engineReady,
    gameResult,
    isAtLive,
    liveFen,
    playerColor,
    preset.movetime,
    retryMode,
    reviewing,
  ]);

  const handlePlayerMove = (sourceSquare: string, targetSquare: string): boolean => {
    if (reviewing) return false;

    // Retry Mistake sandbox mode
    if (retryMode) {
      const c = new Chess(retryMode.targetFen);
      try {
        const mv = c.move({ from: sourceSquare, to: targetSquare, promotion: 'q' });
        if (!mv) return false;
        const playedUci = `${mv.from}${mv.to}${mv.promotion ?? ''}`;
        if (playedUci === retryMode.bestUci) {
          sfx.correct(2);
          setRetryMode({
            ...retryMode,
            feedback: `Spot on! ${mv.san} matches Stockfish's best move!`,
          });
        } else {
          sfx.wrong();
          setRetryMode({
            ...retryMode,
            feedback: `${mv.san} is legal, but Stockfish prefers ${retryMode.bestUci.slice(0, 2)}→${retryMode.bestUci.slice(2, 4)}. Try again!`,
          });
        }
        return true;
      } catch {
        return false;
      }
    }

    if (gameResult || !isAtLive || engineStatus === 'thinking') return false;
    const c = new Chess(liveFen);
    if (c.turn() !== playerColor) return false;
    return Boolean(appendMoveFromFen(sourceSquare, targetSquare, 'q'));
  };

  const handleSquareClick = ({ square }: { piece: unknown; square: string }) => {
    if (reviewing) return;
    if (!selectedSquare) {
      const piece = chessView.get(square as Square);
      if (piece && piece.color === chessView.turn()) {
        setSelectedSquare(square);
      }
      return;
    }
    if (selectedSquare === square) {
      setSelectedSquare(null);
      return;
    }
    const moved = handlePlayerMove(selectedSquare, square);
    if (!moved) {
      const piece = chessView.get(square as Square);
      setSelectedSquare(piece && piece.color === chessView.turn() ? square : null);
    } else {
      setSelectedSquare(null);
    }
  };

  const startNewGame = (
    nextColor: 'w' | 'b' = playerColor,
    nextPreset: DiffPreset = preset,
    overrideSkill?: number
  ) => {
    reviewAbortRef.current = true;
    sfRef.current?.stop();
    setReviewing(false);
    setReviewProgress(0);
    setReview(null);
    setRetryMode(null);
    setPlayerColor(nextColor);
    setPreset(nextPreset);
    if (overrideSkill !== undefined) setCustomSkill(overrideSkill);
    setFens([START_FEN]);
    setSans([]);
    setUcis([]);
    setStepIdx(0);
    setSelectedSquare(null);
    setGameResult(null);
    loggedMatchRef.current = false;
    setEngineStatus('ready');
    setEngineMsg(nextColor === 'w' ? 'Your turn (White)' : 'Stockfish opening move…');
    sfx.click();
  };

  const handleResign = () => {
    if (gameResult || sans.length === 0) return;
    const out = playerColor === 'w' ? 'Black won (White resigned)' : 'White won (Black resigned)';
    setGameResult(out);
    sfRef.current?.stop();
    setEngineStatus('ready');
    sfx.defeat();
    if (!loggedMatchRef.current) {
      loggedMatchRef.current = true;
      onLogSession({
        id: `chess_${Date.now().toString(36)}`,
        game: 'chess',
        subject: 'cs',
        yearTier: 'y10-11',
        grade: 10,
        deckTitle: `Chess · ${preset.label} (Skill ${customSkill})`,
        weakSpotOnly: false,
        victory: false,
        score: sans.length * 4,
        xpEarned: 25,
        coinsEarned: 12,
        metaNote: out,
        answered: 0,
        correct: 0,
        maxStreak: 0,
        newlyMasteredIds: [],
        missed: [],
        timestamp: Date.now(),
      });
    }
  };

  // Fast lightweight Stockfish 19 Game Review (Depth 10, sequential & cancellable!)
  const runGameReview = async () => {
    if (reviewing || sans.length === 0 || !sfRef.current) return;
    reviewAbortRef.current = false;
    setReviewing(true);
    setRetryMode(null);
    setReviewProgress(0);
    sfx.click();

    const sf = sfRef.current;
    await sf.setSkillLevel(20);
    const totalPositions = fens.length;
    const evals: { whiteCp: number; bestMoveUci: string }[] = [];

    for (let i = 0; i < totalPositions; i++) {
      if (reviewAbortRef.current) {
        setReviewing(false);
        return;
      }
      const c = new Chess(fens[i]);
      if (c.isGameOver()) {
        const mateCp = c.isCheckmate() ? (c.turn() === 'w' ? -10000 : 10000) : 0;
        evals.push({ whiteCp: mateCp, bestMoveUci: '' });
      } else {
        const res = await sf.evaluateFen(fens[i], { depth: 10, skillLevel: 20 });
        const whiteCp = c.turn() === 'w' ? res.cp : -res.cp;
        evals.push({ whiteCp, bestMoveUci: res.bestMoveUci });
      }
      setReviewProgress(Math.round(((i + 1) / totalPositions) * 100));
    }

    const counts: Record<ChessMoveClass, number> = {
      best: 0,
      good: 0,
      inaccuracy: 0,
      mistake: 0,
      blunder: 0,
    };
    const moves: ChessMoveReview[] = [];
    let wAccSum = 0;
    let wAccN = 0;
    let bAccSum = 0;
    let bAccN = 0;

    for (let ply = 0; ply < sans.length; ply++) {
      const color: 'w' | 'b' = ply % 2 === 0 ? 'w' : 'b';
      const before = evals[ply];
      const after = evals[ply + 1];

      const moverBeforeCp = color === 'w' ? before.whiteCp : -before.whiteCp;
      const moverAfterCp = color === 'w' ? after.whiteCp : -after.whiteCp;
      const winBefore = cpToWinChance(moverBeforeCp);
      const winAfter = cpToWinChance(moverAfterCp);
      const drop = Math.max(0, winBefore - winAfter);
      const isBestExact = before.bestMoveUci === ucis[ply];
      const classification = classifyWinChanceDrop(drop, isBestExact);
      const accuracy = isBestExact ? 100 : dropToAccuracy(drop);

      counts[classification] += 1;
      if (color === 'w') {
        wAccSum += accuracy;
        wAccN += 1;
      } else {
        bAccSum += accuracy;
        bAccN += 1;
      }

      moves.push({
        ply: ply + 1,
        san: sans[ply],
        uci: ucis[ply],
        color,
        fenBefore: fens[ply],
        fenAfter: fens[ply + 1],
        evalBeforeCp: before.whiteCp,
        evalAfterCp: after.whiteCp,
        bestMoveUci: before.bestMoveUci,
        winChanceDrop: Number(drop.toFixed(1)),
        accuracy,
        classification,
      });
    }

    const pgnBuilder = new Chess();
    sans.forEach((s) => pgnBuilder.move(s));

    const saved: ChessSavedGame = {
      id: `cr_${Date.now().toString(36)}`,
      timestamp: Date.now(),
      playerColor,
      difficultyLabel: preset.label,
      skillLevel: customSkill,
      result: gameResult ?? 'Ongoing analysis',
      pgn: pgnBuilder.pgn(),
      whiteAccuracy: wAccN > 0 ? Math.round(wAccSum / wAccN) : 100,
      blackAccuracy: bAccN > 0 ? Math.round(bAccSum / bAccN) : 100,
      counts,
      moves,
    };

    setReview(saved);
    setReviewing(false);
    setEngineMsg('Game Review complete — step through any move!');
    onSaveReview(saved);
    sfx.levelUp();
  };

  // Current displayed move review entry (for Eval bar + Best Move arrow)
  const activeReviewMove = review && stepIdx > 0 ? review.moves[stepIdx - 1] : null;
  const activeWhiteCp = activeReviewMove ? activeReviewMove.evalAfterCp : 0;
  const whiteBarPct = Math.max(4, Math.min(96, cpToWinChance(activeWhiteCp)));

  const arrows = useMemo<Arrow[]>(() => {
    if (retryMode) return [];
    if (activeReviewMove && activeReviewMove.bestMoveUci.length >= 4 && activeReviewMove.classification !== 'best') {
      return [
        {
          startSquare: activeReviewMove.bestMoveUci.slice(0, 2),
          endSquare: activeReviewMove.bestMoveUci.slice(2, 4),
          color: '#10b981',
        },
      ];
    }
    return [];
  }, [activeReviewMove, retryMode]);

  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};
    if (selectedSquare) {
      styles[selectedSquare] = { backgroundColor: 'rgba(59, 130, 246, 0.35)' };
      const legal = chessView.moves({ square: selectedSquare as Square, verbose: true });
      legal.forEach((m) => {
        styles[m.to] = {
          background:
            'radial-gradient(circle, rgba(37,99,235,0.45) 24%, transparent 25%)',
        };
      });
    }
    if (activeReviewMove && activeReviewMove.uci.length >= 4 && !retryMode) {
      const tint =
        activeReviewMove.classification === 'blunder'
          ? 'rgba(239,68,68,0.34)'
          : activeReviewMove.classification === 'mistake'
            ? 'rgba(249,115,22,0.34)'
            : activeReviewMove.classification === 'inaccuracy'
              ? 'rgba(245,158,11,0.32)'
              : 'rgba(16,185,129,0.28)';
      styles[activeReviewMove.uci.slice(2, 4)] = { backgroundColor: tint };
    }
    return styles;
  }, [activeReviewMove, chessView, retryMode, selectedSquare]);

  // Keyboard navigation for Rewind (<) & Forward (>)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && stepIdx > 0) {
        setRetryMode(null);
        setStepIdx((s) => Math.max(0, s - 1));
      } else if (e.key === 'ArrowRight' && stepIdx < fens.length - 1) {
        setRetryMode(null);
        setStepIdx((s) => Math.min(fens.length - 1, s + 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fens.length, stepIdx]);

  const jumpToRetryMistake = () => {
    if (!review) return;
    const mistake =
      (activeReviewMove &&
      ['inaccuracy', 'mistake', 'blunder'].includes(activeReviewMove.classification)
        ? activeReviewMove
        : review.moves.find((m) => ['blunder', 'mistake', 'inaccuracy'].includes(m.classification)));
    if (!mistake) return;
    setStepIdx(mistake.ply - 1);
    setRetryMode({
      targetFen: mistake.fenBefore,
      mistakeMoveSan: mistake.san,
      bestUci: mistake.bestMoveUci,
      feedback: null,
    });
    sfx.click();
  };

  return (
    <div className="flex h-[calc(100vh-54px)] flex-col overflow-hidden bg-[var(--sf-bg)]">
      {/* Compact Top Sub-Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[var(--sf-border)] bg-[var(--sf-surface)] px-5 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              reviewAbortRef.current = true;
              sfRef.current?.stop();
              onExit();
            }}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3 py-1.5 text-xs font-bold text-[var(--sf-text)] hover:opacity-90 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Games
          </button>

          <h1 className="font-display text-base font-bold text-[var(--sf-text)]">
            Stockfish Offline · {review ? 'Game Review' : 'Match'}
          </h1>

          <span className="rounded-full border border-amber-400/40 bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
            {preset.label} (Skill {customSkill})
          </span>

          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sf-muted)]">
            <Cpu className="h-3.5 w-3.5 text-emerald-500" />
            {engineMsg}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!gameResult && sans.length > 0 && (
            <button
              type="button"
              onClick={handleResign}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5" />
              Resign
            </button>
          )}
          <button
            type="button"
            onClick={() => startNewGame(playerColor, preset)}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-[var(--sf-surface-2)] px-3.5 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Cancel / New Game
          </button>
        </div>
      </div>

      {/* Main Two-Column Arena (Matches Reference Image 1!) */}
      <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12">
        {/* LEFT: Eval Bar + Wooden Chessboard + Step Controls */}
        <div className="studio-card flex flex-col items-center justify-between gap-3 rounded-3xl border border-[var(--sf-border)] p-4 lg:col-span-7">
          <div className="flex w-full max-w-[540px] items-stretch justify-center gap-3">
            {/* Vertical Eval Bar */}
            <div className="relative flex w-7 shrink-0 flex-col overflow-hidden rounded-lg border border-slate-400/50 bg-slate-900">
              <div
                className="w-full bg-white transition-all duration-300"
                style={{
                  height: `${playerColor === 'w' ? 100 - whiteBarPct : whiteBarPct}%`,
                  backgroundColor: playerColor === 'w' ? '#1e293b' : '#f8fafc',
                }}
              />
              <div
                className="w-full transition-all duration-300"
                style={{
                  flex: 1,
                  backgroundColor: playerColor === 'w' ? '#f8fafc' : '#1e293b',
                }}
              />
              <span className="absolute inset-x-0 top-1.5 text-center text-[9.5px] font-extrabold text-amber-500 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
                {review ? formatEvalLabel(activeWhiteCp) : '0.0'}
              </span>
            </div>

            {/* Chessboard (react-chessboard v5 options API) */}
            <div className="w-full max-w-[490px] overflow-hidden rounded-xl border-4 border-[#8B5A2B]/80 shadow-xl">
              <Chessboard
                options={{
                  id: 'studyfort-chess-board',
                  position: currentFen,
                  boardOrientation: playerColor === 'w' ? 'white' : 'black',
                  arrows,
                  squareStyles,
                  darkSquareStyle: { backgroundColor: '#B58863' },
                  lightSquareStyle: { backgroundColor: '#F0D9B5' },
                  allowDragging: !reviewing && (Boolean(retryMode) || (isAtLive && !gameResult)),
                  onPieceDrop: ({ sourceSquare, targetSquare }) => {
                    if (!targetSquare) return false;
                    return handlePlayerMove(sourceSquare, targetSquare);
                  },
                  onSquareClick: handleSquareClick,
                }}
              />
            </div>
          </div>

          {/* Retry Mistake Banner */}
          {retryMode && (
            <div className="flex w-full max-w-[540px] flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-[var(--sf-text)]">
              <span>
                {retryMode.feedback ??
                  `Retry Mistake: Instead of ${retryMode.mistakeMoveSan}, find the best move!`}
              </span>
              <button
                type="button"
                onClick={() => setRetryMode(null)}
                className="rounded-lg bg-[var(--sf-surface)] px-2.5 py-1 text-[11px] font-bold hover:opacity-90 cursor-pointer"
              >
                Exit Retry
              </button>
            </div>
          )}

          {/* Start / Rewind / Forward / End Navigation */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={stepIdx <= 0}
              onClick={() => {
                setRetryMode(null);
                setStepIdx(0);
              }}
              className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3 py-2 text-xs font-bold text-[var(--sf-text)] disabled:opacity-40 cursor-pointer"
            >
              <ChevronFirst className="h-4 w-4" />
              Start
            </button>
            <button
              type="button"
              disabled={stepIdx <= 0}
              onClick={() => {
                setRetryMode(null);
                setStepIdx((s) => Math.max(0, s - 1));
              }}
              className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3.5 py-2 text-xs font-bold text-[var(--sf-text)] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Rewind
            </button>
            <button
              type="button"
              disabled={stepIdx >= fens.length - 1}
              onClick={() => {
                setRetryMode(null);
                setStepIdx((s) => Math.min(fens.length - 1, s + 1));
              }}
              className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3.5 py-2 text-xs font-bold text-[var(--sf-text)] disabled:opacity-40 cursor-pointer"
            >
              Forward
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={stepIdx >= fens.length - 1}
              onClick={() => {
                setRetryMode(null);
                setStepIdx(fens.length - 1);
              }}
              className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3 py-2 text-xs font-bold text-[var(--sf-text)] disabled:opacity-40 cursor-pointer"
            >
              End
              <ChevronLast className="h-4 w-4" />
            </button>
          </div>

          <div className="text-center text-xs font-semibold text-[var(--sf-muted)]">
            {activeReviewMove ? (
              <span>
                Move {Math.ceil(activeReviewMove.ply / 2)} ·{' '}
                {activeReviewMove.color === 'w' ? 'White' : 'Black'} played{' '}
                <strong className="text-[var(--sf-text)]">{activeReviewMove.san}</strong> (
                {CLASS_META[activeReviewMove.classification].label}) · Eval:{' '}
                <strong className="text-[var(--sf-text)]">
                  {formatEvalLabel(activeReviewMove.evalAfterCp)}
                </strong>
                {activeReviewMove.classification !== 'best' &&
                  activeReviewMove.bestMoveUci.length >= 4 && (
                    <span className="ml-1.5 font-bold text-emerald-600 dark:text-emerald-400">
                      · Best: {activeReviewMove.bestMoveUci.slice(0, 2)}→
                      {activeReviewMove.bestMoveUci.slice(2, 4)}
                    </span>
                  )}
              </span>
            ) : gameResult ? (
              <strong className="text-emerald-600 dark:text-emerald-400">{gameResult}</strong>
            ) : (
              <span>
                Ply {stepIdx}/{sans.length} · Side to move:{' '}
                {chessView.turn() === 'w' ? 'White' : 'Black'}
              </span>
            )}
          </div>
        </div>

        {/* RIGHT: Match Controls + Stockfish Game Review Panel */}
        <div className="studio-card flex flex-col justify-between gap-4 rounded-3xl border border-[var(--sf-border)] p-5 lg:col-span-5">
          <div className="space-y-4">
            {/* AI Settings Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sf-border)] pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--sf-text)]">
                  Game Review
                </h2>
                <p className="text-[11px] font-medium text-[var(--sf-muted)]">
                  Stockfish 19 Offline Analysis · Depth 10
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-1 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => startNewGame('w', preset)}
                  className={`rounded-lg px-2.5 py-1 cursor-pointer ${
                    playerColor === 'w'
                      ? 'bg-[var(--sf-surface)] text-[var(--sf-text)] shadow-sm'
                      : 'text-[var(--sf-muted)]'
                  }`}
                >
                  White
                </button>
                <button
                  type="button"
                  onClick={() => startNewGame('b', preset)}
                  className={`rounded-lg px-2.5 py-1 cursor-pointer ${
                    playerColor === 'b'
                      ? 'bg-[var(--sf-surface)] text-[var(--sf-text)] shadow-sm'
                      : 'text-[var(--sf-muted)]'
                  }`}
                >
                  Black
                </button>
              </div>
            </div>

            {/* Difficulty Preset Pills + Skill Slider */}
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">
                {DIFF_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPreset(p);
                      setCustomSkill(p.skill);
                    }}
                    className={`btn-tactile rounded-xl border-2 py-1.5 text-xs font-bold transition cursor-pointer ${
                      preset.id === p.id
                        ? 'btn-primary-blue'
                        : 'border-[var(--sf-border)] bg-[var(--sf-surface-2)] text-[var(--sf-text)]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 text-[11px] font-bold text-[var(--sf-muted)]">
                <span>AI Skill</span>
                <input
                  type="range"
                  min={0}
                  max={20}
                  value={customSkill}
                  onChange={(e) => setCustomSkill(Number(e.target.value))}
                  aria-label="Stockfish AI Skill Level"
                  className="h-1.5 flex-1 accent-blue-600 cursor-pointer"
                />
                <span className="tabular-nums text-[var(--sf-text)]">
                  Lv.{customSkill} (~{StockfishClient.estimateElo(customSkill)} ELO)
                </span>
              </div>
            </div>

            {/* Accuracy Bars (shown when reviewed!) */}
            {review ? (
              <div className="space-y-3 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-3.5">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[var(--sf-text)]">White Accuracy</span>
                    <span className="rounded-full bg-emerald-500 px-2 py-0.5 tabular-nums text-[11px] font-extrabold text-white">
                      {review.whiteAccuracy}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--sf-surface)]">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${review.whiteAccuracy}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[var(--sf-text)]">Black Accuracy</span>
                    <span className="rounded-full bg-slate-600 px-2 py-0.5 tabular-nums text-[11px] font-extrabold text-white">
                      {review.blackAccuracy}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--sf-surface)]">
                    <div
                      className="h-full rounded-full bg-slate-500"
                      style={{ width: `${review.blackAccuracy}%` }}
                    />
                  </div>
                </div>

                {/* Classification Counters */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(['best', 'good', 'inaccuracy', 'mistake', 'blunder'] as ChessMoveClass[]).map(
                    (cls) => (
                      <span
                        key={cls}
                        className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${CLASS_META[cls].pill}`}
                      >
                        {CLASS_META[cls].label}: {review.counts[cls]}
                      </span>
                    )
                  )}
                </div>
              </div>
            ) : reviewing ? (
              <div className="rounded-2xl border border-blue-500/35 bg-blue-500/10 p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[var(--sf-text)]">
                  <span>Analyzing moves at Depth 10…</span>
                  <span className="tabular-nums">{reviewProgress}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--sf-surface)]">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${reviewProgress}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    reviewAbortRef.current = true;
                    sfRef.current?.stop();
                    setReviewing(false);
                  }}
                  className="mt-2.5 text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                >
                  Cancel Analysis
                </button>
              </div>
            ) : null}

            {/* Scrollable Move List */}
            <div className="max-h-[210px] overflow-y-auto rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-2.5">
              {sans.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--sf-muted)]">
                  Make your first move on the board to begin playing Stockfish 19!
                </div>
              ) : (
                <div className="space-y-1">
                  {sans.map((san, idx) => {
                    const ply = idx + 1;
                    const mvReview = review?.moves[idx];
                    const active = stepIdx === ply;
                    return (
                      <button
                        key={ply}
                        type="button"
                        onClick={() => {
                          setRetryMode(null);
                          setStepIdx(ply);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs transition cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white font-bold'
                            : 'hover:bg-[var(--sf-surface)] text-[var(--sf-text)]'
                        }`}
                      >
                        <span className="tabular-nums font-semibold">
                          {Math.ceil(ply / 2)}.{idx % 2 === 1 ? '..' : ''} {san}
                        </span>
                        <span className="flex items-center gap-1.5">
                          {mvReview && (
                            <>
                              <span
                                className={`rounded-full border px-1.5 py-0.2 text-[10px] font-extrabold ${
                                  active
                                    ? 'border-white/30 bg-white/20 text-white'
                                    : CLASS_META[mvReview.classification].pill
                                }`}
                              >
                                {CLASS_META[mvReview.classification].label}{' '}
                                {CLASS_META[mvReview.classification].symbol}
                              </span>
                              <span
                                className={`w-10 text-right tabular-nums text-[10.5px] font-bold ${
                                  active ? 'text-white/90' : 'text-[var(--sf-muted)]'
                                }`}
                              >
                                {formatEvalLabel(mvReview.evalAfterCp)}
                              </span>
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="space-y-2">
            {review ? (
              <button
                type="button"
                onClick={jumpToRetryMistake}
                disabled={
                  review.counts.inaccuracy + review.counts.mistake + review.counts.blunder === 0
                }
                className="btn-tactile btn-primary-emerald flex w-full items-center justify-center gap-2 rounded-2xl py-3 font-display text-sm font-bold disabled:opacity-50 cursor-pointer"
              >
                <Target className="h-4 w-4" />
                Retry Mistake
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void runGameReview()}
                disabled={sans.length === 0 || reviewing}
                className="btn-tactile btn-primary-blue flex w-full items-center justify-center gap-2 rounded-2xl py-3 font-display text-sm font-bold disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                {reviewing ? `Analyzing (${reviewProgress}%)…` : 'Run Fast Game Review'}
              </button>
            )}

            <button
              type="button"
              onClick={() => startNewGame(playerColor === 'w' ? 'b' : 'w', preset)}
              className="btn-tactile flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] py-2 text-xs font-bold text-[var(--sf-text)] hover:opacity-90 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Switch Sides &amp; Rematch
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
