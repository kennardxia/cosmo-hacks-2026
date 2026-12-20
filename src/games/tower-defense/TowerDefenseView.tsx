import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  Coins,
  FastForward,
  Heart,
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
import { pickNextQuestion, type ShuffledQuestion } from '../../utils/quizPicker';
import { sfx } from '../../utils/audio';
import { QuizModal } from '../../components/QuizModal';
import {
  STARTING_GOLD,
  STARTING_LIVES,
  TOWER_LIST,
  TOWER_SPECS,
  TOTAL_WAVES,
  WAVE_DEFS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type EnemyKind,
  type TowerKind,
} from './constants';
import { TowerDefenseEngine, type TdSnapshot } from './engine';

interface TowerDefenseViewProps {
  subject: SubjectId;
  yearTier: YearTierId;
  deckTitle: string;
  customDeckId: string | null;
  weakSpotOnly: boolean;
  pool: Question[];
  progress: PlayerProgress;
  onAnswerRecorded: (
    questionId: string,
    isCorrect: boolean,
    sessionStreak: number
  ) => { newlyMastered: boolean };
  onComplete: (result: GameSessionResult) => void;
  onExit: () => void;
}

const INITIAL_SNAP: TdSnapshot = {
  gold: STARTING_GOLD,
  totalGoldEarned: STARTING_GOLD,
  lives: STARTING_LIVES,
  wave: 0,
  totalWaves: TOTAL_WAVES,
  waveActive: false,
  waveLabel: 'Ready to Deploy',
  isBossWave: false,
  enemiesRemaining: 0,
  score: 0,
  paused: false,
  speed: 1,
  gameOver: false,
  victory: false,
  selectedTower: null,
};

const ENEMY_NAMES: Record<EnemyKind, string> = {
  grunt: 'Scout',
  runner: 'Sprinter',
  tank: 'Ironclad',
  boss: 'Boss',
};

export function TowerDefenseView({
  subject,
  yearTier,
  deckTitle,
  customDeckId,
  weakSpotOnly,
  pool,
  progress,
  onAnswerRecorded,
  onComplete,
  onExit,
}: TowerDefenseViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<TowerDefenseEngine | null>(null);

  const [snap, setSnap] = useState<TdSnapshot>(INITIAL_SNAP);
  const [buildKind, setBuildKind] = useState<TowerKind | null>('arcane');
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
    recentIds: [] as string[],
    missed: [] as Question[],
    newlyMasteredIds: [] as string[],
  });

  const handleEngineEnd = useCallback(
    (victory: boolean, finalSnap: TdSnapshot) => {
      const s = statsRef.current;
      const wavesCleared = victory ? finalSnap.totalWaves : Math.max(0, finalSnap.wave - 1);
      onComplete({
        id: `td_${Date.now().toString(36)}`,
        game: 'tower-defense',
        subject,
        yearTier,
        deckTitle,
        customDeckId: customDeckId ?? undefined,
        weakSpotOnly,
        victory,
        score: finalSnap.score,
        goldEarned: finalSnap.totalGoldEarned,
        wavesCleared,
        totalWaves: finalSnap.totalWaves,
        answered: s.answered,
        correct: s.correct,
        maxStreak: s.maxStreak,
        newlyMasteredIds: s.newlyMasteredIds,
        missed: s.missed,
        timestamp: Date.now(),
      });
    },
    [customDeckId, deckTitle, onComplete, subject, weakSpotOnly, yearTier]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new TowerDefenseEngine(canvas, setSnap, handleEngineEnd);
    engineRef.current = engine;
    engine.start();
    const onResize = () => engine.resizeCanvas();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleEngineEnd]);

  const openQuiz = useCallback(() => {
    if (snap.gameOver || activeQuiz) return;
    const preferWeak = snap.isBossWave || weakSpotOnly;
    const q = pickNextQuestion(pool, progressRef.current, statsRef.current.recentIds, preferWeak);
    statsRef.current.recentIds.push(q.source.id);
    engineRef.current?.setQuizPaused(true);
    setActiveQuiz(q);
    sfx.click();
  }, [activeQuiz, pool, snap.gameOver, snap.isBossWave, weakSpotOnly]);

  const closeQuiz = useCallback(() => {
    setActiveQuiz(null);
    engineRef.current?.setQuizPaused(false);
  }, []);

  const handleSelectBuild = useCallback((kind: TowerKind) => {
    setBuildKind(kind);
    engineRef.current?.setBuildKind(kind);
    sfx.click();
  }, []);

  const handleRestart = () => {
    statsRef.current = {
      answered: 0,
      correct: 0,
      streak: 0,
      maxStreak: 0,
      recentIds: [],
      missed: [],
      newlyMasteredIds: [],
    };
    setQuizUiStats({ answered: 0, correct: 0, streak: 0, maxStreak: 0 });
    setActiveQuiz(null);
    setBuildKind('arcane');
    engineRef.current?.reset();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeQuiz) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '1') handleSelectBuild('arcane');
      else if (e.key === '2') handleSelectBuild('frost');
      else if (e.key === '3') handleSelectBuild('mortar');
      else if (e.key.toLowerCase() === 'q') {
        e.preventDefault();
        openQuiz();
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
      const { newlyMastered } = onAnswerRecorded(activeQuiz.source.id, true, s.streak);
      if (newlyMastered) s.newlyMasteredIds.push(activeQuiz.source.id);
      const bonus = Math.min(s.streak - 1, 5) * 8;
      const gold = 40 + bonus;
      const pts = 50 + s.streak * 10;
      sfx.correct(s.streak);
      engineRef.current?.addQuizReward(gold, pts, `+${gold}g Quiz Bonus!`);
      setQuizUiStats({
        answered: s.answered,
        correct: s.correct,
        streak: s.streak,
        maxStreak: s.maxStreak,
      });
      return { rewardLabel: `+${gold}g Gold` };
    } else {
      s.streak = 0;
      s.missed.push(activeQuiz.source);
      onAnswerRecorded(activeQuiz.source.id, false, 0);
      sfx.wrong();
      engineRef.current?.addQuizReward(5, 0, '+5g Study Bonus');
      setQuizUiStats({
        answered: s.answered,
        correct: s.correct,
        streak: 0,
        maxStreak: s.maxStreak,
      });
      return { rewardLabel: '+5g · Weak Spot Saved' };
    }
  };

  const nextGoldPreview = 40 + Math.min(quizUiStats.streak, 5) * 8;
  const selSpec = snap.selectedTower ? TOWER_SPECS[snap.selectedTower.kind] : null;
  const nextWaveDef = !snap.waveActive && snap.wave < TOTAL_WAVES ? WAVE_DEFS[snap.wave] : null;
  const nextWaveSummary = nextWaveDef
    ? nextWaveDef.spawns.map((g) => `${g.count}× ${ENEMY_NAMES[g.kind]}`).join(' · ')
    : null;

  return (
    <div className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6">
      {/* Top HUD */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Hub
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-sky-400" />
              <h1 className="font-display text-lg font-bold text-white">Bastion TD</h1>
            </div>
            <p className="text-xs text-slate-400">{deckTitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-sm font-bold text-amber-300">
            <Coins className="h-4 w-4" />
            {snap.gold}g
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-sm font-bold text-rose-300">
            <Heart className="h-4 w-4" />
            {snap.lives}
          </div>
          <div
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-bold ${
              snap.isBossWave
                ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                : 'border-sky-400/30 bg-sky-500/10 text-sky-200'
            }`}
          >
            Wave {snap.wave}/{snap.totalWaves}
            {snap.waveActive && (
              <span className="ml-1 rounded bg-slate-950/60 px-1.5 py-0.5 font-mono text-[11px] text-slate-300">
                {snap.enemiesRemaining} left
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => engineRef.current?.toggleSpeed()}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-xs font-bold transition cursor-pointer ${
              snap.speed === 2
                ? 'border-amber-400/50 bg-amber-400/20 text-amber-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
            title="Toggle game speed"
          >
            <FastForward className="h-3.5 w-3.5" />
            {snap.speed}×
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer"
            aria-label={snap.paused ? 'Resume' : 'Pause'}
          >
            {snap.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer"
            aria-label="Restart level"
            title="Restart"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid gap-4 lg:grid-cols-[1fr_296px]">
        {/* Canvas Container */}
        <div className="space-y-3">
          <div className="glass-panel relative overflow-hidden rounded-2xl border border-slate-700/70 p-2">
            <canvas
              ref={canvasRef}
              width={WORLD_WIDTH}
              height={WORLD_HEIGHT}
              onPointerMove={(e) => engineRef.current?.handlePointerMove(e.clientX, e.clientY)}
              onPointerLeave={() => engineRef.current?.handlePointerLeave()}
              onClick={(e) => engineRef.current?.handlePointerClick(e.clientX, e.clientY)}
              className="block aspect-[12/7] w-full cursor-crosshair rounded-xl touch-none"
            />

            {snap.paused && !activeQuiz && !snap.gameOver && (
              <div className="absolute inset-2 flex items-center justify-center rounded-xl bg-slate-950/65 backdrop-blur-[2px]">
                <div className="rounded-2xl border border-slate-700 bg-slate-900/95 px-6 py-4 text-center shadow-2xl">
                  <p className="font-display text-lg font-bold text-white">Game Paused</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Place towers, upgrade, or earn quiz gold while paused.
                  </p>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.setPaused(false)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Resume (Space)
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openQuiz}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-950/40 transition hover:bg-amber-300 active:scale-[0.98] cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Earn Gold (+{nextGoldPreview}g)
                <span className="rounded bg-slate-950/20 px-1.5 py-0.5 font-mono text-[11px]">
                  Q
                </span>
              </button>

              <button
                type="button"
                disabled={snap.waveActive || snap.wave >= snap.totalWaves || snap.gameOver}
                onClick={() => engineRef.current?.sendNextWave()}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                {snap.wave === 0
                  ? 'Start Wave 1'
                  : snap.waveActive
                    ? `Wave ${snap.wave} Active`
                    : `Send Wave ${snap.wave + 1}`}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
              {nextWaveDef ? (
                <span>
                  Next ({nextWaveDef.isBossWave ? 'BOSS' : `W${nextWaveDef.wave}`}):{' '}
                  <strong className={nextWaveDef.isBossWave ? 'text-amber-300' : 'text-slate-200'}>
                    {nextWaveSummary}
                  </strong>
                </span>
              ) : (
                <span>
                  Wave: <strong className="text-slate-200">{snap.waveLabel}</strong>
                </span>
              )}
              <span>
                Score: <strong className="font-mono text-amber-300">{snap.score}</strong>
              </span>
            </div>
          </div>

          {/* Compact Enemy Legend */}
          <div className="flex flex-wrap items-center gap-4 px-1 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> Scout
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rotate-45 bg-orange-500" /> Sprinter (fast)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-400" /> Ironclad (armoured)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full border border-yellow-200 bg-yellow-500" /> Boss
              (Waves 3, 6, 9, 10)
            </span>
          </div>
        </div>

        {/* Right Side Control Panel */}
        <aside className="space-y-3">
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Build Towers
            </p>
            <div className="mt-3 space-y-2">
              {TOWER_LIST.map((tower) => {
                const isActive = buildKind === tower.kind && !snap.selectedTower;
                const affordable = snap.gold >= tower.cost;
                return (
                  <button
                    key={tower.kind}
                    type="button"
                    onClick={() => handleSelectBuild(tower.kind)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                      isActive
                        ? 'border-white/75 bg-slate-800/95 shadow-md'
                        : 'border-slate-800 bg-slate-950/50 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-bold text-slate-950"
                        style={{ backgroundColor: tower.color }}
                      >
                        {tower.shortcut}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-100">{tower.name}</p>
                        <p className="text-[11px] text-slate-400">{tower.role}</p>
                      </div>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold ${
                        affordable ? 'text-amber-300' : 'text-rose-400'
                      }`}
                    >
                      {tower.cost}g
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {snap.selectedTower && selSpec ? (
            <div className="glass-panel animate-pop-in rounded-2xl border border-amber-400/35 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-display text-sm font-bold text-white">
                    {selSpec.name} · Lv {snap.selectedTower.level}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-300">
                    DMG{' '}
                    <strong className="font-mono text-white">
                      {snap.selectedTower.damage}
                      {snap.selectedTower.nextDamage !== null && (
                        <span className="text-emerald-300"> → {snap.selectedTower.nextDamage}</span>
                      )}
                    </strong>{' '}
                    · RNG{' '}
                    <strong className="font-mono text-white">
                      {snap.selectedTower.range}
                      {snap.selectedTower.nextRange !== null && (
                        <span className="text-sky-300"> → {snap.selectedTower.nextRange}</span>
                      )}
                    </strong>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {snap.selectedTower.kills} enemies defeated
                  </p>
                </div>
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: selSpec.color }}
                />
              </div>

              <div className="mt-3 flex gap-2">
                {snap.selectedTower.level < 3 ? (
                  <button
                    type="button"
                    disabled={snap.gold < snap.selectedTower.upgradeCost}
                    onClick={() => engineRef.current?.upgradeSelectedTower()}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 cursor-pointer"
                  >
                    <ArrowUpCircle className="h-3.5 w-3.5" />
                    Upgrade ({snap.selectedTower.upgradeCost}g)
                  </button>
                ) : (
                  <div className="flex flex-1 items-center justify-center rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-amber-300">
                    MAX LEVEL
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => engineRef.current?.sellSelectedTower()}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25 cursor-pointer"
                  title="Sell tower for 70% refund"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  +{snap.selectedTower.sellValue}g
                </button>
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-2xl p-4 text-xs leading-relaxed text-slate-400">
              <p className="font-semibold text-slate-200">Quick Controls</p>
              <ul className="mt-2 space-y-1">
                <li>
                  • Click dark grid tiles to place a turret (<kbd className="font-mono text-slate-200">1–3</kbd>)
                </li>
                <li>• Click any placed turret to upgrade or sell</li>
                <li>
                  • Press <kbd className="font-mono text-slate-200">Q</kbd> anytime to pause &amp; earn quiz gold
                </li>
                <li>• Boss waves (3, 6, 9, 10) prioritise Weak Spots!</li>
              </ul>
            </div>
          )}

          <div className="glass-panel rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-400">Quiz This Run</span>
              <span className="font-mono font-bold text-emerald-300">
                {quizUiStats.correct}/{quizUiStats.answered}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-400">Current Streak</span>
              <span className="font-mono font-bold text-orange-300">
                {quizUiStats.streak} (max {quizUiStats.maxStreak})
              </span>
            </div>
          </div>
        </aside>
      </div>

      {activeQuiz && (
        <QuizModal
          question={activeQuiz}
          streak={quizUiStats.streak}
          title={snap.isBossWave ? 'Weak-Spot Boss Quiz' : 'Bastion Gold Quiz'}
          goldPreview={nextGoldPreview}
          onAnswered={(ok) => handleQuizAnswered(ok)}
          onContinue={closeQuiz}
          onClose={closeQuiz}
        />
      )}
    </div>
  );
}
