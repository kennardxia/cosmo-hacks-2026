import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Castle,
  CheckCircle2,
  Coins,
  Download,
  Flame,
  Grid2x2,
  RotateCcw,
  Save,
  Swords,
  Trophy,
  Upload,
} from 'lucide-react';
import type { GameModeId, PlayerProgress } from '../types';
import { GRADES, SUBJECTS, computeRank } from '../config/subjects';
import { BUILT_IN_QUESTIONS, getBuiltInPoolForGrade } from '../data';
import {
  exportProgressBackup,
  getPoolStats,
  getWeakSpotQuestions,
  parseProgressBackup,
} from '../utils/storage';

interface ProgressViewProps {
  progress: PlayerProgress;
  desktopSavePath?: string;
  onImportProgress: (next: PlayerProgress) => void;
  onResetProgress: () => void;
  onPracticeWeakSpots: (mode: GameModeId) => void;
}

const GAME_LABELS: Record<GameModeId, string> = {
  'td-3d': 'Tower Defense',
  'skytiles-3d': 'Tile Drop',
  'bossraid-3d': 'Boss Battle',
};

export function ProgressView({
  progress,
  desktopSavePath,
  onImportProgress,
  onResetProgress,
  onPracticeWeakSpots,
}: ProgressViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const rank = computeRank(progress.xp);
  const overallStats = getPoolStats(BUILT_IN_QUESTIONS, progress);
  const weakSpots = getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress);
  const overallAccuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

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
    <div className="h-[calc(100vh-54px)] overflow-y-auto bg-[#F5F7FA] px-5 py-6">
      <div className="mx-auto max-w-6xl space-y-6 pb-8">
        {/* Header + Native Save Backup Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              Cambridge Progress &amp; Mastery
            </h1>
            <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <Save className="h-3.5 w-3.5" />
              {desktopSavePath ? `Auto-saved to ${desktopSavePath}` : 'Auto-saved offline'}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleExport()}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 border-b-4 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-emerald-600" />
              Export Save
            </button>
            <button
              type="button"
              onClick={() => void handleImportClick()}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 border-b-4 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-blue-600" />
              Restore Save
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs">
                <span className="font-bold text-rose-800">Reset all?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    setStatusMsg({ ok: true, text: 'Save progress cleared.' });
                  }}
                  className="rounded-lg bg-rose-600 px-2 py-0.5 font-bold text-white cursor-pointer"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg bg-white px-2 py-0.5 font-bold text-slate-700 cursor-pointer"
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
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* Top KPI Row */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="studio-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>Scholar Rank</span>
              <Award className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-1 font-display text-xl font-bold text-slate-900">
              Lv.{rank.level} · {rank.title}
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.max(8, rank.pct)}%` }} />
            </div>
          </div>

          <div className="studio-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>Accuracy</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900">
              {overallAccuracy}%
            </div>
            <div className="mt-0.5 text-xs text-slate-500">
              {progress.totalCorrect}/{progress.totalAnswered} right · Best {progress.bestStreak}×
            </div>
          </div>

          <div className="studio-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>Study Coins</span>
              <Coins className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-amber-700">
              {progress.coins}
            </div>
            <div className="mt-0.5 text-xs text-slate-500">
              {progress.unlockedSkins.length}/6 Skins unlocked
            </div>
          </div>

          <div className="studio-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>Curated Bank</span>
              <Trophy className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900">
              {overallStats.mastered}/{overallStats.total}
            </div>
            <div className="mt-0.5 text-xs text-slate-500">
              {progress.gamesWon}/{progress.gamesPlayed} 3D wins
            </div>
          </div>
        </div>

        {/* 3 Game High-Score Cards */}
        <div className="grid gap-3.5 sm:grid-cols-3">
          <div className="studio-card flex items-center gap-3.5 rounded-2xl p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Castle className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-500">Tower Defense</div>
              <div className="font-display text-lg font-bold text-slate-900">
                Wave {progress.tdBestWave}/10
              </div>
              <div className="text-[11px] text-slate-500">
                {progress.tdMapsCleared.length}/3 Biomes cleared
              </div>
            </div>
          </div>

          <div className="studio-card flex items-center gap-3.5 rounded-2xl p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Grid2x2 className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-500">Tile Drop</div>
              <div className="font-display text-lg font-bold text-slate-900">
                {progress.skyTilesBestScore.toLocaleString()} pts
              </div>
              <div className="text-[11px] text-slate-500">{progress.skyTilesWins} Crown Wins</div>
            </div>
          </div>

          <div className="studio-card flex items-center gap-3.5 rounded-2xl p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-500">Boss Battle</div>
              <div className="font-display text-lg font-bold text-slate-900">
                {progress.bossRaidBestScore.toLocaleString()} pts
              </div>
              <div className="text-[11px] text-slate-500">
                {progress.bossRaidDefeated.length}/4 Subject Bosses defeated
              </div>
            </div>
          </div>
        </div>

        {/* 7-Grade × 4-Subject Cambridge Mastery Matrix */}
        <section className="studio-card overflow-x-auto rounded-3xl p-5">
          <h2 className="mb-3 font-display text-lg font-bold text-slate-900">
            Cambridge Grade-by-Grade Mastery (Years 7–13)
          </h2>
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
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
                <tr key={s.id} className="border-b border-slate-100 last:border-0">
                  <td className="py-3 pr-3 font-display text-sm font-bold text-slate-900">
                    {s.name}
                  </td>
                  {GRADES.map((g) => {
                    const st = getPoolStats(getBuiltInPoolForGrade(s.id, g.id), progress);
                    const pct = st.total > 0 ? Math.round((st.mastered / st.total) * 100) : 0;
                    return (
                      <td key={g.id} className="px-2 py-3">
                        <div className="tabular-nums text-[11px] font-bold text-slate-700">
                          {st.mastered}/{st.total}
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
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

        {/* Weak-Spot Queue & Recent Runs */}
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="studio-card rounded-3xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                <AlertTriangle className="h-5 w-5 text-rose-500" />
                Weak-Spot Queue ({weakSpots.length})
              </h2>
              {weakSpots.length > 0 && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onPracticeWeakSpots('skytiles-3d')}
                    className="btn-tactile btn-primary-blue rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    Tile Drop Drill
                  </button>
                  <button
                    type="button"
                    onClick={() => onPracticeWeakSpots('bossraid-3d')}
                    className="btn-tactile btn-primary-rose rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    Boss Rematch
                  </button>
                </div>
              )}
            </div>
            {weakSpots.length === 0 ? (
              <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-800">
                No active Weak Spots! Missed questions appear here and clear once answered right 2×
                in a row.
              </p>
            ) : (
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {weakSpots.map((q) => (
                  <div key={q.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                      {q.topic}
                    </span>
                    <div className="mt-1 font-semibold text-slate-900">{q.question}</div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="studio-card rounded-3xl p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-slate-900">
              <Flame className="h-5 w-5 text-orange-500" />
              Recent Runs ({progress.recentSessions.length})
            </h2>
            {progress.recentSessions.length === 0 ? (
              <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                No completed runs yet — launch Tower Defense, Tile Drop, or Boss Battle!
              </p>
            ) : (
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {progress.recentSessions.map((run) => (
                  <div
                    key={run.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {GAME_LABELS[run.game]}{' '}
                        <span
                          className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            run.victory
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {run.victory ? 'WIN' : 'RUN'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">{run.deckTitle}</div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-extrabold text-slate-900">{run.score} pts</div>
                      <div className="text-[10px] text-slate-500">
                        {run.correct}/{run.answered} Qs
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
