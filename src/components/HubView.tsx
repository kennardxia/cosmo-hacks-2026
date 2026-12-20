import {
  AlertTriangle,
  ArrowRight,
  Atom,
  BookOpen,
  Code2,
  FolderPlus,
  Shield,
  Sigma,
  Sparkles,
  Swords,
  Trophy,
  WifiOff,
} from 'lucide-react';
import type { GameModeId, GradeId, PlayerProgress, SubjectId } from '../types';
import { GRADES, SUBJECTS, SUBJECT_MAP } from '../config/subjects';
import { BUILT_IN_QUESTIONS, getBuiltInPool } from '../data';
import { getPoolStats, getWeakSpotQuestions } from '../utils/storage';

interface HubViewProps {
  subject: SubjectId;
  grade: GradeId;
  customDeckId: string | null;
  progress: PlayerProgress;
  onSelectSubject: (subject: SubjectId) => void;
  onSelectGrade: (grade: GradeId) => void;
  onSelectCustomDeck: (deckId: string | null) => void;
  onLaunchGame: (mode: GameModeId, weakSpotOnly?: boolean) => void;
  onOpenDecks: () => void;
}

function SubjectIcon({ id, className }: { id: SubjectId; className?: string }) {
  if (id === 'english') return <BookOpen className={className} />;
  if (id === 'math') return <Sigma className={className} />;
  if (id === 'science') return <Atom className={className} />;
  return <Code2 className={className} />;
}

export function HubView({
  subject,
  grade,
  customDeckId,
  progress,
  onSelectSubject,
  onSelectGrade,
  onSelectCustomDeck,
  onLaunchGame,
  onOpenDecks,
}: HubViewProps) {
  const allQuestions = [
    ...BUILT_IN_QUESTIONS,
    ...progress.customDecks.flatMap((d) => d.questions),
  ];
  const weakSpots = getWeakSpotQuestions(allQuestions, progress);
  const selectedDeck = customDeckId
    ? progress.customDecks.find((d) => d.id === customDeckId) ?? null
    : null;
  const activeSubjectMeta = SUBJECT_MAP[subject];
  const activePoolStats = selectedDeck
    ? getPoolStats(selectedDeck.questions, progress)
    : getPoolStats(getBuiltInPool(subject, grade), progress);

  const overallAccuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-700/60 bg-slate-900/65 p-6 sm:p-9 bg-grid-pattern">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative grid gap-6 lg:grid-cols-[1.35fr_0.9fr] lg:items-center">
          <div>
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              Cosmo Hacks 2026 · Middle &amp; High School
              <span className="text-slate-500">•</span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <WifiOff className="h-3 w-3" />
                Zero API / Offline
              </span>
            </div>

            <h1 className="font-display mt-4 text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Master School Subjects.{' '}
              <span className="bg-gradient-to-r from-amber-300 via-sky-300 to-violet-300 bg-clip-text text-transparent">
                Defend the Bastion.
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Choose your grade and subject across <strong>English</strong>, <strong>Math</strong>,{' '}
              <strong>Science</strong>, and <strong>Computer Science</strong>. Earn gold from quizzes
              to upgrade towers, duel subject bosses, and turn every mistake into a mastered skill.
            </p>
          </div>

          {/* Quick snapshot card */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-700/70 bg-slate-950/65 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Built-In Bank
              </p>
              <p className="font-display mt-1 text-2xl font-bold text-white">
                {BUILT_IN_QUESTIONS.length}
              </p>
              <p className="text-xs text-slate-500">4 subjects × 3 grades</p>
            </div>
            <div className="rounded-2xl border border-slate-700/70 bg-slate-950/65 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Accuracy
              </p>
              <p className="font-display mt-1 text-2xl font-bold text-emerald-300">
                {overallAccuracy !== null ? `${overallAccuracy}%` : '—'}
              </p>
              <p className="text-xs text-slate-500">
                {progress.totalAnswered > 0 ? `${progress.totalAnswered} answered` : 'Play to track'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-700/70 bg-slate-950/65 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                TD Best Wave
              </p>
              <p className="font-display mt-1 flex items-center gap-1.5 text-2xl font-bold text-sky-300">
                <Trophy className="h-5 w-5 text-amber-400" />
                {progress.tdBestWave}/10
              </p>
              <p className="text-xs text-slate-500">Bastion defense</p>
            </div>
            <div className="rounded-2xl border border-slate-700/70 bg-slate-950/65 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Weak Spots
              </p>
              <p
                className={`font-display mt-1 text-2xl font-bold ${
                  weakSpots.length > 0 ? 'text-rose-300' : 'text-slate-300'
                }`}
              >
                {weakSpots.length}
              </p>
              <p className="text-xs text-slate-500">
                {weakSpots.length > 0 ? 'Queued for retry' : 'All clear!'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Step 1 & 2: Grade + Subject Picker */}
      <section className="mt-7 space-y-5">
        {/* Grade selector */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">1. Select Grade Level</h2>
            <p className="text-xs text-slate-400">Questions and boss difficulty scale with grade.</p>
          </div>
          <div className="inline-flex flex-wrap rounded-2xl border border-slate-800 bg-slate-950/70 p-1">
            {GRADES.map((g) => {
              const active = !customDeckId && grade === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    onSelectCustomDeck(null);
                    onSelectGrade(g.id);
                  }}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4 Locked Subjects Grid */}
        <div>
          <h2 className="font-display mb-3 text-lg font-bold text-white">2. Choose Subject</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SUBJECTS.map((s) => {
              const isSelected = !customDeckId && subject === s.id;
              const stats = getPoolStats(getBuiltInPool(s.id, grade), progress);
              const masteryPct = stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0;

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onSelectCustomDeck(null);
                    onSelectSubject(s.id);
                  }}
                  className={`group rounded-2xl border p-4 text-left transition cursor-pointer ${
                    isSelected
                      ? s.activeBgClass
                      : `glass-panel border-slate-800 ${s.borderClass}`
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${s.badgeClass}`}
                    >
                      <SubjectIcon id={s.id} className="h-5 w-5" />
                    </div>
                    {stats.weakSpots > 0 && (
                      <span className="rounded-full bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300 border border-rose-400/30">
                        {stats.weakSpots} weak
                      </span>
                    )}
                  </div>
                  <h3 className="font-display mt-3 text-base font-bold text-white">{s.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{s.tagline}</p>

                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-400">Mastery</span>
                      <span className="font-mono font-semibold text-slate-200">
                        {stats.mastered}/{stats.total} ({masteryPct}%)
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-950/80">
                      <div
                        className={`h-full rounded-full transition-all ${s.barClass}`}
                        style={{ width: `${masteryPct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Custom Deck selector pill bar */}
        {progress.customDecks.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/50 px-4 py-3">
            <span className="text-xs font-bold text-slate-400">Your Custom Decks:</span>
            {progress.customDecks.map((deck) => (
              <button
                key={deck.id}
                type="button"
                onClick={() => onSelectCustomDeck(customDeckId === deck.id ? null : deck.id)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  customDeckId === deck.id
                    ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                }`}
              >
                {deck.name} ({deck.questions.length}q)
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Step 3: Launch Games */}
      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-white">3. Launch a Game</h2>
            <p className="text-xs text-slate-400">
              Active deck:{' '}
              <strong className="text-amber-300">
                {selectedDeck ? selectedDeck.name : `${activeSubjectMeta.name} · Grades ${grade}`}
              </strong>{' '}
              ({activePoolStats.total} questions ready)
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDecks}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-amber-400/50 hover:text-amber-200 cursor-pointer"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            Import / Share Class Deck
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Bastion TD Card */}
          <div className="glass-panel group relative overflow-hidden rounded-3xl border border-sky-500/25 p-6 transition hover:border-sky-400/55">
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-sky-500/10 blur-2xl" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/40 bg-sky-500/15 text-sky-300">
                  <Shield className="h-6 w-6" />
                </div>
                <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-sky-200">
                  Hero Game · 10 Waves
                </span>
              </div>
              <h3 className="font-display mt-4 text-2xl font-bold text-white">Bastion TD</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Build <strong>Arcane Pulse</strong>, <strong>Frost Spire</strong>, and{' '}
                <strong>Mortar Forge</strong> turrets along a winding stronghold. Answer quizzes to
                earn gold, build streaks, upgrade towers to Lv 3, and crush Weak-Spot Boss waves!
              </p>
              <button
                type="button"
                onClick={() => onLaunchGame('tower-defense', false)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-400 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-sky-950/50 transition hover:bg-sky-300 cursor-pointer"
              >
                Play Bastion TD
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Boss Rush Arena Card */}
          <div className="glass-panel group relative overflow-hidden rounded-3xl border border-violet-500/25 p-6 transition hover:border-violet-400/55">
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-violet-500/10 blur-2xl" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/40 bg-violet-500/15 text-violet-300">
                  <Swords className="h-6 w-6" />
                </div>
                <span className="rounded-full border border-violet-400/30 bg-violet-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-violet-200">
                  Fast Duel · 90s
                </span>
              </div>
              <h3 className="font-display mt-4 text-2xl font-bold text-white">Boss Rush Arena</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Face the <strong>{activeSubjectMeta.bossName}</strong> in a high-speed 90-second
                battle. Answer within 6s for <strong>1.6× Critical Hits</strong>, chain combo fire,
                and dodge counterattacks before the timer hits zero!
              </p>
              <button
                type="button"
                onClick={() => onLaunchGame('boss-rush', false)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-400 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-violet-950/50 transition hover:bg-violet-300 cursor-pointer"
              >
                Challenge Boss Rush
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Smart Weak-Spot Review Banner */}
        {weakSpots.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/35 bg-rose-500/10 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-rose-100">
                  {weakSpots.length} Weak-Spot {weakSpots.length === 1 ? 'Question' : 'Questions'}{' '}
                  Queued
                </p>
                <p className="text-xs text-rose-200/80">
                  Answer each missed question right twice in a row to clear it from your queue.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onLaunchGame('boss-rush', true)}
                className="rounded-xl bg-rose-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-rose-300 cursor-pointer"
              >
                Boss Rush Weak Spots
              </button>
              <button
                type="button"
                onClick={() => onLaunchGame('tower-defense', true)}
                className="rounded-xl border border-rose-400/40 bg-slate-950/60 px-4 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/20 cursor-pointer"
              >
                Defend Weak Spots
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
