import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  Coins,
  Crosshair,
  FastForward,
  Flame,
  Heart,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  GameSessionResult,
  PlayerProgress,
  Question,
  SubjectId,
  YearTierId,
} from '../../types';
import { RandomQuestionDeck, type ShuffledQuestion } from '../../utils/quizPicker';
import { sfx } from '../../utils/audio';
import { QuizModal } from '../../components/QuizModal';
import {
  ENEMY_BASE_STATS,
  STARTING_GOLD,
  STARTING_LIVES,
  TD_MAPS,
  TOWER_LIST,
  TOWER_SPECS,
  TOTAL_WAVES,
  WAVE_DEFS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type MapId,
  type TowerKind,
} from './constants';
import { TowerDefenseEngine, type TdSnapshot } from './engine';

interface TowerDefenseViewProps {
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

const INITIAL_SNAP: TdSnapshot = {
  mapId: 'meadow',
  mapName: 'Emerald Meadow',
  gold: STARTING_GOLD,
  totalGoldEarned: STARTING_GOLD,
  lives: STARTING_LIVES,
  wave: 0,
  totalWaves: TOTAL_WAVES,
  waveActive: false,
  waveLabel: 'Prepare Defences',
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

export function TowerDefenseView({
  subject,
  yearTier,
  deckTitle,
  weakSpotOnly,
  pool,
  progress,
  onAnswerRecorded,
  onComplete,
  onExit,
}: TowerDefenseViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<TowerDefenseEngine | null>(null);
  const deckRef = useRef<RandomQuestionDeck>(
    new RandomQuestionDeck(pool, subject, yearTier, weakSpotOnly)
  );

  const [mapId, setMapId] = useState<MapId>('meadow');
  const [snap, setSnap] = useState<TdSnapshot>(INITIAL_SNAP);
  const [buildKind, setBuildKind] = useState<TowerKind | null>('archer');
  const [activeQuiz, setActiveQuiz] = useState<ShuffledQuestion | null>(null);
  const [quizUiStats, setQuizUiStats] = useState({
    answered: 0,
    correct: 0,
    streak: 0,
    maxStreak: 0,
  });

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const statsRef = useRef({
    answered: 0,
    correct: 0,
    streak: 0,
    maxStreak: 0,
    missed: [] as Question[],
    newlyMasteredIds: [] as string[],
  });

  const handleEngineEnd = useCallback(
    (victory: boolean, finalSnap: TdSnapshot) => {
      const s = statsRef.current;
      const wavesCleared = victory ? finalSnap.totalWaves : Math.max(0, finalSnap.wave - 1);
      const xpEarned = wavesCleared * 18 + (victory ? 120 : 25);
      onComplete({
        id: `td_${Date.now().toString(36)}`,
        game: 'tower-defense',
        subject,
        yearTier,
        deckTitle,
        weakSpotOnly,
        victory,
        score: finalSnap.score,
        xpEarned,
        goldEarned: finalSnap.totalGoldEarned,
        wavesCleared,
        totalWaves: finalSnap.totalWaves,
        mapName: finalSnap.mapName,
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
    const engine = new TowerDefenseEngine(canvas, mapId, setSnap, handleEngineEnd);
    engineRef.current = engine;
    engine.start();
    const onResize = () => engine.resizeCanvas();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleEngineEnd, mapId]);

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

  const handleSelectBuild = useCallback((kind: TowerKind) => {
    setBuildKind(kind);
    engineRef.current?.setBuildKind(kind);
    sfx.click();
  }, []);

  const handleSwitchMap = (nextId: MapId) => {
    if (nextId === mapId) return;
    statsRef.current = {
      answered: 0,
      correct: 0,
      streak: 0,
      maxStreak: 0,
      missed: [],
      newlyMasteredIds: [],
    };
    setQuizUiStats({ answered: 0, correct: 0, streak: 0, maxStreak: 0 });
    setActiveQuiz(null);
    setBuildKind('archer');
    setMapId(nextId);
    sfx.click();
  };

  const handleRestart = () => {
    statsRef.current = {
      answered: 0,
      correct: 0,
      streak: 0,
      maxStreak: 0,
      missed: [],
      newlyMasteredIds: [],
    };
    setQuizUiStats({ answered: 0, correct: 0, streak: 0, maxStreak: 0 });
    setActiveQuiz(null);
    setBuildKind('archer');
    engineRef.current?.reset();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeQuiz) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '1') handleSelectBuild('archer');
      else if (e.key === '2') handleSelectBuild('ice');
      else if (e.key === '3') handleSelectBuild('cannon');
      else if (e.key === '4') handleSelectBuild('lightning');
      else if (e.key.toLowerCase() === 'q') {
        e.preventDefault();
        openQuiz();
      } else if (e.key.toLowerCase() === 'm') {
        engineRef.current?.toggleMeteorAim();
      } else if (e.key === ' ') {
        e.preventDefault();
        engineRef.current?.togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeQuiz, handleSelectBuild, openQuiz]);

  const handleQuizAnswered = (isCorrect: boolean) => {
    if (!activeQuiz) return { rewardLabel: '' };
    const s = statsRef.current;
    s.answered += 1;
    if (isCorrect) {
      s.correct += 1;
      s.streak += 1;
      s.maxStreak = Math.max(s.maxStreak, s.streak);
      const { newlyMastered } = onAnswerRecorded(
        activeQuiz.source.id,
        true,
        s.streak,
        activeQuiz.source.isProcedural
      );
      if (newlyMastered) s.newlyMasteredIds.push(activeQuiz.source.id);
      const bonus = Math.min(s.streak - 1, 5) * 10;
      const gold = 45 + bonus;
      const pts = 60 + s.streak * 12;
      const meteorEarned = s.streak > 0 && s.streak % 3 === 0;
      sfx.correct(s.streak);
      engineRef.current?.addQuizReward(gold, pts, `+${gold}g Quiz Gold!`, meteorEarned);
      setQuizUiStats({
        answered: s.answered,
        correct: s.correct,
        streak: s.streak,
        maxStreak: s.maxStreak,
      });
      return {
        rewardLabel: meteorEarned ? `+${gold}g + Meteor Charge!` : `+${gold}g Gold`,
      };
    } else {
      s.streak = 0;
      if (!activeQuiz.source.isProcedural) s.missed.push(activeQuiz.source);
      onAnswerRecorded(activeQuiz.source.id, false, 0, activeQuiz.source.isProcedural);
      sfx.wrong();
      engineRef.current?.addQuizReward(10, 0, '+10g Study Gold');
      setQuizUiStats({
        answered: s.answered,
        correct: s.correct,
        streak: 0,
        maxStreak: s.maxStreak,
      });
      return { rewardLabel: '+10g · Saved to Weak Spots' };
    }
  };

  const nextGoldPreview = 45 + Math.min(quizUiStats.streak, 5) * 10;
  const selSpec = snap.selectedTower ? TOWER_SPECS[snap.selectedTower.kind] : null;
  const nextWaveDef = !snap.waveActive && snap.wave < TOTAL_WAVES ? WAVE_DEFS[snap.wave] : null;
  const nextWaveSummary = nextWaveDef
    ? nextWaveDef.spawns.map((g) => `${g.count}× ${ENEMY_BASE_STATS[g.kind].name}`).join(' · ')
    : null;

  return (
    <div className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6">
      {/* Top HUD */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="btn-chunky inline-flex items-center gap-1.5 rounded-xl border-2 border-[#D7C9AE] bg-[#FFFDF8] px-3 py-2 text-xs font-bold text-[#3B3226] shadow-[0_3px_0_#CBBBA0] hover:bg-[#FAF5EA] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Hub
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#1F7A4C]" />
              <h1 className="font-display text-xl font-bold text-[#1C241E]">Kingdom Bastion TD</h1>
            </div>
            <p className="text-xs font-semibold text-[#6A5F4D]">{deckTitle}</p>
          </div>
        </div>

        {/* Map Biome Picker (switchable before wave 1 or anytime to restart) */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border-2 border-[#D7C9AE] bg-[#FAF5EA] p-1">
          <MapPin className="ml-1.5 h-3.5 w-3.5 text-[#8C6A43]" />
          {TD_MAPS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleSwitchMap(m.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                mapId === m.id
                  ? 'bg-[#1F7A4C] text-white shadow-sm'
                  : 'text-[#5A5243] hover:bg-[#EDE4D2]'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
      </div>

      {/* Resource Strip */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#D7C9AE] bg-[#FFFDF8] px-4 py-2.5 shadow-[0_3px_0_#CBBBA0]">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7C677] bg-[#FEF3D9] px-3 py-1 font-mono text-sm font-extrabold text-[#9A5F0C]">
            <Coins className="h-4 w-4 text-[#D98A1C]" />
            {snap.gold}g
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7B5A5] bg-[#FBEAE4] px-3 py-1 font-mono text-sm font-extrabold text-[#9E3520]">
            <Heart className="h-4 w-4 fill-[#C84B31] text-[#C84B31]" />
            {snap.lives}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#9CD5B6] bg-[#E3F5EB] px-3 py-1 text-sm font-extrabold text-[#145333]">
            Wave {snap.wave}/{snap.totalWaves}
            {snap.waveActive && (
              <span className="rounded bg-white/80 px-1.5 py-0.2 font-mono text-xs text-[#1C241E]">
                {snap.enemiesRemaining} left
              </span>
            )}
          </span>
          <span className="font-mono text-xs font-bold text-[#5A5243]">
            Score: <strong className="text-[#1C241E]">{snap.score}</strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => engineRef.current?.toggleSpeed()}
            className={`btn-chunky inline-flex items-center gap-1 rounded-xl border-2 px-2.5 py-1.5 font-mono text-xs font-extrabold cursor-pointer ${
              snap.speed === 2
                ? 'border-[#D98A1C] bg-[#FEF3D9] text-[#9A5F0C]'
                : 'border-[#D7C9AE] bg-[#FAF5EA] text-[#5A5243]'
            }`}
          >
            <FastForward className="h-3.5 w-3.5" />
            {snap.speed}×
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            className="btn-chunky rounded-xl border-2 border-[#D7C9AE] bg-[#FAF5EA] p-2 text-[#3B3226] hover:bg-[#EDE4D2] cursor-pointer"
            aria-label={snap.paused ? 'Resume' : 'Pause'}
          >
            {snap.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="btn-chunky rounded-xl border-2 border-[#D7C9AE] bg-[#FAF5EA] p-2 text-[#3B3226] hover:bg-[#EDE4D2] cursor-pointer"
            aria-label="Restart map"
            title="Restart"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Active Boss Banner */}
      {snap.activeBoss && (
        <div className="mb-3 rounded-2xl border-2 border-[#C84B31] bg-[#FFF5F2] px-4 py-2.5 shadow-[0_3px_0_#C84B31]">
          <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-[#9E3520]">
            <span>BOSS APPROACHING: {snap.activeBoss.name}</span>
            <span className="font-mono">
              {snap.activeBoss.hp} / {snap.activeBoss.maxHp} HP
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full border border-[#E7B5A5] bg-white">
            <div
              className="h-full bg-gradient-to-r from-[#C84B31] to-[#F2B632] transition-all duration-150"
              style={{
                width: `${Math.round((snap.activeBoss.hp / snap.activeBoss.maxHp) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Main Arena + Right Panel */}
      <div className="grid gap-4 lg:grid-cols-[1fr_296px]">
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-2xl border-[3px] border-[#8C6A43] bg-[#3B2F23] p-1.5 shadow-[0_6px_0_#725536]">
            <canvas
              ref={canvasRef}
              width={WORLD_WIDTH}
              height={WORLD_HEIGHT}
              onPointerMove={(e) => engineRef.current?.handlePointerMove(e.clientX, e.clientY)}
              onPointerLeave={() => engineRef.current?.handlePointerLeave()}
              onClick={(e) => engineRef.current?.handlePointerClick(e.clientX, e.clientY)}
              className={`block aspect-[7/4] w-full rounded-xl touch-none ${
                snap.meteorAiming ? 'cursor-crosshair' : 'cursor-pointer'
              }`}
            />

            {snap.paused && !activeQuiz && !snap.gameOver && (
              <div className="absolute inset-1.5 flex items-center justify-center rounded-xl bg-[#1C241E]/55 backdrop-blur-[2px]">
                <div className="game-card rounded-2xl px-7 py-5 text-center">
                  <p className="font-display text-xl font-bold text-[#1C241E]">Battle Paused</p>
                  <p className="mt-1 text-xs font-medium text-[#5A5243]">
                    Build turrets, upgrade, or answer quizzes for gold.
                  </p>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.setPaused(false)}
                    className="btn-chunky mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1F7A4C] px-5 py-2.5 text-xs font-bold text-white shadow-[0_3px_0_#135032] hover:bg-[#19673F] cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Resume (Space)
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Primary Action Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openQuiz}
                className="btn-chunky inline-flex items-center gap-2 rounded-xl bg-[#E59A1A] px-4 py-2.5 text-sm font-extrabold text-[#1C241E] shadow-[0_4px_0_#A66A08] hover:bg-[#F2B632] cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Earn Gold (+{nextGoldPreview}g)
                <kbd className="rounded bg-[#1C241E]/15 px-1.5 py-0.5 font-mono text-[11px]">Q</kbd>
              </button>

              <button
                type="button"
                disabled={snap.waveActive || snap.wave >= snap.totalWaves || snap.gameOver}
                onClick={() => engineRef.current?.sendNextWave()}
                className="btn-chunky inline-flex items-center gap-2 rounded-xl bg-[#1F7A4C] px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#135032] hover:bg-[#1A6940] disabled:cursor-not-allowed disabled:bg-[#CBBBA0] disabled:text-[#6A5F4D] disabled:shadow-none cursor-pointer"
              >
                <Play className="h-4 w-4" />
                {snap.wave === 0
                  ? 'Start Wave 1'
                  : snap.waveActive
                    ? `Wave ${snap.wave} Active`
                    : `Send Wave ${snap.wave + 1}`}
              </button>

              <button
                type="button"
                disabled={snap.meteorCharges <= 0}
                onClick={() => engineRef.current?.toggleMeteorAim()}
                className={`btn-chunky inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2.5 text-sm font-extrabold cursor-pointer ${
                  snap.meteorAiming
                    ? 'border-[#8E2F1C] bg-[#C84B31] text-white shadow-[0_4px_0_#8E2F1C]'
                    : snap.meteorCharges > 0
                      ? 'border-[#C84B31] bg-[#FBEAE4] text-[#9E3520] shadow-[0_4px_0_#C84B31] hover:bg-[#FAD7CB]'
                      : 'cursor-not-allowed border-[#D7C9AE] bg-[#EDE4D2] text-[#8E8270]'
                }`}
                title="Earn a Meteor Charge every 3 correct quiz answers in a row!"
              >
                <Flame className="h-4 w-4" />
                {snap.meteorAiming ? 'Click Map!' : `Meteor (${snap.meteorCharges})`}
              </button>
            </div>

            {nextWaveSummary && (
              <p className="text-xs font-semibold text-[#5A5243]">
                Next ({nextWaveDef?.isBossWave ? 'BOSS' : `W${nextWaveDef?.wave}`}):{' '}
                <strong className={nextWaveDef?.isBossWave ? 'text-[#C84B31]' : 'text-[#1C241E]'}>
                  {nextWaveSummary}
                </strong>
              </p>
            )}
          </div>
        </div>

        {/* Right Strategy Panel */}
        <aside className="space-y-3">
          {/* 4 Fantasy Towers */}
          <div className="game-card rounded-2xl p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6A5F4D]">
              Build Towers (Keys 1–4)
            </p>
            <div className="mt-2.5 space-y-2">
              {TOWER_LIST.map((tower) => {
                const isActive = buildKind === tower.kind && !snap.selectedTower && !snap.meteorAiming;
                const affordable = snap.gold >= tower.cost;
                return (
                  <button
                    key={tower.kind}
                    type="button"
                    onClick={() => handleSelectBuild(tower.kind)}
                    className={`flex w-full items-center justify-between rounded-xl border-2 px-3 py-2 text-left transition cursor-pointer ${
                      isActive
                        ? 'border-[#1C241E] bg-[#FEF3D9] shadow-[0_3px_0_#1C241E]'
                        : 'border-[#E2D6BF] bg-[#FAF5EA] hover:border-[#BBA785]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-extrabold text-white shadow-sm"
                        style={{ backgroundColor: tower.color }}
                      >
                        {tower.shortcut}
                      </span>
                      <div>
                        <p className="text-sm font-extrabold text-[#1C241E]">{tower.name}</p>
                        <p className="text-[11px] font-medium text-[#6A5F4D]">{tower.role}</p>
                      </div>
                    </div>
                    <span
                      className={`font-mono text-xs font-extrabold ${
                        affordable ? 'text-[#9A5F0C]' : 'text-[#C84B31]'
                      }`}
                    >
                      {tower.cost}g
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Tower Upgrade / Target Mode / Sell */}
          {snap.selectedTower && selSpec ? (
            <div className="game-card animate-pop-in rounded-2xl border-[#D98A1C] p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-base font-bold text-[#1C241E]">
                    {selSpec.name} · Rank {snap.selectedTower.level}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#5A5243]">
                    DMG{' '}
                    <span className="font-mono font-bold text-[#1C241E]">
                      {snap.selectedTower.damage}
                      {snap.selectedTower.nextDamage !== null && (
                        <span className="text-[#1F7A4C]"> → {snap.selectedTower.nextDamage}</span>
                      )}
                    </span>{' '}
                    · RNG{' '}
                    <span className="font-mono font-bold text-[#1C241E]">
                      {snap.selectedTower.range}
                      {snap.selectedTower.nextRange !== null && (
                        <span className="text-[#0F6CBD]"> → {snap.selectedTower.nextRange}</span>
                      )}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#7B6F5B]">
                    {snap.selectedTower.kills} enemies defeated
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => engineRef.current?.cycleSelectedTargetMode()}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D7C9AE] bg-[#FAF5EA] px-2 py-1 font-mono text-[10px] font-bold uppercase text-[#3B3226] hover:bg-[#EDE4D2] cursor-pointer"
                  title="Switch targeting priority"
                >
                  <Crosshair className="h-3 w-3" />
                  {snap.selectedTower.targetMode}
                </button>
              </div>

              <div className="mt-3 flex gap-2">
                {snap.selectedTower.level < 3 ? (
                  <button
                    type="button"
                    disabled={snap.gold < snap.selectedTower.upgradeCost}
                    onClick={() => engineRef.current?.upgradeSelectedTower()}
                    className="btn-chunky inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1F7A4C] px-3 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_#135032] hover:bg-[#19673F] disabled:cursor-not-allowed disabled:bg-[#D7C9AE] disabled:text-[#7B6F5B] disabled:shadow-none cursor-pointer"
                  >
                    <ArrowUpCircle className="h-3.5 w-3.5" />
                    Upgrade ({snap.selectedTower.upgradeCost}g)
                  </button>
                ) : (
                  <div className="flex flex-1 items-center justify-center rounded-xl bg-[#FEF3D9] px-3 py-2 text-xs font-extrabold text-[#9A5F0C] border border-[#E7C677]">
                    MAX RANK
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => engineRef.current?.sellSelectedTower()}
                  className="btn-chunky inline-flex items-center justify-center gap-1 rounded-xl border-2 border-[#E7B5A5] bg-[#FBEAE4] px-3 py-2 text-xs font-extrabold text-[#9E3520] hover:bg-[#F7D7CC] cursor-pointer"
                  title="Sell for 70% refund"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  +{snap.selectedTower.sellValue}g
                </button>
              </div>
            </div>
          ) : (
            <div className="game-card-soft rounded-2xl p-4 text-xs leading-relaxed text-[#5A5243]">
              <p className="font-extrabold text-[#1C241E]">Battlefield Tips</p>
              <ul className="mt-1.5 space-y-1">
                <li>• Click any round stone pad (+) to place a tower</li>
                <li>• Answer 3 quizzes in a row to charge a <strong>Meteor Strike (M)</strong></li>
                <li>• Combine <strong>Ice Obelisk</strong> + <strong>Cannon Keep</strong> at bends</li>
              </ul>
            </div>
          )}

          {/* Quiz Run Stats */}
          <div className="game-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#6A5F4D]">Quiz Accuracy</span>
              <span className="font-mono text-[#1F7A4C]">
                {quizUiStats.correct}/{quizUiStats.answered}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs font-bold">
              <span className="text-[#6A5F4D]">Streak (3 = Meteor)</span>
              <span className="font-mono text-[#C84B31]">
                {quizUiStats.streak} (best {quizUiStats.maxStreak})
              </span>
            </div>
          </div>
        </aside>
      </div>

      {activeQuiz && (
        <QuizModal
          question={activeQuiz}
          streak={quizUiStats.streak}
          title={snap.isBossWave ? 'Boss Wave Quiz' : 'Kingdom Gold Quiz'}
          goldPreview={nextGoldPreview}
          onAnswered={(ok) => handleQuizAnswered(ok)}
          onContinue={closeQuiz}
          onClose={closeQuiz}
        />
      )}
    </div>
  );
}
