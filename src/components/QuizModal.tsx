import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Flame, Sparkles, X, XCircle } from 'lucide-react';
import type { DifficultyTierId } from '../types';
import { DIFFICULTY_MAP } from '../config/subjects';
import type { ShuffledQuestion } from '../utils/quizPicker';

interface QuizModalProps {
  question: ShuffledQuestion;
  streak: number;
  title?: string;
  rewardPreview: string;
  difficulty?: DifficultyTierId;
  onAnswered: (isCorrect: boolean) => { rewardLabel: string };
  onContinue: () => void;
  onCancel?: () => void;
}

const KEYS = ['A', 'B', 'C', 'D'] as const;

export function QuizModal({
  question,
  streak,
  title = 'Cambridge Quiz',
  rewardPreview,
  difficulty = 'medium',
  onAnswered,
  onContinue,
  onCancel,
}: QuizModalProps) {
  const diffMeta = DIFFICULTY_MAP[difficulty];
  const maxSec = diffMeta.timerSeconds;

  const [selected, setSelected] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(maxSec);
  const [rewardLabel, setRewardLabel] = useState('');
  const resolvedRef = useRef(false);

  const isCorrect = !timedOut && selected !== null && selected === question.correctIndex;

  const choose = (idx: number) => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    setSelected(idx);
    const res = onAnswered(idx === question.correctIndex);
    setRewardLabel(res.rewardLabel);
  };

  // Difficulty-scaled live countdown timer
  useEffect(() => {
    if (resolvedRef.current) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      if (resolvedRef.current) return;
      const rem = Math.max(0, maxSec - (performance.now() - start) / 1000);
      setTimeLeft(rem);
      if (rem <= 0) {
        resolvedRef.current = true;
        setTimedOut(true);
        setSelected(-1);
        const res = onAnswered(false);
        setRewardLabel(res.rewardLabel);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [maxSec, onAnswered]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selected !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onContinue();
        }
        return;
      }
      const k = e.key.toLowerCase();
      const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      if (k in map) {
        e.preventDefault();
        choose(map[k]);
      } else if (e.key === 'Escape' && onCancel) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const timerPct = Math.max(0, Math.min(100, (timeLeft / maxSec) * 100));
  const timerColor =
    timerPct < 25 ? 'bg-rose-500' : timerPct < 55 ? 'bg-amber-500' : 'bg-blue-600';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="studio-card animate-pop w-full max-w-2xl overflow-hidden rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold text-[var(--sf-text)]">{title}</span>
            <span className="rounded-full bg-blue-500/12 px-2.5 py-0.5 text-[11px] font-bold text-blue-600 dark:text-blue-300">
              {question.source.topic}
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10.5px] font-extrabold ${diffMeta.badgeClass}`}
            >
              {diffMeta.label}
            </span>
            {question.isWeakSpot && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-300">
                <AlertTriangle className="h-3 w-3" />
                Weak Spot
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 tabular-nums text-xs font-extrabold ${
                timeLeft <= 4 && selected === null
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                  : 'bg-[var(--sf-surface)] text-[var(--sf-text)] border border-[var(--sf-border)]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {timeLeft.toFixed(1)}s
            </span>
            {streak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-0.5 text-xs font-extrabold text-orange-700 dark:text-orange-300">
                <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
                {streak}×
              </span>
            )}
            <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
              {rewardPreview}
            </span>
            {onCancel && selected === null && (
              <button
                type="button"
                onClick={onCancel}
                className="rounded-full p-1 text-[var(--sf-muted)] hover:bg-[var(--sf-surface)] hover:text-[var(--sf-text)] cursor-pointer"
                aria-label="Cancel quiz"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Countdown Progress Bar */}
        <div className="h-1.5 w-full bg-[var(--sf-surface-2)]">
          <div
            className={`h-full transition-[width] duration-75 ${timerColor}`}
            style={{ width: `${timerPct}%` }}
          />
        </div>

        {/* Body */}
        <div className="p-6">
          <h2 className="font-display text-xl font-bold leading-snug text-[var(--sf-text)]">
            {question.source.question}
          </h2>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {question.options.map((opt, idx) => {
              let cls =
                'border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] text-[var(--sf-text)] hover:border-blue-400 hover:bg-blue-500/5';
              if (selected !== null) {
                if (idx === question.correctIndex) {
                  cls =
                    'border-emerald-500 border-b-4 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200';
                } else if (idx === selected) {
                  cls =
                    'border-rose-400 border-b-4 bg-rose-500/12 text-rose-900 dark:text-rose-200';
                } else {
                  cls = 'border-[var(--sf-border)] bg-[var(--sf-surface-2)] text-[var(--sf-muted)] opacity-60';
                }
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => choose(idx)}
                  className={`btn-tactile flex items-start gap-3 rounded-2xl border-2 px-4 py-3 text-left transition cursor-pointer disabled:cursor-default ${cls}`}
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--sf-surface-2)] text-xs font-extrabold text-[var(--sf-text)]">
                    {KEYS[idx]}
                  </span>
                  <span className="text-sm font-semibold leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div
              className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
                isCorrect
                  ? 'border-emerald-500/35 bg-emerald-500/10'
                  : 'border-rose-500/35 bg-rose-500/10'
              }`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 font-display text-sm font-bold text-[var(--sf-text)]">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" />
                      Correct! {rewardLabel}
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4.5 w-4.5 text-rose-500" />
                      {timedOut ? "Time's up!" : 'Not quite'} — {rewardLabel}
                    </>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--sf-muted)]">
                  {question.source.explanation}
                </p>
              </div>

              <button
                type="button"
                onClick={onContinue}
                className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-xs font-bold cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Continue
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
