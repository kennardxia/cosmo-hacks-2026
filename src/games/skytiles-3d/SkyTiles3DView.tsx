import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Coins,
  Flame,
  Heart,
  Pause,
  Play,
  Users,
} from 'lucide-react';
import type {
  DifficultyTierId,
  GameSessionResult,
  GradeId,
  PlayerProgress,
  Question,
  SubjectId,
} from '../../types';
import { DIFFICULTY_MAP, GRADE_MAP, SUBJECT_MAP } from '../../config/subjects';
import { RandomQuestionDeck, type ShuffledQuestion } from '../../utils/quizPicker';
import { CrestShieldIcon, DashSkillSvg, FrostTowerSvg } from '../../components/GameIcons';
import {
  SKYTILES_TOTAL_ROUNDS,
  SkyTiles3DEngine,
  TILE_HEX,
  TILE_KEYS,
  type SkyTilesHudSnap,
} from './SkyTiles3DEngine';

interface SkyTiles3DViewProps {
  subject: SubjectId;
  grade: GradeId;
  difficulty: DifficultyTierId;
  deckTitle: string;
  weakSpotOnly: boolean;
  pool: Question[];
  progress: PlayerProgress;
  onAnswerRecorded: (
    questionId: string,
    isCorrect: boolean,
    sessionStreak: number,
    isProcedural?: boolean,
    questionObj?: Question
  ) => { newlyMastered: boolean };
  onComplete: (result: GameSessionResult) => void;
  onExit: () => void;
}

export function SkyTiles3DView({
  subject,
  grade,
  difficulty,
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
  const deckRef = useRef(new RandomQuestionDeck(pool, subject, grade, weakSpotOnly));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [snap, setSnap] = useState<SkyTilesHudSnap | null>(null);
  const gradeMeta = GRADE_MAP[grade];
  const diffMeta = DIFFICULTY_MAP[difficulty];
  const subj = SUBJECT_MAP[subject];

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
          q.source.isProcedural,
          q.source
        );
        if (newlyMastered) s.newlyMasteredIds.push(q.source.id);
      } else {
        s.missed.push(q.source);
        onAnswerRecorded(q.source.id, false, 0, q.source.isProcedural, q.source);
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
        yearTier: gradeMeta.tier,
        grade,
        difficulty,
        deckTitle,
        weakSpotOnly,
        victory: summary.victory,
        score: summary.score,
        xpEarned: Math.round(
          (summary.roundsSurvived * 28 + (summary.victory ? 160 : 25)) * diffMeta.xpMultiplier
        ),
        coinsEarned: Math.round(
          (summary.coinsWon + (summary.victory ? 45 : 10)) * diffMeta.coinMultiplier
        ),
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
    [deckTitle, grade, gradeMeta.tier, onComplete, subject, weakSpotOnly]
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
      handleFinish,
      diffMeta.skyTilesSeconds
    );
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleFinish, handleRoundResolved, weakSpotOnly]);

  const timerPct = snap ? Math.max(0, Math.min(100, (snap.timeLeft / snap.maxTime) * 100)) : 100;

  return (
    <div className="relative h-[calc(100vh-54px)] w-full overflow-hidden">
      {/* FULL-VIEWPORT 3D 4×4 TILE DROP ARENA */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* TOP LEFT BACK + RIGHT ALIVE & PAUSE */}
      <div className="pointer-events-none absolute inset-x-4 top-3.5 flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="pointer-events-auto hud-light btn-tactile inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Play
        </button>

        <div className="pointer-events-auto flex items-center gap-2">
          {snap && (
            <div className="hud-light inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 tabular-nums text-xs font-extrabold text-slate-800">
              <Users className="h-3.5 w-3.5 text-blue-600" />
              {snap.aliveCount}/{snap.totalContestants} Alive
            </div>
          )}
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            className="hud-light btn-tactile rounded-xl p-2 text-slate-700 hover:bg-white cursor-pointer"
            title="Pause (P)"
          >
            {snap?.paused ? (
              <Play className="h-4 w-4 fill-emerald-600 text-emerald-600" />
            ) : (
              <Pause className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* TOP-CENTER CRISP WHITE TACTILE QUESTION CARD */}
      {snap && (
        <div className="pointer-events-none absolute top-3.5 left-1/2 w-[92%] max-w-[660px] -translate-x-1/2">
          <div className="pointer-events-auto hud-light relative rounded-3xl px-5 pt-4 pb-5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${subj.pillBgClass} ${subj.pillTextClass}`}
              >
                {gradeMeta.label} {subj.shortName} · Round {snap.round}/{snap.totalRounds} · Tile Drop
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 tabular-nums text-xs font-extrabold ${
                  snap.timeLeft <= 3 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {snap.phase === 'choose' ? `${snap.timeLeft.toFixed(1)}s` : 'DROP!'}
              </span>
            </div>

            <p className="text-center font-display text-sm font-bold leading-snug text-slate-900 sm:text-base">
              {snap.question.source.question}
            </p>

            {/* 4 Clean A/B/C/D Answer Buttons */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {snap.question.options.map((opt, idx) => {
                const standing = snap.currentTile === idx;
                const eliminated = snap.eliminatedHintIdx === idx;
                const isRevealedCorrect =
                  snap.phase === 'drop' && idx === snap.question.correctIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={eliminated || snap.phase !== 'choose'}
                    onClick={() => engineRef.current?.nudgeToTile(idx)}
                    className={`btn-tactile relative flex items-center gap-1.5 rounded-xl border-2 border-b-4 px-2.5 py-2 text-left text-xs font-bold transition cursor-pointer ${
                      eliminated
                        ? 'border-slate-100 bg-slate-100 text-slate-400 line-through opacity-50 cursor-not-allowed'
                        : isRevealedCorrect
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-950 shadow-sm'
                          : standing
                            ? 'bg-slate-50 text-slate-900 shadow-sm ring-2 ring-slate-900/10'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-blue-400'
                    }`}
                    style={{
                      borderColor:
                        !eliminated && !isRevealedCorrect && standing ? TILE_HEX[idx] : undefined,
                    }}
                  >
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold text-white"
                      style={{ backgroundColor: TILE_HEX[idx] }}
                    >
                      {TILE_KEYS[idx]}
                    </span>
                    <span className="line-clamp-2 leading-tight">{opt}</span>
                    {isRevealedCorrect && (
                      <span className="absolute -top-1.5 -right-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    )}
                    {standing && !eliminated && snap.phase === 'choose' && (
                      <span
                        className="absolute -top-2 right-1 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-white shadow-sm"
                        style={{ backgroundColor: TILE_HEX[idx] }}
                      >
                        YOU
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Smooth Countdown Progress Bar */}
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full transition-all duration-100 ${
                  snap.timeLeft <= 3
                    ? 'bg-rose-500'
                    : 'bg-gradient-to-r from-emerald-500 via-amber-400 to-orange-500'
                }`}
                style={{ width: `${snap.phase === 'choose' ? timerPct : 0}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* RESULT FEEDBACK BANNER */}
      {snap?.banner && (
        <div
          className={`pointer-events-none absolute top-[184px] left-1/2 w-[92%] max-w-xl -translate-x-1/2 rounded-2xl border-2 px-4 py-2.5 text-center shadow-xl ${
            snap.banner.correct
              ? 'border-emerald-400 bg-emerald-50/96 text-emerald-950'
              : 'border-rose-400 bg-rose-50/96 text-rose-950'
          }`}
        >
          <div className="font-display text-sm font-bold">{snap.banner.headline}</div>
          <p className="mt-0.5 text-xs">{snap.banner.detail}</p>
        </div>
      )}

      {/* BOTTOM LEFT RPG STATS + BOTTOM RIGHT 3 TACTILE PERK CARDS */}
      {snap && (
        <div className="pointer-events-none absolute inset-x-4 bottom-7 flex items-end justify-between gap-3">
          <div className="pointer-events-auto hud-light rounded-2xl px-4 py-3">
            <div className="flex items-center justify-between gap-5">
              <div className="flex items-center gap-1">
                <Heart className="h-4.5 w-4.5 fill-rose-500 text-rose-600" />
                <Heart
                  className={`h-4.5 w-4.5 ${
                    snap.cloudShield ? 'fill-sky-500 text-sky-600' : 'fill-slate-200 text-slate-300'
                  }`}
                />
              </div>
              <span className="inline-flex items-center gap-1 tabular-nums text-xs font-extrabold text-slate-900">
                Streak: {snap.streak}
                <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between gap-5 border-t border-slate-200 pt-1.5 tabular-nums text-xs font-extrabold">
              <span className="inline-flex items-center gap-1 text-amber-700">
                <Coins className="h-3.5 w-3.5 text-amber-500" />
                {progress.coins}g
              </span>
              <span className="text-slate-800">
                Score: <span className="text-blue-700">{snap.score.toLocaleString()}</span>
              </span>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => engineRef.current?.triggerDash()}
              title="Forward Dash [Q] (or Space to Jump) — 2× Streak grants passive Speed Boost!"
              className={`btn-tactile flex h-[70px] w-[80px] flex-col items-center justify-center rounded-2xl border-2 border-b-4 bg-white shadow-md cursor-pointer ${
                snap.speedBoosted ? 'border-blue-500' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <DashSkillSvg className="h-8 w-8" />
              <span className="mt-0.5 text-[10px] font-extrabold text-slate-700">DASH [Q]</span>
            </button>

            <div
              title="Cloud Shield — Reach 4× Streak to auto-save from 1 wrong tile drop!"
              className={`flex h-[70px] w-[80px] flex-col items-center justify-center rounded-2xl border-2 border-b-4 bg-white shadow-md ${
                snap.cloudShield ? 'border-sky-500' : 'border-slate-200 opacity-65'
              }`}
            >
              <CrestShieldIcon className="h-8 w-8" />
              <span className="mt-0.5 text-[10px] font-extrabold text-slate-700">
                {snap.cloudShield ? 'SHIELD ON' : 'SHIELD [E]'}
              </span>
            </div>

            <button
              type="button"
              disabled={!snap.hintAvailable}
              onClick={() => engineRef.current?.useHintPerk()}
              title="Freeze & Hint [R / F] — Reach 2× Streak to add +2.5s & crack 1 wrong tile!"
              className={`btn-tactile flex h-[70px] w-[80px] flex-col items-center justify-center rounded-2xl border-2 border-b-4 bg-white shadow-md cursor-pointer ${
                snap.hintAvailable
                  ? 'border-blue-500 animate-pulse-soft'
                  : 'border-slate-200 opacity-55 cursor-not-allowed'
              }`}
            >
              <FrostTowerSvg className="h-8 w-8" />
              <span className="mt-0.5 text-[10px] font-extrabold text-slate-700">FREEZE [R]</span>
            </button>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-1.5 text-center text-[11px] font-semibold text-slate-700 drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]">
        Run to the correct tile before time expires! Wrong tiles crumble! (WASD / Arrows + Space or click A–D)
      </div>

      {snap?.paused && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-900/45 backdrop-blur-sm">
          <div className="studio-card rounded-3xl p-7 text-center">
            <h2 className="font-display text-2xl font-bold text-slate-900">Tile Drop Paused</h2>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="btn-tactile btn-primary-blue mt-4 rounded-2xl px-6 py-2.5 font-display text-sm font-bold cursor-pointer"
            >
              Resume Game
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
