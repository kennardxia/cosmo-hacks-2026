import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  BookOpenCheck,
  Coins,
  Crosshair,
  Diamond,
  FastForward,
  Flame,
  Heart,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Skull,
  Snowflake,
  Target,
  Trash2,
  Zap,
} from 'lucide-react';
import type { GameSessionResult, PlayerProgress, Question, SubjectId, YearTierId } from '../../types';
import { SUBJECT_MAP, YEAR_TIER_MAP } from '../../config/subjects';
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
import { Td3DEngine, type FloatingTextEvent, type Td3DSnapshot } from './Td3DEngine';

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
  meteorProgress: 0,
  meteorAiming: false,
  gameOver: false,
  victory: false,
  selectedTower: null,
};

const TOWER_KINDS: TowerKind[] = ['archer', 'ice', 'cannon', 'lightning'];

const TOWER_ICONS: Record<TowerKind, typeof Target> = {
  archer: Target,
  ice: Snowflake,
  cannon: Flame,
  lightning: Zap,
};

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
        activeQuiz.source.isProcedural
      );
      if (newlyMastered) s.newlyMasteredIds.push(activeQuiz.source.id);

      const gold = 50 + Math.min(s.streak - 1, 5) * 10;
      const res = engineRef.current?.addQuizReward(gold, 65 + s.streak * 15, true);
      sfx.correct(s.streak);
      return {
        rewardLabel: res?.meteorEarned
          ? `+${gold}g · 3-Crystal Orbital Meteor CHARGED!`
          : `+${gold}g Gold · +1 Meteor Crystal`,
      };
    } else {
      s.streak = 0;
      setStreak(0);
      if (!activeQuiz.source.isProcedural) s.missed.push(activeQuiz.source);
      onAnswerRecorded(activeQuiz.source.id, false, 0, activeQuiz.source.isProcedural);
      sfx.wrong();
      engineRef.current?.addQuizReward(12, 0, false);
      return { rewardLabel: '+12g · Added to Weak-Spot Queue' };
    }
  };

  const nextGoldPreview = 50 + Math.min(streak, 5) * 10;
  const sel = snap.selectedTower;
  const selSpec = sel ? TOWER_SPECS[sel.kind] : null;
  const sylCode = SUBJECT_MAP[subject].syllabuses[yearTier].code;
  const pathwayLabel = YEAR_TIER_MAP[yearTier].pathwayName;

  return (
    <div className="relative h-[calc(100vh-46px)] w-full overflow-hidden">
      {/* FULL-VIEWPORT 3D FLOATING ISLAND CANVAS */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* FLOATING 3D-PROJECTED DAMAGE & GOLD POPUPS */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {floatTexts.map((ft) => (
          <div
            key={ft.id}
            className="animate-float-text absolute font-display text-sm font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
            style={{ left: `${ft.xPct}%`, top: `${ft.yPct}%`, color: ft.color }}
          >
            {ft.text}
          </div>
        ))}
      </div>

      {/* TOP FLOATING HUD BAR */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="hud-panel btn-game inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/15 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Hub
          </button>

          <div className="hud-panel flex items-center gap-2.5 rounded-xl px-3 py-1.5">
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
                <span className="ml-1.5 rounded bg-white/15 px-1.5 py-0.2 font-mono text-[10px] text-white">
                  {snap.enemiesRemaining}
                </span>
              )}
            </span>
            <span className="hidden text-white/15 sm:inline">|</span>
            <span className="hidden rounded bg-[#F5B731]/20 px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#FFD97D] sm:inline">
              {pathwayLabel} {SUBJECT_MAP[subject].shortName} {sylCode}
            </span>
          </div>
        </div>

        {/* Right: Biome Switcher + Camera & Speed Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="hud-panel flex items-center gap-1 rounded-xl p-1">
            <MapPin className="ml-1 h-3.5 w-3.5 text-[#F5B731]" />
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
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                  biomeId === b.id
                    ? 'bg-[#22C55E] text-[#072011]'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>

          <div className="hud-panel flex items-center gap-1 rounded-xl p-1">
            <button
              type="button"
              onClick={() => engineRef.current?.orbitBy(-0.35)}
              title="Orbit Camera Left (Q)"
              className="rounded-lg bg-white/8 p-1.5 text-slate-200 hover:bg-white/18 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.orbitBy(0.35)}
              title="Orbit Camera Right (E)"
              className="rounded-lg bg-white/8 p-1.5 text-slate-200 hover:bg-white/18 cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleSpeed()}
              title="Toggle 1x / 2x Speed"
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-xs font-extrabold cursor-pointer ${
                snap.speed === 2 ? 'bg-[#F5B731] text-[#1A1204]' : 'bg-white/8 text-slate-200'
              }`}
            >
              <FastForward className="h-3.5 w-3.5" />
              {snap.speed}×
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              title="Pause / Resume (Space)"
              className="rounded-lg bg-white/8 p-1.5 text-slate-200 hover:bg-white/18 cursor-pointer"
            >
              {snap.paused ? (
                <Play className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Pause className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* WINGED DRAGON BOSS HP BANNER */}
      {snap.activeBoss && (
        <div className="pointer-events-none absolute top-16 left-1/2 w-80 -translate-x-1/2 rounded-2xl border-2 border-[#EF5B3B]/75 bg-[#1B0D0B]/90 px-4 py-2 backdrop-blur-sm">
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

      {/* METEOR TARGETING BANNER */}
      {snap.meteorAiming && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 rounded-full border border-orange-300/60 bg-[#EF5B3B] px-4 py-1.5 font-display text-xs font-bold text-white shadow-xl">
          Click anywhere on the 3D Island to call down the Orbital Meteor!
        </div>
      )}

      {/* BOTTOM FLOATING STUDIO DOCK: CLEAN SVG TOWER CARDS + 3-CRYSTAL METEOR + QUIZ GOLD */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-2">
        {sel && selSpec ? (
          <div className="pointer-events-auto hud-panel flex flex-wrap items-center gap-3 rounded-2xl px-4 py-2.5">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold text-white">
                  {selSpec.name} Lv.{sel.level}
                </span>
                <span className="font-mono text-[11px] text-slate-300">
                  DMG {sel.damage} · RNG {sel.range} · {sel.kills} KO
                </span>
              </div>
              <div className="text-[10px] text-slate-400">
                Right-drag or Q/E to orbit · Scroll to zoom
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {sel.level < 3 && (
                <button
                  type="button"
                  disabled={snap.gold < sel.upgradeCost}
                  onClick={() => engineRef.current?.upgradeSelected()}
                  title={`Upgrade to Lv.${sel.level + 1}: DMG ${sel.nextDamage}, RNG ${sel.nextRange}`}
                  className="btn-game inline-flex items-center gap-1 rounded-xl bg-[#F5B731] px-3 py-1.5 text-xs font-extrabold text-[#1A1204] disabled:opacity-40 cursor-pointer"
                >
                  <ArrowUpCircle className="h-3.5 w-3.5" />
                  Lv.{sel.level + 1} ({sel.upgradeCost}g)
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.cycleSelectedTarget()}
                title="Switch tower target priority"
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
              >
                <Crosshair className="h-3.5 w-3.5 text-sky-300" />
                {sel.targetMode.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.sellSelected()}
                title="Sell tower for 70% gold refund"
                className="inline-flex items-center gap-1 rounded-xl border border-[#EF5B3B]/45 bg-[#EF5B3B]/20 px-2.5 py-1.5 text-xs font-bold text-[#FFB09E] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />+{sel.sellRefund}g
              </button>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto hud-panel flex items-center gap-1.5 rounded-2xl p-1.5">
            {TOWER_KINDS.map((kind) => {
              const sp = TOWER_SPECS[kind];
              const Icon = TOWER_ICONS[kind];
              const active = buildKind === kind;
              const affordable = snap.gold >= sp.cost;
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => selectBuild(kind)}
                  title={`${sp.name} (${sp.cost}g) — ${sp.role} · Lv1 DMG ${sp.levels[0].damage}, Range ${sp.levels[0].range}`}
                  className={`group relative flex items-center gap-2 rounded-xl border-2 px-3 py-2 transition cursor-pointer ${
                    active
                      ? 'border-[#F5B731] bg-[#F5B731]/22'
                      : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
                  } ${!affordable ? 'opacity-50' : ''}`}
                >
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15"
                    style={{ backgroundColor: `${sp.accentHex}28`, color: sp.accentHex }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="text-left">
                    <div className="font-display text-xs font-bold text-white leading-none">
                      {sp.name.split(' ')[0]}
                    </div>
                    <div className="mt-1 font-mono text-[11px] font-extrabold text-[#FFD97D]">
                      {sp.cost}g{' '}
                      <span className="text-[9px] text-slate-400">[{sp.hotkey}]</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Right: Quiz Gold + 3-Crystal Orbital Meteor Charge Bar + Launch Wave */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openQuiz}
            title="Answer a Cambridge question to earn Gold and charge Orbital Meteor crystals"
            className="btn-game inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#FDE68A] bg-[#F5B731] px-4 py-2.5 font-display text-xs font-bold text-[#1A1204] shadow-[0_4px_0_#9A5F0C] cursor-pointer"
          >
            <BookOpenCheck className="h-4 w-4" />
            Quiz Gold (+{nextGoldPreview}g) [G]
          </button>

          {/* 3-Crystal Orbital Meteor Charge Dock */}
          <div className="hud-panel flex items-center gap-2 rounded-2xl px-3 py-1.5">
            <div className="flex items-center gap-1" title="Answer 3 consecutive questions right to charge 1 Orbital Meteor">
              {[0, 1, 2].map((idx) => {
                const lit = snap.meteorCharges > 0 || idx < snap.meteorProgress;
                return (
                  <Diamond
                    key={idx}
                    className={`h-4 w-4 transition-all ${
                      lit
                        ? 'fill-[#F97316] text-[#FDE047] drop-shadow-[0_0_6px_rgba(249,115,22,0.85)]'
                        : 'fill-white/10 text-white/25'
                    }`}
                  />
                );
              })}
            </div>
            <button
              type="button"
              disabled={snap.meteorCharges <= 0}
              onClick={() => engineRef.current?.toggleMeteorAim()}
              title="Drop a 3D Orbital Meteor on any spot on the island (Key: M)"
              className={`btn-game inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-display text-xs font-bold cursor-pointer ${
                snap.meteorCharges > 0
                  ? 'animate-pulse-gold bg-[#EF5B3B] text-white shadow-[0_3px_0_#991B1B]'
                  : 'bg-white/8 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Meteor ({snap.meteorCharges})
            </button>
          </div>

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
