import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Coins,
  Flame,
  Heart,
  Pause,
  Play,
  Zap,
} from 'lucide-react';
import type { GameSessionResult, PlayerProgress, Question, SubjectId, YearTierId } from '../../types';
import { RandomQuestionDeck, type ShuffledQuestion } from '../../utils/quizPicker';
import {
  LANE_HEX,
  LANE_KEYS,
  MAX_HEARTS,
  Runner3DEngine,
  TOTAL_GATES,
  type RunnerHudSnap,
} from './Runner3DEngine';

interface Runner3DViewProps {
  subject: SubjectId;
  yearTier: YearTierId;
  deckTitle: string;
  weakSpotOnly: boolean;
  pool: Question[];
  progress: PlayerProgress;
  onAnswerRecorded: (
    questionId: string,
    isCorrect: boolean,
    sessionStreak: number,
    isProcedural?: boolean
  ) => { newlyMastered: boolean };
  onComplete: (result: GameSessionResult) => void;
  onExit: () => void;
}

export function Runner3DView({
  subject,
  yearTier,
  deckTitle,
  weakSpotOnly,
  pool,
  progress,
  onAnswerRecorded,
  onComplete,
  onExit,
}: Runner3DViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Runner3DEngine | null>(null);
  const deckRef = useRef(new RandomQuestionDeck(pool, subject, yearTier, weakSpotOnly));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [snap, setSnap] = useState<RunnerHudSnap | null>(null);

  const statsRef = useRef({
    answered: 0,
    correct: 0,
    maxStreak: 0,
    missed: [] as Question[],
    newlyMasteredIds: [] as string[],
  });

  const handleGateResolved = useCallback(
    (q: ShuffledQuestion, isCorrect: boolean, streak: number) => {
      const s = statsRef.current;
      s.answered += 1;
      if (isCorrect) {
        s.correct += 1;
        s.maxStreak = Math.max(s.maxStreak, streak);
        const { newlyMastered } = onAnswerRecorded(
          q.source.id,
          true,
          streak,
          q.source.isProcedural
        );
        if (newlyMastered) s.newlyMasteredIds.push(q.source.id);
      } else {
        if (!q.source.isProcedural) s.missed.push(q.source);
        onAnswerRecorded(q.source.id, false, 0, q.source.isProcedural);
      }
    },
    [onAnswerRecorded]
  );

  const handleFinish = useCallback(
    (summary: {
      victory: boolean;
      score: number;
      gatesCleared: number;
      distance: number;
      coinsPicked: number;
    }) => {
      const s = statsRef.current;
      onComplete({
        id: `run3d_${Date.now().toString(36)}`,
        game: 'runner-3d',
        subject,
        yearTier,
        deckTitle,
        weakSpotOnly,
        victory: summary.victory,
        score: summary.score,
        xpEarned: summary.gatesCleared * 22 + (summary.victory ? 140 : 25),
        coinsEarned: summary.coinsPicked * 2 + summary.gatesCleared * 8 + (summary.victory ? 75 : 15),
        gatesCleared: summary.gatesCleared,
        totalGates: TOTAL_GATES,
        distanceRun: summary.distance,
        answered: s.answered,
        correct: s.correct,
        maxStreak: s.maxStreak,
        newlyMasteredIds: s.newlyMasteredIds,
        missed: s.missed,
        timestamp: Date.now(),
      });
    },
    [deckTitle, onComplete, subject, weakSpotOnly, yearTier]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new Runner3DEngine(
      canvas,
      progressRef.current.equippedSkin,
      () => deckRef.current.next(progressRef.current, weakSpotOnly),
      handleGateResolved,
      setSnap,
      handleFinish
    );
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleFinish, handleGateResolved, weakSpotOnly]);

  // Real-time keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        engineRef.current?.moveLane(-1);
      } else if (k === 'arrowright' || k === 'd') {
        e.preventDefault();
        engineRef.current?.moveLane(1);
      } else if (k === ' ' || k === 'arrowup' || k === 'w') {
        e.preventDefault();
        engineRef.current?.jump();
      } else if (k === '1') engineRef.current?.setLane(0);
      else if (k === '2') engineRef.current?.setLane(1);
      else if (k === '3') engineRef.current?.setLane(2);
      else if (k === '4') engineRef.current?.setLane(3);
      else if (k === 'p' || k === 'escape') engineRef.current?.togglePause();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6">
      {/* Top Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="btn-game inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/15 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Hub
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-[#F5B731]" />
              <h1 className="font-display text-lg font-bold text-white sm:text-xl">
                Sky Runner 3D — Quiz Gates
              </h1>
            </div>
            <p className="text-xs text-slate-400">{deckTitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => engineRef.current?.jump()}
            className="btn-game inline-flex items-center gap-1 rounded-xl border border-sky-400/40 bg-sky-500/20 px-3 py-1.5 text-xs font-extrabold text-sky-200 cursor-pointer"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            Jump [Space]
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            className="btn-game inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
          >
            {snap?.paused ? <Play className="h-3.5 w-3.5 text-emerald-400" /> : <Pause className="h-3.5 w-3.5" />}
            {snap?.paused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </div>

      {/* FULL 3D RUNNER VIEWPORT */}
      <div className="relative h-[500px] sm:h-[570px] w-full overflow-hidden rounded-3xl border-2 border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
        <canvas ref={canvasRef} className="h-full w-full block" />

        {/* TOP HUD: STATS + FLOATING CAMBRIDGE QUESTION */}
        {snap && (
          <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="hud-panel flex items-center gap-2.5 rounded-2xl px-3.5 py-1.5">
                <div className="flex items-center gap-1">
                  {Array.from({ length: MAX_HEARTS }).map((_, idx) => (
                    <Heart
                      key={idx}
                      className={`h-4 w-4 ${
                        idx < snap.hearts
                          ? 'fill-[#EF5B3B] text-[#EF5B3B]'
                          : 'fill-white/10 text-white/20'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-white/15">|</span>
                <span className="font-mono text-xs font-extrabold text-[#FFD97D]">
                  <Coins className="mr-1 inline h-3.5 w-3.5 text-[#F5B731]" />
                  {snap.coinsPicked}
                </span>
                <span className="text-white/15">|</span>
                <span className="font-mono text-xs font-extrabold text-white">
                  {snap.score.toLocaleString()} pts
                </span>
              </div>

              <div className="hud-panel flex items-center gap-2.5 rounded-2xl px-3.5 py-1.5 text-xs font-bold">
                <span className="text-sky-300">
                  Gate {snap.gateIndex}/{snap.totalGates}
                </span>
                <span className="text-white/15">|</span>
                <span className="font-mono text-slate-300">{snap.distance}m</span>
                {snap.streak > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#FFD97D]">
                    <Flame className="h-3.5 w-3.5 text-[#F5B731]" />
                    {snap.streak}×
                  </span>
                )}
                {snap.turboActive && (
                  <span className="rounded bg-[#F5B731] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#1A1204]">
                    TURBO!
                  </span>
                )}
              </div>
            </div>

            {/* Live Floating Cambridge Question Banner */}
            <div className="hud-panel mx-auto w-full max-w-3xl rounded-2xl border-[#F5B731]/40 px-4 py-2.5 text-center">
              <div className="mb-1 flex items-center justify-center gap-2 text-[11px] font-bold">
                <span className="rounded bg-sky-500/20 px-2 py-0.5 font-mono text-sky-300">
                  {snap.currentQuestion.source.topic}
                </span>
                <span className="text-slate-400">
                  Steer into the right 3D Gate! ({snap.gateDistancePct}%)
                </span>
              </div>
              <p className="font-display text-sm font-bold leading-snug text-white sm:text-base">
                {snap.currentQuestion.source.question}
              </p>
            </div>
          </div>
        )}

        {/* SMASH FEEDBACK TOAST */}
        {snap?.banner && (
          <div
            className={`pointer-events-none absolute top-36 left-1/2 w-[92%] max-w-xl -translate-x-1/2 rounded-2xl border-2 px-4 py-2.5 text-center backdrop-blur-md ${
              snap.banner.correct
                ? 'border-emerald-400/70 bg-emerald-950/85 text-emerald-100'
                : 'border-[#EF5B3B]/75 bg-[#2A0E0A]/90 text-[#FFD4CC]'
            }`}
          >
            <div className="font-display text-sm font-bold text-white">{snap.banner.headline}</div>
            <p className="mt-0.5 text-xs opacity-90">{snap.banner.detail}</p>
          </div>
        )}

        {/* PAUSED OVERLAY */}
        {snap?.paused && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm">
            <h2 className="font-display text-3xl font-bold text-white">Paused</h2>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="btn-game mt-4 rounded-2xl bg-[#F5B731] px-6 py-3 font-display text-sm font-bold text-[#1A1204] shadow-[0_4px_0_#9A5F0C] cursor-pointer"
            >
              Resume Sprint
            </button>
          </div>
        )}

        {/* BOTTOM 4-LANE CLICKABLE ANSWER DOCK (Syncs with the 4 3D Gates!) */}
        {snap && (
          <div className="absolute inset-x-3 bottom-3 grid grid-cols-4 gap-2">
            {snap.currentQuestion.options.map((opt, idx) => {
              const active = snap.lane === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => engineRef.current?.setLane(idx)}
                  className={`btn-game rounded-2xl border-2 px-2.5 py-2 text-left backdrop-blur-md transition cursor-pointer ${
                    active
                      ? 'bg-[#0F1F28]/95 scale-[1.03]'
                      : 'border-white/15 bg-[#0C161C]/80 opacity-85 hover:opacity-100'
                  }`}
                  style={{
                    borderColor: active ? LANE_HEX[idx] : undefined,
                    boxShadow: active ? `0 0 20px ${LANE_HEX[idx]}55` : undefined,
                  }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-md font-mono text-xs font-extrabold text-[#0B1318]"
                      style={{ backgroundColor: LANE_HEX[idx] }}
                    >
                      {LANE_KEYS[idx]}
                    </span>
                    {active && (
                      <span className="font-mono text-[10px] font-extrabold text-[#F5B731]">
                        LANE {idx + 1}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 line-clamp-2 text-[11px] font-bold leading-tight text-white sm:text-xs">
                    {opt}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <p className="mt-2.5 text-center text-xs text-slate-400">
        Controls: <kbd className="rounded bg-white/10 px-1.5 font-mono text-slate-200">A / D</kbd> or{' '}
        <kbd className="rounded bg-white/10 px-1.5 font-mono text-slate-200">← / →</kbd> (or click lanes A–D) to steer ·{' '}
        <kbd className="rounded bg-white/10 px-1.5 font-mono text-slate-200">Space / W / ↑</kbd> to jump over red barriers · Smash 10 Cambridge Gates to win!
      </p>
    </div>
  );
}
