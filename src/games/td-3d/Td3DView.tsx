import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  BookOpen,
  CheckCircle2,
  Coins,
  Crosshair,
  Diamond,
  FastForward,
  Flag,
  Heart,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Skull,
  Trash2,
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
import { sfx } from '../../utils/audio';
import { QuizModal } from '../../components/QuizModal';
import {
  ArcherTowerSvg,
  CannonTowerSvg,
  FrostTowerSvg,
  MeteorEmblemSvg,
  StormTowerSvg,
} from '../../components/GameIcons';
import {
  STARTING_GOLD,
  STARTING_LIVES,
  TD_BIOMES,
  TOTAL_WAVES,
  TOWER_SPECS,
  type BiomeId,
  type TowerKind,
} from './constants';
import { Td3DEngine, type FloatingTextEvent, type Td3DSnapshot } from './Td3DEngine';

interface Td3DViewProps {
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
  meteorProgress: 0,
  meteorAiming: false,
  gameOver: false,
  victory: false,
  selectedTower: null,
};

const TOWER_KINDS: TowerKind[] = ['archer', 'ice', 'cannon', 'lightning'];

function renderTowerArt(kind: TowerKind) {
  if (kind === 'archer') return <ArcherTowerSvg className="h-9 w-9" />;
  if (kind === 'ice') return <FrostTowerSvg className="h-9 w-9" />;
  if (kind === 'cannon') return <CannonTowerSvg className="h-9 w-9" />;
  return <StormTowerSvg className="h-9 w-9" />;
}

export function Td3DView({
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
}: Td3DViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Td3DEngine | null>(null);
  const deckRef = useRef(new RandomQuestionDeck(pool, subject, grade, weakSpotOnly));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [biomeId, setBiomeId] = useState<BiomeId>('valley');
  const [snap, setSnap] = useState<Td3DSnapshot>(INITIAL_SNAP);
  const [buildKind, setBuildKind] = useState<TowerKind>('archer');
  const [activeQuiz, setActiveQuiz] = useState<ShuffledQuestion | null>(null);
  const [streak, setStreak] = useState(0);
  const [floatTexts, setFloatTexts] = useState<FloatingTextEvent[]>([]);

  const statsRef = useRef({
    answered: 0,
    correct: 0,
    streak: 0,
    maxStreak: 0,
    missed: [] as Question[],
    newlyMasteredIds: [] as string[],
  });

  const pushFloatText = useCallback((ev: FloatingTextEvent) => {
    setFloatTexts((prev) => [...prev.slice(-10), ev]);
    window.setTimeout(() => {
      setFloatTexts((prev) => prev.filter((item) => item.id !== ev.id));
    }, 850);
  }, []);

  const gradeMeta = GRADE_MAP[grade];
  const diffMeta = DIFFICULTY_MAP[difficulty];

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
        yearTier: gradeMeta.tier,
        grade,
        difficulty,
        deckTitle,
        weakSpotOnly,
        victory: finalSnap.victory,
        score: finalSnap.score,
        xpEarned: Math.round((wavesCleared * 25 + (finalSnap.victory ? 160 : 30)) * diffMeta.xpMultiplier),
        coinsEarned: Math.round(
          (wavesCleared * 12 + (finalSnap.victory ? 90 : 20)) * diffMeta.coinMultiplier
        ),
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
    [deckTitle, grade, gradeMeta.tier, onComplete, subject, weakSpotOnly]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new Td3DEngine(canvas, biomeId, setSnap, handleEngineEnd, pushFloatText);
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [biomeId, handleEngineEnd, pushFloatText]);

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
        activeQuiz.source.isProcedural,
        activeQuiz.source
      );
      if (newlyMastered) s.newlyMasteredIds.push(activeQuiz.source.id);

      const gold = 50 + Math.min(s.streak - 1, 5) * 10;
      const res = engineRef.current?.addQuizReward(gold, 65 + s.streak * 15, true);
      sfx.correct(s.streak);
      return {
        rewardLabel: res?.meteorEarned
          ? `+${gold}g · Orbital Meteor CHARGED!`
          : `+${gold}g Gold · +1 Meteor Crystal`,
      };
    } else {
      s.streak = 0;
      setStreak(0);
      s.missed.push(activeQuiz.source);
      onAnswerRecorded(
        activeQuiz.source.id,
        false,
        0,
        activeQuiz.source.isProcedural,
        activeQuiz.source
      );
      sfx.wrong();
      engineRef.current?.addQuizReward(12, 0, false);
      return { rewardLabel: '+12g · Added to Weak-Spot Queue' };
    }
  };

  const nextGoldPreview = 50 + Math.min(streak, 5) * 10;
  const sel = snap.selectedTower;
  const selSpec = sel ? TOWER_SPECS[sel.kind] : null;
  const subj = SUBJECT_MAP[subject];

  return (
    <div className="relative h-[calc(100vh-54px)] w-full overflow-hidden">
      {/* FULL-VIEWPORT 3D FLOATING ISLAND */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* FLOATING DAMAGE & GOLD POPUPS */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {floatTexts.map((ft) => (
          <div
            key={ft.id}
            className="animate-float-text absolute font-display text-sm font-bold drop-shadow-[0_2px_2px_rgba(255,255,255,0.95)]"
            style={{ left: `${ft.xPct}%`, top: `${ft.yPct}%`, color: ft.color }}
          >
            {ft.text}
          </div>
        ))}
      </div>

      {/* TOP FLOATING WARM LIGHT HUD (Matches Reference Image 4!) */}
      <div className="pointer-events-none absolute inset-x-4 top-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="hud-light btn-tactile inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Play
          </button>

          <div className="hud-light flex items-center gap-3 rounded-xl px-4 py-2 tabular-nums text-xs font-extrabold text-slate-800">
            <span className="inline-flex items-center gap-1 text-amber-700">
              <Coins className="h-4 w-4 text-amber-500" />
              {snap.gold}g
            </span>
            <span className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-1 text-rose-600">
              <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
              {snap.lives}
            </span>
            <span className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-1 text-slate-900">
              <Flag className="h-3.5 w-3.5 text-rose-500" />
              Wave {snap.wave}/{snap.totalWaves}
            </span>
            <span className="text-slate-300">·</span>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${subj.pillBgClass} ${subj.pillTextClass}`}>
              {gradeMeta.label} {subj.shortName}
            </span>
          </div>
        </div>

        {/* Center Biome Switcher Pill */}
        <div className="pointer-events-auto hud-light flex items-center gap-1 rounded-full p-1">
          {TD_BIOMES.map((b) => {
            const active = biomeId === b.id;
            return (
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
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  active ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {active && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                {b.name}
              </button>
            );
          })}
        </div>

        {/* Right Camera & Speed Controls */}
        <div className="pointer-events-auto hud-light flex items-center gap-1 rounded-xl p-1">
          <button
            type="button"
            onClick={() => engineRef.current?.orbitBy(-0.35)}
            title="Orbit Left (Q)"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.orbitBy(0.35)}
            title="Orbit Right (E)"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.toggleSpeed()}
            title="Toggle 1x / 2x Speed"
            className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-1 tabular-nums text-xs font-extrabold cursor-pointer ${
              snap.speed === 2 ? 'bg-amber-400 text-slate-900' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FastForward className="h-3.5 w-3.5" />
            {snap.speed}×
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            title="Pause / Resume (Space)"
            className="rounded-lg p-1.5 text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {snap.paused ? (
              <Play className="h-3.5 w-3.5 fill-emerald-600 text-emerald-600" />
            ) : (
              <Pause className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* DRAGON BOSS HP BANNER */}
      {snap.activeBoss && (
        <div className="pointer-events-none absolute top-16 left-1/2 w-80 -translate-x-1/2 hud-light rounded-2xl px-4 py-2">
          <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-rose-700">
            <span className="inline-flex items-center gap-1.5">
              <Skull className="h-3.5 w-3.5 text-rose-600" />
              {snap.activeBoss.name}
            </span>
            <span className="tabular-nums">
              {snap.activeBoss.hp} / {snap.activeBoss.maxHp}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all"
              style={{ width: `${(snap.activeBoss.hp / snap.activeBoss.maxHp) * 100}%` }}
            />
          </div>
        </div>
      )}

      {snap.meteorAiming && (
        <div className="pointer-events-none absolute top-18 left-1/2 -translate-x-1/2 rounded-full bg-rose-600 px-4 py-1.5 font-display text-xs font-bold text-white shadow-lg">
          Click anywhere on the island to drop the Orbital Meteor!
        </div>
      )}

      {/* BOTTOM TACTILE WARM LIGHT DOCK (Matches Reference Image 4!) */}
      <div className="pointer-events-none absolute inset-x-4 bottom-7 flex flex-wrap items-end justify-between gap-3">
        {sel && selSpec ? (
          <div className="pointer-events-auto hud-light flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3">
            {renderTowerArt(sel.kind)}
            <div>
              <div className="font-display text-sm font-bold text-slate-900">
                {selSpec.name} Lv.{sel.level}
              </div>
              <div className="tabular-nums text-xs font-semibold text-slate-500">
                DMG {sel.damage} · RNG {sel.range} · {sel.kills} KO
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {sel.level < 3 && (
                <button
                  type="button"
                  disabled={snap.gold < sel.upgradeCost}
                  onClick={() => engineRef.current?.upgradeSelected()}
                  className="btn-tactile btn-primary-gold inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  <ArrowUpCircle className="h-3.5 w-3.5" />
                  Lv.{sel.level + 1} ({sel.upgradeCost}g)
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.cycleSelectedTarget()}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Crosshair className="h-3.5 w-3.5 text-blue-600" />
                {sel.targetMode.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.sellSelected()}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />+{sel.sellRefund}g
              </button>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto flex items-end gap-2.5">
            {TOWER_KINDS.map((kind) => {
              const sp = TOWER_SPECS[kind];
              const active = buildKind === kind;
              const affordable = snap.gold >= sp.cost;
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => selectBuild(kind)}
                  title={`${sp.name} (${sp.cost}g) — ${sp.role}`}
                  className={`btn-tactile relative flex h-[96px] w-[84px] flex-col items-center justify-between rounded-2xl border-2 border-b-4 bg-white px-2 pt-2.5 pb-2 text-center shadow-md transition cursor-pointer ${
                    active
                      ? '-translate-y-1 border-blue-600 ring-2 ring-blue-100'
                      : 'border-slate-200 hover:border-slate-300'
                  } ${!affordable ? 'opacity-55' : ''}`}
                >
                  <span className="absolute top-1.5 right-2 tabular-nums text-[10px] font-bold text-slate-400">
                    [{sp.hotkey}]
                  </span>
                  <div className="mt-0.5 flex h-10 w-10 items-center justify-center">
                    {renderTowerArt(kind)}
                  </div>
                  <div>
                    <div className="font-display text-xs font-bold leading-tight text-slate-900">
                      {sp.name.split(' ')[0]}
                    </div>
                    <div className="tabular-nums text-[11px] font-bold text-slate-500">
                      {sp.cost}g
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Right: Send Wave + Quiz Gold + 3-Crystal Meteor */}
        <div className="pointer-events-auto flex flex-wrap items-end gap-2.5">
          {!snap.waveActive && !snap.gameOver && (
            <button
              type="button"
              onClick={() => engineRef.current?.startNextWave()}
              className="btn-tactile btn-primary-emerald inline-flex h-[56px] items-center gap-2 rounded-2xl px-5 font-display text-sm font-bold cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Send Wave {snap.wave + 1}
            </button>
          )}

          <button
            type="button"
            onClick={openQuiz}
            className="btn-tactile btn-primary-gold inline-flex h-[56px] items-center gap-2.5 rounded-2xl px-5 font-display text-sm font-bold cursor-pointer"
          >
            <BookOpen className="h-5 w-5" />
            <div className="text-left leading-tight">
              <div>Quiz Gold</div>
              <div className="tabular-nums text-[11px] font-extrabold opacity-80">
                +{nextGoldPreview}g [G]
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={snap.meteorCharges <= 0}
            onClick={() => engineRef.current?.toggleMeteorAim()}
            title="Answer 3 consecutive Cambridge questions right to charge an Orbital Meteor [M]"
            className={`btn-tactile flex h-[56px] items-center gap-2.5 rounded-2xl border-2 border-b-4 bg-white px-4 text-left shadow-md cursor-pointer ${
              snap.meteorCharges > 0
                ? 'border-blue-500 animate-pulse-soft'
                : 'border-slate-200 opacity-90 disabled:cursor-not-allowed'
            }`}
          >
            <MeteorEmblemSvg className="h-8 w-8 shrink-0" />
            <div>
              <div className="font-display text-xs font-bold text-slate-900">
                Meteor <span className="text-slate-400">[M]</span>
              </div>
              <div className="mt-0.5 flex items-center gap-1">
                {[0, 1, 2].map((idx) => {
                  const lit = snap.meteorCharges > 0 || idx < snap.meteorProgress;
                  return (
                    <Diamond
                      key={idx}
                      className={`h-3.5 w-3.5 ${
                        lit ? 'fill-sky-500 text-sky-600' : 'fill-slate-100 text-slate-300'
                      }`}
                    />
                  );
                })}
                {snap.meteorCharges > 0 && (
                  <span className="ml-1 rounded-full bg-blue-600 px-1.5 text-[10px] font-extrabold text-white">
                    ×{snap.meteorCharges}
                  </span>
                )}
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Subtle Grounded Hint */}
      <div className="pointer-events-none absolute inset-x-0 bottom-1.5 text-center text-[11px] font-semibold text-slate-700 drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]">
        Click glowing stone pedestal to build/upgrade · Right-drag to orbit camera · Answer 3 Cambridge questions for 3D Meteor!
      </div>

      {activeQuiz && (
        <QuizModal
          question={activeQuiz}
          streak={streak}
          title={`Tower Defense Quiz · ${diffMeta.label}`}
          rewardPreview={`+${nextGoldPreview}g Gold`}
          difficulty={difficulty}
          onAnswered={handleQuizAnswered}
          onContinue={closeQuiz}
          onCancel={closeQuiz}
        />
      )}
    </div>
  );
}
