import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Flame,
  Play,
  Shirt,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { GameModeId, GradeId, PlayerProgress, SubjectId } from '../types';
import { GRADE_MAP, SUBJECT_MAP, computeRank } from '../config/subjects';
import { HERO_SKIN_MAP } from '../config/skins';
import { BUILT_IN_QUESTIONS } from '../data';
import { formatSessionTimestamp, getPoolStats, getWeakSpotQuestions } from '../utils/storage';

interface HomeViewProps {
  progress: PlayerProgress;
  onGoPlay: () => void;
  onContinuePlaying: (subject: SubjectId, grade: GradeId, game: GameModeId) => void;
  onOpenSkins: () => void;
  onDrillWeakSpots: () => void;
}

const GAME_NAMES: Record<GameModeId, string> = {
  'td-3d': 'Tower Defense',
  'skytiles-3d': 'Tile Drop',
  'bossraid-3d': 'Boss Battle',
};

export function HomeView({
  progress,
  onGoPlay,
  onContinuePlaying,
  onOpenSkins,
  onDrillWeakSpots,
}: HomeViewProps) {
  const rank = computeRank(progress.xp);
  const weakSpots = getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress);
  const overallStats = getPoolStats(BUILT_IN_QUESTIONS, progress);
  const accuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;
  const skin = HERO_SKIN_MAP[progress.equippedSkin];
  const latestSession = progress.recentSessions[0];

  const resumeTarget = progress.lastPlayed ?? {
    subject: 'math' as SubjectId,
    grade: 9 as GradeId,
    game: 'td-3d' as GameModeId,
  };
  const resumeSubj = SUBJECT_MAP[resumeTarget.subject];
  const resumeGrade = GRADE_MAP[resumeTarget.grade];

  return (
    <div className="flex h-[calc(100vh-54px)] flex-col justify-between overflow-y-auto bg-[var(--sf-bg)] px-6 py-7">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        {/* Clean Hero Greeting + Primary CTA */}
        <div className="studio-card flex flex-wrap items-center justify-between gap-5 rounded-3xl p-6 sm:p-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/12 px-3 py-1 text-xs font-bold text-blue-600 dark:text-blue-400">
              <Sparkles className="h-3.5 w-3.5" />
              Cambridge Pathway · Years 7–13 · {overallStats.total} Curated + Endless Procedural
            </span>
            <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[var(--sf-text)]">
              Welcome back, {rank.title}!
            </h1>
            <p className="mt-1 text-sm text-[var(--sf-muted)]">
              Master Cambridge subjects through 3 fast, offline 3D games.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenSkins}
              className="btn-tactile inline-flex items-center gap-2 rounded-2xl border-2 border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] px-4 py-3 text-sm font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
            >
              <Shirt className="h-4 w-4 text-amber-500" />
              {skin.name}
            </button>
            <button
              type="button"
              onClick={onGoPlay}
              className="btn-tactile btn-primary-blue inline-flex items-center gap-2 rounded-2xl px-6 py-3 font-display text-sm font-bold cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Play Now
            </button>
          </div>
        </div>

        {/* 4 Clean KPI Tiles */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="studio-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--sf-muted)]">
              <span>Daily Streak</span>
              <Flame className="h-4.5 w-4.5 fill-orange-500 text-orange-500" />
            </div>
            <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[var(--sf-text)]">
              {Math.max(1, progress.dailyStreak)}{' '}
              {Math.max(1, progress.dailyStreak) === 1 ? 'Day' : 'Days'}
            </div>
            <div className="mt-0.5 text-xs text-[var(--sf-muted)]">
              Best streak: {progress.bestStreak}×
            </div>
          </div>

          <div className="studio-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--sf-muted)]">
              <span>Scholar Rank</span>
              <Award className="h-4.5 w-4.5 text-blue-500" />
            </div>
            <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[var(--sf-text)]">
              Level {rank.level}
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--sf-surface-2)]">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${Math.max(8, rank.pct)}%` }}
              />
            </div>
          </div>

          <div className="studio-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--sf-muted)]">
              <span>Accuracy</span>
              <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" />
            </div>
            <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[var(--sf-text)]">
              {accuracy}%
            </div>
            <div className="mt-0.5 text-xs tabular-nums text-[var(--sf-muted)]">
              {overallStats.mastered}/{overallStats.total} curated mastered
            </div>
          </div>

          <div className="studio-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--sf-muted)]">
              <span>Study Coins</span>
              <Coins className="h-4.5 w-4.5 text-amber-500" />
            </div>
            <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[var(--sf-text)]">
              {progress.coins}
            </div>
            <div className="mt-0.5 text-xs tabular-nums text-[var(--sf-muted)]">
              {progress.unlockedSkins.length}/6 Hero Skins unlocked
            </div>
          </div>
        </div>

        {/* Continue Playing (with Recent Timestamped Session!) + Weak-Spot Action Row */}
        <div className="grid gap-4 md:grid-cols-12">
          <div className="studio-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 md:col-span-7">
            <div className="flex items-center gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ backgroundColor: resumeSubj.accentHex }}
              >
                <Trophy className="h-7 w-7" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--sf-muted)]">
                  Continue Playing
                </div>
                <div className="font-display text-xl font-bold text-[var(--sf-text)]">
                  {GAME_NAMES[resumeTarget.game]}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--sf-muted)]">
                  <span
                    className={`rounded-full px-2 py-0.5 ${resumeSubj.pillBgClass} ${resumeSubj.pillTextClass}`}
                  >
                    {resumeGrade.label} {resumeSubj.name}
                  </span>
                  <span>· Cambridge {resumeSubj.syllabuses[resumeGrade.tier].code}</span>
                </div>
                {latestSession && (
                  <div className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold tabular-nums text-[var(--sf-muted)]">
                    <Clock className="h-3 w-3 text-blue-500" />
                    Last session: {formatSessionTimestamp(latestSession.timestamp)}
                    {latestSession.answered > 0 && (
                      <span>
                        · {Math.round((latestSession.correct / latestSession.answered) * 100)}% (
                        {latestSession.correct}/{latestSession.answered})
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onContinuePlaying(resumeTarget.subject, resumeTarget.grade, resumeTarget.game)
              }
              className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-sm font-bold cursor-pointer"
            >
              Resume
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="studio-card flex flex-col justify-between gap-3 rounded-3xl p-5 md:col-span-5">
            {weakSpots.length > 0 ? (
              <>
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-orange-500">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-display text-base font-bold text-[var(--sf-text)]">
                      {weakSpots.length} Weak Spot{weakSpots.length > 1 ? 's' : ''} Ready
                    </div>
                    <p className="text-xs text-[var(--sf-muted)]">
                      Answer missed questions right twice in a row to master them.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onDrillWeakSpots}
                  className="btn-tactile btn-primary-orange w-full rounded-xl py-2.5 font-display text-xs font-bold cursor-pointer"
                >
                  Open Weakness Checker
                </button>
              </>
            ) : (
              <>
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-display text-base font-bold text-[var(--sf-text)]">
                      All Clear — Zero Weak Spots
                    </div>
                    <p className="text-xs text-[var(--sf-muted)]">
                      {progress.gamesWon} victories across {progress.gamesPlayed} 3D runs so far.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onGoPlay}
                  className="btn-tactile btn-primary-emerald w-full rounded-xl py-2.5 font-display text-xs font-bold cursor-pointer"
                >
                  Choose Subject &amp; Grade
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Subtle Studio Footer */}
      <footer className="mx-auto mt-6 flex w-full max-w-5xl items-center justify-between border-t border-[var(--sf-border)] pt-3 text-[11px] font-medium text-[var(--sf-muted)]">
        <span>Cambridge Pathway Curriculum · 100% Offline · Zero Paid AI APIs</span>
        <span>Cosmo Hacks 2026 · Middle &amp; High School Division</span>
      </footer>
    </div>
  );
}
