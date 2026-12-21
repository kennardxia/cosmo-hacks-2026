import { useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Castle,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  Flame,
  FlaskConical,
  Grid2x2,
  RefreshCw,
  RotateCcw,
  Save,
  Swords,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ChessSavedGame,
  GameModeId,
  GameSessionResult,
  PlayerProgress,
  Question,
  SessionActivityId,
  SubjectId,
} from '../types';
import {
  DIFFICULTY_MAP,
  GRADE_MAP,
  GRADES,
  SUBJECT_MAP,
  SUBJECTS,
  computeRank,
  normalizeGrade,
} from '../config/subjects';
import { BUILT_IN_QUESTIONS, getBuiltInPoolForGrade } from '../data';
import { ALCHEMY_ELEMENTS } from '../data/alchemyRecipes';
import {
  exportProgressBackup,
  formatSessionTimestamp,
  getPoolStats,
  getWeakSpotQuestions,
  getWeakestTopics,
  parseProgressBackup,
} from '../utils/storage';
import { WeaknessDrillModal } from './WeaknessDrillModal';

interface ProgressViewProps {
  progress: PlayerProgress;
  desktopSavePath?: string;
  onImportProgress: (next: PlayerProgress) => void;
  onRefreshProgress: () => Promise<void>;
  onClearHistory: (modeFilter?: SessionActivityId | 'all') => void;
  onOpenChessReview: (review: ChessSavedGame) => void;
  onResetProgress: () => void;
  onPracticeWeakSpots: (mode: GameModeId) => void;
  onAnswerRecorded: (
    questionId: string,
    isCorrect: boolean,
    sessionStreak: number,
    isProcedural?: boolean,
    questionObj?: Question
  ) => { newlyMastered: boolean };
  onLogDrillSession: (result: GameSessionResult) => void;
}

const ACTIVITY_LABELS: Record<SessionActivityId, string> = {
  'td-3d': 'Tower Defense',
  'skytiles-3d': 'Tile Drop',
  'bossraid-3d': 'Boss Battle',
  'quick-quiz': 'Quick Quiz',
  'weak-drill': 'Weakness Drill',
  chess: 'Stockfish Chess',
  wordle: 'Wordle',
  'vault-defuse': 'Vault Defuse 3D',
  'laser-golf': 'Laser Golf 3D',
  alchemy: 'Alchemy Lab',
};

function getSessionRating(correct: number, answered: number, victory: boolean): {
  label: string;
  cls: string;
} {
  if (answered === 0) {
    return victory
      ? { label: 'Completed', cls: 'bg-emerald-500 text-white' }
      : { label: 'Played', cls: 'bg-slate-500 text-white' };
  }
  const pct = Math.round((correct / answered) * 100);
  if (pct >= 85 || (victory && answered <= 3)) return { label: 'Mastered', cls: 'bg-emerald-500 text-white' };
  if (pct >= 70 || victory) return { label: 'Passed', cls: 'bg-teal-500 text-white' };
  return { label: 'Needs Work', cls: 'bg-amber-500 text-white' };
}

export function ProgressView({
  progress,
  desktopSavePath,
  onImportProgress,
  onRefreshProgress,
  onClearHistory,
  onOpenChessReview,
  onResetProgress,
  onPracticeWeakSpots,
  onAnswerRecorded,
  onLogDrillSession,
}: ProgressViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'all' | SubjectId | 'games'>('all');
  const [showDrillModal, setShowDrillModal] = useState(false);

  const rank = computeRank(progress.xp);
  const overallStats = getPoolStats(BUILT_IN_QUESTIONS, progress);
  const weakSpots = getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress);
  const weakestTopics = getWeakestTopics(progress, BUILT_IN_QUESTIONS).slice(0, 5);
  const overallAccuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

  const filteredSessions =
    historyFilter === 'all'
      ? progress.recentSessions
      : historyFilter === 'games'
        ? progress.recentSessions.filter((s) =>
            ['chess', 'wordle', 'vault-defuse', 'laser-golf', 'alchemy'].includes(s.game)
          )
        : progress.recentSessions.filter((s) => s.subject === historyFilter);

  const weekCutoff = Date.now() - 7 * 86_400_000;
  const weekSessions = progress.recentSessions.filter((s) => s.timestamp >= weekCutoff).length;

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefreshProgress();
    setRefreshing(false);
    setStatusMsg({ ok: true, text: 'Analytics refreshed from offline save file!' });
  };

  const handleExport = async () => {
    const res = await exportProgressBackup(progress);
    if (!res.canceled) setStatusMsg({ ok: res.ok, text: res.message });
  };

  const handleImportClick = async () => {
    if (window.studyfortDesktop) {
      const res = await window.studyfortDesktop.importSaveDialog();
      if (res.canceled) return;
      if (!res.ok || !res.data) {
        setStatusMsg({ ok: false, text: res.error ?? 'Could not read backup file.' });
        return;
      }
      const parsed = parseProgressBackup(res.data);
      if (!parsed.progress) {
        setStatusMsg({ ok: false, text: parsed.error ?? 'Invalid save file.' });
      } else {
        onImportProgress(parsed.progress);
        setStatusMsg({ ok: true, text: 'Save backup restored!' });
      }
      return;
    }
    fileRef.current?.click();
  };

  const handleRestoreBrowserFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = parseProgressBackup(await file.text());
      if (!parsed.progress) setStatusMsg({ ok: false, text: parsed.error ?? 'Invalid save file.' });
      else {
        onImportProgress(parsed.progress);
        setStatusMsg({ ok: true, text: `Restored ${file.name}!` });
      }
    } catch {
      setStatusMsg({ ok: false, text: 'Could not read selected file.' });
    }
    e.target.value = '';
  };

  return (
    <div className="h-[calc(100vh-54px)] overflow-y-auto bg-[var(--sf-bg)] px-5 py-6">
      <div className="mx-auto max-w-6xl space-y-5 pb-8">
        {/* Header + Refresh / Clear History / Export / Restore / Reset Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--sf-text)] sm:text-3xl">
              Progress &amp; Weakness Checker
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--sf-muted)]">
              <span>Full timestamped history, Chess reviews, Alchemy milestones &amp; weak spots.</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                <Save className="h-3.5 w-3.5" />
                {desktopSavePath ? `Saved to ${desktopSavePath}` : 'Auto-saved offline'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] px-3 py-2 text-xs font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-blue-500 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void handleExport()}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] px-3 py-2 text-xs font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-emerald-500" />
              Export (.json)
            </button>
            <button
              type="button"
              onClick={() => void handleImportClick()}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] px-3 py-2 text-xs font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-blue-500" />
              Restore
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              onChange={handleRestoreBrowserFile}
              className="hidden"
            />
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset All
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs">
                <span className="font-bold text-rose-600 dark:text-rose-300">Reset all?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    setStatusMsg({ ok: true, text: 'All save progress reset.' });
                  }}
                  className="rounded-lg bg-rose-600 px-2 py-0.5 font-bold text-white cursor-pointer"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg bg-[var(--sf-surface)] px-2 py-0.5 font-bold text-[var(--sf-text)] cursor-pointer"
                >
                  No
                </button>
              </div>
            )}
          </div>
        </div>

        {statusMsg && (
          <div
            className={`rounded-2xl border px-4 py-2.5 text-xs font-bold ${
              statusMsg.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* Main 2-Column Layout: Left KPIs + Study History + Saved Chess Reviews | Right Weakness Checker */}
        <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr] lg:items-start">
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="studio-card rounded-2xl p-4">
                <Award className="h-5 w-5 text-amber-500" />
                <div className="mt-2 font-display text-lg font-bold text-[var(--sf-text)]">
                  Scholar Lv. {rank.level}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold tabular-nums text-[var(--sf-muted)]">
                  {progress.xp.toLocaleString()} XP · {rank.title}
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--sf-surface-2)]">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${Math.max(8, rank.pct)}%` }}
                  />
                </div>
              </div>

              <div className="studio-card rounded-2xl p-4">
                <Flame className="h-5 w-5 fill-orange-500 text-orange-500" />
                <div className="mt-2 font-display text-lg font-bold tabular-nums text-[var(--sf-text)]">
                  {Math.max(1, progress.dailyStreak)}-Day Streak
                </div>
                <div className="mt-0.5 text-[11px] font-semibold text-[var(--sf-muted)]">
                  Target: 7 Days · {weekSessions} runs/wk
                </div>
              </div>

              <div className="studio-card rounded-2xl p-4">
                <Target className="h-5 w-5 text-rose-500" />
                <div className="mt-2 font-display text-lg font-bold tabular-nums text-[var(--sf-text)]">
                  {overallAccuracy}% Accuracy
                </div>
                <div className="mt-0.5 text-[11px] font-semibold text-[var(--sf-muted)]">
                  Cambridge Benchmark: 75%
                </div>
              </div>

              <div className="studio-card rounded-2xl p-4">
                <BookOpen className="h-5 w-5 text-emerald-500" />
                <div className="mt-2 font-display text-lg font-bold tabular-nums text-[var(--sf-text)]">
                  {progress.totalAnswered} Answered
                </div>
                <div className="mt-0.5 text-[11px] font-semibold text-[var(--sf-muted)]">
                  {overallStats.mastered}/{overallStats.total} curated
                </div>
              </div>
            </div>

            {/* Study History Card (Timestamped Log + Filters + Clear History!) */}
            <section className="studio-card rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--sf-text)]">
                  <Clock className="h-4.5 w-4.5 text-blue-500" />
                  Study &amp; Games History
                </h2>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold tabular-nums text-[var(--sf-muted)]">
                    {filteredSessions.length} Session{filteredSessions.length === 1 ? '' : 's'}
                  </span>
                  {progress.recentSessions.length > 0 && !confirmClearHistory && (
                    <button
                      type="button"
                      onClick={() => setConfirmClearHistory(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear History
                    </button>
                  )}
                  {confirmClearHistory && (
                    <div className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[11px]">
                      <span className="font-bold text-rose-600 dark:text-rose-300">Clear log?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onClearHistory('all');
                          setConfirmClearHistory(false);
                          setStatusMsg({
                            ok: true,
                            text: 'Session history cleared (XP, Mastery & Weak Spots kept).',
                          });
                        }}
                        className="rounded bg-rose-600 px-2 py-0.5 font-bold text-white cursor-pointer"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearHistory(false)}
                        className="rounded bg-[var(--sf-surface)] px-2 py-0.5 font-bold text-[var(--sf-text)] cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Filter Pills */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setHistoryFilter('all')}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    historyFilter === 'all'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-[var(--sf-surface-2)] text-[var(--sf-muted)] hover:text-[var(--sf-text)]'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryFilter('games')}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    historyFilter === 'games'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-[var(--sf-surface-2)] text-[var(--sf-muted)] hover:text-[var(--sf-text)]'
                  }`}
                >
                  Games &amp; Lab
                </button>
                {SUBJECTS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setHistoryFilter(s.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      historyFilter === s.id
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-[var(--sf-surface-2)] text-[var(--sf-muted)] hover:text-[var(--sf-text)]'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>

              {filteredSessions.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-5 text-center text-xs text-[var(--sf-muted)]">
                  No sessions recorded for this filter yet — play any Quiz, 3D Game, Chess, Wordle,
                  or Science Alchemy milestone to populate your timestamped log!
                </div>
              ) : (
                <div className="mt-4 max-h-[320px] overflow-x-auto overflow-y-auto">
                  <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--sf-border)] text-[11px] font-bold text-[var(--sf-muted)]">
                        <th className="py-2 pr-3">Date &amp; Time</th>
                        <th className="px-2 py-2">Mode / Tier</th>
                        <th className="px-2 py-2">Subject</th>
                        <th className="px-2 py-2">Result</th>
                        <th className="py-2 pl-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSessions.map((run) => {
                        const subj = SUBJECT_MAP[run.subject];
                        const gId = run.grade ?? normalizeGrade(run.yearTier);
                        const gLabel = GRADE_MAP[gId].label;
                        const pct =
                          run.answered > 0
                            ? Math.round((run.correct / run.answered) * 100)
                            : run.victory
                              ? 100
                              : 0;
                        const rating = getSessionRating(run.correct, run.answered, run.victory);
                        return (
                          <tr
                            key={run.id}
                            className="border-b border-[var(--sf-border)]/60 last:border-0"
                          >
                            <td className="py-2.5 pr-3 font-medium tabular-nums text-[var(--sf-text)]">
                              {formatSessionTimestamp(run.timestamp)}
                            </td>
                            <td className="px-2 py-2.5 font-bold text-[var(--sf-text)]">
                              <div>{ACTIVITY_LABELS[run.game]}</div>
                              {run.difficulty && (
                                <span className="text-[10px] font-semibold text-[var(--sf-muted)]">
                                  {DIFFICULTY_MAP[run.difficulty].label}
                                </span>
                              )}
                            </td>
                            <td className="px-2 py-2.5 font-semibold text-[var(--sf-muted)]">
                              {run.game === 'chess'
                                ? 'Strategy'
                                : `${gLabel} ${subj.shortName}`}
                            </td>
                            <td className="px-2 py-2.5 font-bold tabular-nums text-[var(--sf-text)]">
                              {run.metaNote
                                ? run.metaNote
                                : run.answered > 0
                                  ? `${pct}% (${run.correct}/${run.answered})`
                                  : `${run.score} pts`}
                            </td>
                            <td className="py-2.5 pl-2 text-right">
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${rating.cls}`}
                              >
                                {rating.label}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Saved Stockfish Chess Reviews (Clickable to Re-Open in Game Review!) */}
            {progress.chessReviews.length > 0 && (
              <section className="studio-card rounded-3xl p-5">
                <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-[var(--sf-text)]">
                  <Crown className="h-4.5 w-4.5 text-emerald-500" />
                  Saved Stockfish Chess Game Reviews ({progress.chessReviews.length})
                </h2>
                <div className="space-y-2">
                  {progress.chessReviews.slice(0, 6).map((rev) => (
                    <div
                      key={rev.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-4 py-2.5 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[var(--sf-text)]">
                          {rev.result} · Stockfish {rev.difficultyLabel} (Lv.{rev.skillLevel})
                        </div>
                        <div className="mt-0.5 tabular-nums text-[11px] text-[var(--sf-muted)]">
                          {formatSessionTimestamp(rev.timestamp)} · White {rev.whiteAccuracy}% ·
                          Black {rev.blackAccuracy}% · {rev.moves.length} plies
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenChessReview(rev)}
                        className="btn-tactile btn-primary-blue rounded-xl px-3.5 py-1.5 text-[11px] font-bold cursor-pointer"
                      >
                        Open Review
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* RIGHT COLUMN: Highlighted Weakness Checker Panel */}
          <aside className="studio-card rounded-3xl border-2 border-orange-400/70 p-5 shadow-md">
            <h2 className="font-display text-xl font-bold text-[var(--sf-text)]">
              Weakness Checker
            </h2>
            <p className="mt-0.5 text-xs text-[var(--sf-muted)]">
              Identify and conquer your weak Cambridge topics
            </p>

            {/* Weakest Topics Accuracy Breakdown */}
            <div className="mt-4">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[var(--sf-muted)]">
                Weakest Topics
              </div>
              {weakestTopics.length === 0 ? (
                <div className="mt-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="mr-1.5 inline h-4 w-4" />
                  No weak topics detected yet! Missed answers automatically rank here by lowest
                  accuracy.
                </div>
              ) : (
                <div className="mt-2.5 space-y-3">
                  {weakestTopics.map((t) => {
                    const subj = SUBJECT_MAP[t.subject];
                    const barColor =
                      t.accuracy < 60
                        ? 'bg-rose-500'
                        : t.accuracy < 80
                          ? 'bg-amber-500'
                          : 'bg-emerald-500';
                    const txtColor =
                      t.accuracy < 60
                        ? 'text-rose-600 dark:text-rose-400'
                        : t.accuracy < 80
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400';
                    return (
                      <div key={t.key}>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-bold text-[var(--sf-text)]">
                            {t.topic}{' '}
                            <span className="font-semibold text-[var(--sf-muted)]">
                              (Year {t.grade} {subj.shortName})
                            </span>
                          </span>
                          <span className={`font-extrabold tabular-nums ${txtColor}`}>
                            {t.accuracy}%
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--sf-surface-2)]">
                          <div
                            className={`h-full rounded-full ${barColor}`}
                            style={{ width: `${Math.max(8, t.accuracy)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active Weak-Spot Queue with Live 0/2 -> 1/2 Streak Cards */}
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[var(--sf-text)]">
                  Weak-Spot Queue ({weakSpots.length} Question{weakSpots.length === 1 ? '' : 's'})
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--sf-muted)]">
                Clear each by answering correctly 2 times in a row.
              </p>

              {weakSpots.length === 0 ? (
                <div className="mt-2.5 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-3.5 text-xs text-[var(--sf-muted)]">
                  Queue is empty — every wrong answer from any quiz or 3D game appears right here
                  until mastered twice in a row!
                </div>
              ) : (
                <div className="mt-2.5 grid max-h-56 grid-cols-1 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-2">
                  {weakSpots.slice(0, 8).map((q, idx) => {
                    const st = progress.questionStats[q.id];
                    const streak = Math.min(2, st?.streak ?? 0);
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-2.5 text-xs"
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="line-clamp-2 font-bold leading-snug text-[var(--sf-text)]">
                            Q{idx + 1}: {q.question}
                          </span>
                          <span
                            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                              streak >= 1
                                ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                                : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                            }`}
                          >
                            {streak}/2 Streak
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--sf-border)]">
                          <div
                            className={`h-full rounded-full transition-all ${
                              streak >= 1 ? 'bg-amber-500' : 'bg-rose-500'
                            }`}
                            style={{ width: `${streak === 0 ? 12 : 55}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-5 space-y-2">
              <button
                type="button"
                disabled={weakSpots.length === 0}
                onClick={() => setShowDrillModal(true)}
                className={`btn-tactile w-full rounded-2xl px-4 py-3 text-center transition ${
                  weakSpots.length > 0
                    ? 'btn-primary-orange cursor-pointer'
                    : 'border-2 border-[var(--sf-border)] bg-[var(--sf-surface-2)] text-[var(--sf-muted)] opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5 font-display text-sm font-bold">
                  <Target className="h-4 w-4" />
                  Practice Weaknesses Now
                </div>
                <div className="mt-0.5 text-[11px] font-semibold opacity-90">
                  {weakSpots.length > 0
                    ? `Clear ${weakSpots.length} question${weakSpots.length === 1 ? '' : 's'} in queue · +50 Study Coins`
                    : 'No weak spots queued yet'}
                </div>
              </button>

              {weakSpots.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onPracticeWeakSpots('skytiles-3d')}
                    className="btn-tactile rounded-xl border-2 border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] py-1.5 text-[11px] font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
                  >
                    Play in Tile Drop
                  </button>
                  <button
                    type="button"
                    onClick={() => onPracticeWeakSpots('bossraid-3d')}
                    className="btn-tactile rounded-xl border-2 border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] py-1.5 text-[11px] font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
                  >
                    Play in Boss Battle
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* 4 Summary Milestone Cards (3D Games + Alchemy & Arcade) */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="studio-card flex items-center gap-3.5 rounded-2xl p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Castle className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[var(--sf-muted)]">Tower Defense</div>
              <div className="font-display text-lg font-bold text-[var(--sf-text)]">
                Wave {progress.tdBestWave}/10
              </div>
              <div className="text-[11px] text-[var(--sf-muted)]">
                {progress.tdMapsCleared.length}/3 Biomes cleared
              </div>
            </div>
          </div>

          <div className="studio-card flex items-center gap-3.5 rounded-2xl p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400">
              <Grid2x2 className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[var(--sf-muted)]">Tile Drop</div>
              <div className="font-display text-lg font-bold text-[var(--sf-text)]">
                {progress.skyTilesBestScore.toLocaleString()} pts
              </div>
              <div className="text-[11px] text-[var(--sf-muted)]">
                {progress.skyTilesWins} Crown Wins
              </div>
            </div>
          </div>

          <div className="studio-card flex items-center gap-3.5 rounded-2xl p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[var(--sf-muted)]">Boss Battle</div>
              <div className="font-display text-lg font-bold text-[var(--sf-text)]">
                {progress.bossRaidBestScore.toLocaleString()} pts
              </div>
              <div className="text-[11px] text-[var(--sf-muted)]">
                {progress.bossRaidDefeated.length}/4 Bosses defeated
              </div>
            </div>
          </div>

          <div className="studio-card flex items-center gap-3.5 rounded-2xl p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[var(--sf-muted)]">Alchemy &amp; Arcade</div>
              <div className="font-display text-lg font-bold text-[var(--sf-text)]">
                {progress.alchemyDiscovered.length}/{ALCHEMY_ELEMENTS.length} Lab
              </div>
              <div className="text-[11px] text-[var(--sf-muted)]">
                {progress.wordleStats.won} Wordle · {progress.vaultDefuseWins} Vault ·{' '}
                {progress.laserGolfWins} Golf
              </div>
            </div>
          </div>
        </div>

        {/* 7-Grade × 4-Subject Cambridge Mastery Matrix */}
        <section className="studio-card overflow-x-auto rounded-3xl p-5">
          <h2 className="mb-3 font-display text-lg font-bold text-[var(--sf-text)]">
            Cambridge Grade-by-Grade Mastery (Years 7–13 · {overallStats.total} Curated)
          </h2>
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--sf-border)] text-[var(--sf-muted)]">
                <th className="py-2 pr-3 font-bold">Subject</th>
                {GRADES.map((g) => (
                  <th key={g.id} className="px-2 py-2 font-bold">
                    {g.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SUBJECTS.map((s) => (
                <tr key={s.id} className="border-b border-[var(--sf-border)]/50 last:border-0">
                  <td className="py-3 pr-3 font-display text-sm font-bold text-[var(--sf-text)]">
                    {s.name}
                  </td>
                  {GRADES.map((g) => {
                    const st = getPoolStats(getBuiltInPoolForGrade(s.id, g.id), progress);
                    const pct = st.total > 0 ? Math.round((st.mastered / st.total) * 100) : 0;
                    return (
                      <td key={g.id} className="px-2 py-3">
                        <div className="tabular-nums text-[11px] font-bold text-[var(--sf-text)]">
                          {st.mastered}/{st.total}
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--sf-surface-2)]">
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
        </section>
      </div>

      {showDrillModal && (
        <WeaknessDrillModal
          progress={progress}
          onAnswerRecorded={onAnswerRecorded}
          onLogDrillSession={onLogDrillSession}
          onClose={() => setShowDrillModal(false)}
        />
      )}
    </div>
  );
}
