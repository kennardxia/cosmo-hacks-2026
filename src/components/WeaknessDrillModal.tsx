import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Flame, Sparkles, Target, Trophy, X, XCircle } from 'lucide-react';
import type { GameSessionResult, PlayerProgress, Question } from '../types';
import { GRADE_MAP, SUBJECT_MAP, normalizeGrade } from '../config/subjects';
import { BUILT_IN_QUESTIONS } from '../data';
import { shuffleQuestionOptions, type ShuffledQuestion } from '../utils/quizPicker';
import { getWeakSpotQuestions } from '../utils/storage';
import { sfx } from '../utils/audio';

interface WeaknessDrillModalProps {
  progress: PlayerProgress;
  onAnswerRecorded: (
    questionId: string,
    isCorrect: boolean,
    sessionStreak: number,
    isProcedural?: boolean,
    questionObj?: Question
  ) => { newlyMastered: boolean };
  onLogDrillSession: (result: GameSessionResult) => void;
  onClose: () => void;
}

const KEYS = ['A', 'B', 'C', 'D'] as const;

export function WeaknessDrillModal({
  progress,
  onAnswerRecorded,
  onLogDrillSession,
  onClose,
}: WeaknessDrillModalProps) {
  const activeWeakList = useMemo(
    () => getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress),
    [progress]
  );

  const [cursorId, setCursorId] = useState<string | null>(() => activeWeakList[0]?.id ?? null);
  const [seed, setSeed] = useState(1);
  const [picked, setPicked] = useState<number | null>(null);
  const [sessionStreak, setSessionStreak] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [clearedIds, setClearedIds] = useState<string[]>([]);
  const [justClearedMsg, setJustClearedMsg] = useState<string | null>(null);
  const [completedAll, setCompletedAll] = useState(false);

  const currentQuestionObj = useMemo(() => {
    if (activeWeakList.length === 0) return null;
    return activeWeakList.find((q) => q.id === cursorId) ?? activeWeakList[0];
  }, [activeWeakList, cursorId]);

  const shuffled: ShuffledQuestion | null = useMemo(() => {
    if (!currentQuestionObj) return null;
    return shuffleQuestionOptions(currentQuestionObj, progress);
    // Re-shuffle only when question or drill step advances
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestionObj?.id, seed]);

  const currentStat = currentQuestionObj ? progress.questionStats[currentQuestionObj.id] : undefined;
  const currentStreak = currentStat?.streak ?? 0;

  const finishAndClose = (bonusClearedAll: boolean) => {
    if (answeredCount > 0) {
      const sample = currentQuestionObj ?? BUILT_IN_QUESTIONS[0];
      const grade = sample.grade ?? normalizeGrade(sample.yearTier);
      onLogDrillSession({
        id: `drill_${Date.now()}`,
        game: 'weak-drill',
        subject: sample.subject,
        yearTier: sample.yearTier,
        grade,
        deckTitle: 'Weakness Checker Drill',
        weakSpotOnly: true,
        victory: bonusClearedAll || correctCount >= Math.ceil(answeredCount * 0.7),
        score: correctCount * 100 + clearedIds.length * 150,
        xpEarned: bonusClearedAll ? 80 : clearedIds.length * 20,
        coinsEarned: bonusClearedAll ? 50 : clearedIds.length * 10,
        answered: answeredCount,
        correct: correctCount,
        maxStreak: sessionStreak,
        newlyMasteredIds: clearedIds,
        missed: [],
        timestamp: Date.now(),
      });
    }
    onClose();
  };

  const handleChoose = (idx: number) => {
    if (!shuffled || picked !== null) return;
    setPicked(idx);
    const isRight = idx === shuffled.correctIndex;
    const nextStreak = isRight ? sessionStreak + 1 : 0;
    setSessionStreak(nextStreak);
    setAnsweredCount((n) => n + 1);
    if (isRight) setCorrectCount((n) => n + 1);

    const res = onAnswerRecorded(
      shuffled.source.id,
      isRight,
      nextStreak,
      shuffled.source.isProcedural,
      shuffled.source
    );

    if (isRight) {
      sfx.correct(nextStreak);
      if (res.newlyMastered) {
        setClearedIds((prev) => Array.from(new Set([...prev, shuffled.source.id])));
        setJustClearedMsg('2/2 Streak Reached — Cleared from Weak-Spot Queue! (+15 Coins)');
      } else {
        setJustClearedMsg('1/2 Streak — Answer right one more time in a row to clear!');
      }
    } else {
      sfx.wrong();
      setJustClearedMsg('Streak reset to 0/2 — read the Cambridge explanation carefully.');
    }
  };

  const handleNext = () => {
    const remaining = getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress);
    if (remaining.length === 0) {
      sfx.victory();
      setCompletedAll(true);
      return;
    }
    // Rotate to next weak question (or repeat the sole remaining one)
    const idx = remaining.findIndex((q) => q.id === currentQuestionObj?.id);
    const nextQ = remaining[(idx + 1) % remaining.length];
    setCursorId(nextQ.id);
    setPicked(null);
    setJustClearedMsg(null);
    setSeed((n) => n + 1);
  };

  if (completedAll || !shuffled || !currentQuestionObj) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
        <div className="studio-card w-full max-w-lg rounded-3xl p-7 text-center shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
            <Trophy className="h-9 w-9" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-[var(--sf-text)]">
            Weak-Spot Queue Cleared!
          </h2>
          <p className="mt-1.5 text-sm text-[var(--sf-muted)]">
            You answered {correctCount}/{Math.max(1, answeredCount)} correctly and mastered every
            queued weakness with 2 consecutive right answers!
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-amber-500/15 px-4 py-2 text-sm font-extrabold text-amber-600">
            <Sparkles className="h-4 w-4" />
            +50 Study Coins Clear Bonus
          </div>
          <div className="mt-6">
            <button
              type="button"
              onClick={() => finishAndClose(true)}
              className="btn-tactile btn-primary-emerald w-full rounded-2xl py-3 font-display text-sm font-bold cursor-pointer"
            >
              Save &amp; Return to Progress
            </button>
          </div>
        </div>
      </div>
    );
  }

  const subj = SUBJECT_MAP[currentQuestionObj.subject];
  const gMeta = GRADE_MAP[currentQuestionObj.grade ?? normalizeGrade(currentQuestionObj.yearTier)];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <div className="studio-card w-full max-w-2xl overflow-hidden rounded-3xl shadow-2xl">
        {/* Top Accent Strip */}
        <div className="flex items-center justify-between border-b border-[var(--sf-border)] px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/15 px-3 py-1 text-xs font-extrabold text-orange-600">
              <Target className="h-3.5 w-3.5" />
              Weakness Drill · {activeWeakList.length} Left
            </span>
            <span className="rounded-full bg-[var(--sf-surface-2)] px-2.5 py-1 text-xs font-bold text-[var(--sf-muted)]">
              {gMeta.label} {subj.shortName} · {currentQuestionObj.topic}
            </span>
          </div>
          <button
            type="button"
            onClick={() => finishAndClose(false)}
            className="rounded-xl p-1.5 text-[var(--sf-muted)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
            title="Save progress & close"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="p-6">
          {/* Live 0/2 -> 1/2 -> 2/2 Streak Progress Indicator */}
          <div className="mb-4 flex items-center justify-between rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-4 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--sf-text)]">
              <Flame className="h-4 w-4 text-orange-500" />
              Clear Rule: Answer right 2 times in a row
            </span>
            <span className="rounded-full bg-orange-500/15 px-2.5 py-0.5 font-extrabold tabular-nums text-orange-600">
              {Math.min(2, currentStreak)}/2 Streak
            </span>
          </div>

          <h3 className="font-display text-lg font-bold leading-snug text-[var(--sf-text)] sm:text-xl">
            {shuffled.source.question}
          </h3>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {shuffled.options.map((opt, idx) => {
              const isCorrectOpt = idx === shuffled.correctIndex;
              const isChosen = picked === idx;
              let cls =
                'border-[var(--sf-border)] bg-[var(--sf-surface)] text-[var(--sf-text)] hover:border-blue-500';
              if (picked !== null) {
                if (isCorrectOpt) {
                  cls = 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
                } else if (isChosen) {
                  cls = 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300';
                } else {
                  cls = 'border-[var(--sf-border)] bg-[var(--sf-surface-2)] text-[var(--sf-muted)] opacity-55';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => handleChoose(idx)}
                  className={`btn-tactile flex items-center gap-3 rounded-2xl border-2 border-b-4 px-4 py-3 text-left text-sm font-bold transition cursor-pointer ${cls}`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--sf-surface-2)] text-xs font-extrabold text-[var(--sf-text)]">
                    {KEYS[idx]}
                  </span>
                  <span className="flex-1 leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className="mt-4 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold">
                {picked === shuffled.correctIndex ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-500" />
                )}
                <span className="text-[var(--sf-text)]">{justClearedMsg}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--sf-muted)]">
                {shuffled.source.explanation}
              </p>
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold cursor-pointer"
                >
                  Next Question
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
