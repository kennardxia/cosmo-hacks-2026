import {
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  Coins,
  Flame,
  RotateCcw,
  Shield,
  Swords,
  Trophy,
} from 'lucide-react';
import type { GameModeId, GameSessionResult } from '../types';
import { SUBJECT_MAP } from '../config/subjects';

interface StudyRecapViewProps {
  session: GameSessionResult;
  onPlayAgain: (mode: GameModeId) => void;
  onRetryWeakSpots: () => void;
  onBackToHub: () => void;
}

export function StudyRecapView({
  session,
  onPlayAgain,
  onRetryWeakSpots,
  onBackToHub,
}: StudyRecapViewProps) {
  const subjectMeta = SUBJECT_MAP[session.subject];
  const accuracy =
    session.answered > 0 ? Math.round((session.correct / session.answered) * 100) : 0;
  const otherMode: GameModeId =
    session.game === 'tower-defense' ? 'boss-rush' : 'tower-defense';

  const uniqueMissed = Array.from(
    new Map(session.missed.map((q) => [q.id, q])).values()
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12 animate-pop-in">
      <div
        className={`glass-panel overflow-hidden rounded-3xl border ${
          session.victory ? 'border-emerald-400/35' : 'border-rose-400/35'
        }`}
      >
        <div
          className={`px-6 py-8 text-center sm:px-8 ${
            session.victory
              ? 'bg-gradient-to-b from-emerald-500/20 to-transparent'
              : 'bg-gradient-to-b from-rose-500/20 to-transparent'
          }`}
        >
          <div
            className={`mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border ${
              session.victory
                ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                : 'border-rose-400/40 bg-rose-500/15 text-rose-300'
            }`}
          >
            <Trophy className="h-8 w-8" />
          </div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-slate-400">
            {session.game === 'tower-defense' ? 'Bastion TD' : 'Boss Rush Arena'} · {session.deckTitle}
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold text-white sm:text-4xl">
            {session.victory ? 'Victory Achieved!' : 'Strong Effort — Run Complete'}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {session.victory
              ? session.game === 'tower-defense'
                ? `You defended all ${session.totalWaves} waves and mastered the bastion!`
                : `You defeated ${session.bossName ?? subjectMeta.bossName} with ${session.timeRemaining ?? 0}s to spare!`
              : 'Every missed Cambridge concept has been added to your Weak-Spot Queue for smarter retries.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 px-6 pb-6 sm:grid-cols-4 sm:px-8">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 text-center">
            <p className="text-xs font-medium text-slate-400">Score</p>
            <p className="font-display mt-1 text-2xl font-bold text-amber-300">
              {session.score.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 text-center">
            <p className="text-xs font-medium text-slate-400">Quiz Accuracy</p>
            <p className="font-display mt-1 text-2xl font-bold text-emerald-300">{accuracy}%</p>
            <p className="text-[11px] text-slate-500">
              {session.correct}/{session.answered} right
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 text-center">
            <p className="flex items-center justify-center gap-1 text-xs font-medium text-slate-400">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              Best Streak
            </p>
            <p className="font-display mt-1 text-2xl font-bold text-orange-300">
              {session.maxStreak}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 text-center">
            {session.game === 'tower-defense' ? (
              <>
                <p className="flex items-center justify-center gap-1 text-xs font-medium text-slate-400">
                  <Coins className="h-3.5 w-3.5 text-amber-400" />
                  Waves / Gold
                </p>
                <p className="font-display mt-1 text-xl font-bold text-sky-300">
                  {session.wavesCleared ?? 0}/{session.totalWaves ?? 10}
                </p>
                <p className="text-[11px] text-slate-500">{session.goldEarned ?? 0}g earned</p>
              </>
            ) : (
              <>
                <p className="text-xs font-medium text-slate-400">Recovered</p>
                <p className="font-display mt-1 text-2xl font-bold text-violet-300">
                  {session.newlyMasteredIds.length}
                </p>
                <p className="text-[11px] text-slate-500">weak spots cleared</p>
              </>
            )}
          </div>
        </div>

        <div className="border-t border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-white">
              {uniqueMissed.length > 0 ? (
                <>
                  <AlertTriangle className="h-5 w-5 text-rose-400" />
                  Study Recap — Review {uniqueMissed.length} Missed{' '}
                  {uniqueMissed.length === 1 ? 'Concept' : 'Concepts'}
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  Flawless Knowledge Run!
                </>
              )}
            </h2>
            {session.newlyMasteredIds.length > 0 && (
              <span className="rounded-full border border-emerald-400/25 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                {session.newlyMasteredIds.length} Weak Spot(s) Mastered
              </span>
            )}
          </div>

          {uniqueMissed.length > 0 ? (
            <div className="mt-4 space-y-3">
              {uniqueMissed.map((q) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4"
                >
                  <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                    <BookMarked className="h-3 w-3" />
                    {q.topic}
                  </span>
                  <p className="font-semibold text-slate-100">{q.question}</p>
                  <p className="mt-1.5 text-sm font-medium text-emerald-300">
                    Answer: {q.options[q.answerIndex]}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{q.explanation}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-400">
              You answered every Cambridge question accurately during this run. Step up to the next
              Year tier or challenge another subject!
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-3 border-t border-slate-800 bg-slate-950/40 px-6 py-5 sm:px-8">
          <button
            type="button"
            onClick={() => onPlayAgain(session.game)}
            className="inline-flex min-w-[140px] flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>

          {uniqueMissed.length > 0 && (
            <button
              type="button"
              onClick={onRetryWeakSpots}
              className="inline-flex min-w-[160px] flex-1 items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/20 px-4 py-3 text-sm font-bold text-rose-200 transition hover:bg-rose-500/30 cursor-pointer"
            >
              <AlertTriangle className="h-4 w-4" />
              Retry Weak Spots
            </button>
          )}

          <button
            type="button"
            onClick={() => onPlayAgain(otherMode)}
            className="inline-flex min-w-[150px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-bold text-slate-100 transition hover:bg-slate-700 cursor-pointer"
          >
            {otherMode === 'tower-defense' ? (
              <Shield className="h-4 w-4 text-sky-400" />
            ) : (
              <Swords className="h-4 w-4 text-violet-400" />
            )}
            Try {otherMode === 'tower-defense' ? 'Bastion TD' : 'Boss Rush'}
          </button>

          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Hub
          </button>
        </div>
      </div>
    </div>
  );
}
