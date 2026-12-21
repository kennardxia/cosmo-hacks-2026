import {
  Atom,
  BookOpen,
  Check,
  Cpu,
  Play,
  Sigma,
  Star,
} from 'lucide-react';
import type { GameModeId, GradeId, PlayerProgress, SubjectId } from '../types';
import { GRADES, GRADE_MAP, SUBJECTS } from '../config/subjects';
import { LauncherShowcase3D } from './LauncherShowcase3D';

interface HubViewProps {
  subject: SubjectId;
  grade: GradeId;
  progress: PlayerProgress;
  onSelectSubject: (subject: SubjectId) => void;
  onSelectGrade: (grade: GradeId) => void;
  onLaunchGame: (mode: GameModeId, weakSpotOnly?: boolean) => void;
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
  progress,
  onSelectSubject,
  onSelectGrade,
  onLaunchGame,
  onOpenDisclosure,
}: HubViewProps) {
  const activeGradeMeta = GRADE_MAP[grade];

  return (
    <div className="flex h-[calc(100vh-54px)] flex-col justify-between overflow-y-auto bg-[var(--sf-bg)] px-6 py-5">
      <div className="mx-auto w-full max-w-6xl space-y-5">
        {/* Clean Minimal Title */}
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--sf-text)]">
            Let&apos;s Play &amp; Learn!
          </h1>
          <p className="mt-0.5 text-sm text-[var(--sf-muted)]">
            Select your Cambridge subject and grade, then launch a 3D game.
          </p>
        </div>

        {/* 1. Select Subject */}
        <section>
          <h2 className="mb-2.5 text-sm font-bold text-[var(--sf-text)]">1. Select Subject</h2>
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {SUBJECTS.map((s) => {
              const Icon = SUBJECT_ICONS[s.id];
              const active = s.id === subject;
              const sylCode = s.syllabuses[activeGradeMeta.tier].code;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectSubject(s.id)}
                  className={`studio-card btn-tactile relative flex items-center gap-3.5 rounded-2xl border-2 px-4 py-3.5 text-left transition cursor-pointer ${
                    active
                      ? s.borderActiveClass
                      : 'border-[var(--sf-border)] hover:border-[var(--sf-border-strong)]'
                  }`}
                >
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                    style={{ backgroundColor: s.accentHex }}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10.5px] font-bold ${s.pillBgClass} ${s.pillTextClass}`}
                    >
                      Cambridge {sylCode}
                    </span>
                    <div className="mt-1 truncate font-display text-base font-bold text-[var(--sf-text)]">
                      {s.name}
                    </div>
                  </div>
                  {active && (
                    <span className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Select Single Grade (Year 7 through Year 13 — Individual Pills!) */}
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--sf-text)]">2. Select Grade</h2>
            <span className="text-xs font-semibold text-[var(--sf-muted)]">
              {activeGradeMeta.stageLabel}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7">
            {GRADES.map((g) => {
              const active = g.id === grade;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSelectGrade(g.id)}
                  className={`btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl border-2 py-2.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'btn-primary-blue'
                      : 'border-[var(--sf-border)] border-b-4 bg-[var(--sf-surface)] text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)]'
                  }`}
                >
                  <span>{g.label}</span>
                  {active && <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Choose a 3D Game (3 Clean Visual Cards with Live 3D Diorama Previews!) */}
        <section>
          <h2 className="mb-2.5 text-sm font-bold text-[var(--sf-text)]">3. Choose a 3D Game</h2>
          <div className="grid gap-5 md:grid-cols-3">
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
                <div className="relative h-[196px] w-full overflow-hidden bg-sky-100 dark:bg-slate-800">
                  <LauncherShowcase3D
                    selectedMode={g.id}
                    skinId={progress.equippedSkin}
                    subject={subject}
                    compact
                  />
                </div>

                <div className="flex items-center justify-between gap-3 bg-[var(--sf-surface)] px-4 py-3.5">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[var(--sf-text)]">
                      {g.title}
                    </h3>
                    <span className="inline-block rounded-md bg-[var(--sf-surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--sf-muted)]">
                      {g.tag}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onLaunchGame(g.id);
                    }}
                    className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-xs font-bold cursor-pointer"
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

      {/* Clean Studio Footer */}
      <footer className="mx-auto mt-4 flex w-full max-w-6xl items-center justify-between border-t border-[var(--sf-border)] pt-2.5 text-[11px] font-medium text-[var(--sf-muted)]">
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
  );
}
