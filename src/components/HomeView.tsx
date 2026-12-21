import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Flame,
  FlaskConical,
  Gamepad2,
  Play,
  Shirt,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { DifficultyTierId, GameModeId, GradeId, PlayerProgress, SubjectId } from '../types';
import { DIFFICULTY_MAP, GRADE_MAP, SUBJECT_MAP, computeRank } from '../config/subjects';
import { HERO_SKIN_MAP } from '../config/skins';
import { BUILT_IN_QUESTIONS } from '../data';
import { formatSessionTimestamp, getPoolStats, getWeakSpotQuestions } from '../utils/storage';
import { LauncherShowcase3D } from './LauncherShowcase3D';

interface HomeViewProps {
  progress: PlayerProgress;
  onGoQuiz: (openSkins?: boolean) => void;
  onGoGames: () => void;
  onGoExperiment: () => void;
  onContinuePlaying: (
    subject: SubjectId,
    grade: GradeId,
    game: GameModeId,
    difficulty: DifficultyTierId
  ) => void;
  onDrillWeakSpots: () => void;
  onOpenDisclosure: () => void;
}

const GAME_NAMES: Record<GameModeId, string> = {
  'td-3d': 'Tower Defense',
  'skytiles-3d': 'Tile Drop',
  'bossraid-3d': 'Boss Battle',
};

const SHOWCASE_SCENES: { id: GameModeId; label: string }[] = [
  { id: 'td-3d', label: 'Floating Citadel' },
  { id: 'bossraid-3d', label: 'Colosseum Boss' },
  { id: 'skytiles-3d', label: 'Sky Tiles' },
];

export function HomeView({
  progress,
  onGoQuiz,
  onGoGames,
  onGoExperiment,
  onContinuePlaying,
  onDrillWeakSpots,
  onOpenDisclosure,
}: HomeViewProps) {
  const [showcaseMode, setShowcaseMode] = useState<GameModeId>(
    progress.lastPlayed?.game ?? 'td-3d'
  );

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
    difficulty: 'medium' as DifficultyTierId,
  };
  const resumeSubj = SUBJECT_MAP[resumeTarget.subject];
  const resumeGrade = GRADE_MAP[resumeTarget.grade];
  const resumeDiff = DIFFICULTY_MAP[resumeTarget.difficulty ?? 'medium'];

  return (
    <div className="flex h-[calc(100vh-54px)] flex-col justify-between overflow-y-auto bg-[var(--sf-bg)] px-6 py-5">
      <div className="mx-auto w-full max-w-6xl space-y-5">
        {/* STUDIO OPENING HERO — Live Sunlit 3D Showcase + Primary Launch Controls */}
        <section className="studio-card grid overflow-hidden rounded-3xl border-2 border-[var(--sf-border)] lg:grid-cols-12">
          {/* Left: Clean Studio Welcome + Quick Launch */}
          <div className="flex flex-col justify-between gap-5 p-6 lg:col-span-5 lg:p-7">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/12 px-3 py-1 text-[11px] font-bold text-blue-600 dark:text-blue-400">
                <Sparkles className="h-3.5 w-3.5" />
                Cambridge Pathway · Years 7–13 · 100% Offline 3D
              </span>

              <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-[var(--sf-text)]">
                Welcome back, <span className="text-blue-600 dark:text-blue-400">{rank.title}</span>
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--sf-muted)]">
                Master Mathematics, Science, English &amp; Computer Science through sculpted 3D
                games, offline Stockfish Chess, and a Science Alchemy Lab.
              </p>

              {/* Quick Stats Strip */}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3 py-1 text-[var(--sf-text)]">
                  <Award className="h-3.5 w-3.5 text-blue-500" />
                  Lv.{rank.level} · {progress.xp} XP
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/35 bg-orange-500/10 px-3 py-1 text-orange-700 dark:text-orange-300">
                  <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
                  {Math.max(1, progress.dailyStreak)}d Streak
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-700 dark:text-emerald-300">
                  <FlaskConical className="h-3.5 w-3.5 text-emerald-500" />
                  {progress.alchemyDiscovered.length} Science Discoveries
                </span>
              </div>
            </div>

            {/* Clean Primary CTAs */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onGoQuiz(false)}
                  className="btn-tactile btn-primary-blue inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 font-display text-sm font-bold cursor-pointer"
                >
                  <BookOpenCheck className="h-4 w-4" />
                  Start Studying
                </button>
                <button
                  type="button"
                  onClick={onGoGames}
                  className="btn-tactile inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] px-4 py-3 font-display text-sm font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
                >
                  <Gamepad2 className="h-4 w-4 text-indigo-500" />
                  Open Games
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onGoExperiment}
                  className="btn-tactile inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3 py-2 text-xs font-bold text-[var(--sf-text)] hover:border-emerald-400 cursor-pointer"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-emerald-500" />
                  Alchemy Lab
                </button>
                <button
                  type="button"
                  onClick={() => onGoQuiz(true)}
                  className="btn-tactile inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3 py-2 text-xs font-bold text-[var(--sf-text)] hover:border-amber-400 cursor-pointer"
                >
                  <Shirt className="h-3.5 w-3.5 text-amber-500" />
                  {skin.name}
                </button>
              </div>
            </div>
          </div>

          {/* Right: Live Sunlit 3D Diorama Stage (Sculta + BoneDry) */}
          <div className="relative min-h-[270px] bg-sky-100 dark:bg-slate-900 lg:col-span-7">
            <LauncherShowcase3D
              selectedMode={showcaseMode}
              skinId={progress.equippedSkin}
              subject={resumeTarget.subject}
              compact={false}
            />

            {/* Floating Scene Switcher Pills */}
            <div className="absolute bottom-3.5 left-3.5 flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/60 bg-white/85 p-1 shadow-md backdrop-blur-md">
              {SHOWCASE_SCENES.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setShowcaseMode(sc.id)}
                  className={`rounded-xl px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                    showcaseMode === sc.id
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                onContinuePlaying(
                  resumeTarget.subject,
                  resumeTarget.grade,
                  showcaseMode,
                  resumeTarget.difficulty ?? 'medium'
                )
              }
              className="btn-tactile btn-primary-blue absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-display text-xs font-bold shadow-lg cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Launch {GAME_NAMES[showcaseMode]}
            </button>
          </div>
        </section>

        {/* 4 Clean KPI Tiles */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="studio-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--sf-muted)]">
              <span>Scholar Rank</span>
              <Award className="h-4 w-4 text-blue-500" />
            </div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--sf-text)]">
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
              <span>Quiz Accuracy</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--sf-text)]">
              {accuracy}%
            </div>
            <div className="mt-0.5 text-xs tabular-nums text-[var(--sf-muted)]">
              {overallStats.mastered}/{overallStats.total} curated mastered
            </div>
          </div>

          <div className="studio-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--sf-muted)]">
              <span>Games &amp; Wins</span>
              <Trophy className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--sf-text)]">
              {progress.gamesWon}{' '}
              <span className="text-sm font-semibold text-[var(--sf-muted)]">
                / {progress.gamesPlayed}
              </span>
            </div>
            <div className="mt-0.5 text-xs tabular-nums text-[var(--sf-muted)]">
              Best quiz streak: {progress.bestStreak}×
            </div>
          </div>

          <div className="studio-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--sf-muted)]">
              <span>Weak-Spot Queue</span>
              <AlertTriangle
                className={`h-4 w-4 ${weakSpots.length > 0 ? 'text-orange-500' : 'text-emerald-500'}`}
              />
            </div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--sf-text)]">
              {weakSpots.length}
            </div>
            <div className="mt-0.5 text-xs text-[var(--sf-muted)]">
              {weakSpots.length > 0 ? 'Clears at 2× right in a row' : 'All topics clear!'}
            </div>
          </div>
        </div>

        {/* Bottom Row: Continue Playing + Recent Timestamped Session + Weakness Checker */}
        <div className="grid gap-4 md:grid-cols-12">
          <div className="studio-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 md:col-span-7">
            <div className="flex items-center gap-4">
              <div
                className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ backgroundColor: resumeSubj.accentHex }}
              >
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--sf-muted)]">
                  Continue Playing
                </div>
                <div className="font-display text-lg font-bold text-[var(--sf-text)]">
                  {GAME_NAMES[resumeTarget.game]}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[var(--sf-muted)]">
                  <span
                    className={`rounded-full px-2 py-0.5 ${resumeSubj.pillBgClass} ${resumeSubj.pillTextClass}`}
                  >
                    {resumeGrade.label} {resumeSubj.name}
                  </span>
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] ${resumeDiff.badgeClass}`}>
                    {resumeDiff.label} · {resumeDiff.timerSeconds}s
                  </span>
                </div>
                {latestSession && (
                  <div className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold tabular-nums text-[var(--sf-muted)]">
                    <Clock className="h-3 w-3 text-blue-500" />
                    Recent: {formatSessionTimestamp(latestSession.timestamp)} ·{' '}
                    {latestSession.deckTitle}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onContinuePlaying(
                  resumeTarget.subject,
                  resumeTarget.grade,
                  resumeTarget.game,
                  resumeTarget.difficulty ?? 'medium'
                )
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
                      {weakSpots.length} Weak Spot{weakSpots.length > 1 ? 's' : ''} Waiting
                    </div>
                    <p className="text-xs text-[var(--sf-muted)]">
                      Review missed topics and clear each item with 2 consecutive correct answers.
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
                      Challenge yourself on Hard (12s) or Extreme Hard (8s) for 2.2× rewards!
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onGoQuiz(false)}
                  className="btn-tactile btn-primary-emerald w-full rounded-xl py-2.5 font-display text-xs font-bold cursor-pointer"
                >
                  Launch Timed Cambridge Quiz
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Subtle Studio Footer */}
      <footer className="mx-auto mt-5 flex w-full max-w-6xl items-center justify-between border-t border-[var(--sf-border)] pt-2.5 text-[11px] font-medium text-[var(--sf-muted)]">
        <span>Cambridge Pathway Curriculum · 100% Offline · Zero Paid AI APIs</span>
        <button
          type="button"
          onClick={onOpenDisclosure}
          className="hover:text-blue-500 cursor-pointer"
        >
          Cosmo Hacks 2026 · AI, Stockfish GPLv3 &amp; Credits Disclosure
        </button>
      </footer>
    </div>
  );
}
