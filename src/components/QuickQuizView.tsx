import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import type {
  DifficultyTierId,
  GameSessionResult,
  GradeId,
  PlayerProgress,
  Question,
  SubjectId,
} from '../types';
import { DIFFICULTY_MAP, GRADE_MAP, SUBJECT_MAP } from '../config/subjects';
import { RandomQuestionDeck, type ShuffledQuestion } from '../utils/quizPicker';
import { sfx } from '../utils/audio';

interface QuickQuizViewProps {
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
  onCancel: () => void;
}

interface AnsweredRecord {
  question: ShuffledQuestion;
  chosenIdx: number; // -1 if timed out
  isCorrect: boolean;
  timeTakenSec: number;
}

const TOTAL_QUESTIONS = 10;
const KEYS = ['A', 'B', 'C', 'D'] as const;

export function QuickQuizView({
  subject,
  grade,
  difficulty,
  deckTitle,
  weakSpotOnly,
  pool,
  progress,
  onAnswerRecorded,
  onComplete,
  onCancel,
}: QuickQuizViewProps) {
  const subj = SUBJECT_MAP[subject];
  const gradeMeta = GRADE_MAP[grade];
  const diffMeta = DIFFICULTY_MAP[difficulty];
  const maxSec = diffMeta.timerSeconds;

  const deckRef = useRef(new RandomQuestionDeck(pool, subject, grade, weakSpotOnly));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [questions] = useState<ShuffledQuestion[]>(() => {
    const list: ShuffledQuestion[] = [];
    for (let i = 0; i < TOTAL_QUESTIONS; i++) {
      list.push(deckRef.current.next(progressRef.current, weakSpotOnly));
    }
    return list;
  });

  // Live index = current question being answered; viewIdx allows Rewind (<) & Forward (>) into answered items!
  const [liveIdx, setLiveIdx] = useState(0);
  const [viewIdx, setViewIdx] = useState(0);
  const [records, setRecords] = useState<(AnsweredRecord | null)[]>(() =>
    Array(TOTAL_QUESTIONS).fill(null)
  );
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(maxSec);
  const [finished, setFinished] = useState(false);

  const newlyMasteredRef = useRef<string[]>([]);
  const questionStartMsRef = useRef<number>(performance.now());
  const sessionLoggedRef = useRef(false);

  const currentQ = questions[viewIdx];
  const currentRec = records[viewIdx];
  const isViewingLive = viewIdx === liveIdx && !finished;
  const answeredCount = records.filter(Boolean).length;
  const correctCount = records.filter((r) => r?.isCorrect).length;

  const resolveAnswer = useCallback(
    (chosenIdx: number) => {
      if (finished || viewIdx !== liveIdx || records[liveIdx] !== null) return;
      const q = questions[liveIdx];
      const elapsed = Math.min(maxSec, (performance.now() - questionStartMsRef.current) / 1000);
      const isRight = chosenIdx === q.correctIndex;

      const nextStreak = isRight ? streak + 1 : 0;
      const nextMaxStreak = Math.max(maxStreak, nextStreak);
      setStreak(nextStreak);
      setMaxStreak(nextMaxStreak);

      const { newlyMastered } = onAnswerRecorded(
        q.source.id,
        isRight,
        nextStreak,
        q.source.isProcedural,
        q.source
      );
      if (newlyMastered) newlyMasteredRef.current.push(q.source.id);
      if (isRight) sfx.correct(nextStreak);
      else sfx.wrong();

      setRecords((prev) => {
        const next = [...prev];
        next[liveIdx] = {
          question: q,
          chosenIdx,
          isCorrect: isRight,
          timeTakenSec: Number(elapsed.toFixed(1)),
        };
        return next;
      });
    },
    [finished, liveIdx, maxSec, maxStreak, onAnswerRecorded, questions, records, streak, viewIdx]
  );

  // Live difficulty timer ticks only while answering the active unanswered question
  useEffect(() => {
    if (!isViewingLive || currentRec !== null) return;
    questionStartMsRef.current = performance.now();
    setTimeLeft(maxSec);

    const id = window.setInterval(() => {
      const rem = Math.max(0, maxSec - (performance.now() - questionStartMsRef.current) / 1000);
      setTimeLeft(rem);
      if (rem <= 0) {
        resolveAnswer(-1);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [currentRec, isViewingLive, liveIdx, maxSec, resolveAnswer]);

  const goNextQuestion = useCallback(() => {
    if (viewIdx < liveIdx) {
      sfx.click();
      setViewIdx((v) => v + 1);
      return;
    }
    if (records[liveIdx] === null) return;

    if (liveIdx + 1 >= TOTAL_QUESTIONS) {
      setFinished(true);
      const finalCorrect = records.filter((r) => r?.isCorrect).length;
      if (finalCorrect >= 7) sfx.victory();
      else sfx.upgrade();
      return;
    }

    sfx.click();
    const nextI = liveIdx + 1;
    setLiveIdx(nextI);
    setViewIdx(nextI);
  }, [liveIdx, records, viewIdx]);

  const finishAndSave = () => {
    if (sessionLoggedRef.current) {
      onCancel();
      return;
    }
    sessionLoggedRef.current = true;
    const missed = records.filter((r) => r && !r.isCorrect).map((r) => r!.question.source);
    const accuracyPct = Math.round((correctCount / TOTAL_QUESTIONS) * 100);
    const speedBonus = records.reduce(
      (acc, r) => (r?.isCorrect ? acc + Math.max(0, Math.round((maxSec - r.timeTakenSec) * 6)) : acc),
      0
    );
    const score = Math.round((correctCount * 100 + speedBonus) * diffMeta.xpMultiplier);
    const xpEarned = Math.round((correctCount * 22 + 30) * diffMeta.xpMultiplier);
    const coinsEarned = Math.round((correctCount * 10 + 15) * diffMeta.coinMultiplier);

    onComplete({
      id: `qq_${Date.now().toString(36)}`,
      game: 'quick-quiz',
      subject,
      yearTier: gradeMeta.tier,
      grade,
      difficulty,
      deckTitle: `${deckTitle} · ${diffMeta.label}`,
      weakSpotOnly,
      victory: accuracyPct >= 70,
      score,
      xpEarned,
      coinsEarned,
      metaNote: `${diffMeta.label} (${maxSec}s timer) · ${accuracyPct}%`,
      answered: answeredCount,
      correct: correctCount,
      maxStreak,
      newlyMasteredIds: newlyMasteredRef.current,
      missed,
      timestamp: Date.now(),
    });
  };

  // Keyboard navigation: A/B/C/D to answer, Left/Right to Rewind/Forward, Enter/Space to advance
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        if (viewIdx > 0) {
          sfx.click();
          setViewIdx((v) => v - 1);
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        if (viewIdx < liveIdx) {
          sfx.click();
          setViewIdx((v) => v + 1);
        }
        return;
      }
      if (finished) return;
      if (currentRec !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          goNextQuestion();
        }
        return;
      }
      if (!isViewingLive) return;
      const k = e.key.toLowerCase();
      const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      if (k in map) {
        e.preventDefault();
        resolveAnswer(map[k]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentRec, finished, goNextQuestion, isViewingLive, liveIdx, resolveAnswer, viewIdx]);

  const timerPct = Math.max(0, Math.min(100, (timeLeft / maxSec) * 100));
  const timerBarColor =
    timerPct < 25 ? 'bg-rose-500' : timerPct < 55 ? 'bg-amber-500' : 'bg-blue-600';

  return (
    <div className="flex h-[calc(100vh-54px)] flex-col overflow-y-auto bg-[var(--sf-bg)] px-5 py-5">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4">
        {/* Top Action Strip: Cancel, Subject/Difficulty Pill, Rewind & Forward Review Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onCancel();
              }}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] px-3.5 py-2 text-xs font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5 text-rose-500" />
              Cancel Quiz
            </button>

            <span
              className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold ${subj.badgeClass}`}
            >
              {gradeMeta.label} {subj.name}
            </span>

            <span
              className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold ${diffMeta.badgeClass}`}
            >
              {diffMeta.label} · {maxSec}s · {diffMeta.xpMultiplier}× XP
            </span>
          </div>

          {/* Rewind (<) & Forward (>) Review Stepping */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={viewIdx <= 0}
              onClick={() => {
                sfx.click();
                setViewIdx((v) => Math.max(0, v - 1));
              }}
              title="Rewind to previous question (Left Arrow)"
              className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-1.5 text-xs font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Rewind
            </button>
            <button
              type="button"
              disabled={viewIdx >= liveIdx}
              onClick={() => {
                sfx.click();
                setViewIdx((v) => Math.min(liveIdx, v + 1));
              }}
              title="Forward to next answered question (Right Arrow)"
              className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-1.5 text-xs font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] disabled:opacity-40 cursor-pointer"
            >
              Forward
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Question Progress Dots (Clickable to jump to any answered question!) */}
        <div className="flex items-center gap-1.5">
          {records.map((rec, i) => {
            const active = i === viewIdx;
            const clickable = i <= liveIdx;
            let dotCls = 'bg-[var(--sf-surface-2)] border-[var(--sf-border)] text-[var(--sf-muted)]';
            if (rec?.isCorrect) {
              dotCls = 'bg-emerald-500/20 border-emerald-500 text-emerald-700 dark:text-emerald-300';
            } else if (rec && !rec.isCorrect) {
              dotCls = 'bg-rose-500/20 border-rose-500 text-rose-700 dark:text-rose-300';
            } else if (active) {
              dotCls = 'bg-blue-600 border-blue-700 text-white';
            }
            return (
              <button
                key={i}
                type="button"
                disabled={!clickable}
                onClick={() => {
                  if (clickable) {
                    sfx.click();
                    setViewIdx(i);
                  }
                }}
                className={`flex h-8 flex-1 items-center justify-center rounded-xl border-2 text-xs font-extrabold transition ${
                  active ? 'ring-2 ring-blue-400/70' : ''
                } ${dotCls} ${clickable ? 'cursor-pointer' : 'cursor-default opacity-50'}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>

        {/* Finished Banner (still allows Rewind/Forward inspecting every single question!) */}
        {finished && (
          <div className="studio-card flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-emerald-500/40 bg-emerald-500/10 p-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <div className="font-display text-xl font-bold text-[var(--sf-text)]">
                  Exam Drill Complete — {correctCount}/{TOTAL_QUESTIONS} (
                  {Math.round((correctCount / TOTAL_QUESTIONS) * 100)}%)
                </div>
                <p className="text-xs text-[var(--sf-muted)]">
                  Use Rewind / Forward above to inspect every explanation, then save your run.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={finishAndSave}
              className="btn-tactile btn-primary-blue inline-flex items-center gap-2 rounded-2xl px-5 py-3 font-display text-sm font-bold cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Save &amp; View Recap
            </button>
          </div>
        )}

        {/* Active / Reviewed Question Card */}
        <div className="studio-card flex flex-1 flex-col overflow-hidden rounded-3xl border-2 border-[var(--sf-border)]">
          {/* Card Header + Timer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-6 py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-bold text-[var(--sf-text)]">
                Question {viewIdx + 1} of {TOTAL_QUESTIONS}
              </span>
              <span className="rounded-full bg-blue-500/12 px-2.5 py-0.5 text-[11px] font-bold text-blue-600 dark:text-blue-300">
                {currentQ.source.topic}
              </span>
              {viewIdx < liveIdx && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                  <RotateCcw className="h-3 w-3" />
                  Reviewing Step {viewIdx + 1}
                </span>
              )}
              {currentQ.isWeakSpot && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-300">
                  <AlertTriangle className="h-3 w-3" />
                  Weak Spot
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {streak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-1 text-xs font-extrabold text-orange-700 dark:text-orange-300">
                  <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
                  {streak}×
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 tabular-nums text-xs font-extrabold ${
                  isViewingLive && currentRec === null && timeLeft <= 4
                    ? 'border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                    : 'border-[var(--sf-border)] bg-[var(--sf-surface)] text-[var(--sf-text)]'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {currentRec ? `Answered in ${currentRec.timeTakenSec}s` : `${timeLeft.toFixed(1)}s`}
              </span>
            </div>
          </div>

          {/* Live Countdown Bar */}
          <div className="h-1.5 w-full bg-[var(--sf-surface-2)]">
            <div
              className={`h-full transition-[width] duration-75 ${
                currentRec
                  ? currentRec.isCorrect
                    ? 'bg-emerald-500'
                    : 'bg-rose-500'
                  : timerBarColor
              }`}
              style={{ width: `${currentRec ? 100 : timerPct}%` }}
            />
          </div>

          {/* Question & Choices */}
          <div className="flex flex-1 flex-col justify-between p-6">
            <div>
              <h2 className="font-display text-2xl font-bold leading-snug text-[var(--sf-text)]">
                {currentQ.source.question}
              </h2>

              <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
                {currentQ.options.map((opt, idx) => {
                  let cls =
                    'border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] text-[var(--sf-text)] hover:border-blue-500 hover:bg-blue-500/5';
                  if (currentRec) {
                    if (idx === currentQ.correctIndex) {
                      cls =
                        'border-emerald-500 border-b-4 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200';
                    } else if (idx === currentRec.chosenIdx) {
                      cls =
                        'border-rose-500 border-b-4 bg-rose-500/12 text-rose-900 dark:text-rose-200';
                    } else {
                      cls =
                        'border-[var(--sf-border)] bg-[var(--sf-surface-2)] text-[var(--sf-muted)] opacity-60';
                    }
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={Boolean(currentRec) || !isViewingLive}
                      onClick={() => resolveAnswer(idx)}
                      className={`btn-tactile flex items-start gap-3 rounded-2xl border-2 px-4 py-4 text-left transition cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--sf-surface-2)] text-xs font-extrabold text-[var(--sf-text)]">
                        {KEYS[idx]}
                      </span>
                      <span className="text-sm font-semibold leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Explanation + Next / Jump Back to Live */}
            {currentRec && (
              <div
                className={`mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 ${
                  currentRec.isCorrect
                    ? 'border-emerald-500/35 bg-emerald-500/10'
                    : 'border-rose-500/35 bg-rose-500/10'
                }`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-display text-sm font-bold text-[var(--sf-text)]">
                    {currentRec.isCorrect ? (
                      <>
                        <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" />
                        Correct!
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4.5 w-4.5 text-rose-500" />
                        {currentRec.chosenIdx === -1 ? "Time's Up!" : 'Incorrect'} — Added to
                        Weak-Spot Queue
                      </>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--sf-muted)]">
                    {currentQ.source.explanation}
                  </p>
                </div>

                {!finished ? (
                  <button
                    type="button"
                    onClick={goNextQuestion}
                    className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-xs font-bold cursor-pointer"
                  >
                    {viewIdx < liveIdx
                      ? 'Next Review'
                      : liveIdx + 1 >= TOTAL_QUESTIONS
                        ? 'Finish Drill'
                        : 'Next Question'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={finishAndSave}
                    className="btn-tactile btn-primary-emerald inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-xs font-bold cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Save &amp; Finish
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
