import {
  AlertTriangle,
  ArrowRight,
  Atom,
  BookMarked,
  BookOpen,
  Code2,
  Compass,
  Flame,
  GraduationCap,
  Shield,
  Sigma,
  Sparkles,
  Swords,
  Target,
  Trophy,
} from 'lucide-react';
import type { GameModeId, PlayerProgress, SubjectId, YearTierId } from '../types';
import { computeRank, SUBJECTS, SUBJECT_MAP, YEAR_TIERS, YEAR_TIER_MAP } from '../config/subjects';
import { BUILT_IN_QUESTIONS, getBuiltInPool } from '../data';
import { getPoolStats, getWeakSpotQuestions } from '../utils/storage';

interface HubViewProps {
  subject: SubjectId;
  yearTier: YearTierId;
  progress: PlayerProgress;
  onSelectSubject: (subject: SubjectId) => void;
  onSelectYearTier: (yearTier: YearTierId) => void;
  onLaunchGame: (mode: GameModeId, weakSpotOnly?: boolean) => void;
}

function SubjectIcon({ id, className }: { id: SubjectId; className?: string }) {
  if (id === 'english') return <BookOpen className={className} />;
  if (id === 'math') return <Sigma className={className} />;
  if (id === 'science') return <Atom className={className} />;
  return <Code2 className={className} />;
}

export function HubView({
  subject,
  yearTier,
  progress,
  onSelectSubject,
  onSelectYearTier,
  onLaunchGame,
}: HubViewProps) {
  const weakSpots = getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress);
  const activeSubjectMeta = SUBJECT_MAP[subject];
  const activeYearMeta = YEAR_TIER_MAP[yearTier];
  const activeSyllabus = activeSubjectMeta.syllabuses[yearTier];
  const activePool = getBuiltInPool(subject, yearTier);
  const rank = computeRank(progress.xp);
  const hasProcedural = subject === 'math' || subject === 'cs';

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
      {/* Sunlit Adventure Banner — ZERO purple/dark AI slop */}
      <section className="relative overflow-hidden rounded-3xl border-[3px] border-[#8C6A43] bg-gradient-to-br from-[#FFFDF8] via-[#FAF3E0] to-[#E6F4EA] p-6 sm:p-8 shadow-[0_6px_0_#BBA785]">
        <div className="grid gap-6 lg:grid-cols-[1.35fr_0.9fr] lg:items-center">
          <div>
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border-2 border-[#9CD5B6] bg-[#E3F5EB] px-3 py-1 text-xs font-extrabold text-[#145333]">
              <GraduationCap className="h-4 w-4" />
              Cambridge Pathway · Years 7–13 · 300+ Randomised Questions
            </div>

            <h1 className="font-display mt-3.5 text-3xl font-bold tracking-tight text-[#1C241E] sm:text-5xl">
              Learn Cambridge Subjects.{' '}
              <span className="text-[#1F7A4C]">Conquer 4 Mini-Games.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm font-medium leading-relaxed text-[#4E4638] sm:text-base">
              Pick your <strong>Cambridge Year</strong> and subject across{' '}
              <strong>English</strong>, <strong>Mathematics</strong>, <strong>Science</strong>, and{' '}
              <strong>Computer Science</strong>. Defend kingdoms, battle colosseum bosses, escape
              trapped temples, and blast meteors—100% offline with auto-saved mastery!
            </p>
          </div>

          {/* Player Rank & Save Summary Card */}
          <div className="game-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7B6F5B]">
                  Your Scholar Rank
                </p>
                <p className="font-display text-xl font-bold text-[#1C241E]">
                  Lv.{rank.level} · {rank.title}
                </p>
              </div>
              {progress.dailyStreak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E7B5A5] bg-[#FBEAE4] px-2.5 py-1 text-xs font-extrabold text-[#9E3520]">
                  <Flame className="h-3.5 w-3.5 fill-[#C84B31] text-[#C84B31]" />
                  {progress.dailyStreak}d streak
                </span>
              )}
            </div>

            <div className="mt-3">
              <div className="mb-1 flex justify-between font-mono text-[11px] font-bold text-[#6A5F4D]">
                <span>{progress.xp} XP Total</span>
                <span>
                  {rank.currentXpInLevel}/{rank.xpForNext} to Lv.{rank.level + 1}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full border border-[#D7C9AE] bg-[#EDE4D2]">
                <div
                  className="h-full rounded-full bg-[#1F7A4C] transition-all duration-300"
                  style={{ width: `${rank.pct}%` }}
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-[#E2D6BF] bg-[#FAF5EA] p-2.5">
                <p className="text-[10px] font-bold uppercase text-[#7B6F5B]">Bank</p>
                <p className="font-display text-lg font-bold text-[#1C241E]">
                  {BUILT_IN_QUESTIONS.length}+
                </p>
              </div>
              <div className="rounded-xl border border-[#E2D6BF] bg-[#FAF5EA] p-2.5">
                <p className="text-[10px] font-bold uppercase text-[#7B6F5B]">Wins</p>
                <p className="font-display flex items-center justify-center gap-1 text-lg font-bold text-[#D98A1C]">
                  <Trophy className="h-4 w-4" />
                  {progress.gamesWon}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2D6BF] bg-[#FAF5EA] p-2.5">
                <p className="text-[10px] font-bold uppercase text-[#7B6F5B]">Weak Spots</p>
                <p
                  className={`font-display text-lg font-bold ${
                    weakSpots.length > 0 ? 'text-[#C84B31]' : 'text-[#1F7A4C]'
                  }`}
                >
                  {weakSpots.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Step 1: Cambridge Year Level */}
      <section className="mt-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1C241E]">
              1. Pick Cambridge Year Level
            </h2>
            <p className="text-xs font-medium text-[#6A5F4D]">
              Every tier draws shuffled questions from authentic Cambridge syllabus topics.
            </p>
          </div>
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border-2 border-[#D7C9AE] bg-[#FAF5EA] p-1.5">
            {YEAR_TIERS.map((tier) => {
              const active = yearTier === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => onSelectYearTier(tier.id)}
                  className={`btn-chunky rounded-xl px-4 py-2 text-left cursor-pointer ${
                    active
                      ? 'bg-[#E59A1A] text-[#1C241E] shadow-[0_3px_0_#A66A08]'
                      : 'text-[#5A5243] hover:bg-[#EDE4D2]'
                  }`}
                >
                  <p className="text-xs font-extrabold leading-tight sm:text-sm">{tier.label}</p>
                  <p
                    className={`text-[10px] font-bold ${
                      active ? 'text-[#3B2809]' : 'text-[#8E8270]'
                    }`}
                  >
                    {tier.pathwayName}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: 4 Locked Subjects */}
        <div>
          <h2 className="font-display mb-3 text-xl font-bold text-[#1C241E]">2. Choose Subject</h2>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {SUBJECTS.map((s) => {
              const isSelected = subject === s.id;
              const stats = getPoolStats(getBuiltInPool(s.id, yearTier), progress);
              const masteryPct =
                stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0;
              const syl = s.syllabuses[yearTier];

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectSubject(s.id)}
                  className={`btn-chunky rounded-2xl border-2 p-4 text-left cursor-pointer ${
                    isSelected
                      ? s.activeCardClass
                      : 'game-card hover:-translate-y-0.5 hover:border-[#BBA785]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${s.badgeClass}`}
                    >
                      <SubjectIcon id={s.id} className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="rounded-md border border-[#D7C9AE] bg-[#FAF5EA] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#3B3226]">
                        {syl.code}
                      </span>
                      {stats.weakSpots > 0 && (
                        <span className="rounded-full bg-[#C84B31] px-2 py-0.5 font-mono text-[10px] font-extrabold text-white">
                          {stats.weakSpots}w
                        </span>
                      )}
                    </div>
                  </div>
                  <h3 className="font-display mt-3 text-lg font-bold text-[#1C241E]">{s.name}</h3>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-[#6A5F4D]">
                    {s.tagline}
                  </p>

                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-[11px] font-bold">
                      <span className="text-[#7B6F5B]">Mastery</span>
                      <span className="font-mono text-[#3B3226]">
                        {stats.mastered}/{stats.total} ({masteryPct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full border border-[#E2D6BF] bg-[#EDE4D2]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${s.barClass}`}
                        style={{ width: `${masteryPct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cambridge Coursebook Alignment Strip */}
        <div className="game-card-soft flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3.5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#A3CEF5] bg-[#E3F1FD] text-[#0A4B84]">
              <BookMarked className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#1C241E]">
                {activeSyllabus.pathway}{' '}
                <span className="font-mono text-[#C84B31]">({activeSyllabus.code})</span>
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#6A5F4D]">
                Reference: {activeSyllabus.coursebook} ·{' '}
                <strong>
                  {activePool.length}
                  {hasProcedural ? '+ procedural' : ''} randomised questions
                </strong>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeSyllabus.keyTopics.map((topic) => (
              <span
                key={topic}
                className="rounded-full border border-[#D7C9AE] bg-[#FFFDF8] px-2.5 py-0.5 text-[11px] font-bold text-[#4E4638]"
              >
                {topic}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Step 3: 4 Interactive Games! */}
      <section className="mt-8">
        <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1C241E]">
              3. Choose Your Game Mode (4 Interactive Games)
            </h2>
            <p className="text-xs font-medium text-[#6A5F4D]">
              Active syllabus:{' '}
              <strong className="text-[#1F7A4C]">
                {activeSubjectMeta.name} · {activeYearMeta.label} ({activeSyllabus.code})
              </strong>{' '}
              — questions shuffle fresh every single run!
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* 1. Kingdom Bastion TD */}
          <div className="game-card flex flex-col justify-between rounded-3xl p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#135032] bg-[#1F7A4C] text-[#F7C948]">
                  <Shield className="h-6 w-6" />
                </div>
                <span className="rounded-full border border-[#9CD5B6] bg-[#E3F5EB] px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase text-[#145333]">
                  Hero Game · 3 Biome Maps
                </span>
              </div>
              <h3 className="font-display mt-3.5 text-2xl font-bold text-[#1C241E]">
                Kingdom Bastion TD
              </h3>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#5A5243]">
                Build <strong>Archer</strong>, <strong>Ice</strong>, <strong>Cannon</strong> &amp;{' '}
                <strong>Storm</strong> towers across Emerald Meadow, Sunstone Canyon, and
                Frostbridge Keep. Answer quizzes for gold, upgrade to Rank 3, and unleash{' '}
                <strong>Meteor Strikes</strong>!
              </p>
            </div>
            <button
              type="button"
              onClick={() => onLaunchGame('tower-defense', false)}
              className="btn-chunky mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F7A4C] px-4 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#135032] hover:bg-[#19673F] cursor-pointer"
            >
              Play Kingdom Bastion TD
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* 2. Colosseum Boss Duel */}
          <div className="game-card flex flex-col justify-between rounded-3xl p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#8E2F1C] bg-[#C84B31] text-[#FFFDF8]">
                  <Swords className="h-6 w-6" />
                </div>
                <span className="rounded-full border border-[#E7B5A5] bg-[#FBEAE4] px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase text-[#9E3520]">
                  Arena Duel · 95s
                </span>
              </div>
              <h3 className="font-display mt-3.5 text-2xl font-bold text-[#1C241E]">
                Colosseum Boss Duel
              </h3>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#5A5243]">
                Battle the <strong>{activeSubjectMeta.bossName}</strong> head-to-head as a Scholar
                Knight. Answer within 6 seconds for <strong>1.6× Speed Criticals</strong> and chain
                3-streaks to earn <strong>Heal / Shield Ward Potions</strong>!
              </p>
            </div>
            <button
              type="button"
              onClick={() => onLaunchGame('boss-duel', false)}
              className="btn-chunky mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C84B31] px-4 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#8E2F1C] hover:bg-[#B23F27] cursor-pointer"
            >
              Enter Boss Duel
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* 3. Dungeon Escape */}
          <div className="game-card flex flex-col justify-between rounded-3xl p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#A66A08] bg-[#E59A1A] text-[#1C241E]">
                  <Compass className="h-6 w-6" />
                </div>
                <span className="rounded-full border border-[#E7C677] bg-[#FEF3D9] px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase text-[#9A5F0C]">
                  Strategy Vault · 5 Floors
                </span>
              </div>
              <h3 className="font-display mt-3.5 text-2xl font-bold text-[#1C241E]">
                Dungeon Escape
              </h3>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#5A5243]">
                Navigate a branching 5-floor Ancient Temple. Pick between safe stone corridors or
                high-risk treasure vaults, protect your torches, collect Relic Keys, and unlock the{' '}
                <strong>Royal Crown Seal</strong>!
              </p>
            </div>
            <button
              type="button"
              onClick={() => onLaunchGame('dungeon-escape', false)}
              className="btn-chunky mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E59A1A] px-4 py-3 text-sm font-extrabold text-[#1C241E] shadow-[0_4px_0_#A66A08] hover:bg-[#F2B632] cursor-pointer"
            >
              Explore Dungeon Escape
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* 4. Meteor Defender */}
          <div className="game-card flex flex-col justify-between rounded-3xl p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#0A4B84] bg-[#0F6CBD] text-white">
                  <Target className="h-6 w-6" />
                </div>
                <span className="rounded-full border border-[#A3CEF5] bg-[#E3F1FD] px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase text-[#0A4B84]">
                  Arcade Canvas · 10 Waves
                </span>
              </div>
              <h3 className="font-display mt-3.5 text-2xl font-bold text-[#1C241E]">
                Meteor Defender
              </h3>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#5A5243]">
                Defend the hilltop village from falling A/B/C/D meteors! Aim and{' '}
                <strong>click directly on the right meteor</strong> in the sky (or press A–D) to
                fire your watchtower cannon before impact!
              </p>
            </div>
            <button
              type="button"
              onClick={() => onLaunchGame('meteor-defender', false)}
              className="btn-chunky mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F6CBD] px-4 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#0A4B84] hover:bg-[#0D5CA3] cursor-pointer"
            >
              Play Meteor Defender
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Weak-Spot Quick Retry Banner */}
        {weakSpots.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#C84B31] bg-[#FFF5F2] px-5 py-4 shadow-[0_4px_0_#C84B31]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBEAE4] text-[#C84B31]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#9E3520]">
                  {weakSpots.length} Weak-Spot {weakSpots.length === 1 ? 'Question' : 'Questions'}{' '}
                  Saved
                </p>
                <p className="text-xs font-medium text-[#6A5F4D]">
                  Answer each missed Cambridge concept right twice in a row to master it!
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onLaunchGame('boss-duel', true)}
                className="btn-chunky inline-flex items-center gap-1.5 rounded-xl bg-[#C84B31] px-4 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_#8E2F1C] hover:bg-[#B23F27] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Duel Weak Spots
              </button>
              <button
                type="button"
                onClick={() => onLaunchGame('meteor-defender', true)}
                className="btn-chunky rounded-xl border-2 border-[#C84B31] bg-[#FFFDF8] px-4 py-2 text-xs font-extrabold text-[#9E3520] hover:bg-[#FBEAE4] cursor-pointer"
              >
                Blast Weak Spots
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
