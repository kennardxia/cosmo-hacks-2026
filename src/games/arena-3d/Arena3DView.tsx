import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Heart,
  Pause,
  Play,
  Skull,
  Sparkles,
  Swords,
  Wind,
  Zap,
} from 'lucide-react';
import type { GameSessionResult, PlayerProgress, Question, SubjectId, YearTierId } from '../../types';
import { RandomQuestionDeck, fisherYatesShuffle, type ShuffledQuestion } from '../../utils/quizPicker';
import { sfx } from '../../utils/audio';
import { QuizModal } from '../../components/QuizModal';
import {
  ARENA_TOTAL_WAVES,
  ARENA_UPGRADE_POOL,
  Arena3DEngine,
  type ArenaHudSnap,
  type ArenaUpgradeId,
  type ArenaUpgradeOption,
} from './Arena3DEngine';

interface Arena3DViewProps {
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

const INITIAL_SNAP: ArenaHudSnap = {
  hp: 100,
  maxHp: 100,
  xp: 0,
  xpNeeded: 55,
  level: 1,
  wave: 1,
  totalWaves: ARENA_TOTAL_WAVES,
  score: 0,
  kills: 0,
  dashReadyPct: 100,
  shrineActive: false,
  boss: null,
  upgrades: { multishot: 1, blades: 0, storm: 0 },
  paused: false,
};

export function Arena3DView({
  subject,
  yearTier,
  deckTitle,
  weakSpotOnly,
  pool,
  progress,
  onAnswerRecorded,
  onComplete,
  onExit,
}: Arena3DViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Arena3DEngine | null>(null);
  const deckRef = useRef(new RandomQuestionDeck(pool, subject, yearTier, weakSpotOnly));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [snap, setSnap] = useState<ArenaHudSnap>(INITIAL_SNAP);
  const [activeQuiz, setActiveQuiz] = useState<ShuffledQuestion | null>(null);
  const [forgeReason, setForgeReason] = useState<'level' | 'shrine'>('level');
  const [upgradeChoices, setUpgradeChoices] = useState<ArenaUpgradeOption[] | null>(null);
  const [streak, setStreak] = useState(0);
  const pendingForgeWinRef = useRef(false);

  const statsRef = useRef({
    answered: 0,
    correct: 0,
    streak: 0,
    maxStreak: 0,
    missed: [] as Question[],
    newlyMasteredIds: [] as string[],
  });

  const handleTriggerForge = useCallback(
    (reason: 'level' | 'shrine') => {
      engineRef.current?.setModalPaused(true);
      setForgeReason(reason);
      setActiveQuiz(deckRef.current.next(progressRef.current, weakSpotOnly));
    },
    [weakSpotOnly]
  );

  const handleFinish = useCallback(
    (summary: {
      victory: boolean;
      score: number;
      kills: number;
      wave: number;
      bossDefeated: boolean;
    }) => {
      const s = statsRef.current;
      onComplete({
        id: `ar3d_${Date.now().toString(36)}`,
        game: 'arena-3d',
        subject,
        yearTier,
        deckTitle,
        weakSpotOnly,
        victory: summary.victory,
        score: summary.score,
        xpEarned: summary.kills * 6 + summary.wave * 24 + (summary.victory ? 160 : 25),
        coinsEarned: summary.kills * 3 + (summary.victory ? 95 : 20),
        monstersDefeated: summary.kills,
        arenaWave: summary.wave,
        bossDefeated: summary.bossDefeated,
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
    const engine = new Arena3DEngine(
      canvas,
      progressRef.current.equippedSkin,
      subject,
      setSnap,
      handleTriggerForge,
      handleFinish
    );
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleFinish, handleTriggerForge, subject]);

  const handleQuizAnswered = (isCorrect: boolean) => {
    if (!activeQuiz) return { rewardLabel: '' };
    const s = statsRef.current;
    s.answered += 1;
    if (isCorrect) {
      s.correct += 1;
      s.streak += 1;
      s.maxStreak = Math.max(s.maxStreak, s.streak);
      setStreak(s.streak);
      const { newlyMastered } = onAnswerRecorded(
        activeQuiz.source.id,
        true,
        s.streak,
        activeQuiz.source.isProcedural
      );
      if (newlyMastered) s.newlyMasteredIds.push(activeQuiz.source.id);
      sfx.correct(s.streak);
      pendingForgeWinRef.current = true;
      return { rewardLabel: 'Power Forge Unlocked! Pick 1 of 3 3D Upgrades' };
    } else {
      s.streak = 0;
      setStreak(0);
      if (!activeQuiz.source.isProcedural) s.missed.push(activeQuiz.source);
      onAnswerRecorded(activeQuiz.source.id, false, 0, activeQuiz.source.isProcedural);
      sfx.wrong();
      pendingForgeWinRef.current = false;
      return { rewardLabel: 'Safety Shockwave Only · Saved to Weak Spots' };
    }
  };

  const handleQuizContinue = () => {
    setActiveQuiz(null);
    if (pendingForgeWinRef.current) {
      setUpgradeChoices(fisherYatesShuffle(ARENA_UPGRADE_POOL).slice(0, 3));
    } else {
      engineRef.current?.triggerKnockbackNova(5.2, 20);
      engineRef.current?.setModalPaused(false);
    }
  };

  const pickUpgrade = (id: ArenaUpgradeId) => {
    setUpgradeChoices(null);
    engineRef.current?.applyUpgrade(id);
    engineRef.current?.setModalPaused(false);
  };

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
              <Swords className="h-5 w-5 text-[#EF5B3B]" />
              <h1 className="font-display text-lg font-bold text-white sm:text-xl">
                Arena Survivors 3D
              </h1>
            </div>
            <p className="text-xs text-slate-400">{deckTitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => engineRef.current?.triggerDash()}
            className="btn-game inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/20 px-3 py-1.5 text-xs font-extrabold text-sky-200 cursor-pointer"
          >
            <Wind className="h-3.5 w-3.5" />
            Dash [Space] ({snap.dashReadyPct}%)
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            className="btn-game inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
          >
            {snap.paused ? <Play className="h-3.5 w-3.5 text-emerald-400" /> : <Pause className="h-3.5 w-3.5" />}
            {snap.paused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </div>

      {/* FULL 3D ARENA VIEWPORT */}
      <div className="relative h-[500px] sm:h-[570px] w-full overflow-hidden rounded-3xl border-2 border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
        <canvas ref={canvasRef} className="h-full w-full block" />

        {/* TOP HUD */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
          <div className="hud-panel flex flex-wrap items-center gap-3 rounded-2xl px-4 py-2">
            {/* HP Bar */}
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#FF9B85]">
                <Heart className="h-3.5 w-3.5 fill-[#EF5B3B] text-[#EF5B3B]" />
                {snap.hp}/{snap.maxHp}
              </div>
              <div className="mt-1 h-2 w-28 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#EF5B3B] to-[#F59E0B] transition-all"
                  style={{ width: `${(snap.hp / snap.maxHp) * 100}%` }}
                />
              </div>
            </div>

            {/* XP Level Bar */}
            <div>
              <div className="flex items-center gap-1 text-[11px] font-extrabold text-sky-300">
                <Sparkles className="h-3.5 w-3.5" />
                Lv.{snap.level} Power Forge
              </div>
              <div className="mt-1 h-2 w-28 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#38BDF8] transition-all"
                  style={{ width: `${Math.min(100, (snap.xp / snap.xpNeeded) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="hud-panel flex items-center gap-3 rounded-2xl px-4 py-2 text-xs font-extrabold">
            <span className="text-[#FFD97D]">
              Wave {snap.wave}/{snap.totalWaves}
            </span>
            <span className="text-white/15">|</span>
            <span className="font-mono text-emerald-300">{snap.kills} KO</span>
            <span className="text-white/15">|</span>
            <span className="font-mono text-white">{snap.score} pts</span>
          </div>
        </div>

        {/* BOSS HP BAR ON WAVE 5 */}
        {snap.boss && (
          <div className="pointer-events-none absolute top-18 left-1/2 w-80 -translate-x-1/2 rounded-2xl border-2 border-[#EF5B3B]/75 bg-[#1B0C0A]/92 px-4 py-2 backdrop-blur-sm">
            <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-[#FFB09E]">
              <span className="inline-flex items-center gap-1.5">
                <Skull className="h-4 w-4 text-[#EF5B3B]" />
                FINAL BOSS: {snap.boss.name}
              </span>
              <span className="font-mono">
                {snap.boss.hp}/{snap.boss.maxHp}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full bg-gradient-to-r from-[#EF5B3B] to-[#F5B731] transition-all"
                style={{ width: `${(snap.boss.hp / snap.boss.maxHp) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* SHRINE SPAWN NOTIFICATION */}
        {snap.shrineActive && !snap.boss && (
          <div className="pointer-events-none absolute top-18 left-1/2 -translate-x-1/2 rounded-full border border-sky-400/50 bg-sky-950/85 px-4 py-1 text-xs font-extrabold text-sky-200">
            <Zap className="mr-1 inline h-3.5 w-3.5 text-[#F5B731]" />
            Cyan Knowledge Shrine active in the Arena — touch it to forge a 3D Power-Up!
          </div>
        )}

        {/* BOTTOM LOADOUT BADGES */}
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-2">
          <span className="hud-panel rounded-xl px-3 py-1.5 font-mono text-[11px] font-bold text-[#FFD97D]">
            Bolts ×{snap.upgrades.multishot}
          </span>
          {snap.upgrades.blades > 0 && (
            <span className="hud-panel rounded-xl px-3 py-1.5 font-mono text-[11px] font-bold text-[#FF9B85]">
              <Flame className="mr-1 inline h-3 w-3 text-[#EF5B3B]" />
              Orbit Blades ×{snap.upgrades.blades}
            </span>
          )}
          {snap.upgrades.storm > 0 && (
            <span className="hud-panel rounded-xl px-3 py-1.5 font-mono text-[11px] font-bold text-sky-300">
              <Zap className="mr-1 inline h-3 w-3" />
              Storm Lv.{snap.upgrades.storm}
            </span>
          )}
        </div>

        {/* 3-CARD 3D POWER-UP PICKER MODAL */}
        {upgradeChoices && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="animate-pop w-full max-w-2xl rounded-3xl border-2 border-[#F5B731]/60 bg-[#0F1C23] p-6 shadow-2xl">
              <div className="text-center">
                <span className="rounded-full bg-[#F5B731]/20 px-3 py-1 font-mono text-xs font-extrabold text-[#FFD97D]">
                  CAMBRIDGE POWER FORGE UNLOCKED!
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold text-white">
                  Choose Your 3D Upgrade
                </h2>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {upgradeChoices.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => pickUpgrade(u.id)}
                    className="btn-game flex flex-col justify-between rounded-2xl border-2 border-white/15 bg-[#152731] p-4 text-left transition hover:border-[#F5B731] hover:bg-[#1A313D] cursor-pointer"
                  >
                    <div>
                      <span className="rounded-md bg-[#F5B731]/20 px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#FFD97D]">
                        {u.badge}
                      </span>
                      <div className="mt-2 font-display text-base font-bold text-white">
                        {u.title}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">{u.desc}</p>
                    </div>
                    <div className="mt-4 rounded-xl bg-[#F5B731] py-1.5 text-center font-display text-xs font-bold text-[#1A1204]">
                      Equip Power
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PAUSED OVERLAY */}
        {snap.paused && !activeQuiz && !upgradeChoices && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm">
            <h2 className="font-display text-3xl font-bold text-white">Arena Paused</h2>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="btn-game mt-4 rounded-2xl bg-[#EF5B3B] px-6 py-3 font-display text-sm font-bold text-white shadow-[0_4px_0_#991B1B] cursor-pointer"
            >
              Resume Battle
            </button>
          </div>
        )}
      </div>

      <p className="mt-2.5 text-center text-xs text-slate-400">
        Move 360° with <kbd className="rounded bg-white/10 px-1.5 font-mono text-slate-200">WASD</kbd> or{' '}
        <kbd className="rounded bg-white/10 px-1.5 font-mono text-slate-200">Arrow Keys</kbd> · Press{' '}
        <kbd className="rounded bg-white/10 px-1.5 font-mono text-slate-200">Space</kbd> to invulnerably Dash · Collect blue XP gems & cyan Shrines to forge 3D Power-Ups and defeat the Wave 5 Subject Boss!
      </p>

      {activeQuiz && (
        <QuizModal
          question={activeQuiz}
          streak={streak}
          title={forgeReason === 'shrine' ? 'Knowledge Shrine Forge' : 'Level-Up Power Forge'}
          rewardPreview="Choose 3D Upgrade!"
          onAnswered={handleQuizAnswered}
          onContinue={handleQuizContinue}
        />
      )}
    </div>
  );
}
