import { useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookMarked,
  Compass,
  Download,
  Flame,
  RotateCcw,
  Shield,
  Swords,
  Target,
  Trophy,
  Upload,
} from 'lucide-react';
import type { GameModeId, PlayerProgress } from '../types';
import { computeRank, SUBJECTS, SUBJECT_MAP, YEAR_TIERS, YEAR_TIER_MAP } from '../config/subjects';
import { BUILT_IN_QUESTIONS, getBuiltInPool } from '../data';
import {
  downloadProgressBackup,
  getPoolStats,
  getWeakSpotQuestions,
  parseProgressBackup,
} from '../utils/storage';

interface ProgressViewProps {
  progress: PlayerProgress;
  onPracticeWeakSpots: (mode: GameModeId) => void;
  onRestoreBackup: (restored: PlayerProgress) => void;
  onResetProgress: () => void;
}

const GAME_LABELS: Record<GameModeId, string> = {
  'tower-defense': 'Kingdom Bastion TD',
  'boss-duel': 'Colosseum Boss Duel',
  'dungeon-escape': 'Dungeon Escape',
  'meteor-defender': 'Meteor Defender',
};

export function ProgressView({
  progress,
  onPracticeWeakSpots,
  onRestoreBackup,
  onResetProgress,
}: ProgressViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [backupMsg, setBackupMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const weakSpots = getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress);
  const overallAcc =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;
  const rank = computeRank(progress.xp);
  const lastSavedText = new Date(progress.lastUpdated).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = parseProgressBackup(String(reader.result ?? ''));
      if (!res.progress) {
        setBackupMsg({ ok: false, text: res.error ?? 'Invalid save file.' });
        return;
      }
      onRestoreBackup(res.progress);
      setBackupMsg({
        ok: true,
        text: `Save restored! (${res.progress.xp} XP, ${res.progress.totalAnswered} answers loaded)`,
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmReset = () => {
    if (
      window.confirm(
        'Reset all local StudyFort progress, XP, streaks, and high scores? Export a backup first if you want to keep it.'
      )
    ) {
      onResetProgress();
      setBackupMsg({ ok: true, text: 'All local progress has been reset cleanly.' });
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-7 sm:px-6 sm:py-10">
      {/* Header + Save Controls */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display flex items-center gap-2 text-2xl font-bold text-[#1C241E] sm:text-3xl">
            <BarChart3 className="h-7 w-7 text-[#1F7A4C]" />
            Progress &amp; Save Profile
          </h1>
          <p className="mt-1 text-sm font-medium text-[#5A5243]">
            Auto-saved locally in your browser (last saved at{' '}
            <strong className="font-mono text-[#1C241E]">{lastSavedText}</strong>). Export a save
            backup anytime to move across devices!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              downloadProgressBackup(progress);
              setBackupMsg({ ok: true, text: 'Downloaded StudyFort JSON save backup!' });
            }}
            className="btn-chunky inline-flex items-center gap-1.5 rounded-xl bg-[#1F7A4C] px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_#135032] hover:bg-[#19673F] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export Save
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="btn-chunky inline-flex items-center gap-1.5 rounded-xl border-2 border-[#D7C9AE] bg-[#FFFDF8] px-3.5 py-2 text-xs font-extrabold text-[#3B3226] shadow-[0_3px_0_#CBBBA0] hover:bg-[#FAF5EA] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-[#0F6CBD]" />
            Restore Save
          </button>
          <button
            type="button"
            onClick={confirmReset}
            className="btn-chunky inline-flex items-center gap-1.5 rounded-xl border-2 border-[#E7B5A5] bg-[#FBEAE4] px-3 py-2 text-xs font-extrabold text-[#9E3520] hover:bg-[#F6D5CA] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {backupMsg && (
        <div
          className={`rounded-2xl border-2 px-4 py-3 text-xs font-bold ${
            backupMsg.ok
              ? 'border-[#1F7A4C] bg-[#E3F5EB] text-[#145333]'
              : 'border-[#C84B31] bg-[#FBEAE4] text-[#9E3520]'
          }`}
        >
          {backupMsg.text}
        </div>
      )}

      {/* Scholar Rank & Overall Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="game-card rounded-2xl p-4">
          <p className="text-xs font-bold text-[#7B6F5B]">Scholar Rank</p>
          <p className="font-display mt-1 text-xl font-bold text-[#1C241E]">
            Lv.{rank.level} · {rank.title}
          </p>
          <p className="font-mono text-[11px] font-bold text-[#1F7A4C]">{progress.xp} XP</p>
        </div>
        <div className="game-card rounded-2xl p-4">
          <p className="text-xs font-bold text-[#7B6F5B]">Overall Accuracy</p>
          <p className="font-display mt-1 text-2xl font-bold text-[#1F7A4C]">{overallAcc}%</p>
          <p className="text-[11px] font-medium text-[#6A5F4D]">
            {progress.totalCorrect}/{progress.totalAnswered} correct
          </p>
        </div>
        <div className="game-card rounded-2xl p-4">
          <p className="flex items-center gap-1 text-xs font-bold text-[#7B6F5B]">
            <Flame className="h-3.5 w-3.5 text-[#C84B31]" /> Best / Daily Streak
          </p>
          <p className="font-display mt-1 text-2xl font-bold text-[#C84B31]">
            {progress.bestStreak}{' '}
            <span className="text-base text-[#7B6F5B]">/ {progress.dailyStreak}d</span>
          </p>
          <p className="text-[11px] font-medium text-[#6A5F4D]">quiz streak / study days</p>
        </div>
        <div className="game-card rounded-2xl p-4">
          <p className="flex items-center gap-1 text-xs font-bold text-[#7B6F5B]">
            <Trophy className="h-3.5 w-3.5 text-[#D98A1C]" /> Runs Won
          </p>
          <p className="font-display mt-1 text-2xl font-bold text-[#D98A1C]">
            {progress.gamesWon}/{progress.gamesPlayed}
          </p>
          <p className="text-[11px] font-medium text-[#6A5F4D]">across all 4 modes</p>
        </div>
      </div>

      {/* 4-Game Personal Best Records */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="game-card-soft rounded-2xl p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#145333]">
            <Shield className="h-4 w-4 text-[#1F7A4C]" /> Bastion TD
          </p>
          <p className="font-display mt-1 text-xl font-bold text-[#1C241E]">
            Wave {progress.tdBestWave}/10
          </p>
          <p className="text-[11px] text-[#6A5F4D]">
            {progress.tdMapsCleared.length}/3 biome maps won
          </p>
        </div>
        <div className="game-card-soft rounded-2xl p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#9E3520]">
            <Swords className="h-4 w-4 text-[#C84B31]" /> Boss Duel
          </p>
          <p className="font-display mt-1 text-xl font-bold text-[#1C241E]">
            {progress.duelBestScore.toLocaleString()}
          </p>
          <p className="text-[11px] text-[#6A5F4D]">highest duel score</p>
        </div>
        <div className="game-card-soft rounded-2xl p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#9A5F0C]">
            <Compass className="h-4 w-4 text-[#D98A1C]" /> Dungeon Escape
          </p>
          <p className="font-display mt-1 text-xl font-bold text-[#1C241E]">
            {progress.dungeonBestRooms}/5 Floors
          </p>
          <p className="text-[11px] text-[#6A5F4D]">deepest expedition</p>
        </div>
        <div className="game-card-soft rounded-2xl p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#0A4B84]">
            <Target className="h-4 w-4 text-[#0F6CBD]" /> Meteor Defender
          </p>
          <p className="font-display mt-1 text-xl font-bold text-[#1C241E]">
            {progress.meteorBestScore.toLocaleString()}
          </p>
          <p className="text-[11px] text-[#6A5F4D]">highest arcade score</p>
        </div>
      </div>

      {/* Mastery Matrix: 4 Subjects x 3 Cambridge Years */}
      <div className="game-card rounded-3xl p-5 sm:p-6">
        <h2 className="font-display mb-4 text-xl font-bold text-[#1C241E]">
          Cambridge Subject × Year Mastery Matrix ({BUILT_IN_QUESTIONS.length} Questions)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-separate border-spacing-y-2 text-sm">
            <thead>
              <tr className="text-left text-xs font-extrabold uppercase tracking-wider text-[#7B6F5B]">
                <th className="px-3 pb-1">Subject</th>
                {YEAR_TIERS.map((tier) => (
                  <th key={tier.id} className="px-3 pb-1">
                    {tier.label}{' '}
                    <span className="font-semibold text-[#9B907E]">({tier.pathwayName})</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SUBJECTS.map((s) => (
                <tr key={s.id}>
                  <td className="rounded-l-xl border-y border-l border-[#E2D6BF] bg-[#FAF5EA] px-3 py-3 font-extrabold text-[#1C241E]">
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
                        className={`border-y border-[#E2D6BF] bg-[#FAF5EA] px-3 py-3 ${
                          ti === YEAR_TIERS.length - 1 ? 'rounded-r-xl border-r' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-extrabold text-[#1C241E]">
                            {stats.mastered}/{stats.total}{' '}
                            <span className="text-[10px] font-semibold text-[#7B6F5B]">({code})</span>
                          </span>
                          {stats.weakSpots > 0 ? (
                            <span className="font-mono text-[10px] font-extrabold text-[#C84B31]">
                              {stats.weakSpots} weak
                            </span>
                          ) : (
                            <span className="font-mono text-[10px] font-bold text-[#7B6F5B]">
                              {pct}%
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full border border-[#D7C9AE] bg-[#EDE4D2]">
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
      <div className="game-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display flex items-center gap-2 text-xl font-bold text-[#1C241E]">
            <AlertTriangle className="h-5 w-5 text-[#C84B31]" />
            Weak-Spot Queue ({weakSpots.length})
          </h2>
          {weakSpots.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onPracticeWeakSpots('boss-duel')}
                className="btn-chunky inline-flex items-center gap-1 rounded-xl bg-[#C84B31] px-3 py-1.5 text-xs font-extrabold text-white shadow-[0_3px_0_#8E2F1C] hover:bg-[#B23F27] cursor-pointer"
              >
                <Swords className="h-3.5 w-3.5" />
                Boss Duel
              </button>
              <button
                type="button"
                onClick={() => onPracticeWeakSpots('meteor-defender')}
                className="btn-chunky inline-flex items-center gap-1 rounded-xl bg-[#0F6CBD] px-3 py-1.5 text-xs font-extrabold text-white shadow-[0_3px_0_#0A4B84] hover:bg-[#0D5CA3] cursor-pointer"
              >
                <Target className="h-3.5 w-3.5" />
                Meteor Defender
              </button>
              <button
                type="button"
                onClick={() => onPracticeWeakSpots('tower-defense')}
                className="btn-chunky inline-flex items-center gap-1 rounded-xl bg-[#1F7A4C] px-3 py-1.5 text-xs font-extrabold text-white shadow-[0_3px_0_#135032] hover:bg-[#19673F] cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5" />
                Bastion TD
              </button>
            </div>
          )}
        </div>

        {weakSpots.length === 0 ? (
          <p className="mt-3 text-sm font-medium text-[#6A5F4D]">
            Zero weak spots right now! Missed Cambridge questions appear here and stay queued until
            answered right twice in a row.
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
                  className="rounded-2xl border-2 border-[#E2D6BF] bg-[#FAF5EA] p-4"
                >
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className={`rounded-full border px-2 py-0.5 font-extrabold ${sMeta.badgeClass}`}>
                      {sMeta.shortName} · {yMeta.shortLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#A3CEF5] bg-[#E3F1FD] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0A4B84]">
                      <BookMarked className="h-3 w-3" />
                      {q.topic}
                    </span>
                    <span className="font-mono font-bold text-[#6A5F4D]">
                      Recovery streak: {stat?.streak ?? 0}/2
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#1C241E]">{q.question}</p>
                  <p className="mt-1 text-xs font-medium text-[#5A5243]">{q.explanation}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Runs */}
      {progress.recentSessions.length > 0 && (
        <div className="game-card rounded-3xl p-5 sm:p-6">
          <h2 className="font-display mb-3 text-xl font-bold text-[#1C241E]">Recent Game Runs</h2>
          <div className="space-y-2">
            {progress.recentSessions.slice(0, 8).map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2D6BF] bg-[#FAF5EA] px-4 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      s.victory ? 'bg-[#1F7A4C]' : 'bg-[#C84B31]'
                    }`}
                  />
                  <span className="font-extrabold text-[#1C241E]">{GAME_LABELS[s.game]}</span>
                  <span className="font-medium text-[#6A5F4D]">{s.deckTitle}</span>
                </div>
                <div className="flex items-center gap-3 font-mono font-bold text-[#3B3226]">
                  <span>{s.score.toLocaleString()} pts</span>
                  <span className="text-[#1F7A4C]">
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
