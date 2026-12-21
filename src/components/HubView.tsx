import {
  Atom,
  BookOpen,
  Check,
  Clock,
  Cpu,
  Flame,
  Play,
  Shirt,
  Sigma,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import type {
  DifficultyTierId,
  GameModeId,
  GradeId,
  HeroSkinId,
  PlayerProgress,
  SubjectId,
} from '../types';
import { DIFFICULTY_MAP, DIFFICULTY_TIERS, GRADES, GRADE_MAP, SUBJECTS } from '../config/subjects';
import { LauncherShowcase3D } from './LauncherShowcase3D';
import { VaultView } from './VaultView';

interface HubViewProps {
  subject: SubjectId;
  grade: GradeId;
  difficulty: DifficultyTierId;
  subTab: 'play' | 'skins';
  progress: PlayerProgress;
  onChangeSubTab: (subTab: 'play' | 'skins') => void;
  onSelectSubject: (subject: SubjectId) => void;
  onSelectGrade: (grade: GradeId) => void;
  onSelectDifficulty: (difficulty: DifficultyTierId) => void;
  onLaunchQuickQuiz: () => void;
  onLaunchGame: (mode: GameModeId, weakSpotOnly?: boolean) => void;
  onUnlockOrEquipSkin: (skinId: HeroSkinId) => { unlockedNow: boolean; error?: string };
  onOpenDisclosure: () => void;
}

const SUBJECT_ICONS: Record<SubjectId, typeof Sigma> = {
  math: Sigma,
  science: Atom,
  english: BookOpen,
  cs: Cpu,
};

const GAMES: {
  id: GameModeId;
  title: string;
  tag: string;
}[] = [
  { id: 'td-3d', title: 'Tower Defense', tag: 'Strategy · 10 Waves' },
  { id: 'skytiles-3d', title: 'Tile Drop', tag: 'Sky Survival' },
  { id: 'bossraid-3d', title: 'Boss Battle', tag: '3D Turn RPG' },
];

export function HubView({
  subject,
  grade,
  difficulty,
  subTab,
  progress,
  onChangeSubTab,
  onSelectSubject,
  onSelectGrade,
  onSelectDifficulty,
  onLaunchQuickQuiz,
  onLaunchGame,
  onUnlockOrEquipSkin,
  onOpenDisclosure,
}: HubViewProps) {
  const activeGradeMeta = GRADE_MAP[grade];
  const activeDiff = DIFFICULTY_MAP[difficulty];

  return (
    <div className="flex h-[calc(100vh-54px)] flex-col overflow-hidden bg-[var(--sf-bg)]">
      {/* Sub-Tab Bar inside Quiz: Quizzes & 3D Games | Skins (3D Hero Vault) */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--sf-border)] bg-[var(--sf-surface)] px-6 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-1">
            <button
              type="button"
              onClick={() => onChangeSubTab('play')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                subTab === 'play'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-[var(--sf-muted)] hover:text-[var(--sf-text)]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Quizzes &amp; 3D Games
            </button>
            <button
              type="button"
              onClick={() => onChangeSubTab('skins')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                subTab === 'skins'
                  ? 'bg-amber-400 text-slate-900 shadow-sm'
                  : 'text-[var(--sf-muted)] hover:text-[var(--sf-text)]'
              }`}
            >
              <Shirt className="h-3.5 w-3.5" />
              Skins · 3D Hero Vault ({progress.unlockedSkins.length}/6)
            </button>
          </div>
        </div>

        <span className="text-xs font-semibold text-[var(--sf-muted)]">
          Earn Study Coins in Cambridge quizzes to unlock animated 3D hero skins!
        </span>
      </div>

      {subTab === 'skins' ? (
        <div className="flex-1 overflow-hidden">
          <VaultView progress={progress} onUnlockOrEquip={onUnlockOrEquipSkin} embedded />
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between overflow-y-auto px-6 py-4">
          <div className="mx-auto w-full max-w-6xl space-y-4">
            {/* 1. Select Subject */}
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--sf-muted)]">
                  1. Select Cambridge Subject
                </h2>
                <span className="text-xs font-semibold text-[var(--sf-muted)]">
                  500+ Curated + Endless Procedural Questions
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {SUBJECTS.map((s) => {
                  const Icon = SUBJECT_ICONS[s.id];
                  const active = s.id === subject;
                  const sylCode = s.syllabuses[activeGradeMeta.tier].code;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onSelectSubject(s.id)}
                      className={`studio-card btn-tactile relative flex items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left transition cursor-pointer ${
                        active
                          ? s.borderActiveClass
                          : 'border-[var(--sf-border)] hover:border-[var(--sf-border-strong)]'
                      }`}
                    >
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                        style={{ backgroundColor: s.accentHex }}
                      >
                        <Icon className="h-5.5 w-5.5" />
                      </div>
                      <div className="min-w-0">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${s.pillBgClass} ${s.pillTextClass}`}
                        >
                          Cambridge {sylCode}
                        </span>
                        <div className="mt-0.5 truncate font-display text-sm font-bold text-[var(--sf-text)]">
                          {s.name}
                        </div>
                      </div>
                      {active && (
                        <span className="absolute top-2 right-2 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-500 text-white">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 2. Individual Grade + 4 Difficulty Timers Row */}
            <div className="grid gap-4 lg:grid-cols-12">
              <section className="lg:col-span-7">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--sf-muted)]">
                    2. Select Grade
                  </h2>
                  <span className="text-xs font-semibold text-[var(--sf-muted)]">
                    {activeGradeMeta.stageLabel}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {GRADES.map((g) => {
                    const active = g.id === grade;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onSelectGrade(g.id)}
                        className={`btn-tactile inline-flex items-center justify-center gap-1 rounded-xl border-2 py-2.5 text-xs font-bold transition cursor-pointer ${
                          active
                            ? 'btn-primary-blue'
                            : 'border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)]'
                        }`}
                      >
                        <span>{g.label}</span>
                        {active && <Star className="h-3 w-3 fill-amber-300 text-amber-300" />}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="lg:col-span-5">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--sf-muted)]">
                    3. Difficulty &amp; Timer
                  </h2>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sf-muted)]">
                    <Clock className="h-3.5 w-3.5 text-blue-500" />
                    {activeDiff.tagline}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {DIFFICULTY_TIERS.map((d) => {
                    const active = d.id === difficulty;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onSelectDifficulty(d.id)}
                        className={`btn-tactile flex flex-col items-center justify-center rounded-xl border-2 px-2 py-1.5 text-center transition cursor-pointer ${
                          active
                            ? d.activeClass
                            : 'border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)]'
                        }`}
                      >
                        <span className="flex items-center gap-1 text-[11px] font-extrabold leading-tight">
                          {d.id === 'extreme' && <Flame className="h-3 w-3" />}
                          {d.shortLabel}
                        </span>
                        <span
                          className={`tabular-nums text-[10px] font-bold ${
                            active ? 'opacity-90' : 'text-[var(--sf-muted)]'
                          }`}
                        >
                          {d.timerSeconds}s · {d.xpMultiplier}×
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* 4. Quick Quiz Banner + 3 Polished 3D Quiz Games */}
            <section className="space-y-3.5">
              {/* Standalone Quick Quiz / Exam Drill Card */}
              <div className="studio-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[var(--sf-border)] px-5 py-3.5">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
                    <Zap className="h-5.5 w-5.5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-[var(--sf-text)]">
                        Quick Quiz · Timed Exam Drill
                      </h3>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10.5px] font-extrabold ${activeDiff.badgeClass}`}
                      >
                        10 Questions · {activeDiff.timerSeconds}s Timer
                      </span>
                    </div>
                    <p className="text-xs text-[var(--sf-muted)]">
                      Focused Cambridge drill with Rewind &amp; Forward review stepping and instant
                      Weak-Spot logging.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onLaunchQuickQuiz}
                  className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-xs font-bold cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start Quick Quiz
                </button>
              </div>

              {/* 3 Live 3D Quiz Games */}
              <div className="grid gap-4 md:grid-cols-3">
                {GAMES.map((g) => (
                  <div
                    key={g.id}
                    onClick={() => onLaunchGame(g.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') onLaunchGame(g.id);
                    }}
                    className="studio-card group flex flex-col overflow-hidden rounded-3xl border-2 border-[var(--sf-border)] transition hover:-translate-y-0.5 hover:border-blue-500 hover:shadow-lg cursor-pointer"
                  >
                    <div className="relative h-[176px] w-full overflow-hidden bg-sky-100 dark:bg-slate-800">
                      <LauncherShowcase3D
                        selectedMode={g.id}
                        skinId={progress.equippedSkin}
                        subject={subject}
                        compact
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 bg-[var(--sf-surface)] px-4 py-3">
                      <div>
                        <h3 className="font-display text-base font-bold text-[var(--sf-text)]">
                          {g.title}
                        </h3>
                        <span className="inline-block rounded-md bg-[var(--sf-surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--sf-muted)]">
                          {g.tag} · {activeDiff.shortLabel}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onLaunchGame(g.id);
                        }}
                        className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-display text-xs font-bold cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        PLAY
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <footer className="mx-auto mt-4 flex w-full max-w-6xl items-center justify-between border-t border-[var(--sf-border)] pt-2 text-[11px] font-medium text-[var(--sf-muted)]">
            <span>Cambridge Pathway Curriculum · 100% Offline · Zero Paid AI APIs</span>
            <button
              type="button"
              onClick={onOpenDisclosure}
              className="hover:text-blue-500 cursor-pointer"
            >
              Cosmo Hacks 2026 · AI &amp; Credits Disclosure
            </button>
          </footer>
        </div>
      )}
    </div>
  );
}
