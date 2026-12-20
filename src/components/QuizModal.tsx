import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Coins,
  Flame,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import type { ShuffledQuestion } from '../utils/quizPicker';

interface QuizModalProps {
  question: ShuffledQuestion;
  streak: number;
  title?: string;
  goldPreview?: number;
  onAnswered: (isCorrect: boolean, elapsedMs: number) => { rewardLabel: string };
  onContinue: () => void;
  onClose?: () => void;
  allowSkipClose?: boolean;
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'] as const;

export function QuizModal({
  question,
  streak,
  title = 'Quiz Charge',
  goldPreview,
  onAnswered,
  onContinue,
  onClose,
  allowSkipClose = true,
}: QuizModalProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [rewardLabel, setRewardLabel] = useState<string>('');
  const [startTime] = useState<number>(() => performance.now());

  const answered = selectedIdx !== null;
  const isCorrect = selectedIdx === question.correctIndex;

  const choose = (idx: number) => {
    if (answered) return;
    setSelectedIdx(idx);
    const elapsed = performance.now() - startTime;
    const res = onAnswered(idx === question.correctIndex, elapsed);
    setRewardLabel(res.rewardLabel);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (answered) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onContinue();
        }
        return;
      }
      const key = e.key.toLowerCase();
      const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      if (key in map) {
        e.preventDefault();
        choose(map[key]);
      } else if (key === 'escape' && allowSkipClose && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="animate-pop-in w-full max-w-xl overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0F172A] shadow-2xl shadow-black/70">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-950/40 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              {title}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-300">
              <BookMarked className="h-3 w-3" />
              {question.source.topic}
            </span>
            {question.isWeakSpot && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                Weak Spot
              </span>
            )}
            {streak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/25 bg-orange-500/15 px-2.5 py-1 text-xs font-semibold text-orange-300">
                <Flame className="h-3.5 w-3.5" />
                {streak}
              </span>
            )}
            {goldPreview !== undefined && !answered && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-200/90">
                <Coins className="h-3.5 w-3.5 text-amber-400" />+{goldPreview}g
              </span>
            )}
          </div>
          {allowSkipClose && onClose && !answered && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white cursor-pointer"
              aria-label="Close quiz"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Question body */}
        <div className="p-5 sm:p-6">
          <p className="font-display text-lg font-bold leading-snug text-slate-50 sm:text-xl">
            {question.source.question}
          </p>

          <div className="mt-5 grid gap-2.5">
            {question.options.map((opt, idx) => {
              const isPicked = selectedIdx === idx;
              const isRight = idx === question.correctIndex;

              let btnClass =
                'border-slate-700/80 bg-slate-900/85 text-slate-200 hover:border-sky-400/60 hover:bg-slate-800/95';
              if (answered) {
                if (isRight) {
                  btnClass = 'border-emerald-400/85 bg-emerald-500/15 text-emerald-100';
                } else if (isPicked && !isRight) {
                  btnClass = 'border-rose-400/85 bg-rose-500/15 text-rose-100';
                } else {
                  btnClass = 'border-slate-800 bg-slate-900/40 text-slate-500';
                }
              }

              return (
                <button
                  key={`${question.source.id}-${idx}`}
                  type="button"
                  disabled={answered}
                  onClick={() => choose(idx)}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition sm:text-base ${btnClass} ${
                    answered ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-950/70 font-mono text-xs font-bold text-slate-300">
                    {OPTION_KEYS[idx]}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {answered && isRight && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />}
                  {answered && isPicked && !isRight && <XCircle className="h-5 w-5 shrink-0 text-rose-400" />}
                </button>
              );
            })}
          </div>

          {answered && (
            <div
              className={`animate-pop-in mt-5 rounded-xl border p-4 ${
                isCorrect
                  ? 'border-emerald-500/35 bg-emerald-500/10'
                  : 'border-rose-500/35 bg-rose-500/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className={`text-sm font-bold ${isCorrect ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {isCorrect ? 'Spot on!' : 'Not quite — saved to Weak Spots'}
                </p>
                {rewardLabel && (
                  <span className="rounded-full bg-slate-950/60 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-300">
                    {rewardLabel}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {question.source.explanation}
              </p>
              <button
                type="button"
                onClick={onContinue}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300 active:scale-[0.99] cursor-pointer"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {!answered && (
            <p className="mt-4 text-center text-xs text-slate-500">
              Press <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-300">A–D</kbd> or{' '}
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-300">1–4</kbd> to answer quickly
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
