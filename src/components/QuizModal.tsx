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
  title = 'Quiz Challenge',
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C241E]/65 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="animate-pop-in w-full max-w-xl overflow-hidden rounded-3xl border-[3px] border-[#8C6A43] bg-[#FFFDF8] shadow-[0_10px_0_#5C4428]">
        {/* Header strip */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#E2D6BF] bg-[#FAF5EA] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7C677] bg-[#FEF3D9] px-2.5 py-1 text-xs font-extrabold text-[#9A5F0C]">
              <Sparkles className="h-3.5 w-3.5 text-[#D98A1C]" />
              {title}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#A3CEF5] bg-[#E3F1FD] px-2.5 py-1 font-mono text-[11px] font-bold text-[#0A4B84]">
              <BookMarked className="h-3 w-3" />
              {question.source.topic}
            </span>
            {question.isWeakSpot && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E7B5A5] bg-[#FBEAE4] px-2.5 py-1 text-xs font-bold text-[#9E3520]">
                <AlertTriangle className="h-3.5 w-3.5" />
                Weak Spot
              </span>
            )}
            {streak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E7B5A5] bg-[#FFF5F2] px-2.5 py-1 text-xs font-extrabold text-[#C84B31]">
                <Flame className="h-3.5 w-3.5" />
                {streak}
              </span>
            )}
            {goldPreview !== undefined && !answered && (
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#9A5F0C]">
                <Coins className="h-3.5 w-3.5 text-[#D98A1C]" />+{goldPreview}g
              </span>
            )}
          </div>
          {allowSkipClose && onClose && !answered && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-[#6A5F4D] transition hover:bg-[#EDE4D2] hover:text-[#1C241E] cursor-pointer"
              aria-label="Close quiz"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Question body */}
        <div className="p-5 sm:p-6">
          <p className="font-display text-lg font-bold leading-snug text-[#1C241E] sm:text-xl">
            {question.source.question}
          </p>

          <div className="mt-5 grid gap-2.5">
            {question.options.map((opt, idx) => {
              const isPicked = selectedIdx === idx;
              const isRight = idx === question.correctIndex;

              let btnClass =
                'border-[#D7C9AE] bg-[#FAF5EA] text-[#1C241E] hover:border-[#1F7A4C] hover:bg-[#F2FBF6]';
              if (answered) {
                if (isRight) {
                  btnClass = 'border-[#1F7A4C] bg-[#E3F5EB] text-[#145333]';
                } else if (isPicked && !isRight) {
                  btnClass = 'border-[#C84B31] bg-[#FBEAE4] text-[#9E3520]';
                } else {
                  btnClass = 'border-[#E6DCC8] bg-[#FAF5EA]/50 text-[#9B907E]';
                }
              }

              return (
                <button
                  key={`${question.source.id}-${idx}`}
                  type="button"
                  disabled={answered}
                  onClick={() => choose(idx)}
                  className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition sm:text-base ${btnClass} ${
                    answered ? 'cursor-default' : 'cursor-pointer active:translate-y-[1px]'
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#D7C9AE] bg-[#FFFDF8] font-mono text-xs font-extrabold text-[#3B3226]">
                    {OPTION_KEYS[idx]}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {answered && isRight && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1F7A4C]" />}
                  {answered && isPicked && !isRight && <XCircle className="h-5 w-5 shrink-0 text-[#C84B31]" />}
                </button>
              );
            })}
          </div>

          {answered && (
            <div
              className={`animate-pop-in mt-5 rounded-2xl border-2 p-4 ${
                isCorrect
                  ? 'border-[#1F7A4C] bg-[#E3F5EB]'
                  : 'border-[#C84B31] bg-[#FBEAE4]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className={`text-sm font-extrabold ${isCorrect ? 'text-[#145333]' : 'text-[#9E3520]'}`}>
                  {isCorrect ? 'Spot on!' : 'Not quite — saved to Weak Spots'}
                </p>
                {rewardLabel && (
                  <span className="rounded-full border border-[#E7C677] bg-[#FFFDF8] px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#9A5F0C]">
                    {rewardLabel}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#2A332B]">
                {question.source.explanation}
              </p>
              <button
                type="button"
                onClick={onContinue}
                className="btn-chunky mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F7A4C] px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#135032] transition hover:bg-[#19673F] cursor-pointer"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {!answered && (
            <p className="mt-4 text-center text-xs font-medium text-[#7B6F5B]">
              Press <kbd className="rounded border border-[#D7C9AE] bg-[#FAF5EA] px-1.5 py-0.5 font-mono text-[#3B3226]">A–D</kbd> or{' '}
              <kbd className="rounded border border-[#D7C9AE] bg-[#FAF5EA] px-1.5 py-0.5 font-mono text-[#3B3226]">1–4</kbd> to answer fast
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
