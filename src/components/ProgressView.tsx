import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Castle,
  CheckCircle2,
  Coins,
  Download,
  Flame,
  Grid2x2,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Upload,
} from 'lucide-react';
import type { GameModeId, PlayerProgress } from '../types';
import { SUBJECTS, YEAR_TIERS, computeRank } from '../config/subjects';
import { BUILT_IN_QUESTIONS, getBuiltInPool } from '../data';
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
  'td-3d': 'Bastion 3D TD',
  'skytiles-3d': 'SkyTiles 3D: Quiz Drop',
  'bossraid-3d': 'Boss Raid 3D: Relic Duel',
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

  const savedAtLabel = progress.lastUpdated
    ? new Date(progress.lastUpdated).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Just now';

  const handleExport = async () => {
    const res = await exportProgressBackup(progress);
    if (!res.canceled) {
      setStatusMsg({ ok: res.ok, text: res.message });
    }
  };

  const handleImportClick = async () => {
    if (window.studyfortDesktop) {
      const res = await window.studyfortDesktop.importSaveDialog();
      if (res.canceled) return;
      if (!res.ok || !res.data) {
        setStatusMsg({ ok: false, text: res.error ?? 'Could not read selected backup file.' });
        return;
      }
      const parsed = parseProgressBackup(res.data);
      if (!parsed.progress) {
        setStatusMsg({ ok: false, text: parsed.error ?? 'Invalid save file.' });
      } else {
        onImportProgress(parsed.progress);
        setStatusMsg({ ok: true, text: `Restored save from ${res.filePath ?? 'backup file'}!` });
      }
      return;
    }
    fileRef.current?.click();
  };

  const handleRestoreBrowserFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseProgressBackup(text);
      if (!parsed.progress) {
        setStatusMsg({ ok: false, text: parsed.error ?? 'Invalid save file.' });
      } else {
        onImportProgress(parsed.progress);
        setStatusMsg({ ok: true, text: `Restored save from ${file.name}!` });
      }
    } catch {
      setStatusMsg({ ok: false, text: 'Could not read selected file.' });
    }
    e.target.value = '';
  };

  return (
    <div className="h-[calc(100vh-46px)] overflow-y-auto px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-6xl pb-10">
        {/* Header + Save Backup Toolbar */}
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Progress &amp; Cambridge Mastery
            </h1>
            <div className="mt-1 inline-flex flex-wrap items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <Save className="h-3.5 w-3.5" />
              {desktopSavePath
                ? `Native Desktop Save (${desktopSavePath})`
                : 'Save v4 auto-saved offline'}
              <span className="text-slate-500">·</span>
              <span className="text-slate-300">Last sync: {savedAtLabel}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleExport()}
              className="btn-game inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#22C55E]" />
              Export Save (.json)
            </button>

            <button
              type="button"
              onClick={() => void handleImportClick()}
              className="btn-game inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-[#38BDF8]" />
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EF5B3B]/40 bg-[#EF5B3B]/15 px-3 py-2 text-xs font-bold text-[#FFB09E] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-xl border border-[#EF5B3B] bg-[#2A0E0A] px-3 py-1.5 text-xs">
                <span className="font-bold text-[#FFB09E]">Reset all?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    setStatusMsg({ ok: true, text: 'Save progress cleared.' });
                  }}
                  className="rounded-lg bg-[#EF5B3B] px-2 py-0.5 font-extrabold text-white cursor-pointer"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg bg-white/15 px-2 py-0.5 font-bold text-white cursor-pointer"
                >
                  No
                </button>
              </div>
            )}
          </div>
        </div>

        {statusMsg && (
          <div
            className={`mb-5 rounded-2xl border px-4 py-2.5 text-xs font-bold ${
              statusMsg.ok
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border-[#EF5B3B]/45 bg-[#EF5B3B]/15 text-[#FFB09E]'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* Top KPI Cards */}
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="hud-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span>Scholar Rank</span>
              <Sparkles className="h-4 w-4 text-[#38BDF8]" />
            </div>
            <div className="mt-1 font-display text-xl font-bold text-white">
              Lv.{rank.level} · {rank.title}
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#F5B731]"
                style={{ width: `${rank.pct}%` }}
              />
            </div>
            <div className="mt-1 font-mono text-[11px] text-slate-400">
              {progress.xp} XP · {progress.dailyStreak}d Streak
            </div>
          </div>

          <div className="hud-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span>Accuracy &amp; Streak</span>
              <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-white">
              {overallAccuracy}%
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {progress.totalCorrect}/{progress.totalAnswered} right · Best {progress.bestStreak}×
            </div>
          </div>

          <div className="hud-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span>3D Vault &amp; Coins</span>
              <Coins className="h-4 w-4 text-[#F5B731]" />
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-[#FFD97D]">
              {progress.coins} Coins
            </div>
            <div className="mt-1 text-xs text-slate-400">
              <Shield className="mr-1 inline h-3.5 w-3.5 text-sky-300" />
              {progress.unlockedSkins.length}/6 3D Hero Skins unlocked
            </div>
          </div>

          <div className="hud-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span>300-Question Bank</span>
              <Trophy className="h-4 w-4 text-[#F5B731]" />
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-white">
              {overallStats.mastered}/{overallStats.total}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {progress.gamesWon}/{progress.gamesPlayed} 3D runs won
            </div>
          </div>
        </div>

        {/* 3 Core 3D Game High-Score Strip */}
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <div className="hud-card flex items-center gap-3 rounded-2xl p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#22C55E]/20 text-[#22C55E]">
              <Castle className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400">Bastion 3D TD</div>
              <div className="font-display text-lg font-bold text-white">
                Wave {progress.tdBestWave}/10
              </div>
              <div className="text-[11px] text-slate-400">
                {progress.tdMapsCleared.length}/3 3D Biomes conquered
              </div>
            </div>
          </div>

          <div className="hud-card flex items-center gap-3 rounded-2xl p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#38BDF8]/20 text-[#38BDF8]">
              <Grid2x2 className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400">SkyTiles 3D: Quiz Drop</div>
              <div className="font-display text-lg font-bold text-white">
                {progress.skyTilesBestScore.toLocaleString()} pts
              </div>
              <div className="text-[11px] text-slate-400">
                {progress.skyTilesWins} Crown Victories (8-Player)
              </div>
            </div>
          </div>

          <div className="hud-card flex items-center gap-3 rounded-2xl p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EF5B3B]/20 text-[#EF5B3B]">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-400">Boss Raid 3D: Relic Duel</div>
              <div className="font-display text-lg font-bold text-white">
                {progress.bossRaidBestScore.toLocaleString()} pts
              </div>
              <div className="text-[11px] text-slate-400">
                {progress.bossRaidDefeated.length}/4 Giant Subject Bosses defeated
              </div>
            </div>
          </div>
        </div>

        {/* Cambridge Subject x Year Mastery Matrix */}
        <section className="hud-card mb-6 overflow-x-auto rounded-3xl p-5">
          <h2 className="mb-3 font-display text-lg font-bold text-white">
            Cambridge Syllabus Mastery Matrix (300 Curated Questions)
          </h2>
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2 pr-3 font-bold">Subject</th>
                {YEAR_TIERS.map((y) => (
                  <th key={y.id} className="px-3 py-2 font-bold">
                    {y.label} ({y.pathwayName})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SUBJECTS.map((s) => (
                <tr key={s.id} className="border-b border-white/5 last:border-0">
                  <td className="py-3 pr-3 font-display text-sm font-bold text-white">{s.name}</td>
                  {YEAR_TIERS.map((y) => {
                    const st = getPoolStats(getBuiltInPool(s.id, y.id), progress);
                    const pct = st.total > 0 ? Math.round((st.mastered / st.total) * 100) : 0;
                    return (
                      <td key={y.id} className="px-3 py-3">
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className="font-bold text-slate-200">
                            {st.mastered}/{st.total}
                          </span>
                          <span className="text-slate-400">{s.syllabuses[y.id].code}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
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
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="hud-card rounded-3xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                <AlertTriangle className="h-5 w-5 text-[#EF5B3B]" />
                Weak-Spot Queue ({weakSpots.length})
              </h2>
              {weakSpots.length > 0 && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => onPracticeWeakSpots('skytiles-3d')}
                    className="btn-game rounded-xl bg-[#38BDF8] px-3 py-1.5 text-xs font-extrabold text-[#071D2B] cursor-pointer"
                  >
                    Drill in SkyTiles
                  </button>
                  <button
                    type="button"
                    onClick={() => onPracticeWeakSpots('bossraid-3d')}
                    className="btn-game rounded-xl bg-[#EF5B3B] px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                  >
                    Boss Rematch
                  </button>
                </div>
              )}
            </div>
            {weakSpots.length === 0 ? (
              <p className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
                No active Weak Spots! Any missed Cambridge question enters here and clears once you
                answer it right 2× in a row.
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {weakSpots.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs"
                  >
                    <span className="rounded bg-[#EF5B3B]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFB09E]">
                      {q.topic}
                    </span>
                    <div className="mt-1 font-semibold text-white">{q.question}</div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="hud-card rounded-3xl p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-white">
              <Flame className="h-5 w-5 text-[#F5B731]" />
              Recent 3D Runs ({progress.recentSessions.length})
            </h2>
            {progress.recentSessions.length === 0 ? (
              <p className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-400">
                No completed runs yet — launch Bastion 3D TD, SkyTiles 3D, or Boss Raid 3D to record
                your first run!
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {progress.recentSessions.map((run) => (
                  <div
                    key={run.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {GAME_LABELS[run.game]}{' '}
                        <span
                          className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                            run.victory
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-[#EF5B3B]/20 text-[#FFB09E]'
                          }`}
                        >
                          {run.victory ? 'WIN' : 'RUN'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">{run.deckTitle}</div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="font-extrabold text-[#FFD97D]">{run.score} pts</div>
                      <div className="text-[10px] text-slate-400">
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
