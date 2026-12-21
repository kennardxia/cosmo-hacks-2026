import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Heart,
  Shield,
  Sparkles,
  Swords,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  DifficultyTierId,
  GameSessionResult,
  GradeId,
  PlayerProgress,
  Question,
  SubjectId,
} from '../../types';
import { DIFFICULTY_MAP, GRADE_MAP, SUBJECT_MAP, computeRank } from '../../config/subjects';
import { HERO_SKIN_MAP } from '../../config/skins';
import { RandomQuestionDeck, type ShuffledQuestion } from '../../utils/quizPicker';
import { sfx } from '../../utils/audio';
import {
  BOSS_MAX_HP,
  BossRaid3DEngine,
  HERO_MAX_HP,
  type BattleMoveId,
  type BossBattleHudSnap,
  type RaidFloatText,
} from './BossRaid3DEngine';

interface BossRaid3DViewProps {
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

const KEYS = ['A', 'B', 'C', 'D'] as const;

const MOVE_META: Record<BattleMoveId, { label: string; desc: string }> = {
  strike: { label: 'Quick Strike', desc: '105 DMG · <6s Crit 165 DMG + Stagger' },
  spell: { label: 'Power Spell', desc: '145 DMG · <6s Crit 230 DMG + Stagger' },
  guard: { label: 'Guard', desc: '+45 Shield + 50 Counter DMG' },
  heal: { label: 'Heal', desc: '+48 HP + 15 Shield' },
};

export function BossRaid3DView({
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
}: BossRaid3DViewProps) {
  const subj = SUBJECT_MAP[subject];
  const gradeMeta = GRADE_MAP[grade];
  const diffMeta = DIFFICULTY_MAP[difficulty];
  const critWindowMs = diffMeta.critWindowMs;
  const maxSpellSec = diffMeta.timerSeconds;
  const sylCode = subj.syllabuses[gradeMeta.tier].code;
  const rank = computeRank(progress.xp);
  const heroSkin = HERO_SKIN_MAP[progress.equippedSkin];

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BossRaid3DEngine | null>(null);
  const deckRef = useRef(new RandomQuestionDeck(pool, subject, grade, weakSpotOnly));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [snap, setSnap] = useState<BossBattleHudSnap>({
    turn: 1,
    phaseState: 'player_pick',
    heroHp: HERO_MAX_HP,
    heroMaxHp: HERO_MAX_HP,
    heroShield: 25,
    bossName: subj.bossName,
    bossTitle: subj.bossTitle,
    bossHp: BOSS_MAX_HP,
    bossMaxHp: BOSS_MAX_HP,
    bossPhase: 1,
    bossStaggered: false,
    spellCooldown: 0,
    score: 0,
    critsLanded: 0,
    statusBanner: 'Choose a move and answer a Cambridge question to cast!',
  });

  const [floatTexts, setFloatTexts] = useState<RaidFloatText[]>([]);

  // Turn-Based Quiz Modal State
  const [pendingMove, setPendingMove] = useState<BattleMoveId | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<ShuffledQuestion | null>(null);
  const [quizStartMs, setQuizStartMs] = useState(0);
  const [critPct, setCritPct] = useState(100);
  const [spellTimeLeft, setSpellTimeLeft] = useState(maxSpellSec);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [wasCrit, setWasCrit] = useState(false);

  const statsRef = useRef({
    answered: 0,
    correct: 0,
    streak: 0,
    maxStreak: 0,
    missed: [] as Question[],
    newlyMasteredIds: [] as string[],
  });

  const pushFloat = useCallback((ev: RaidFloatText) => {
    setFloatTexts((prev) => [...prev.slice(-8), ev]);
    window.setTimeout(() => {
      setFloatTexts((prev) => prev.filter((item) => item.id !== ev.id));
    }, 900);
  }, []);

  const handleFinish = useCallback(
    (summary: {
      victory: boolean;
      score: number;
      bossPhaseReached: number;
      critsLanded: number;
    }) => {
      const s = statsRef.current;
      onComplete({
        id: `boss3d_${Date.now().toString(36)}`,
        game: 'bossraid-3d',
        subject,
        yearTier: gradeMeta.tier,
        grade,
        difficulty,
        deckTitle,
        weakSpotOnly,
        victory: summary.victory,
        score: summary.score,
        xpEarned: Math.round(
          (summary.bossPhaseReached * 55 +
            summary.critsLanded * 20 +
            (summary.victory ? 180 : 30)) *
          diffMeta.xpMultiplier
        ),
        coinsEarned: Math.round(
          (summary.bossPhaseReached * 22 +
            summary.critsLanded * 10 +
            (summary.victory ? 105 : 20)) *
          diffMeta.coinMultiplier
        ),
        bossName: subj.bossName,
        bossPhaseReached: summary.bossPhaseReached,
        critsLanded: summary.critsLanded,
        answered: s.answered,
        correct: s.correct,
        maxStreak: s.maxStreak,
        newlyMasteredIds: s.newlyMasteredIds,
        missed: s.missed,
        timestamp: Date.now(),
      });
    },
    [deckTitle, grade, gradeMeta.tier, onComplete, subj.bossName, subject, weakSpotOnly]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new BossRaid3DEngine(
      canvas,
      progressRef.current.equippedSkin,
      subject,
      setSnap,
      pushFloat,
      handleFinish
    );
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleFinish, pushFloat, subject]);

  const startMove = useCallback(
    (move: BattleMoveId) => {
      if (snap.phaseState !== 'player_pick' || activeQuiz) return;
      if (move === 'spell' && snap.spellCooldown > 0) return;
      sfx.click();
      const q = deckRef.current.next(progressRef.current, weakSpotOnly);
      setPendingMove(move);
      setActiveQuiz(q);
      setSelectedIdx(null);
      setWasCrit(false);
      setQuizStartMs(performance.now());
      setCritPct(100);
      setSpellTimeLeft(maxSpellSec);
    },
    [activeQuiz, maxSpellSec, snap.phaseState, snap.spellCooldown, weakSpotOnly]
  );

  // Hotkeys 1-4 to pick battle move when ready
  useEffect(() => {
    if (activeQuiz || snap.phaseState !== 'player_pick') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1') startMove('strike');
      else if (e.key === '2') startMove('spell');
      else if (e.key === '3') startMove('guard');
      else if (e.key === '4') startMove('heal');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeQuiz, snap.phaseState, startMove]);

  const chooseAnswer = useCallback(
    (idx: number) => {
      if (!activeQuiz || selectedIdx !== null) return;
      const elapsed = performance.now() - quizStartMs;
      const isRight = idx === activeQuiz.correctIndex;
      const isCrit = isRight && elapsed <= critWindowMs;
      setSelectedIdx(idx);
      setWasCrit(isCrit);

      const s = statsRef.current;
      s.answered += 1;
      if (isRight) {
        s.correct += 1;
        s.streak += 1;
        s.maxStreak = Math.max(s.maxStreak, s.streak);
        const { newlyMastered } = onAnswerRecorded(
          activeQuiz.source.id,
          true,
          s.streak,
          activeQuiz.source.isProcedural,
          activeQuiz.source
        );
        if (newlyMastered) s.newlyMasteredIds.push(activeQuiz.source.id);
        sfx.correct(s.streak);
      } else {
        s.streak = 0;
        s.missed.push(activeQuiz.source);
        onAnswerRecorded(
          activeQuiz.source.id,
          false,
          0,
          activeQuiz.source.isProcedural,
          activeQuiz.source
        );
        sfx.wrong();
      }
    },
    [activeQuiz, critWindowMs, onAnswerRecorded, quizStartMs, selectedIdx]
  );

  // Speed CRIT & Difficulty Spell Timer ticker while quiz modal is open
  useEffect(() => {
    if (!activeQuiz || selectedIdx !== null) return;
    const id = window.setInterval(() => {
      const elapsed = performance.now() - quizStartMs;
      setCritPct(Math.max(0, Math.round(((critWindowMs - elapsed) / critWindowMs) * 100)));
      const rem = Math.max(0, maxSpellSec - elapsed / 1000);
      setSpellTimeLeft(rem);
      if (rem <= 0) {
        chooseAnswer(-1);
      }
    }, 60);
    return () => window.clearInterval(id);
  }, [activeQuiz, chooseAnswer, critWindowMs, maxSpellSec, quizStartMs, selectedIdx]);

  const confirmCast = useCallback(() => {
    if (!activeQuiz || selectedIdx === null || !pendingMove) return;
    const isRight = selectedIdx === activeQuiz.correctIndex;
    const move = pendingMove;
    setActiveQuiz(null);
    setPendingMove(null);
    engineRef.current?.resolvePlayerTurn(move, isRight, wasCrit);
  }, [activeQuiz, pendingMove, selectedIdx, wasCrit]);

  // Keyboard shortcuts inside Quiz Modal
  useEffect(() => {
    if (!activeQuiz) return;
    const onKey = (e: KeyboardEvent) => {
      if (selectedIdx !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          confirmCast();
        }
        return;
      }
      const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      const k = e.key.toLowerCase();
      if (k in map) {
        e.preventDefault();
        chooseAnswer(map[k]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeQuiz, chooseAnswer, confirmCast, selectedIdx]);

  const bossPct = Math.max(0, (snap.bossHp / snap.bossMaxHp) * 100);
  const heartsFull = Math.ceil((snap.heroHp / snap.heroMaxHp) * 5);
  const canPick = snap.phaseState === 'player_pick' && !activeQuiz;

  return (
    <div className="relative h-[calc(100vh-54px)] w-full overflow-hidden">
      {/* FULL-VIEWPORT 3D COLOSSEUM TURN-BASED DUEL */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* FLOATING COMIC DAMAGE / CRIT POPUPS */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {floatTexts.map((ft) => (
          <div
            key={ft.id}
            className="animate-float-text absolute font-display text-2xl font-bold drop-shadow-[0_3px_0_rgba(255,255,255,0.95)]"
            style={{ left: `${ft.xPct}%`, top: `${ft.yPct}%`, color: ft.color }}
          >
            {ft.text}
          </div>
        ))}
      </div>

      {/* TOP BAR STRIP: BACK + GRADE/TURN PILL + CENTER WHITE BOSS CARD (Matches Reference Image 3!) */}
      <div className="pointer-events-none absolute inset-x-4 top-3.5 flex items-start justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="hud-light btn-tactile inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Play
          </button>
          <span
            className={`rounded-xl border px-3 py-2 text-xs font-extrabold shadow-sm ${subj.badgeClass}`}
          >
            {gradeMeta.label} {subj.shortName}
          </span>
          <span className="hud-light rounded-xl px-3 py-2 tabular-nums text-xs font-extrabold text-slate-700">
            Turn {snap.turn}
          </span>
        </div>

        {/* Center Crisp White Boss Health Card */}
        <div className="hud-light w-full max-w-[390px] rounded-2xl px-4 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-bold text-slate-900">
                {snap.bossName} · Phase {snap.bossPhase}/3
              </span>
              {snap.bossStaggered && (
                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-900">
                  STAGGERED
                </span>
              )}
            </div>
            <span className="tabular-nums text-xs font-extrabold text-slate-600">
              {snap.bossHp}/{snap.bossMaxHp}
            </span>
          </div>
          <div className="relative mt-1.5 h-3 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 via-orange-500 to-amber-400 transition-all duration-300"
              style={{ width: `${bossPct}%` }}
            />
            <div className="absolute inset-y-0 left-1/3 w-0.5 bg-white/80" />
            <div className="absolute inset-y-0 left-2/3 w-0.5 bg-white/80" />
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>
              {gradeMeta.label} {subj.name} · {gradeMeta.stageLabel}
            </span>
            <span>Cambridge {sylCode}</span>
          </div>
        </div>

        <div className="w-28" />
      </div>

      {/* STATUS BANNER */}
      {snap.statusBanner && (
        <div className="pointer-events-none absolute top-[112px] left-1/2 -translate-x-1/2 rounded-full border border-slate-200 bg-white/95 px-4 py-1.5 text-xs font-bold text-slate-800 shadow-md">
          {snap.statusBanner}
        </div>
      )}

      {/* BOTTOM ROW: LEFT CRISP WHITE HERO CARD + RIGHT 2×2 TACTILE MOVE DECK (Matches Reference Image 3!) */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-4">
        {/* Bottom-Left Hero Status Card */}
        <div className="pointer-events-auto hud-light w-64 rounded-2xl p-4">
          <div className="font-display text-base font-bold text-slate-900">{heroSkin.name}</div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Heart
                  key={n}
                  className={`h-4.5 w-4.5 ${n <= heartsFull
                      ? 'fill-rose-500 text-rose-600'
                      : 'fill-slate-200 text-slate-300'
                    }`}
                />
              ))}
            </div>
            <span className="tabular-nums text-xs font-extrabold text-slate-700">
              ({snap.heroHp}/{snap.heroMaxHp})
            </span>
          </div>

          <div className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-sky-700">
            <Shield className="h-3.5 w-3.5 fill-sky-500 text-sky-600" />
            <span className="tabular-nums">{snap.heroShield} Shield</span>
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <span className="tabular-nums text-[11px] font-bold text-slate-500">
              Lv. {rank.level}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-500"
                style={{ width: `${Math.max(15, rank.pct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Bottom-Right 2×2 Tactical Move Deck */}
        <div className="pointer-events-auto hud-light w-full max-w-[390px] rounded-2xl p-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!canPick}
              onClick={() => startMove('strike')}
              title={MOVE_META.strike.desc}
              className="btn-tactile btn-primary-blue flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold disabled:opacity-45 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Swords className="h-4 w-4" />
                Quick Strike
              </span>
              <span className="rounded bg-white/20 px-1.5 py-0.2 text-[10px]">[1]</span>
            </button>

            <button
              type="button"
              disabled={!canPick || snap.spellCooldown > 0}
              onClick={() => startMove('spell')}
              title={MOVE_META.spell.desc}
              className="btn-tactile btn-primary-gold flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold disabled:opacity-45 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4" />
                {snap.spellCooldown > 0 ? `Spell (${snap.spellCooldown}t)` : 'Power Spell'}
              </span>
              <span className="rounded bg-black/10 px-1.5 py-0.2 text-[10px]">[2]</span>
            </button>

            <button
              type="button"
              disabled={!canPick}
              onClick={() => startMove('guard')}
              title={MOVE_META.guard.desc}
              className="btn-tactile btn-primary-emerald flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold disabled:opacity-45 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Shield className="h-4 w-4" />
                Guard
              </span>
              <span className="rounded bg-white/20 px-1.5 py-0.2 text-[10px]">[3]</span>
            </button>

            <button
              type="button"
              disabled={!canPick}
              onClick={() => startMove('heal')}
              title={MOVE_META.heal.desc}
              className="btn-tactile btn-primary-rose flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold disabled:opacity-45 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Heart className="h-4 w-4 fill-current" />
                Heal
              </span>
              <span className="rounded bg-white/20 px-1.5 py-0.2 text-[10px]">[4]</span>
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-500">
            <BookOpen className="h-3.5 w-3.5 text-blue-600" />
            Answer Cambridge Quiz to Cast! (&lt;6s = Critical Stagger)
          </div>
        </div>
      </div>

      {/* CLEAN LIGHT CAMBRIDGE SPELLCAST QUIZ MODAL */}
      {activeQuiz && pendingMove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="animate-pop w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
                  <Zap className="h-4 w-4 text-amber-500" />
                  Cast {MOVE_META[pendingMove].label}
                </span>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                  {activeQuiz.source.topic}
                </span>
                {activeQuiz.isWeakSpot && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                    <AlertTriangle className="h-3 w-3" />
                    Weak Spot
                  </span>
                )}
              </div>

              <span
                className={`rounded-full px-2.5 py-0.5 tabular-nums text-xs font-extrabold ${critPct > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                  }`}
              >
                {critPct > 0
                  ? `SPEED CRIT (<${(critWindowMs / 1000).toFixed(1)}s)`
                  : `Timer ${spellTimeLeft.toFixed(1)}s`}
              </span>
            </div>

            <div className="h-2 w-full bg-slate-100">
              <div
                className="h-full bg-gradient-to-r from-blue-500 via-amber-400 to-orange-500 transition-all duration-75"
                style={{ width: `${critPct}%` }}
              />
            </div>

            <div className="p-6">
              <h2 className="font-display text-xl font-bold leading-snug text-slate-900">
                {activeQuiz.source.question}
              </h2>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {activeQuiz.options.map((opt, idx) => {
                  let cls =
                    'border-slate-200 border-b-4 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50/40';
                  if (selectedIdx !== null) {
                    if (idx === activeQuiz.correctIndex) {
                      cls = 'border-emerald-500 border-b-4 bg-emerald-50 text-emerald-950';
                    } else if (idx === selectedIdx) {
                      cls = 'border-rose-400 border-b-4 bg-rose-50 text-rose-950';
                    } else {
                      cls = 'border-slate-100 bg-slate-50 text-slate-400';
                    }
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={selectedIdx !== null}
                      onClick={() => chooseAnswer(idx)}
                      className={`btn-tactile flex items-start gap-3 rounded-2xl border-2 px-4 py-3 text-left transition cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-extrabold text-slate-700">
                        {KEYS[idx]}
                      </span>
                      <span className="text-sm font-semibold leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {selectedIdx !== null && (
                <div
                  className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${selectedIdx === activeQuiz.correctIndex
                      ? 'border-emerald-200 bg-emerald-50'
                      : 'border-rose-200 bg-rose-50'
                    }`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
                      {selectedIdx === activeQuiz.correctIndex ? (
                        <>
                          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                          {wasCrit
                            ? `CRITICAL ${MOVE_META[pendingMove].label.toUpperCase()}!`
                            : `${MOVE_META[pendingMove].label} Charged!`}
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4.5 w-4.5 text-rose-600" />
                          Spell Fizzled · Added to Weak-Spot Queue
                        </>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                      {activeQuiz.source.explanation}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={confirmCast}
                    className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-xs font-bold cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4" />
                    Unleash!
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
