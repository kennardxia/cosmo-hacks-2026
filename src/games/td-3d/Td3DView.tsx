import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  BookOpenCheck,
  Castle,
  Coins,
  Crosshair,
  FastForward,
  Flame,
  Heart,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Skull,
  Trash2,
} from 'lucide-react';
import type { GameSessionResult, PlayerProgress, Question, SubjectId, YearTierId } from '../../types';
import { RandomQuestionDeck, type ShuffledQuestion } from '../../utils/quizPicker';
import { sfx } from '../../utils/audio';
import { QuizModal } from '../../components/QuizModal';
import {
  STARTING_GOLD,
  STARTING_LIVES,
  TD_BIOMES,
  TOTAL_WAVES,
  TOWER_SPECS,
  type BiomeId,
  type TowerKind,
} from './constants';
import { Td3DEngine, type Td3DSnapshot } from './Td3DEngine';

interface Td3DViewProps {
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

const INITIAL_SNAP: Td3DSnapshot = {
  biomeId: 'valley',
  biomeName: 'Emerald Valley',
  gold: STARTING_GOLD,
  lives: STARTING_LIVES,
  wave: 0,
  totalWaves: TOTAL_WAVES,
  waveActive: false,
  waveLabel: 'Build Defences & Launch Wave 1',
  isBossWave: false,
  enemiesRemaining: 0,
  activeBoss: null,
  score: 0,
  paused: false,
  speed: 1,
  meteorCharges: 0,
  meteorAiming: false,
  gameOver: false,
  victory: false,
  selectedTower: null,
};

const TOWER_KINDS: TowerKind[] = ['archer', 'ice', 'cannon', 'lightning'];

export function Td3DView({
  subject,
  yearTier,
  deckTitle,
  weakSpotOnly,
  pool,
  progress,
  onAnswerRecorded,
  onComplete,
  onExit,
}: Td3DViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Td3DEngine | null>(null);
  const deckRef = useRef(new RandomQuestionDeck(pool, subject, yearTier, weakSpotOnly));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [biomeId, setBiomeId] = useState<BiomeId>('valley');
  const [snap, setSnap] = useState<Td3DSnapshot>(INITIAL_SNAP);
  const [buildKind, setBuildKind] = useState<TowerKind>('archer');
  const [activeQuiz, setActiveQuiz] = useState<ShuffledQuestion | null>(null);
  const [streak, setStreak] = useState(0);

  const statsRef = useRef({
    answered: 0,
    correct: 0,
    streak: 0,
    maxStreak: 0,
    missed: [] as Question[],
    newlyMasteredIds: [] as string[],
  });

  const handleEngineEnd = useCallback(
    (finalSnap: Td3DSnapshot) => {
      const s = statsRef.current;
      const wavesCleared = finalSnap.victory
        ? finalSnap.totalWaves
        : Math.max(0, finalSnap.wave - 1);
      onComplete({
        id: `td3d_${Date.now().toString(36)}`,
        game: 'td-3d',
        subject,
        yearTier,
        deckTitle,
        weakSpotOnly,
        victory: finalSnap.victory,
        score: finalSnap.score,
        xpEarned: wavesCleared * 25 + (finalSnap.victory ? 160 : 30),
        coinsEarned: wavesCleared * 12 + (finalSnap.victory ? 90 : 20),
        wavesCleared,
        totalWaves: finalSnap.totalWaves,
        mapName: finalSnap.biomeName,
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
    const engine = new Td3DEngine(canvas, biomeId, setSnap, handleEngineEnd);
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [biomeId, handleEngineEnd]);

  const openQuiz = useCallback(() => {
    if (snap.gameOver || activeQuiz) return;
    const preferWeak = snap.isBossWave || weakSpotOnly;
    const q = deckRef.current.next(progressRef.current, preferWeak);
    engineRef.current?.setQuizPaused(true);
    setActiveQuiz(q);
    sfx.click();
  }, [activeQuiz, snap.gameOver, snap.isBossWave, weakSpotOnly]);

  const closeQuiz = useCallback(() => {
    setActiveQuiz(null);
    engineRef.current?.setQuizPaused(false);
  }, []);

  const selectBuild = useCallback((kind: TowerKind) => {
    setBuildKind(kind);
    engineRef.current?.setBuildKind(kind);
    sfx.click();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeQuiz) return;
      const k = e.key.toLowerCase();
      if (k === '1') selectBuild('archer');
      else if (k === '2') selectBuild('ice');
      else if (k === '3') selectBuild('cannon');
      else if (k === '4') selectBuild('lightning');
      else if (k === 'q') engineRef.current?.orbitBy(-0.22);
      else if (k === 'e') engineRef.current?.orbitBy(0.22);
      else if (k === 'g') {
        e.preventDefault();
        openQuiz();
      } else if (k === 'm') engineRef.current?.toggleMeteorAim();
      else if (e.key === ' ') {
        e.preventDefault();
        engineRef.current?.togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeQuiz, openQuiz, selectBuild]);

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

      const gold = 50 + Math.min(s.streak - 1, 5) * 10;
      const meteorEarned = s.streak > 0 && s.streak % 3 === 0;
      sfx.correct(s.streak);
      engineRef.current?.addQuizReward(gold, 65 + s.streak * 15, meteorEarned);
      return {
        rewardLabel: meteorEarned ? `+${gold}g + 3D METEOR READY!` : `+${gold}g Gold`,
      };
    } else {
      s.streak = 0;
      setStreak(0);
      if (!activeQuiz.source.isProcedural) s.missed.push(activeQuiz.source);
      onAnswerRecorded(activeQuiz.source.id, false, 0, activeQuiz.source.isProcedural);
      sfx.wrong();
      engineRef.current?.addQuizReward(12, 0, false);
      return { rewardLabel: '+12g · Saved to Weak Spots' };
    }
  };

  const nextGoldPreview = 50 + Math.min(streak, 5) * 10;
  const sel = snap.selectedTower;
  const selSpec = sel ? TOWER_SPECS[sel.kind] : null;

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
              <Castle className="h-5 w-5 text-[#22C55E]" />
              <h1 className="font-display text-lg font-bold text-white sm:text-xl">
                Bastion 3D Tower Defense
              </h1>
            </div>
            <p className="text-xs text-slate-400">{deckTitle}</p>
          </div>
        </div>

        {/* 3D Biome Selector */}
        <div className="flex items-center gap-1 rounded-xl border border-white/12 bg-white/5 p-1">
          <MapPin className="ml-1.5 h-3.5 w-3.5 text-[#F5B731]" />
          {TD_BIOMES.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                if (b.id !== biomeId) {
                  setBiomeId(b.id);
                  setBuildKind('archer');
                  sfx.click();
                }
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                biomeId === b.id
                  ? 'bg-[#22C55E] text-[#072011]'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>
      </div>

      {/* FULL 3D WEBGL VIEWPORT + OVERLAY HUD */}
      <div className="relative h-[470px] sm:h-[540px] w-full overflow-hidden rounded-3xl border-2 border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
        <canvas ref={canvasRef} className="h-full w-full block" />

        {/* TOP FLOATING RESOURCE BAR */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto hud-panel flex flex-wrap items-center gap-2.5 rounded-2xl px-3.5 py-2">
            <span className="inline-flex items-center gap-1 font-mono text-sm font-extrabold text-[#FFD97D]">
              <Coins className="h-4 w-4 text-[#F5B731]" />
              {snap.gold}g
            </span>
            <span className="text-white/15">|</span>
            <span className="inline-flex items-center gap-1 font-mono text-sm font-extrabold text-[#FF9B85]">
              <Heart className="h-4 w-4 fill-[#EF5B3B] text-[#EF5B3B]" />
              {snap.lives}
            </span>
            <span className="text-white/15">|</span>
            <span className="text-xs font-extrabold text-emerald-300">
              Wave {snap.wave}/{snap.totalWaves}
              {snap.waveActive && (
                <span className="ml-1.5 rounded bg-white/12 px-1.5 py-0.5 font-mono text-[10px] text-white">
                  {snap.enemiesRemaining} left
                </span>
              )}
            </span>
            <span className="hidden text-white/15 sm:inline">|</span>
            <span className="hidden font-mono text-xs font-bold text-slate-300 sm:inline">
              {snap.score} pts
            </span>
          </div>

          {/* Orbit & Sim Controls */}
          <div className="pointer-events-auto hud-panel flex items-center gap-1.5 rounded-2xl p-1.5">
            <button
              type="button"
              onClick={() => engineRef.current?.orbitBy(-0.35)}
              title="Rotate 3D Camera Left (Q)"
              className="rounded-lg bg-white/8 p-1.5 text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.orbitBy(0.35)}
              title="Rotate 3D Camera Right (E)"
              className="rounded-lg bg-white/8 p-1.5 text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <RotateCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleSpeed()}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-mono text-xs font-extrabold cursor-pointer ${
                snap.speed === 2 ? 'bg-[#F5B731] text-[#1A1204]' : 'bg-white/8 text-slate-200'
              }`}
            >
              <FastForward className="h-3.5 w-3.5" />
              {snap.speed}×
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="rounded-lg bg-white/8 p-1.5 text-slate-200 hover:bg-white/15 cursor-pointer"
              aria-label="Pause"
            >
              {snap.paused ? <Play className="h-4 w-4 text-emerald-400" /> : <Pause className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* DRAGON BOSS HP BANNER */}
        {snap.activeBoss && (
          <div className="pointer-events-none absolute top-16 left-1/2 w-72 -translate-x-1/2 rounded-2xl border-2 border-[#EF5B3B]/70 bg-[#1A0E0C]/90 px-4 py-2 backdrop-blur-sm">
            <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-[#FFB09E]">
              <span className="inline-flex items-center gap-1.5">
                <Skull className="h-3.5 w-3.5 text-[#EF5B3B]" />
                {snap.activeBoss.name}
              </span>
              <span className="font-mono">
                {snap.activeBoss.hp} / {snap.activeBoss.maxHp}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full bg-gradient-to-r from-[#EF5B3B] to-[#F5B731] transition-all"
                style={{ width: `${(snap.activeBoss.hp / snap.activeBoss.maxHp) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* METEOR AIM HINT */}
        {snap.meteorAiming && (
          <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 rounded-full bg-[#EF5B3B] px-4 py-1.5 font-display text-xs font-bold text-white shadow-lg">
            Click anywhere on the 3D terrain to drop Orbital Meteor!
          </div>
        )}

        {/* BOTTOM FLOATING ACTION DOCK */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-2">
          {/* Selected Tower Upgrade Inspector OR 4 Tower Build Bar */}
          {sel && selSpec ? (
            <div className="pointer-events-auto hud-panel flex flex-wrap items-center gap-3 rounded-2xl px-4 py-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold text-white">
                    {selSpec.name} Lv.{sel.level}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    DMG {sel.damage} · RNG {sel.range} · {sel.kills} kills
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Right-drag or Q/E to orbit 3D camera · Scroll to zoom
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {sel.level < 3 && (
                  <button
                    type="button"
                    disabled={snap.gold < sel.upgradeCost}
                    onClick={() => engineRef.current?.upgradeSelected()}
                    className="btn-game inline-flex items-center gap-1 rounded-xl bg-[#F5B731] px-3 py-1.5 text-xs font-extrabold text-[#1A1204] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUpCircle className="h-3.5 w-3.5" />
                    Lv.{sel.level + 1} ({sel.upgradeCost}g)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => engineRef.current?.cycleSelectedTarget()}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  <Crosshair className="h-3.5 w-3.5 text-sky-300" />
                  {sel.targetMode.toUpperCase()}
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.sellSelected()}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#EF5B3B]/45 bg-[#EF5B3B]/20 px-2.5 py-1.5 text-xs font-bold text-[#FFB09E] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />+{sel.sellRefund}g
                </button>
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto hud-panel flex flex-wrap items-center gap-1.5 rounded-2xl p-1.5">
              {TOWER_KINDS.map((kind) => {
                const sp = TOWER_SPECS[kind];
                const active = buildKind === kind;
                const affordable = snap.gold >= sp.cost;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => selectBuild(kind)}
                    className={`rounded-xl border-2 px-3 py-1.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-[#F5B731] bg-[#F5B731]/20'
                        : 'border-white/10 bg-white/5 hover:bg-white/10'
                    } ${!affordable ? 'opacity-55' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-white">{sp.name}</span>
                      <span className="font-mono text-[11px] font-extrabold text-[#FFD97D]">
                        {sp.cost}g
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      [{sp.hotkey}] {sp.role}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Right Action Buttons: Quiz Gold, Meteor Strike, Launch Wave */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openQuiz}
              className="btn-game inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#FDE68A] bg-[#F5B731] px-4 py-2.5 font-display text-xs font-bold text-[#1A1204] shadow-[0_4px_0_#9A5F0C] cursor-pointer"
            >
              <BookOpenCheck className="h-4 w-4" />
              Quiz Gold (+{nextGoldPreview}g) [G]
            </button>

            <button
              type="button"
              disabled={snap.meteorCharges <= 0}
              onClick={() => engineRef.current?.toggleMeteorAim()}
              className={`btn-game inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 font-display text-xs font-bold cursor-pointer ${
                snap.meteorCharges > 0
                  ? 'animate-pulse-gold bg-[#EF5B3B] text-white shadow-[0_4px_0_#991B1B]'
                  : 'hud-panel text-slate-500 cursor-not-allowed'
              }`}
              title="Earn 1 Meteor Charge every 3 correct Cambridge answers!"
            >
              <Flame className="h-4 w-4" />
              3D Meteor ({snap.meteorCharges})
            </button>

            {!snap.waveActive && !snap.gameOver && (
              <button
                type="button"
                onClick={() => engineRef.current?.startNextWave()}
                className="btn-game inline-flex items-center gap-1.5 rounded-2xl bg-[#22C55E] px-4 py-2.5 font-display text-xs font-bold text-[#072011] shadow-[0_4px_0_#15803D] cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Send Wave {snap.wave + 1}
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-center text-xs text-slate-400">
        Click any glowing <strong className="text-slate-200">3D stone pedestal</strong> to build or upgrade ·{' '}
        <strong className="text-slate-200">Right-drag</strong> or <kbd className="rounded bg-white/10 px-1 font-mono">Q/E</kbd> to orbit camera ·{' '}
        <strong className="text-slate-200">Scroll</strong> to zoom · Answer 3 Cambridge questions in a row to charge <strong className="text-[#FF9B85]">3D Orbital Meteor</strong>!
      </p>

      {activeQuiz && (
        <QuizModal
          question={activeQuiz}
          streak={streak}
          title="Bastion Treasury Quiz"
          rewardPreview={`+${nextGoldPreview}g Gold`}
          onAnswered={handleQuizAnswered}
          onContinue={closeQuiz}
          onCancel={closeQuiz}
        />
      )}
    </div>
  );
}
