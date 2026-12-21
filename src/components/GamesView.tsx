import {
  ArrowRight,
  Binary,
  BookA,
  Crosshair,
  Crown,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { PlayerProgress, StandaloneGameId } from '../types';

interface GamesViewProps {
  progress: PlayerProgress;
  onLaunchGame: (id: StandaloneGameId) => void;
}

const STANDALONE_GAMES: {
  id: StandaloneGameId;
  title: string;
  tag: string;
  accentGradient: string;
  badgeClass: string;
  desc: string;
  icon: typeof Crown;
}[] = [
  {
    id: 'chess',
    title: 'Chess',
    tag: 'Stockfish 19 Offline · Game Review',
    accentGradient: 'from-emerald-600 to-teal-700',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
    desc: 'Play vs lightweight Stockfish AI (Easy / Medium / Hard) and review every move with Eval Bar, Accuracy % & Best Move arrows.',
    icon: Crown,
  },
  {
    id: 'wordle',
    title: 'Wordle',
    tag: 'English Vocabulary · 3 Tiers',
    accentGradient: 'from-amber-500 to-orange-600',
    badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
    desc: 'Guess 5-letter English words across Easy, Medium (Cambridge), and Hard (rare & challenging) with post-round definitions.',
    icon: BookA,
  },
  {
    id: 'vault-defuse',
    title: 'Vault Defuse',
    tag: '3D Computer Science',
    accentGradient: 'from-indigo-600 to-slate-800',
    badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
    desc: 'Defuse a sculpted 3D cyber-briefcase before time runs out using binary switches, logic gate wires & cipher dials.',
    icon: Binary,
  },
  {
    id: 'laser-golf',
    title: 'Laser Golf',
    tag: '3D Mathematics',
    accentGradient: 'from-sky-500 to-blue-700',
    badgeClass: 'bg-blue-500/12 text-blue-700 dark:text-blue-300',
    desc: 'Aim a brass optics cannon on a floating 3D table to bounce laser beams off mirrors into the hole using geometry & trig.',
    icon: Crosshair,
  },
];

export function GamesView({ progress, onLaunchGame }: GamesViewProps) {
  const bestLabel = (id: StandaloneGameId): string => {
    if (id === 'chess') return `${progress.chessReviews.length} reviewed`;
    if (id === 'wordle') {
      return `${progress.wordleStats.won}/${progress.wordleStats.played} won · ${progress.wordleStats.bestStreak} streak`;
    }
    if (id === 'vault-defuse') return `${progress.vaultDefuseWins} defused`;
    return `${progress.laserGolfWins} cleared`;
  };

  return (
    <div className="flex h-[calc(100vh-54px)] flex-col justify-between overflow-y-auto bg-[var(--sf-bg)] px-6 py-6">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/12 px-3 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              100% Offline Standalone Games
            </span>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--sf-text)]">
              Games Arcade
            </h1>
            <p className="mt-1 text-sm text-[var(--sf-muted)]">
              Pick a game directly — no menus or accounts needed. Every run saves straight to your
              Progress history.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {STANDALONE_GAMES.map((g) => {
            const Icon = g.icon;
            return (
              <div
                key={g.id}
                onClick={() => onLaunchGame(g.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onLaunchGame(g.id);
                }}
                className="studio-card group flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-[var(--sf-border)] transition hover:-translate-y-0.5 hover:border-blue-500 hover:shadow-xl cursor-pointer"
              >
                <div
                  className={`relative flex items-center justify-between bg-gradient-to-br ${g.accentGradient} p-6 text-white`}
                >
                  <div className="space-y-1.5">
                    <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-bold backdrop-blur-sm">
                      {g.tag}
                    </span>
                    <h2 className="font-display text-2xl font-bold tracking-tight">{g.title}</h2>
                  </div>
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 shadow-inner backdrop-blur-sm transition group-hover:scale-105">
                    <Icon className="h-9 w-9 text-white" />
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <p className="text-sm leading-relaxed text-[var(--sf-muted)]">{g.desc}</p>

                  <div className="flex items-center justify-between gap-3 border-t border-[var(--sf-border)] pt-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sf-surface-2)] px-3 py-1 tabular-nums text-xs font-bold text-[var(--sf-text)]">
                      <Trophy className="h-3.5 w-3.5 text-amber-500" />
                      {bestLabel(g.id)}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLaunchGame(g.id);
                      }}
                      className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-xs font-bold cursor-pointer"
                    >
                      Play {g.title}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <footer className="mx-auto mt-6 flex w-full max-w-6xl items-center justify-between border-t border-[var(--sf-border)] pt-3 text-[11px] font-medium text-[var(--sf-muted)]">
        <span>All games run 100% offline with local saves &amp; Web Workers</span>
        <span>Stockfish 19 Lite Single (GPLv3) · Three.js 3D · Sculta</span>
      </footer>
    </div>
  );
}
