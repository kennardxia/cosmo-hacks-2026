import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Home,
  RotateCcw,
  Shirt,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { GameSessionResult, SessionActivityId } from '../types';

interface StudyRecapViewProps {
  session: GameSessionResult;
  onPlayAgain: () => void;
  onOpenVault: () => void;
  onBackHub: () => void;
}

const GAME_TITLES: Record<SessionActivityId, string> = {
  'td-3d': 'Tower Defense',
  'skytiles-3d': 'Tile Drop',
  'bossraid-3d': 'Boss Battle',
  'quick-quiz': 'Quick Quiz Drill',
  'weak-drill': 'Weakness Drill',
  chess: 'Offline Stockfish Chess',
  wordle: 'Wordle Vocabulary',
  'vault-defuse': 'Vault Defuse 3D',
  'laser-golf': 'Laser Golf 3D',
  alchemy: 'Science Alchemy Lab',
};

export function StudyRecapView({
  session,
  onPlayAgain,
  onOpenVault,
  onBackHub,
}: StudyRecapViewProps) {
  const accuracy =
    session.answered > 0 ? Math.round((session.correct / session.answered) * 100) : 0;

  return (
    <div className="h-[calc(100vh-54px)] overflow-y-auto bg-[var(--sf-bg)] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl pb-8">
        <div className="studio-card overflow-hidden rounded-3xl">
          {/* Header Banner */}
          <div
            className={`p-6 sm:p-8 text-white ${
              session.victory
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600'
                : 'bg-gradient-to-r from-slate-700 to-slate-800'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                  {GAME_TITLES[session.game]} · {session.deckTitle}
                </span>
                <h1 className="mt-2.5 font-display text-3xl font-bold sm:text-4xl">
                  {session.victory
                    ? session.game === 'skytiles-3d'
                      ? '#1 Crown Champion!'
                      : session.game === 'bossraid-3d'
                        ? `${session.bossName ?? 'Subject Boss'} Defeated!`
                        : 'Victory Achieved!'
                    : 'Run Complete — Great Study Session!'}
                </h1>
              </div>
              <Trophy
                className={`h-14 w-14 ${session.victory ? 'text-amber-300' : 'text-white/50'}`}
              />
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-extrabold">
                <Sparkles className="h-4 w-4 text-amber-200" />+{session.xpEarned} XP
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-extrabold">
                <Coins className="h-4 w-4 text-amber-300" />+{session.coinsEarned} Study Coins
              </span>
              {session.newlyMasteredIds.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/30 px-3.5 py-1.5 text-xs font-extrabold">
                  <CheckCircle2 className="h-4 w-4" />
                  {session.newlyMasteredIds.length} Weak Spot Cleared!
                </span>
              )}
            </div>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-2 gap-3 p-6 sm:grid-cols-4">
            <div className="rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-3.5 text-center">
              <div className="text-[11px] font-bold uppercase text-[var(--sf-muted)]">Score</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--sf-text)]">
                {session.score.toLocaleString()}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-3.5 text-center">
              <div className="text-[11px] font-bold uppercase text-[var(--sf-muted)]">Accuracy</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-500">
                {accuracy}%
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-3.5 text-center">
              <div className="text-[11px] font-bold uppercase text-[var(--sf-muted)]">Best Streak</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--sf-text)]">
                {session.maxStreak}×
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-3.5 text-center">
              <div className="text-[11px] font-bold uppercase text-[var(--sf-muted)]">
                {session.game === 'td-3d'
                  ? 'Waves'
                  : session.game === 'skytiles-3d'
                    ? 'Placement'
                    : session.game === 'bossraid-3d'
                      ? 'Critical Hits'
                      : 'Answered'}
              </div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-blue-500">
                {session.game === 'td-3d'
                  ? `${session.wavesCleared ?? 0}/${session.totalWaves ?? 10}`
                  : session.game === 'skytiles-3d'
                    ? `#${session.placement ?? 1} of 8`
                    : session.game === 'bossraid-3d'
                      ? `${session.critsLanded ?? 0}`
                      : `${session.correct}/${session.answered}`}
              </div>
            </div>
          </div>

          {/* Missed Questions Review */}
          {session.missed.length > 0 && (
            <div className="border-t border-[var(--sf-border)] px-6 py-5">
              <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-[var(--sf-text)]">
                <AlertTriangle className="h-4.5 w-4.5 text-rose-500" />
                Added to Weak-Spot Queue ({session.missed.length})
              </h2>
              <div className="space-y-2.5">
                {session.missed.map((q, idx) => (
                  <div
                    key={`${q.id}-${idx}`}
                    className="rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-3.5 text-xs"
                  >
                    <span className="rounded-full bg-blue-500/12 px-2 py-0.5 text-[10px] font-bold text-blue-600 dark:text-blue-300">
                      {q.topic}
                    </span>
                    <div className="mt-1 font-bold text-[var(--sf-text)]">{q.question}</div>
                    <div className="mt-1 font-bold text-emerald-600 dark:text-emerald-400">
                      Correct: {q.options[q.answerIndex]}
                    </div>
                    <p className="mt-0.5 text-[var(--sf-muted)]">{q.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-6 py-4">
            <button
              type="button"
              onClick={onBackHub}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] px-4 py-2.5 text-xs font-bold text-[var(--sf-text)] hover:opacity-90 cursor-pointer"
            >
              <Home className="h-4 w-4" />
              Back to Quiz
            </button>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onOpenVault}
                className="btn-tactile btn-primary-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 font-display text-xs font-bold cursor-pointer"
              >
                <Shirt className="h-4 w-4" />
                Hero Skins
              </button>
              <button
                type="button"
                onClick={onPlayAgain}
                className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Play Again
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
