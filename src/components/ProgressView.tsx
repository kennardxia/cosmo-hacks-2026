import {
  AlertTriangle,
  BarChart3,
  BookMarked,
  Flame,
  RotateCcw,
  Shield,
  Swords,
  Trophy,
} from 'lucide-react';
import type { GameModeId, PlayerProgress } from '../types';
import { SUBJECTS, SUBJECT_MAP, YEAR_TIERS, YEAR_TIER_MAP } from '../config/subjects';
import { getAllQuestions, getBuiltInPool } from '../data';
import { getPoolStats, getWeakSpotQuestions } from '../utils/storage';

interface ProgressViewProps {
  progress: PlayerProgress;
  onPracticeWeakSpots: (mode: GameModeId) => void;
  onResetProgress: () => void;
}

export function ProgressView({
  progress,
  onPracticeWeakSpots,
  onResetProgress,
}: ProgressViewProps) {
  const allQuestions = getAllQuestions(progress.customDecks);
  const weakSpots = getWeakSpotQuestions(allQuestions, progress);
  const overallAcc =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

  const confirmReset = () => {
    if (
      window.confirm(
        'Reset all local mastery stats, streaks, and recent runs? (Custom decks stay safe.)'
      )
    ) {
      onResetProgress();
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-7 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display flex items-center gap-2 text-2xl font-bold text-white sm:text-3xl">
            <BarChart3 className="h-6 w-6 text-emerald-400" />
            Cambridge Mastery &amp; Progress
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Stored 100% locally in your browser—track syllabus mastery across Years 7–13 and conquer
            every Weak Spot.
          </p>
        </div>

        <button
          type="button"
          onClick={confirmReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-400 transition hover:border-rose-400/50 hover:text-rose-300 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Stats
        </button>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-slate-400">Overall Accuracy</p>
          <p className="font-display mt-1 text-2xl font-bold text-emerald-300">{overallAcc}%</p>
          <p className="text-[11px] text-slate-500">
            {progress.totalCorrect}/{progress.totalAnswered} correct
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <Flame className="h-3.5 w-3.5 text-orange-400" /> Best Streak
          </p>
          <p className="font-display mt-1 text-2xl font-bold text-orange-300">
            {progress.bestStreak}
          </p>
          <p className="text-[11px] text-slate-500">consecutive right</p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <Trophy className="h-3.5 w-3.5 text-amber-400" /> TD Best Wave
          </p>
          <p className="font-display mt-1 text-2xl font-bold text-sky-300">
            {progress.tdBestWave}/10
          </p>
          <p className="text-[11px] text-slate-500">Bastion defense</p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-slate-400">Boss Rush Best</p>
          <p className="font-display mt-1 text-2xl font-bold text-violet-300">
            {progress.brBestScore.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500">high score</p>
        </div>
      </div>

      {/* Mastery Matrix: 4 Subjects x 3 Cambridge Year Tiers */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <h2 className="font-display mb-4 text-lg font-bold text-white">
          Cambridge Subject × Year Mastery Matrix
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-separate border-spacing-y-2 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="px-3 pb-1">Subject</th>
                {YEAR_TIERS.map((tier) => (
                  <th key={tier.id} className="px-3 pb-1">
                    {tier.label}{' '}
                    <span className="font-normal text-slate-500">({tier.pathwayName})</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SUBJECTS.map((s) => (
                <tr key={s.id}>
                  <td className="rounded-l-xl bg-slate-950/60 px-3 py-3 font-bold text-white">
                    {s.name}
                  </td>
                  {YEAR_TIERS.map((tier, ti) => {
                    const stats = getPoolStats(getBuiltInPool(s.id, tier.id), progress);
                    const pct =
                      stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0;
                    const code = s.syllabuses[tier.id].code;
                    return (
                      <td
                        key={tier.id}
                        className={`bg-slate-950/60 px-3 py-3 ${
                          ti === YEAR_TIERS.length - 1 ? 'rounded-r-xl' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-slate-200">
                            {stats.mastered}/{stats.total}{' '}
                            <span className="text-[10px] font-normal text-slate-500">({code})</span>
                          </span>
                          {stats.weakSpots > 0 ? (
                            <span className="font-mono text-[10px] text-rose-300">
                              {stats.weakSpots} weak
                            </span>
                          ) : (
                            <span className="font-mono text-[10px] text-slate-500">{pct}%</span>
                          )}
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${s.barClass}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Weak-Spot Queue */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold text-white">
            <AlertTriangle className="h-5 w-5 text-rose-400" />
            Weak-Spot Queue ({weakSpots.length})
          </h2>
          {weakSpots.length > 0 && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onPracticeWeakSpots('boss-rush')}
                className="inline-flex items-center gap-1 rounded-xl bg-rose-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-rose-300 cursor-pointer"
              >
                <Swords className="h-3.5 w-3.5" />
                Boss Rush
              </button>
              <button
                type="button"
                onClick={() => onPracticeWeakSpots('tower-defense')}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25 cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5" />
                Bastion TD
              </button>
            </div>
          )}
        </div>

        {weakSpots.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">
            Zero weak spots right now! Missed Cambridge questions appear here and stay queued until
            you answer them correctly twice in a row.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {weakSpots.map((q) => {
              const stat = progress.questionStats[q.id];
              const sMeta = SUBJECT_MAP[q.subject];
              const yMeta = YEAR_TIER_MAP[q.yearTier];
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4"
                >
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className={`rounded-full border px-2 py-0.5 font-bold ${sMeta.badgeClass}`}>
                      {sMeta.shortName} · {yMeta.shortLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] text-sky-300">
                      <BookMarked className="h-3 w-3" />
                      {q.topic}
                    </span>
                    <span className="font-mono text-slate-400">
                      Recovery streak: {stat?.streak ?? 0}/2
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-100">{q.question}</p>
                  <p className="mt-1 text-xs text-slate-400">{q.explanation}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Sessions */}
      {progress.recentSessions.length > 0 && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6">
          <h2 className="font-display mb-3 text-lg font-bold text-white">Recent Runs</h2>
          <div className="space-y-2">
            {progress.recentSessions.slice(0, 6).map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      s.victory ? 'bg-emerald-400' : 'bg-rose-400'
                    }`}
                  />
                  <span className="font-bold text-slate-100">
                    {s.game === 'tower-defense' ? 'Bastion TD' : 'Boss Rush'}
                  </span>
                  <span className="text-slate-400">{s.deckTitle}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-slate-300">
                  <span>{s.score.toLocaleString()} pts</span>
                  <span className="text-emerald-300">
                    {s.correct}/{s.answered}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
