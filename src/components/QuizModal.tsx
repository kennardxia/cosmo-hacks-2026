import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Flame, Sparkles, X, XCircle } from 'lucide-react';
import type { ShuffledQuestion } from '../utils/quizPicker';

interface QuizModalProps {
  question: ShuffledQuestion;
  streak: number;
  title?: string;
  rewardPreview: string;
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
  onAnswered,
  onContinue,
  onCancel,
}: QuizModalProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [rewardLabel, setRewardLabel] = useState('');

  const isCorrect = selected !== null && selected === question.correctIndex;

  const choose = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    const res = onAnswered(idx === question.correctIndex);
    setRewardLabel(res.rewardLabel);
  };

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="animate-pop w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Clean Light Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold text-slate-900">{title}</span>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
              {question.source.topic}
            </span>
            {question.isWeakSpot && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                <AlertTriangle className="h-3 w-3" />
                Weak Spot
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {streak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-extrabold text-orange-700">
                <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
                {streak}×
              </span>
            )}
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
              {rewardPreview}
            </span>
            {onCancel && selected === null && (
              <button
                type="button"
                onClick={onCancel}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                aria-label="Close quiz"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-6">
          <h2 className="font-display text-xl font-bold leading-snug text-slate-900">
            {question.source.question}
          </h2>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {question.options.map((opt, idx) => {
              let cls =
                'border-slate-200 border-b-4 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50/40';
              if (selected !== null) {
                if (idx === question.correctIndex) {
                  cls = 'border-emerald-500 border-b-4 bg-emerald-50 text-emerald-950';
                } else if (idx === selected) {
                  cls = 'border-rose-400 border-b-4 bg-rose-50 text-rose-950';
                } else {
                  cls = 'border-slate-100 bg-slate-50 text-slate-400';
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
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-extrabold text-slate-700">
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
                  ? 'border-emerald-200 bg-emerald-50'
                  : 'border-rose-200 bg-rose-50'
              }`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                      Correct! {rewardLabel}
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4.5 w-4.5 text-rose-600" />
                      Not quite — {rewardLabel}
                    </>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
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
