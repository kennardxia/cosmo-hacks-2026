import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Coins,
  Flame,
  Lightbulb,
  Pause,
  Play,
  Shield,
  Users,
  Wind,
} from 'lucide-react';
import type { GameSessionResult, PlayerProgress, Question, SubjectId, YearTierId } from '../../types';
import { SUBJECT_MAP, YEAR_TIER_MAP } from '../../config/subjects';
import { RandomQuestionDeck, type ShuffledQuestion } from '../../utils/quizPicker';
import {
  SKYTILES_TOTAL_ROUNDS,
  SkyTiles3DEngine,
  TILE_HEX,
  TILE_KEYS,
  type SkyTilesHudSnap,
} from './SkyTiles3DEngine';

interface SkyTiles3DViewProps {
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

export function SkyTiles3DView({
  subject,
  yearTier,
  deckTitle,
  weakSpotOnly,
  pool,
  progress,
  onAnswerRecorded,
  onComplete,
  onExit,
}: SkyTiles3DViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SkyTiles3DEngine | null>(null);
  const deckRef = useRef(new RandomQuestionDeck(pool, subject, yearTier, weakSpotOnly));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [snap, setSnap] = useState<SkyTilesHudSnap | null>(null);

  const statsRef = useRef({
    answered: 0,
    correct: 0,
    maxStreak: 0,
    missed: [] as Question[],
    newlyMasteredIds: [] as string[],
  });

  const handleRoundResolved = useCallback(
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
      roundsSurvived: number;
      placement: number;
      coinsWon: number;
    }) => {
      const s = statsRef.current;
      onComplete({
        id: `sky3d_${Date.now().toString(36)}`,
        game: 'skytiles-3d',
        subject,
        yearTier,
        deckTitle,
        weakSpotOnly,
        victory: summary.victory,
        score: summary.score,
        xpEarned: summary.roundsSurvived * 28 + (summary.victory ? 160 : 25),
        coinsEarned: summary.coinsWon + (summary.victory ? 45 : 10),
        roundsSurvived: summary.roundsSurvived,
        totalRounds: SKYTILES_TOTAL_ROUNDS,
        placement: summary.placement,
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
    const engine = new SkyTiles3DEngine(
      canvas,
      progressRef.current.equippedSkin,
      () => deckRef.current.next(progressRef.current, weakSpotOnly),
      handleRoundResolved,
      setSnap,
      handleFinish
    );
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleFinish, handleRoundResolved, weakSpotOnly]);

  const sylCode = SUBJECT_MAP[subject].syllabuses[yearTier].code;
  const pathwayLabel = YEAR_TIER_MAP[yearTier].pathwayName;
  const timerPct = snap ? Math.max(0, Math.min(100, (snap.timeLeft / snap.maxTime) * 100)) : 100;

  return (
    <div className="relative h-[calc(100vh-46px)] w-full overflow-hidden">
      {/* FULL-VIEWPORT 3D SKYTILES ARENA */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* TOP FLOATING HUD: CONTROLS, SURVIVORS, QUESTION + LIVE COUNTDOWN */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              className="hud-panel btn-game inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Hub
            </button>

            {snap && (
              <div className="hud-panel flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-xs font-extrabold">
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <Users className="h-3.5 w-3.5" />
                  {snap.aliveCount}/{snap.totalContestants} Alive
                </span>
                <span className="text-white/15">|</span>
                <span className="text-white">
                  Round {snap.round}/{snap.totalRounds}
                </span>
                <span className="text-white/15">|</span>
                <span className="font-mono text-[#FFD97D]">
                  <Coins className="mr-1 inline h-3.5 w-3.5 text-[#F5B731]" />
                  {snap.score}
                </span>
                {snap.streak > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#FF9B85]">
                    <Flame className="h-3.5 w-3.5 text-[#EF5B3B]" />
                    {snap.streak}×
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Right: Active Perks & Pause */}
          <div className="pointer-events-auto flex items-center gap-2">
            {snap?.speedBoosted && (
              <span
                className="hud-panel inline-flex items-center gap-1 rounded-xl border-emerald-400/45 px-2.5 py-1 text-[11px] font-extrabold text-emerald-300"
                title="2x Streak Perk: +20% Sprint Speed!"
              >
                <Wind className="h-3.5 w-3.5" />
                Speed Feather
              </span>
            )}
            {snap?.cloudShield && (
              <span
                className="hud-panel inline-flex items-center gap-1 rounded-xl border-sky-400/50 px-2.5 py-1 text-[11px] font-extrabold text-sky-200"
                title="4x Streak Perk: Saves you from 1 wrong tile drop!"
              >
                <Shield className="h-3.5 w-3.5" />
                Cloud Shield
              </span>
            )}
            {snap?.hintAvailable && (
              <button
                type="button"
                onClick={() => engineRef.current?.useHintPerk()}
                title="2x Streak Perk: Crack & eliminate 1 wrong tile (Key: F)"
                className="btn-game animate-pulse-gold inline-flex items-center gap-1 rounded-xl bg-[#F5B731] px-3 py-1.5 text-xs font-extrabold text-[#1A1204] shadow-[0_3px_0_#9A5F0C] cursor-pointer"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                Eliminate 1 Wrong [F]
              </button>
            )}
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="hud-panel btn-game rounded-xl p-2 text-slate-200 hover:bg-white/15 cursor-pointer"
              title="Pause (P)"
            >
              {snap?.paused ? (
                <Play className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Pause className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* FLOATING CAMBRIDGE QUESTION CARD + COUNTDOWN BAR */}
        {snap && (
          <div className="hud-panel mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border-[#F5B731]/45">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-2.5 pb-1">
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#F5B731]/20 px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#FFD97D]">
                  {pathwayLabel} {SUBJECT_MAP[subject].shortName} {sylCode}
                </span>
                <span className="rounded bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                  {snap.question.source.topic}
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1 font-mono text-sm font-extrabold ${
                  snap.timeLeft <= 3 ? 'text-[#FF8A70]' : 'text-white'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {snap.phase === 'choose' ? `${snap.timeLeft.toFixed(1)}s` : 'DROP!'}
              </span>
            </div>
            <p className="px-4 pb-2.5 text-center font-display text-sm font-bold leading-snug text-white sm:text-base">
              {snap.question.source.question}
            </p>
            <div className="h-1.5 w-full bg-white/10">
              <div
                className={`h-full transition-all duration-100 ${
                  snap.timeLeft <= 3 ? 'bg-[#EF5B3B]' : 'bg-gradient-to-r from-[#22C55E] to-[#F5B731]'
                }`}
                style={{ width: `${snap.phase === 'choose' ? timerPct : 0}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* DROP PHASE RESULT + WEAK-SPOT INSIGHT BANNER */}
      {snap?.banner && (
        <div
          className={`pointer-events-none absolute top-38 left-1/2 w-[92%] max-w-xl -translate-x-1/2 rounded-2xl border-2 px-4 py-3 text-center backdrop-blur-md ${
            snap.banner.correct
              ? 'border-emerald-400/75 bg-emerald-950/90 text-emerald-100'
              : 'border-[#EF5B3B]/80 bg-[#2A0E0A]/92 text-[#FFD4CC]'
          }`}
        >
          <div className="font-display text-sm font-bold text-white">{snap.banner.headline}</div>
          <p className="mt-0.5 text-xs opacity-95">{snap.banner.detail}</p>
          {snap.banner.addedWeakSpot && (
            <div className="mt-1 inline-block rounded bg-[#EF5B3B]/30 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FFB09E]">
              Added to Weak-Spot Queue (Answer right 2× in a row to master)
            </div>
          )}
        </div>
      )}

      {/* PAUSED OVERLAY */}
      {snap?.paused && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm">
          <h2 className="font-display text-3xl font-bold text-white">SkyTiles Paused</h2>
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            className="btn-game mt-4 rounded-2xl bg-[#38BDF8] px-6 py-3 font-display text-sm font-bold text-[#071D2B] shadow-[0_4px_0_#0369A1] cursor-pointer"
          >
            Resume Sky Drop
          </button>
        </div>
      )}

      {/* BOTTOM 4 COLOR-CODED A/B/C/D TILE CARDS (Syncs with 3D Tiles — WASD/Space OR Click to Leap!) */}
      {snap && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col gap-1.5">
          <div className="pointer-events-auto mx-auto grid w-full max-w-5xl grid-cols-2 gap-2 sm:grid-cols-4">
            {snap.question.options.map((opt, idx) => {
              const standing = snap.currentTile === idx;
              const eliminated = snap.eliminatedHintIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={eliminated || snap.phase !== 'choose'}
                  onClick={() => engineRef.current?.nudgeToTile(idx)}
                  className={`btn-game rounded-2xl border-2 px-3 py-2 text-left backdrop-blur-md transition cursor-pointer ${
                    eliminated
                      ? 'border-white/10 bg-black/45 opacity-35 line-through cursor-not-allowed'
                      : standing
                        ? 'bg-[#0F2029]/95 scale-[1.03]'
                        : 'border-white/15 bg-[#0C161C]/82 hover:border-white/35'
                  }`}
                  style={{
                    borderColor: !eliminated && standing ? TILE_HEX[idx] : undefined,
                    boxShadow: !eliminated && standing ? `0 0 22px ${TILE_HEX[idx]}55` : undefined,
                  }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-md font-mono text-xs font-extrabold text-[#0A1318]"
                      style={{ backgroundColor: TILE_HEX[idx] }}
                    >
                      {TILE_KEYS[idx]}
                    </span>
                    {standing && (
                      <span className="rounded bg-white/15 px-1.5 py-0.2 font-mono text-[9px] font-extrabold text-[#FDE047]">
                        ON TILE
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
          <p className="mx-auto rounded-full border border-white/12 bg-[#0A1318]/80 px-3.5 py-0.5 text-center text-[11px] font-semibold text-slate-200 backdrop-blur-sm">
            Move: <kbd className="rounded bg-white/12 px-1 font-mono">WASD / Arrows</kbd> · Jump:{' '}
            <kbd className="rounded bg-white/12 px-1 font-mono">Space</kbd> · Or click any Tile card A–D to leap directly!
          </p>
        </div>
      )}
    </div>
  );
}
