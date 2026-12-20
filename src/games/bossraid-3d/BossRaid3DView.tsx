import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Diamond,
  Flame,
  Heart,
  Pause,
  Play,
  Skull,
  Sparkles,
  Wind,
  XCircle,
  Zap,
} from 'lucide-react';
import type { GameSessionResult, PlayerProgress, Question, SubjectId, YearTierId } from '../../types';
import { SUBJECT_MAP, YEAR_TIER_MAP } from '../../config/subjects';
import { RandomQuestionDeck, type ShuffledQuestion } from '../../utils/quizPicker';
import { sfx } from '../../utils/audio';
import {
  BOSS_MAX_HP,
  BossRaid3DEngine,
  HERO_MAX_HP,
  MANA_SHARDS_REQUIRED,
  type BossRaidHudSnap,
  type RaidFloatText,
} from './BossRaid3DEngine';

interface BossRaid3DViewProps {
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

const CRIT_WINDOW_MS = 6000;
const KEYS = ['A', 'B', 'C', 'D'] as const;

export function BossRaid3DView({
  subject,
  yearTier,
  deckTitle,
  weakSpotOnly,
  pool,
  progress,
  onAnswerRecorded,
  onComplete,
  onExit,
}: BossRaid3DViewProps) {
  const subj = SUBJECT_MAP[subject];
  const sylCode = subj.syllabuses[yearTier].code;
  const pathwayLabel = YEAR_TIER_MAP[yearTier].pathwayName;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BossRaid3DEngine | null>(null);
  const deckRef = useRef(new RandomQuestionDeck(pool, subject, yearTier, weakSpotOnly));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [snap, setSnap] = useState<BossRaidHudSnap>({
    heroHp: HERO_MAX_HP,
    heroMaxHp: HERO_MAX_HP,
    bossName: subj.bossName,
    bossTitle: subj.bossTitle,
    bossHp: BOSS_MAX_HP,
    bossMaxHp: BOSS_MAX_HP,
    bossPhase: 1,
    bossStaggered: false,
    manaShards: 0,
    manaRequired: MANA_SHARDS_REQUIRED,
    spellReady: false,
    dashReadyPct: 100,
    score: 0,
    critsLanded: 0,
    paused: false,
    warningText: null,
  });

  const [floatTexts, setFloatTexts] = useState<RaidFloatText[]>([]);

  // Spellcast Quiz Burst Modal State (with live <6s Speed CRIT bar!)
  const [spellQuiz, setSpellQuiz] = useState<ShuffledQuestion | null>(null);
  const [quizStartMs, setQuizStartMs] = useState(0);
  const [critPct, setCritPct] = useState(100);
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
    }, 850);
  }, []);

  const openSpellcast = useCallback(() => {
    const q = deckRef.current.next(progressRef.current, weakSpotOnly);
    setSpellQuiz(q);
    setSelectedIdx(null);
    setWasCrit(false);
    setQuizStartMs(performance.now());
    setCritPct(100);
  }, [weakSpotOnly]);

  const handleFinish = useCallback(
    (summary: {
      victory: boolean;
      score: number;
      bossPhaseReached: number;
      critsLanded: number;
    }) => {
      const s = statsRef.current;
      onComplete({
        id: `raid3d_${Date.now().toString(36)}`,
        game: 'bossraid-3d',
        subject,
        yearTier,
        deckTitle,
        weakSpotOnly,
        victory: summary.victory,
        score: summary.score,
        xpEarned: summary.bossPhaseReached * 55 + summary.critsLanded * 20 + (summary.victory ? 180 : 30),
        coinsEarned: summary.bossPhaseReached * 22 + summary.critsLanded * 10 + (summary.victory ? 105 : 20),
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
    [deckTitle, onComplete, subj.bossName, subject, weakSpotOnly, yearTier]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new BossRaid3DEngine(
      canvas,
      progressRef.current.equippedSkin,
      subject,
      setSnap,
      openSpellcast,
      pushFloat,
      handleFinish
    );
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleFinish, openSpellcast, pushFloat, subject]);

  // Live 6-second Speed CRIT bar ticker while Spellcast modal is open
  useEffect(() => {
    if (!spellQuiz || selectedIdx !== null) return;
    const id = window.setInterval(() => {
      const elapsed = performance.now() - quizStartMs;
      setCritPct(Math.max(0, Math.round(((CRIT_WINDOW_MS - elapsed) / CRIT_WINDOW_MS) * 100)));
    }, 60);
    return () => window.clearInterval(id);
  }, [quizStartMs, selectedIdx, spellQuiz]);

  const chooseSpellAnswer = useCallback(
    (idx: number) => {
      if (!spellQuiz || selectedIdx !== null) return;
      const elapsed = performance.now() - quizStartMs;
      const isRight = idx === spellQuiz.correctIndex;
      const isCrit = isRight && elapsed <= CRIT_WINDOW_MS;
      setSelectedIdx(idx);
      setWasCrit(isCrit);

      const s = statsRef.current;
      s.answered += 1;
      if (isRight) {
        s.correct += 1;
        s.streak += 1;
        s.maxStreak = Math.max(s.maxStreak, s.streak);
        const { newlyMastered } = onAnswerRecorded(
          spellQuiz.source.id,
          true,
          s.streak,
          spellQuiz.source.isProcedural
        );
        if (newlyMastered) s.newlyMasteredIds.push(spellQuiz.source.id);
        sfx.correct(s.streak);
      } else {
        s.streak = 0;
        if (!spellQuiz.source.isProcedural) s.missed.push(spellQuiz.source);
        onAnswerRecorded(spellQuiz.source.id, false, 0, spellQuiz.source.isProcedural);
        sfx.wrong();
      }
    },
    [onAnswerRecorded, quizStartMs, selectedIdx, spellQuiz]
  );

  const unleashSpell = useCallback(() => {
    if (!spellQuiz || selectedIdx === null) return;
    const isRight = selectedIdx === spellQuiz.correctIndex;
    setSpellQuiz(null);
    engineRef.current?.setModalPaused(false);
    engineRef.current?.resolveSpellcast(isRight, wasCrit);
  }, [selectedIdx, spellQuiz, wasCrit]);

  // Keyboard shortcuts inside Spellcast Quiz Burst
  useEffect(() => {
    if (!spellQuiz) return;
    const onKey = (e: KeyboardEvent) => {
      if (selectedIdx !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          unleashSpell();
        }
        return;
      }
      const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      const k = e.key.toLowerCase();
      if (k in map) {
        e.preventDefault();
        chooseSpellAnswer(map[k]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chooseSpellAnswer, selectedIdx, spellQuiz, unleashSpell]);

  const bossPct = Math.max(0, (snap.bossHp / snap.bossMaxHp) * 100);
  const heroPct = Math.max(0, (snap.heroHp / snap.heroMaxHp) * 100);

  return (
    <div className="relative h-[calc(100vh-46px)] w-full overflow-hidden">
      {/* FULL-VIEWPORT 3D COLOSSEUM CANVAS */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* FLOATING 3D DAMAGE / CRIT TEXTS */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {floatTexts.map((ft) => (
          <div
            key={ft.id}
            className="animate-float-text absolute font-display text-base font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
            style={{ left: `${ft.xPct}%`, top: `${ft.yPct}%`, color: ft.color }}
          >
            {ft.text}
          </div>
        ))}
      </div>

      {/* TOP HUD: BACK BUTTON + GIANT 3-PHASE BOSS HEALTH BAR + PAUSE */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="hud-panel btn-game inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/15 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Hub
          </button>
          <span className="hud-panel hidden rounded-xl px-2.5 py-1.5 font-mono text-[11px] font-extrabold text-[#FFD97D] sm:inline">
            {pathwayLabel} {subj.shortName} {sylCode}
          </span>
        </div>

        {/* Center Boss Phase HP Bar */}
        <div className="hud-panel w-full max-w-md rounded-2xl border-[#EF5B3B]/55 px-4 py-2">
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Skull className="h-4 w-4 text-[#EF5B3B]" />
              <span className="font-display text-sm font-bold text-white">{snap.bossName}</span>
              <span className="rounded bg-[#EF5B3B]/25 px-1.5 py-0.2 font-mono text-[10px] font-extrabold text-[#FFB09E]">
                PHASE {snap.bossPhase}/3
              </span>
              {snap.bossStaggered && (
                <span className="rounded bg-[#FDE047] px-1.5 py-0.2 font-mono text-[10px] font-extrabold text-[#1A1204]">
                  STAGGERED!
                </span>
              )}
            </div>
            <span className="font-mono text-xs font-extrabold text-slate-200">
              {snap.bossHp}/{snap.bossMaxHp}
            </span>
          </div>
          <div className="relative h-3 overflow-hidden rounded-full bg-white/12">
            <div
              className="h-full bg-gradient-to-r from-[#EF5B3B] via-[#F97316] to-[#F5B731] transition-all duration-200"
              style={{ width: `${bossPct}%` }}
            />
            {/* Phase Divider Ticks at 33% & 66% */}
            <div className="absolute inset-y-0 left-1/3 w-0.5 bg-black/60" />
            <div className="absolute inset-y-0 left-2/3 w-0.5 bg-black/60" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => engineRef.current?.togglePause()}
          className="pointer-events-auto hud-panel btn-game rounded-xl p-2 text-slate-200 hover:bg-white/15 cursor-pointer"
          title="Pause (P)"
        >
          {snap.paused ? (
            <Play className="h-4 w-4 text-emerald-400" />
          ) : (
            <Pause className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* TELEGRAPH / PHASE WARNING TOAST */}
      {snap.warningText && (
        <div className="pointer-events-none absolute top-22 left-1/2 -translate-x-1/2 rounded-full border border-[#EF5B3B]/65 bg-[#2A0E0A]/90 px-4 py-1.5 font-display text-xs font-bold text-[#FFD4CC] shadow-lg">
          <Flame className="mr-1.5 inline h-3.5 w-3.5 text-[#F97316]" />
          {snap.warningText}
        </div>
      )}

      {/* BOTTOM ACTION HUD: HERO HP, MANA SHARDS, SPELLCAST BURST & SPACE DASH */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3">
        {/* Hero HP & Score */}
        <div className="pointer-events-auto hud-panel flex items-center gap-4 rounded-2xl px-4 py-2.5">
          <div>
            <div className="flex items-center justify-between text-xs font-extrabold text-[#FF9B85]">
              <span className="inline-flex items-center gap-1">
                <Heart className="h-3.5 w-3.5 fill-[#EF5B3B] text-[#EF5B3B]" />
                Hero HP
              </span>
              <span className="font-mono">
                {snap.heroHp}/{snap.heroMaxHp}
              </span>
            </div>
            <div className="mt-1 h-2.5 w-36 overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#86EFAC] transition-all"
                style={{ width: `${heroPct}%` }}
              />
            </div>
          </div>

          <div className="border-l border-white/12 pl-3 font-mono text-xs">
            <div className="font-extrabold text-[#FFD97D]">{snap.score} pts</div>
            <div className="text-[10px] text-slate-400">{snap.critsLanded} Crits</div>
          </div>
        </div>

        {/* Center/Right: 3-Shard Mana Gauge + Cast Spell [E] + Dash [Space] */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="hud-panel flex items-center gap-2 rounded-2xl px-3.5 py-2">
            <div
              className="flex items-center gap-1"
              title="Collect 3 glowing cyan Mana Shards in the colosseum to trigger a Spellcast Quiz Burst!"
            >
              {[0, 1, 2].map((idx) => {
                const lit = idx < snap.manaShards;
                return (
                  <Diamond
                    key={idx}
                    className={`h-4.5 w-4.5 transition-all ${
                      lit
                        ? 'fill-[#38BDF8] text-[#BAE6FD] drop-shadow-[0_0_8px_rgba(56,189,248,0.9)]'
                        : 'fill-white/10 text-white/25'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              disabled={!snap.spellReady}
              onClick={() => engineRef.current?.tryOpenSpellcast()}
              title="Trigger a Cambridge Spellcast Quiz Burst! Answer in <6s for a Critical Stagger!"
              className={`btn-game inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-display text-xs font-bold cursor-pointer ${
                snap.spellReady
                  ? 'animate-pulse-gold bg-[#38BDF8] text-[#071D2B] shadow-[0_4px_0_#0369A1]'
                  : 'bg-white/8 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              {snap.spellReady
                ? 'CAST RELIC SPELL [E]'
                : `Collect Shards (${snap.manaShards}/3)`}
            </button>
          </div>

          <button
            type="button"
            onClick={() => engineRef.current?.triggerDash()}
            title="Invulnerable Dash to dodge red attacks & shockwaves (Space / Shift)"
            className="hud-panel btn-game inline-flex items-center gap-1.5 rounded-2xl border-sky-400/40 px-4 py-3 text-xs font-extrabold text-sky-200 cursor-pointer"
          >
            <Wind className="h-4 w-4 text-sky-300" />
            Dash [Space] ({snap.dashReadyPct}%)
          </button>
        </div>
      </div>

      {/* SPELLCAST QUIZ BURST MODAL (WITH LIVE <6s SPEED CRIT BAR!) */}
      {spellQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="animate-pop w-full max-w-2xl overflow-hidden rounded-3xl border-2 border-[#38BDF8]/65 bg-[#0D1A22] shadow-2xl">
            {/* Speed CRIT Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#132632] px-5 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#7DD3FC]">
                  <Zap className="h-4 w-4 text-[#F5B731]" />
                  Spellcast Quiz Burst
                </span>
                <span className="rounded-lg bg-sky-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-300">
                  {spellQuiz.source.topic}
                </span>
                {spellQuiz.isWeakSpot && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#EF5B3B]/25 px-2 py-0.5 text-[11px] font-bold text-[#FFB09E]">
                    <AlertTriangle className="h-3 w-3" />
                    Weak Spot
                  </span>
                )}
              </div>

              <span
                className={`rounded-lg px-2.5 py-0.5 font-mono text-xs font-extrabold ${
                  critPct > 0
                    ? 'bg-[#F5B731]/25 text-[#FDE047]'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {critPct > 0 ? 'SPEED CRIT READY (<6s → 265 DMG + STAGGER)' : 'Standard Spell (165 DMG)'}
              </span>
            </div>

            {/* Live Shrinking 6s Speed CRIT Bar */}
            <div className="h-2 w-full bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-[#38BDF8] via-[#F5B731] to-[#FDE047] transition-all duration-75"
                style={{ width: `${critPct}%` }}
              />
            </div>

            <div className="p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold leading-snug text-white sm:text-xl">
                {spellQuiz.source.question}
              </h2>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {spellQuiz.options.map((opt, idx) => {
                  let cls =
                    'border-white/12 bg-white/5 text-slate-100 hover:border-[#38BDF8] hover:bg-[#38BDF8]/15';
                  if (selectedIdx !== null) {
                    if (idx === spellQuiz.correctIndex) {
                      cls = 'border-emerald-400 bg-emerald-500/25 text-white';
                    } else if (idx === selectedIdx) {
                      cls = 'border-[#EF5B3B] bg-[#EF5B3B]/25 text-white';
                    } else {
                      cls = 'border-white/8 bg-white/3 text-slate-500';
                    }
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={selectedIdx !== null}
                      onClick={() => chooseSpellAnswer(idx)}
                      className={`flex items-start gap-3 rounded-2xl border-2 px-4 py-3 text-left transition cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-black/35 font-mono text-xs font-extrabold text-[#F5B731]">
                        {KEYS[idx]}
                      </span>
                      <span className="text-sm font-semibold leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {selectedIdx !== null && (
                <div
                  className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
                    selectedIdx === spellQuiz.correctIndex
                      ? 'border-emerald-400/45 bg-emerald-500/15'
                      : 'border-[#EF5B3B]/50 bg-[#EF5B3B]/15'
                  }`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 font-display text-sm font-bold text-white">
                      {selectedIdx === spellQuiz.correctIndex ? (
                        <>
                          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400" />
                          {wasCrit
                            ? 'CRITICAL HIT! 265 DMG + Boss Staggered!'
                            : 'Spell Charged! 165 DMG + 10 HP Heal'}
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4.5 w-4.5 text-[#FF8A70]" />
                          Spell Misfired (-10 HP) · Added to Weak-Spot Queue
                        </>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-200">
                      {spellQuiz.source.explanation}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={unleashSpell}
                    className="btn-game inline-flex items-center gap-1.5 rounded-xl bg-[#F5B731] px-4 py-2.5 font-display text-xs font-bold text-[#1A1204] shadow-[0_3px_0_#9A5F0C] cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4" />
                    Unleash Spell!
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {snap.paused && !spellQuiz && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm">
          <h2 className="font-display text-3xl font-bold text-white">Boss Raid Paused</h2>
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            className="btn-game mt-4 rounded-2xl bg-[#EF5B3B] px-6 py-3 font-display text-sm font-bold text-white shadow-[0_4px_0_#991B1B] cursor-pointer"
          >
            Resume Duel
          </button>
        </div>
      )}
    </div>
  );
}
