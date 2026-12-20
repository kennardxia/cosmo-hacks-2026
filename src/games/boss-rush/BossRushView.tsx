import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Atom,
  BookMarked,
  BookOpen,
  Clock,
  Code2,
  Flame,
  Heart,
  Sigma,
  Swords,
  Zap,
} from 'lucide-react';
import type {
  GameSessionResult,
  PlayerProgress,
  Question,
  SubjectId,
  YearTierId,
} from '../../types';
import { SUBJECT_MAP, YEAR_TIER_MAP } from '../../config/subjects';
import { pickNextQuestion, type ShuffledQuestion } from '../../utils/quizPicker';
import { sfx } from '../../utils/audio';

interface BossRushViewProps {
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

const OPTION_KEYS = ['A', 'B', 'C', 'D'] as const;
const MAX_PLAYER_HP = 5;
const STARTING_TIME = 90;
const CRIT_WINDOW_MS = 6000;

interface DamagePopup {
  id: number;
  text: string;
  color: string;
}

export function BossRushView({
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
}: BossRushViewProps) {
  const subjectMeta = SUBJECT_MAP[subject];
  const yearMeta = YEAR_TIER_MAP[yearTier];
  const bossMaxHp = Math.round(1000 * yearMeta.tierMultiplier);

  const [bossHp, setBossHp] = useState(bossMaxHp);
  const [playerHp, setPlayerHp] = useState(MAX_PLAYER_HP);
  const [timeLeft, setTimeLeft] = useState(STARTING_TIME);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [bossHit, setBossHit] = useState(false);
  const [playerHit, setPlayerHit] = useState(false);
  const [popups, setPopups] = useState<DamagePopup[]>([]);
  const [qStartTime, setQStartTime] = useState<number>(() => performance.now());
  const [critPct, setCritPct] = useState(100);

  const recentIdsRef = useRef<string[]>([]);
  const missedRef = useRef<Question[]>([]);
  const newlyMasteredRef = useRef<string[]>([]);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const finishedRef = useRef(false);
  const popupIdRef = useRef(1);

  const [currentQ, setCurrentQ] = useState<ShuffledQuestion>(() => {
    const q = pickNextQuestion(pool, progress, [], weakSpotOnly);
    recentIdsRef.current.push(q.source.id);
    return q;
  });

  const endSession = useCallback(
    (
      victory: boolean,
      finalScore: number,
      finalAnswered: number,
      finalCorrect: number,
      finalMaxStreak: number,
      finalTimeLeft: number
    ) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (victory) sfx.victory();
      else sfx.defeat();

      onComplete({
        id: `br_${Date.now().toString(36)}`,
        game: 'boss-rush',
        subject,
        yearTier,
        deckTitle,
        customDeckId: customDeckId ?? undefined,
        weakSpotOnly,
        victory,
        score: finalScore,
        bossName: subjectMeta.bossName,
        timeRemaining: Math.max(0, finalTimeLeft),
        answered: finalAnswered,
        correct: finalCorrect,
        maxStreak: finalMaxStreak,
        newlyMasteredIds: newlyMasteredRef.current,
        missed: missedRef.current,
        timestamp: Date.now(),
      });
    },
    [customDeckId, deckTitle, onComplete, subject, subjectMeta.bossName, weakSpotOnly, yearTier]
  );

  // Main countdown timer
  useEffect(() => {
    if (finishedRef.current || selectedIdx !== null || timeLeft <= 0) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [selectedIdx, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current && bossHp > 0 && playerHp > 0) {
      endSession(false, score, answeredCount, correctCount, maxStreak, 0);
    }
  }, [answeredCount, bossHp, correctCount, endSession, maxStreak, playerHp, score, timeLeft]);

  // Smooth 6s Speed CRIT visual bar
  useEffect(() => {
    if (selectedIdx !== null || finishedRef.current) return;
    const id = window.setInterval(() => {
      const elapsed = performance.now() - qStartTime;
      const pct = Math.max(0, Math.round(((CRIT_WINDOW_MS - elapsed) / CRIT_WINDOW_MS) * 100));
      setCritPct(pct);
    }, 80);
    return () => window.clearInterval(id);
  }, [qStartTime, selectedIdx]);

  const spawnPopup = (text: string, color: string) => {
    const id = popupIdRef.current++;
    setPopups((prev) => [...prev, { id, text, color }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 850);
  };

  const advanceQuestion = useCallback(() => {
    const next = pickNextQuestion(pool, progressRef.current, recentIdsRef.current, weakSpotOnly);
    recentIdsRef.current.push(next.source.id);
    setCurrentQ(next);
    setSelectedIdx(null);
    setQStartTime(performance.now());
    setCritPct(100);
  }, [pool, weakSpotOnly]);

  const handleChoose = useCallback(
    (idx: number) => {
      if (selectedIdx !== null || finishedRef.current) return;
      setSelectedIdx(idx);
      const isCorrect = idx === currentQ.correctIndex;
      const elapsedMs = performance.now() - qStartTime;
      const nextAnswered = answeredCount + 1;
      setAnsweredCount(nextAnswered);

      if (isCorrect) {
        const nextStreak = streak + 1;
        const nextMaxStreak = Math.max(maxStreak, nextStreak);
        const nextCorrect = correctCount + 1;
        const isSpeedCrit = elapsedMs <= CRIT_WINDOW_MS;
        const baseDmg = 135;
        const streakBonus = Math.min(nextStreak - 1, 5) * 28;
        const dmg = Math.round((baseDmg + streakBonus) * (isSpeedCrit ? 1.6 : 1));
        const pts = dmg + (isSpeedCrit ? 60 : 0);
        const nextBossHp = Math.max(0, bossHp - dmg);
        const nextScore = score + pts;

        setStreak(nextStreak);
        setMaxStreak(nextMaxStreak);
        setCorrectCount(nextCorrect);
        setBossHp(nextBossHp);
        setScore(nextScore);
        setBossHit(true);
        window.setTimeout(() => setBossHit(false), 360);

        const { newlyMastered } = onAnswerRecorded(currentQ.source.id, true, nextStreak);
        if (newlyMastered) newlyMasteredRef.current.push(currentQ.source.id);

        sfx.hitBoss(isSpeedCrit || nextStreak >= 3);
        spawnPopup(
          isSpeedCrit ? `CRIT -${dmg}!` : `-${dmg}`,
          isSpeedCrit ? '#fcd34d' : '#34d399'
        );

        if (nextBossHp <= 0) {
          const finalScore = nextScore + timeLeft * 12 + playerHp * 80;
          window.setTimeout(() => {
            endSession(true, finalScore, nextAnswered, nextCorrect, nextMaxStreak, timeLeft);
          }, 550);
          return;
        }
      } else {
        const nextPlayerHp = Math.max(0, playerHp - 1);
        setStreak(0);
        setPlayerHp(nextPlayerHp);
        setPlayerHit(true);
        window.setTimeout(() => setPlayerHit(false), 360);
        missedRef.current.push(currentQ.source);
        onAnswerRecorded(currentQ.source.id, false, 0);
        sfx.wrong();
        spawnPopup('COUNTER -1 HP', '#fb7185');

        if (nextPlayerHp <= 0) {
          window.setTimeout(() => {
            endSession(false, score, nextAnswered, correctCount, maxStreak, timeLeft);
          }, 650);
          return;
        }
      }
    },
    [
      answeredCount,
      bossHp,
      correctCount,
      currentQ,
      endSession,
      maxStreak,
      onAnswerRecorded,
      playerHp,
      qStartTime,
      score,
      selectedIdx,
      streak,
      timeLeft,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedIdx !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          advanceQuestion();
        }
        return;
      }
      const key = e.key.toLowerCase();
      const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      if (key in map) {
        e.preventDefault();
        handleChoose(map[key]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advanceQuestion, handleChoose, selectedIdx]);

  const BossIcon =
    subject === 'english'
      ? BookOpen
      : subject === 'math'
        ? Sigma
        : subject === 'science'
          ? Atom
          : Code2;

  const bossPct = Math.max(0, Math.round((bossHp / bossMaxHp) * 100));
  const timeDanger = timeLeft <= 15;

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 sm:py-8">
      {/* Top Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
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
              <Swords className="h-4 w-4 text-violet-400" />
              <h1 className="font-display text-lg font-bold text-white">Boss Rush Arena</h1>
            </div>
            <p className="text-xs text-slate-400">{deckTitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-sm font-bold text-amber-300">
            {score.toLocaleString()} pts
          </div>
          <div
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold ${
              timeDanger
                ? 'animate-pulse border-rose-400/60 bg-rose-500/20 text-rose-200'
                : 'border-sky-400/30 bg-sky-500/10 text-sky-200'
            }`}
          >
            <Clock className="h-4 w-4" />
            {timeLeft}s
          </div>
          <div
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 ${
              playerHit
                ? 'animate-shake border-rose-400 bg-rose-500/25'
                : 'border-rose-400/30 bg-rose-500/10'
            }`}
          >
            {Array.from({ length: MAX_PLAYER_HP }).map((_, i) => (
              <Heart
                key={i}
                className={`h-4 w-4 transition ${
                  i < playerHp ? 'fill-rose-400 text-rose-400' : 'text-slate-700'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Boss Stage */}
      <div className="glass-panel relative overflow-hidden rounded-3xl border border-slate-700/70 p-6 sm:p-8">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full opacity-40 blur-3xl"
          style={{ backgroundColor: subjectMeta.bossColor }}
        />

        <div className="relative flex flex-col items-center text-center">
          {popups.map((p) => (
            <div
              key={p.id}
              className="animate-dmg-float pointer-events-none absolute top-4 left-1/2 z-20 font-display text-2xl font-extrabold drop-shadow-lg"
              style={{ color: p.color }}
            >
              {p.text}
            </div>
          ))}

          <div
            className={`flex h-24 w-24 items-center justify-center rounded-3xl border-2 shadow-2xl transition ${
              bossHit ? 'animate-shake scale-95 brightness-150' : 'animate-float-slow'
            }`}
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.85)',
              borderColor: subjectMeta.bossColor,
              boxShadow: `0 0 36px ${subjectMeta.bossGlow}`,
            }}
          >
            <BossIcon className="h-12 w-12" style={{ color: subjectMeta.bossColor }} />
          </div>

          <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-widest text-slate-400">
            {subjectMeta.bossTitle} · {yearMeta.label} ({yearMeta.pathwayName})
          </p>
          <h2 className="font-display text-2xl font-bold text-white">{subjectMeta.bossName}</h2>

          <div className="mt-4 w-full max-w-md">
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
              <span className="text-slate-300">Boss HP</span>
              <span className="font-mono text-amber-300">
                {bossHp} / {bossMaxHp} ({bossPct}%)
              </span>
            </div>
            <div className="h-4 overflow-hidden rounded-full border border-slate-700/70 bg-slate-950/90 p-0.5">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${bossPct}%`,
                  background: `linear-gradient(90deg, ${subjectMeta.bossColor}, #f5b041)`,
                }}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {streak >= 2 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/35 bg-orange-500/20 px-3 py-1 text-xs font-bold text-orange-300">
                <Flame className="h-3.5 w-3.5" />
                {streak}× Combo Overdrive!
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-medium text-slate-300">
              <Zap className={`h-3.5 w-3.5 ${critPct > 0 ? 'text-amber-400' : 'text-slate-500'}`} />
              {critPct > 0 ? 'Speed CRIT Ready (1.6×)' : 'Normal Strike'}
            </span>
          </div>
        </div>
      </div>

      {/* Battle Question Card */}
      <div className="glass-panel mt-5 overflow-hidden rounded-3xl border border-slate-700/70">
        {/* Speed CRIT depleting bar */}
        <div className="h-1 w-full bg-slate-900">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 transition-all duration-75"
            style={{ width: `${critPct}%` }}
          />
        </div>

        <div className="p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 font-mono text-xs font-bold text-slate-300">
              Round {answeredCount + (selectedIdx === null ? 1 : 0)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/25 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-sky-300">
              <BookMarked className="h-3 w-3" />
              {currentQ.source.topic}
            </span>
            {currentQ.isWeakSpot && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                Weak Spot Strike
              </span>
            )}
          </div>

          <p className="font-display text-lg font-bold leading-snug text-white sm:text-xl">
            {currentQ.source.question}
          </p>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {currentQ.options.map((opt, idx) => {
              const isPicked = selectedIdx === idx;
              const isRight = idx === currentQ.correctIndex;
              let cls =
                'border-slate-700/80 bg-slate-900/85 text-slate-200 hover:border-amber-400/60 hover:bg-slate-800';
              if (selectedIdx !== null) {
                if (isRight) cls = 'border-emerald-400 bg-emerald-500/15 text-emerald-100';
                else if (isPicked) cls = 'border-rose-400 bg-rose-500/15 text-rose-100';
                else cls = 'border-slate-800 bg-slate-900/40 text-slate-500';
              }

              return (
                <button
                  key={`${currentQ.source.id}-${idx}`}
                  type="button"
                  disabled={selectedIdx !== null}
                  onClick={() => handleChoose(idx)}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${cls} ${
                    selectedIdx === null ? 'cursor-pointer active:scale-[0.99]' : 'cursor-default'
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-950/70 font-mono text-xs font-bold text-slate-300">
                    {OPTION_KEYS[idx]}
                  </span>
                  <span className="flex-1">{opt}</span>
                </button>
              );
            })}
          </div>

          {selectedIdx !== null && bossHp > 0 && playerHp > 0 && (
            <div className="animate-pop-in mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700 bg-slate-950/70 p-4">
              <p className="max-w-xl text-sm text-slate-200">
                <strong
                  className={
                    selectedIdx === currentQ.correctIndex ? 'text-emerald-300' : 'text-rose-300'
                  }
                >
                  {selectedIdx === currentQ.correctIndex ? 'Direct Hit! ' : 'Boss Counter! '}
                </strong>
                {currentQ.source.explanation}
              </p>
              <button
                type="button"
                onClick={advanceQuestion}
                className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300 cursor-pointer"
              >
                Next Attack →
              </button>
            </div>
          )}

          {selectedIdx === null && (
            <p className="mt-3 text-center text-[11px] text-slate-500">
              Press <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-300">A–D</kbd>{' '}
              or <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-300">1–4</kbd> ·{' '}
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-300">Enter</kbd> for next round
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
