import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Coins,
  Flame,
  Heart,
  Pause,
  Play,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react';
import type { GameSessionResult, PlayerProgress, Question, SubjectId, YearTierId } from '../../types';
import { SUBJECT_MAP, YEAR_TIER_MAP, computeRank } from '../../config/subjects';
import { RandomQuestionDeck, type ShuffledQuestion } from '../../utils/quizPicker';
import { sfx } from '../../utils/audio';
import { DashSkillSvg, RelicSkillSvg } from '../../components/GameIcons';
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
  const rank = computeRank(progress.xp);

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
        xpEarned:
          summary.bossPhaseReached * 55 + summary.critsLanded * 20 + (summary.victory ? 180 : 30),
        coinsEarned:
          summary.bossPhaseReached * 22 + summary.critsLanded * 10 + (summary.victory ? 105 : 20),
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
      const map: Record<string, number> = {
        a: 0,
        b: 1,
        c: 2,
        d: 3,
        '1': 0,
        '2': 1,
        '3': 2,
        '4': 3,
      };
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
  const heartsFull = Math.ceil((snap.heroHp / snap.heroMaxHp) * 5);
  const manaPct = Math.round((snap.manaShards / snap.manaRequired) * 100);
  const ringCircumference = 2 * Math.PI * 24;
  const ringOffset = ringCircumference * (1 - manaPct / 100);

  return (
    <div className="relative h-[calc(100vh-48px)] w-full overflow-hidden">
      {/* FULL-VIEWPORT 3D COLOSSEUM CANVAS */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* FLOATING 3D DAMAGE / CRIT TEXTS */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {floatTexts.map((ft) => (
          <div
            key={ft.id}
            className="animate-float-text absolute font-display text-base font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
            style={{ left: `${ft.xPct}%`, top: `${ft.yPct}%`, color: ft.color }}
          >
            {ft.text}
          </div>
        ))}
      </div>

      {/* TOP HUD: LEFT BREADCRUMB + ORNATE DIAMOND-FRAMED BOSS HP BAR + PAUSE (Matches Reference Image 3!) */}
      <div className="pointer-events-none absolute inset-x-3.5 top-3 flex items-start justify-between gap-2">
        <div className="pointer-events-auto fantasy-panel inline-flex items-center overflow-hidden rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 border-r border-white/12 px-3 py-1.5 text-slate-200 hover:bg-white/10 hover:text-[#FCE38A] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Hub
          </button>
          <span className="px-3 py-1.5 font-display text-[#FAF6EC]">Boss Raid 3D: Relic Duel</span>
        </div>

        {/* Center Ornate Boss Health Bar + Hanging Brass Syllabus Shield */}
        <div className="flex w-full max-w-[440px] flex-col items-center">
          <div className="mb-1 flex items-center gap-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
            <span className="font-display text-base font-bold tracking-wide text-white">
              {snap.bossName} · Phase {snap.bossPhase}/3
            </span>
            {snap.bossStaggered && (
              <span className="rounded bg-[#FCE38A] px-2 py-0.5 text-[10px] font-extrabold text-[#1A1204]">
                STAGGERED!
              </span>
            )}
          </div>

          {/* Brass-Framed Diamond-Tipped Crimson Bar */}
          <div className="relative flex w-full items-center">
            <span className="h-3.5 w-3.5 shrink-0 rotate-45 border-2 border-[#FCE38A] bg-[#8C5616] shadow" />
            <div className="relative -mx-1.5 h-5 flex-1 overflow-hidden border-2 border-[#D7A647] bg-[#161010]/90 shadow-[0_4px_14px_rgba(0,0,0,0.65)]">
              <div
                className="h-full bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#F59E0B] transition-all duration-200"
                style={{ width: `${bossPct}%` }}
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-white/20" />
              <div className="absolute inset-y-0 left-1/3 w-0.5 bg-[#120A0A]/80" />
              <div className="absolute inset-y-0 left-2/3 w-0.5 bg-[#120A0A]/80" />
            </div>
            <span className="h-3.5 w-3.5 shrink-0 rotate-45 border-2 border-[#FCE38A] bg-[#8C5616] shadow" />
          </div>

          {/* Hanging Brass Syllabus Crest Under Bar */}
          <div className="-mt-0.5 rounded-b-xl border-x-2 border-b-2 border-[#D7A647] bg-gradient-to-b from-[#7B4D17] to-[#4A2D0C] px-4 py-0.5 tabular-nums text-[11px] font-extrabold text-[#FFF3C4] shadow-md">
            {pathwayLabel} {subj.shortName} {sylCode} · {snap.bossHp}/{snap.bossMaxHp}
          </div>
        </div>

        <button
          type="button"
          onClick={() => engineRef.current?.togglePause()}
          className="pointer-events-auto fantasy-panel btn-game rounded-xl p-2 text-slate-100 hover:border-[#F5C451] cursor-pointer"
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
        <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 rounded-full border border-[#F5C451]/70 bg-[#2C100C]/92 px-4 py-1.5 font-display text-xs font-bold text-[#FFE4D9] shadow-lg">
          <Flame className="mr-1.5 inline h-3.5 w-3.5 text-[#F97316]" />
          {snap.warningText}
        </div>
      )}

      {/* BOTTOM HUD: LEFT HERO HEARTS/LEVEL/DASH + RIGHT EMBOSSED SPELLCAST CTA & CIRCULAR MANA RING (Matches Reference Image 3!) */}
      <div className="pointer-events-none absolute inset-x-3.5 bottom-8 flex items-end justify-between gap-3">
        {/* Bottom-Left: 5 Hearts + Coins + Level XP Bar + Dash [Space] */}
        <div className="pointer-events-auto fantasy-panel flex items-center gap-3.5 rounded-2xl px-4 py-2.5">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-0.5" title={`Hero HP: ${snap.heroHp}/${snap.heroMaxHp}`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Heart
                    key={n}
                    className={`h-4.5 w-4.5 transition ${
                      n <= heartsFull
                        ? 'fill-[#EF4444] text-[#7F1D1D] drop-shadow'
                        : 'fill-white/12 text-white/25'
                    }`}
                  />
                ))}
              </div>
              <span className="inline-flex items-center gap-1 tabular-nums text-xs font-extrabold text-[#FCE38A]">
                <Coins className="h-3.5 w-3.5 text-[#F5C451]" />
                {snap.score}
              </span>
            </div>

            <div className="mt-1.5 flex items-center gap-2">
              <span className="tabular-nums text-[11px] font-bold text-slate-300">
                Level {rank.level} XP
              </span>
              <div className="h-2 w-24 overflow-hidden rounded-full bg-black/45">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#D49123] to-[#FCE38A]"
                  style={{ width: `${Math.max(12, rank.pct)}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => engineRef.current?.triggerDash()}
            title="Invulnerable Dash to evade red floor attacks & shockwaves (Space / Shift)"
            className="btn-game flex flex-col items-center rounded-xl border border-white/14 bg-[#0D1C24] px-2.5 py-1.5 hover:border-[#38BDF8] cursor-pointer"
          >
            <DashSkillSvg className="h-7 w-7" />
            <span className="tabular-nums text-[10px] font-extrabold text-sky-200">
              {snap.dashReadyPct < 100 ? `${snap.dashReadyPct}%` : '[Space]'}
            </span>
          </button>
        </div>

        {/* Bottom-Right: Embossed Gold Spellcast Quiz Burst [E] + Circular Mana Ring + 3 Relic Icons */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <button
            type="button"
            disabled={!snap.spellReady}
            onClick={() => engineRef.current?.tryOpenSpellcast()}
            title="Collect 3 Mana Shards & trigger Spellcast Quiz Burst! Answer in <6s for Critical Stagger!"
            className={`btn-game rounded-2xl px-6 py-2.5 text-center font-display text-sm font-bold leading-tight cursor-pointer ${
              snap.spellReady
                ? 'btn-gold-embossed animate-pulse-gold'
                : 'fantasy-panel text-slate-300 opacity-80 cursor-not-allowed'
            }`}
          >
            <div>Spellcast Quiz Burst</div>
            <div className="text-[11px] font-extrabold opacity-85">
              {snap.spellReady ? '[E] READY!' : `Collect Shards (${snap.manaShards}/${snap.manaRequired})`}
            </div>
          </button>

          <div className="flex items-center gap-2.5">
            {/* Circular Glowing Mana Ring Gauge */}
            <div className="relative flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#0C1921]/92 shadow-[0_0_20px_rgba(56,189,248,0.3)]">
              <svg className="h-[60px] w-[60px] -rotate-90" viewBox="0 0 60 60">
                <circle
                  cx="30"
                  cy="30"
                  r="24"
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="5"
                />
                <circle
                  cx="30"
                  cy="30"
                  r="24"
                  fill="none"
                  stroke={snap.spellReady ? '#38BDF8' : '#F5C451'}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span className="tabular-nums text-xs font-extrabold text-white">{manaPct}%</span>
                <span className="mt-0.5 text-[8.5px] font-bold text-sky-300">
                  {snap.spellReady ? 'Charged' : 'Mana'}
                </span>
              </div>
            </div>

            {/* 3 Sculpted Relic Spell Slots */}
            <div className="fantasy-panel flex items-center gap-1.5 rounded-2xl p-1.5">
              {(['fire', 'frost', 'storm'] as const).map((variant, idx) => {
                const lit = idx < snap.manaShards;
                return (
                  <div
                    key={variant}
                    className={`rounded-xl border-2 p-0.5 transition ${
                      lit
                        ? 'border-[#F5C451] shadow-[0_0_12px_rgba(245,196,81,0.45)]'
                        : 'border-white/15 opacity-45 grayscale'
                    }`}
                  >
                    <RelicSkillSvg variant={variant} className="h-10 w-10" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM GROUNDED INSTRUCTION BAR */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-7 items-center justify-center border-t border-white/10 bg-[#0D1A22]/85 px-4 text-[11px] font-semibold text-slate-200 backdrop-blur-sm">
        Collect 3 glowing Mana Shards &amp; press [E] to trigger Spellcast Quiz! Evade red telegraphs with WASD &amp; [Space] Dash.
      </div>

      {/* SPELLCAST QUIZ BURST MODAL (WITH LIVE <6s SPEED CRIT BAR!) */}
      {spellQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="animate-pop fantasy-plaque w-full max-w-2xl overflow-hidden rounded-3xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D7A647]/35 bg-[#162C36] px-5 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#FCE38A]">
                  <Zap className="h-4 w-4 text-[#F5C451]" />
                  Spellcast Quiz Burst
                </span>
                <span className="rounded-lg bg-sky-500/20 px-2 py-0.5 text-[11px] font-bold text-sky-200">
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
                className={`rounded-lg px-2.5 py-0.5 tabular-nums text-xs font-extrabold ${
                  critPct > 0
                    ? 'bg-[#F5C451]/25 text-[#FCE38A]'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {critPct > 0
                  ? 'SPEED CRIT READY (<6s → 265 DMG + STAGGER)'
                  : 'Standard Spell (165 DMG)'}
              </span>
            </div>

            <div className="h-2 w-full bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-[#38BDF8] via-[#F5C451] to-[#FCE38A] transition-all duration-75"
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
                    'border-white/14 bg-white/5 text-slate-100 hover:border-[#F5C451] hover:bg-[#F5C451]/12';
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
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-black/40 text-xs font-extrabold text-[#FCE38A]">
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
                    className="btn-game btn-gold-embossed inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 font-display text-xs font-bold cursor-pointer"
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

      {snap.paused && !spellQuiz && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm">
          <h2 className="font-display text-3xl font-bold text-white">Boss Raid Paused</h2>
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            className="btn-game btn-gold-embossed mt-4 rounded-2xl px-6 py-3 font-display text-sm font-bold cursor-pointer"
          >
            Resume Duel
          </button>
        </div>
      )}
    </div>
  );
}
