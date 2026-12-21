import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  BookOpen,
  Coins,
  Crosshair,
  FastForward,
  Heart,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Skull,
  Trash2,
  Zap,
} from 'lucide-react';
import type { GameSessionResult, PlayerProgress, Question, SubjectId, YearTierId } from '../../types';
import { SUBJECT_MAP, YEAR_TIER_MAP } from '../../config/subjects';
import { RandomQuestionDeck, type ShuffledQuestion } from '../../utils/quizPicker';
import { sfx } from '../../utils/audio';
import { QuizModal } from '../../components/QuizModal';
import {
  ArcherTowerSvg,
  CannonTowerSvg,
  CrestShieldIcon,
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

function renderTowerArt(kind: TowerKind) {
  if (kind === 'archer') return <ArcherTowerSvg className="h-10 w-10" />;
  if (kind === 'ice') return <FrostTowerSvg className="h-10 w-10" />;
  if (kind === 'cannon') return <CannonTowerSvg className="h-10 w-10" />;
  return <StormTowerSvg className="h-10 w-10" />;
}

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
          ? `+${gold}g · 3D Orbital Meteor CHARGED!`
          : `+${gold}g Gold · +1 Meteor Charge`,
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
  const subj = SUBJECT_MAP[subject];
  const yearMeta = YEAR_TIER_MAP[yearTier];
  const sylCode = subj.syllabuses[yearTier].code;

  return (
    <div className="relative h-[calc(100vh-48px)] w-full overflow-hidden">
      {/* FULL-VIEWPORT 3D FLOATING ISLAND CANVAS */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* FLOATING 3D-PROJECTED DAMAGE & GOLD POPUPS */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {floatTexts.map((ft) => (
          <div
            key={ft.id}
            className="animate-float-text absolute font-display text-sm font-bold drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)]"
            style={{ left: `${ft.xPct}%`, top: `${ft.yPct}%`, color: ft.color }}
          >
            {ft.text}
          </div>
        ))}
      </div>

      {/* TOP HUD: LEFT CREST STATS CARD + RIGHT CAMERA/SPEED ICON ROW & 3-BIOME BAR */}
      <div className="pointer-events-none absolute inset-x-3.5 top-3 flex items-start justify-between gap-3">
        {/* Left: Sculpted Bastion Shield Title & Stats Card (Matches Reference Image 1) */}
        <div className="pointer-events-auto fantasy-panel rounded-2xl px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CrestShieldIcon className="h-9 w-9 shrink-0 drop-shadow" />
              <div>
                <div className="font-display text-base font-bold leading-tight text-[#FAF6EC]">
                  Bastion 3D Tower Defense
                </div>
                <div className="text-[11px] font-semibold text-slate-300">
                  {subj.name} · {yearMeta.label} ({yearMeta.pathwayName} {subj.shortName} {sylCode})
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onExit}
              title="Back to Studio Launcher"
              className="btn-game inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/30 px-2 py-1 text-[11px] font-bold text-slate-200 hover:border-[#F5C451]/60 hover:text-[#FCE38A] cursor-pointer"
            >
              <ArrowLeft className="h-3 w-3" />
              Hub
            </button>
          </div>

          <div className="mt-2 flex items-center gap-3 border-t border-white/12 pt-2 tabular-nums text-xs font-extrabold">
            <span className="inline-flex items-center gap-1 text-[#FCE38A]">
              <Coins className="h-3.5 w-3.5 text-[#F5C451]" />
              {snap.gold}g
            </span>
            <span className="text-white/20">|</span>
            <span className="inline-flex items-center gap-1 text-[#FFA08B]">
              <Heart className="h-3.5 w-3.5 fill-[#EF5B3B] text-[#EF5B3B]" />
              {snap.lives}
            </span>
            <span className="text-white/20">|</span>
            <span className="text-white">
              Wave {snap.wave}/{snap.totalWaves}
              {snap.waveActive && (
                <span className="ml-1 text-emerald-300">({snap.enemiesRemaining} left)</span>
              )}
            </span>
            <span className="text-white/20">|</span>
            <span className="text-slate-200">{snap.score} pts</span>
          </div>
        </div>

        {/* Right: 4 Square Utility Controls Stacked Over 3-Biome Switcher (Matches Reference Image 1) */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => engineRef.current?.orbitBy(-0.35)}
              title="Orbit Camera Left (Q)"
              className="fantasy-panel btn-game flex h-9 w-9 items-center justify-center rounded-xl text-slate-100 hover:border-[#F5C451] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              title="Pause / Resume (Space)"
              className="fantasy-panel btn-game flex h-9 w-9 items-center justify-center rounded-xl text-slate-100 hover:border-[#F5C451] cursor-pointer"
            >
              {snap.paused ? (
                <Play className="h-4 w-4 fill-emerald-400 text-emerald-400" />
              ) : (
                <Pause className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleSpeed()}
              title="Toggle 1x / 2x Battle Speed"
              className={`btn-game flex h-9 items-center gap-0.5 rounded-xl px-2.5 tabular-nums text-xs font-extrabold cursor-pointer ${
                snap.speed === 2
                  ? 'btn-gold-embossed'
                  : 'fantasy-panel text-slate-100 hover:border-[#F5C451]'
              }`}
            >
              <FastForward className="h-3.5 w-3.5" />
              {snap.speed}×
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.orbitBy(0.35)}
              title="Orbit Camera Right (E)"
              className="fantasy-panel btn-game flex h-9 w-9 items-center justify-center rounded-xl text-slate-100 hover:border-[#F5C451] cursor-pointer"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </div>

          <div className="fantasy-panel flex items-center gap-0.5 rounded-xl p-1">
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
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  biomeId === b.id
                    ? 'bg-[#2C524A] text-[#FCE38A] ring-1 ring-[#F5C451]/60'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* WINGED DRAGON BOSS HP BANNER */}
      {snap.activeBoss && (
        <div className="pointer-events-none absolute top-4 left-1/2 w-80 -translate-x-1/2 fantasy-plaque rounded-xl px-4 py-2">
          <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-[#FFE4D9]">
            <span className="inline-flex items-center gap-1.5">
              <Skull className="h-3.5 w-3.5 text-[#EF5B3B]" />
              {snap.activeBoss.name}
            </span>
            <span className="tabular-nums">
              {snap.activeBoss.hp} / {snap.activeBoss.maxHp}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full border border-[#D7A647]/60 bg-black/50">
            <div
              className="h-full bg-gradient-to-r from-[#B91C1C] via-[#EF5B3B] to-[#F5C451] transition-all"
              style={{ width: `${(snap.activeBoss.hp / snap.activeBoss.maxHp) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* METEOR TARGETING BANNER */}
      {snap.meteorAiming && (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 rounded-full border-2 border-[#FCE38A] bg-[#B91C1C] px-4 py-1.5 font-display text-xs font-bold text-white shadow-xl">
          Click anywhere on the 3D Island to rain down the 3D Orbital Meteor!
        </div>
      )}

      {/* BOTTOM STUDIO DOCK: 4 TALL ILLUSTRATED TOWER CARDS + EMBOSSED GOLD QUIZ CTA + 3D METEOR */}
      <div className="pointer-events-none absolute inset-x-3.5 bottom-9 flex flex-wrap items-end justify-between gap-3">
        {sel && selSpec ? (
          <div className="pointer-events-auto fantasy-panel flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3">
            {renderTowerArt(sel.kind)}
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold text-[#FAF6EC]">
                  {selSpec.name} Lv.{sel.level}
                </span>
                <span className="tabular-nums text-xs font-semibold text-slate-300">
                  DMG {sel.damage} · RNG {sel.range} · {sel.kills} KO
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Click ground to deselect · Upgrade to Lv.3 for maximum range &amp; power
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {sel.level < 3 && (
                <button
                  type="button"
                  disabled={snap.gold < sel.upgradeCost}
                  onClick={() => engineRef.current?.upgradeSelected()}
                  className="btn-game btn-gold-embossed inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                >
                  <ArrowUpCircle className="h-3.5 w-3.5" />
                  Lv.{sel.level + 1} ({sel.upgradeCost}g)
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.cycleSelectedTarget()}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-black/30 px-2.5 py-1.5 text-xs font-bold text-slate-100 hover:border-[#F5C451] cursor-pointer"
              >
                <Crosshair className="h-3.5 w-3.5 text-sky-300" />
                {sel.targetMode.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.sellSelected()}
                className="inline-flex items-center gap-1 rounded-xl border border-[#EF5B3B]/50 bg-[#EF5B3B]/20 px-2.5 py-1.5 text-xs font-bold text-[#FFB09E] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />+{sel.sellRefund}g
              </button>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto flex items-end gap-2">
            {TOWER_KINDS.map((kind) => {
              const sp = TOWER_SPECS[kind];
              const active = buildKind === kind;
              const affordable = snap.gold >= sp.cost;
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => selectBuild(kind)}
                  title={`${sp.name} (${sp.cost}g) — ${sp.role} · Lv1 DMG ${sp.levels[0].damage}, Range ${sp.levels[0].range}`}
                  className={`btn-game relative flex h-[106px] w-[96px] flex-col items-center justify-between rounded-2xl px-1.5 pt-3 pb-2 text-center transition cursor-pointer ${
                    active ? 'game-slot-card-active -translate-y-1' : 'game-slot-card hover:border-[#D7A647]/65'
                  } ${!affordable ? 'opacity-55' : ''}`}
                >
                  <span className="absolute top-1.5 left-2 tabular-nums text-[10px] font-bold text-slate-300/90">
                    [{sp.hotkey}]
                  </span>
                  <div className="mt-0.5 flex h-11 w-11 items-center justify-center">
                    {renderTowerArt(kind)}
                  </div>
                  <div>
                    <div className="whitespace-nowrap font-display text-[10.5px] font-bold leading-tight text-[#FAF6EC]">
                      {sp.name}
                    </div>
                    <div className="mt-0.5 tabular-nums text-[11px] font-extrabold text-[#FCE38A]">
                      {sp.cost}g
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Right: Embossed Gold Quiz CTA + 3D Meteor Charge Card + Send Wave */}
        <div className="pointer-events-auto flex flex-wrap items-end gap-2.5">
          {!snap.waveActive && !snap.gameOver && (
            <button
              type="button"
              onClick={() => engineRef.current?.startNextWave()}
              className="btn-game btn-emerald-embossed inline-flex h-[54px] items-center gap-2 rounded-2xl px-4 font-display text-sm font-bold cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Send Wave {snap.wave + 1}
            </button>
          )}

          <button
            type="button"
            onClick={openQuiz}
            title="Answer a Cambridge question to earn Gold and charge the 3D Orbital Meteor!"
            className="btn-game btn-gold-embossed inline-flex h-[54px] items-center gap-2 rounded-2xl px-5 font-display text-sm font-bold cursor-pointer"
          >
            <BookOpen className="h-4.5 w-4.5" />
            Quiz Gold (+{nextGoldPreview}g) [G]
          </button>

          {/* 3D Meteor Charge Card (Matches Reference Image 1!) */}
          <button
            type="button"
            disabled={snap.meteorCharges <= 0}
            onClick={() => engineRef.current?.toggleMeteorAim()}
            title="Answer 3 consecutive Cambridge questions right to charge 1 3D Orbital Meteor [M]"
            className={`btn-game flex h-[54px] items-center gap-2.5 rounded-2xl px-3.5 text-left cursor-pointer ${
              snap.meteorCharges > 0
                ? 'game-slot-card-active animate-pulse-gold'
                : 'fantasy-panel opacity-90 disabled:cursor-not-allowed'
            }`}
          >
            <MeteorEmblemSvg className="h-9 w-9 shrink-0" />
            <div>
              <div className="font-display text-xs font-bold text-[#FAF6EC]">
                3D Meteor <span className="text-slate-300">[M]</span>
              </div>
              <div className="mt-1 flex items-center gap-1">
                {[0, 1, 2].map((idx) => {
                  const lit = snap.meteorCharges > 0 || idx < snap.meteorProgress;
                  return (
                    <Zap
                      key={idx}
                      className={`h-3.5 w-3.5 transition-all ${
                        lit
                          ? 'fill-[#38BDF8] text-[#BAE6FD] drop-shadow-[0_0_6px_rgba(56,189,248,0.95)]'
                          : 'text-white/25'
                      }`}
                    />
                  );
                })}
                {snap.meteorCharges > 0 && (
                  <span className="ml-1 rounded bg-[#F5C451] px-1 text-[10px] font-extrabold text-[#1A1204]">
                    ×{snap.meteorCharges}
                  </span>
                )}
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* BOTTOM GROUNDED INSTRUCTION BAR (Matches Reference Image 1) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-7 items-center justify-center border-t border-white/10 bg-[#0D1A22]/86 px-4 text-[11px] font-semibold text-slate-300 backdrop-blur-sm">
        Click glowing stone pedestal to build/upgrade · Right-drag to orbit camera · Answer 3 Cambridge questions for 3D Meteor!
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
