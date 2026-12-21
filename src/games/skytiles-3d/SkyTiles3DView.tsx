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
import type { GameSessionResult, PlayerProgress, Question, SubjectId, YearTierId } from '../../types';
import { SUBJECT_MAP, YEAR_TIER_MAP } from '../../config/subjects';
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
  const pathwayLabel = YEAR_TIER_MAP[yearTier].pathwayName.toUpperCase();
  const subjShort = SUBJECT_MAP[subject].shortName.toUpperCase();
  const timerPct = snap ? Math.max(0, Math.min(100, (snap.timeLeft / snap.maxTime) * 100)) : 100;

  return (
    <div className="relative h-[calc(100vh-48px)] w-full overflow-hidden">
      {/* FULL-VIEWPORT 3D 4×4 SKYTILES ARENA */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* TOP CONTROLS: LEFT BACK BUTTON + RIGHT ALIVE & PAUSE */}
      <div className="pointer-events-none absolute inset-x-3.5 top-3 flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="pointer-events-auto fantasy-panel btn-game inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-100 hover:border-[#F5C451] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Hub
        </button>

        <div className="pointer-events-auto flex items-center gap-2">
          {snap && (
            <div className="fantasy-panel inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 tabular-nums text-xs font-extrabold text-sky-200">
              <Users className="h-3.5 w-3.5 text-[#38BDF8]" />
              {snap.aliveCount}/{snap.totalContestants} Alive
            </div>
          )}
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            className="fantasy-panel btn-game rounded-xl p-2 text-slate-100 hover:border-[#F5C451] cursor-pointer"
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

      {/* TOP-CENTER ORNATE GOLDEN-FRAMED QUESTION PLAQUE (Matches Reference Image 2!) */}
      {snap && (
        <div className="pointer-events-none absolute top-4 left-1/2 w-[92%] max-w-[680px] -translate-x-1/2">
          <div className="pointer-events-auto fantasy-plaque relative rounded-2xl px-4 pt-5 pb-5">
            {/* Ornamental Golden Corner Flourishes */}
            <span className="pointer-events-none absolute top-1 left-1 h-3 w-3 border-t-2 border-l-2 border-[#FCE38A]" />
            <span className="pointer-events-none absolute top-1 right-1 h-3 w-3 border-t-2 border-r-2 border-[#FCE38A]" />
            <span className="pointer-events-none absolute bottom-1 left-1 h-3 w-3 border-b-2 border-l-2 border-[#FCE38A]" />
            <span className="pointer-events-none absolute bottom-1 right-1 h-3 w-3 border-b-2 border-r-2 border-[#FCE38A]" />

            {/* Crown Ribbon Pill Resting on Top Border */}
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#F5C451] bg-[#162C35] px-4 py-0.5 tabular-nums text-[10px] font-extrabold tracking-wide text-[#FCE38A] shadow-md">
              {pathwayLabel} {subjShort} {sylCode} · ROUND {snap.round}/{snap.totalRounds} · SKYTILES 3D
            </div>

            {/* Question Text */}
            <p className="text-center font-display text-sm font-bold leading-snug text-[#FAF6EC] sm:text-base">
              {snap.question.source.question}
            </p>

            {/* 4 Interactive A/B/C/D Answer Buttons Integrated Inside Plaque (Keeps Bottom Sky Open!) */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {snap.question.options.map((opt, idx) => {
                const standing = snap.currentTile === idx;
                const eliminated = snap.eliminatedHintIdx === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={eliminated || snap.phase !== 'choose'}
                    onClick={() => engineRef.current?.nudgeToTile(idx)}
                    className={`btn-game relative flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition cursor-pointer ${
                      eliminated
                        ? 'border-white/8 bg-black/40 text-slate-500 line-through opacity-40 cursor-not-allowed'
                        : standing
                          ? 'bg-emerald-700/45 text-white shadow-[0_0_16px_rgba(34,197,94,0.35)]'
                          : 'border-white/15 bg-[#0D1E26]/85 text-slate-100 hover:border-[#F5C451]/65 hover:bg-[#152D38]'
                    }`}
                    style={{
                      borderColor: !eliminated && standing ? TILE_HEX[idx] : undefined,
                    }}
                  >
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold text-[#0A1318]"
                      style={{ backgroundColor: TILE_HEX[idx] }}
                    >
                      {TILE_KEYS[idx]}
                    </span>
                    <span className="line-clamp-2 leading-tight">{opt}</span>
                    {standing && !eliminated && (
                      <span className="absolute -top-1.5 -right-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#22C55E] text-[#052010] shadow">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Pill-Shaped Glowing Amber Countdown Bar Resting on Bottom Border */}
            <div className="absolute -bottom-3 left-1/2 h-6 w-56 -translate-x-1/2 overflow-hidden rounded-full border-2 border-[#D7A647] bg-[#0D1B22] shadow-lg">
              <div
                className={`h-full transition-all duration-100 ${
                  snap.timeLeft <= 3
                    ? 'bg-gradient-to-r from-[#DC2626] to-[#F97316]'
                    : 'bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#FCE38A]'
                }`}
                style={{ width: `${snap.phase === 'choose' ? timerPct : 0}%` }}
              />
              <div className="absolute inset-0 flex items-center justify-center gap-1 tabular-nums text-[11px] font-extrabold text-[#1A1004] drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]">
                <Clock className="h-3 w-3" />
                {snap.phase === 'choose' ? `${snap.timeLeft.toFixed(1)}s` : 'CRUMBLE!'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DROP PHASE RESULT + WEAK-SPOT INSIGHT BANNER */}
      {snap?.banner && (
        <div
          className={`pointer-events-none absolute top-44 left-1/2 w-[92%] max-w-xl -translate-x-1/2 rounded-2xl border-2 px-4 py-2.5 text-center backdrop-blur-md shadow-2xl ${
            snap.banner.correct
              ? 'border-[#5EE089] bg-[#0D2E20]/94 text-emerald-100'
              : 'border-[#EF5B3B] bg-[#2D100C]/94 text-[#FFD4CC]'
          }`}
        >
          <div className="font-display text-sm font-bold text-white">{snap.banner.headline}</div>
          <p className="mt-0.5 text-xs opacity-95">{snap.banner.detail}</p>
          {snap.banner.addedWeakSpot && (
            <div className="mt-1 inline-block rounded bg-[#EF5B3B]/30 px-2 py-0.5 text-[10px] font-bold text-[#FFB09E]">
              Added to Weak-Spot Queue (Answer right 2× in a row to master)
            </div>
          )}
        </div>
      )}

      {/* BOTTOM LEFT RPG STAT BOX + BOTTOM RIGHT 3 SQUARE ABILITY CARDS (Matches Reference Image 2!) */}
      {snap && (
        <div className="pointer-events-none absolute inset-x-3.5 bottom-8 flex items-end justify-between gap-3">
          {/* Bottom-Left: Hearts, Streak, Coins & Score Card */}
          <div className="pointer-events-auto fantasy-panel rounded-2xl px-4 py-2.5">
            <div className="flex items-center justify-between gap-5">
              <div className="flex items-center gap-1" title="Life + Cloud Shield Hearts">
                <Heart className="h-4.5 w-4.5 fill-[#EF5B3B] text-[#7F1D1D]" />
                <Heart
                  className={`h-4.5 w-4.5 ${
                    snap.cloudShield
                      ? 'fill-[#38BDF8] text-[#0369A1]'
                      : 'fill-white/12 text-white/25'
                  }`}
                />
                <Heart
                  className={`h-4.5 w-4.5 ${
                    snap.speedBoosted
                      ? 'fill-[#EF5B3B] text-[#7F1D1D]'
                      : 'fill-white/12 text-white/25'
                  }`}
                />
              </div>
              <span className="inline-flex items-center gap-1 tabular-nums text-xs font-extrabold text-white">
                STREAK: {snap.streak}
                <Flame className="h-3.5 w-3.5 fill-[#F97316] text-[#F97316]" />
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between gap-5 border-t border-white/12 pt-1.5 tabular-nums text-xs font-extrabold">
              <span className="inline-flex items-center gap-1 text-[#FCE38A]">
                <Coins className="h-3.5 w-3.5 text-[#F5C451]" />
                {progress.coins}g
              </span>
              <span className="text-slate-100">
                SCORE: <span className="text-[#FCE38A]">{snap.score.toLocaleString()}</span>
              </span>
            </div>
          </div>

          {/* Bottom-Right: 3 Square Illustrated Tactical Ability Cards */}
          <div className="pointer-events-auto fantasy-panel flex items-center gap-2 rounded-2xl p-2">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))}
              title="Jump / Leap across gaps (Space) — 2x Streak unlocks Speed Feather!"
              className={`btn-game flex h-[66px] w-[72px] flex-col items-center justify-center rounded-xl transition cursor-pointer ${
                snap.speedBoosted ? 'game-slot-card-active' : 'game-slot-card hover:border-[#F5C451]'
              }`}
            >
              <DashSkillSvg className="h-8 w-8" />
              <span className="mt-0.5 text-[9.5px] font-extrabold text-slate-100">JUMP [SPC]</span>
            </button>

            <div
              title="Cloud Rescue Shield — Reach 4× Streak to survive 1 wrong tile drop automatically!"
              className={`flex h-[66px] w-[72px] flex-col items-center justify-center rounded-xl ${
                snap.cloudShield ? 'game-slot-card-active' : 'game-slot-card opacity-65'
              }`}
            >
              <CrestShieldIcon className="h-8 w-8" />
              <span className="mt-0.5 text-[9.5px] font-extrabold text-slate-100">
                {snap.cloudShield ? 'SHIELD ON' : 'SHIELD [4×]'}
              </span>
            </div>

            <button
              type="button"
              disabled={!snap.hintAvailable}
              onClick={() => engineRef.current?.useHintPerk()}
              title="50/50 Tile Hint — Reach 2× Streak to crack & eliminate 1 wrong tile [F]"
              className={`btn-game flex h-[66px] w-[72px] flex-col items-center justify-center rounded-xl transition cursor-pointer ${
                snap.hintAvailable
                  ? 'game-slot-card-active animate-pulse-gold'
                  : 'game-slot-card opacity-55 cursor-not-allowed'
              }`}
            >
              <FrostTowerSvg className="h-8 w-8" />
              <span className="mt-0.5 text-[9.5px] font-extrabold text-slate-100">HINT [F]</span>
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM GROUNDED CAPTION BAR */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-7 items-center justify-center border-t border-white/10 bg-[#0D1A22]/84 px-4 text-[11px] font-semibold text-slate-200 backdrop-blur-sm">
        Run to the correct tile before time expires! Wrong tiles crumble! (WASD / Space or click A–D above)
      </div>

      {/* PAUSED OVERLAY */}
      {snap?.paused && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm">
          <h2 className="font-display text-3xl font-bold text-white">SkyTiles Paused</h2>
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            className="btn-game btn-gold-embossed mt-4 rounded-2xl px-6 py-3 font-display text-sm font-bold cursor-pointer"
          >
            Resume Sky Drop
          </button>
        </div>
      )}
    </div>
  );
}
