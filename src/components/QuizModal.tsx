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
  title = 'Cambridge Knowledge Forge',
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="animate-pop w-full max-w-2xl overflow-hidden rounded-3xl border-2 border-[#F5B731]/55 bg-[#0F1B22] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#15252F] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold text-[#F5B731]">{title}</span>
            <span className="rounded-lg border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-300">
              {question.source.topic}
            </span>
            {question.isWeakSpot && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#EF5B3B]/25 px-2 py-0.5 text-[11px] font-bold text-[#FFB09E]">
                <AlertTriangle className="h-3 w-3" />
                Weak Spot
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {streak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2 py-0.5 text-xs font-extrabold text-[#FFD97D]">
                <Flame className="h-3.5 w-3.5 text-[#F5B731]" />
                {streak}×
              </span>
            )}
            <span className="rounded-lg bg-emerald-500/20 px-2.5 py-0.5 font-mono text-xs font-extrabold text-emerald-300">
              {rewardPreview}
            </span>
            {onCancel && selected === null && (
              <button
                type="button"
                onClick={onCancel}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close quiz"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold leading-snug text-white sm:text-xl">
            {question.source.question}
          </h2>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {question.options.map((opt, idx) => {
              let cls =
                'border-white/12 bg-white/5 text-slate-100 hover:border-[#F5B731]/70 hover:bg-[#F5B731]/12';
              if (selected !== null) {
                if (idx === question.correctIndex) {
                  cls = 'border-emerald-400 bg-emerald-500/25 text-white';
                } else if (idx === selected) {
                  cls = 'border-[#EF5B3B] bg-[#EF5B3B]/25 text-white';
                } else {
                  cls = 'border-white/8 bg-white/3 text-slate-500';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => choose(idx)}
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

          {selected !== null && (
            <div
              className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
                isCorrect
                  ? 'border-emerald-400/40 bg-emerald-500/15'
                  : 'border-[#EF5B3B]/45 bg-[#EF5B3B]/15'
              }`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 font-display text-sm font-bold text-white">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400" />
                      Correct! {rewardLabel}
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4.5 w-4.5 text-[#FF8A70]" />
                      Not quite — {rewardLabel || 'Saved to Weak Spots'}
                    </>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">
                  {question.source.explanation}
                </p>
              </div>
              <button
                type="button"
                onClick={onContinue}
                className="btn-game inline-flex items-center gap-1.5 rounded-xl bg-[#F5B731] px-4 py-2.5 font-display text-xs font-bold text-[#1A1204] shadow-[0_3px_0_#9A5F0C] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Back to 3D Action →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
