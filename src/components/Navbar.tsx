import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpenCheck,
  Castle,
  CheckCircle2,
  Coins,
  Flame,
  FlaskConical,
  Gamepad2,
  Home,
  Info,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Sun,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppView, ThemeMode } from '../types';

export type MainTabId = 'home' | 'quiz' | 'games' | 'experiment' | 'progress';

interface NavbarProps {
  view: AppView;
  coins: number;
  dailyStreak: number;
  muted: boolean;
  volume: number;
  theme: ThemeMode;
  weakSpotCount: number;
  onNavigate: (view: MainTabId) => void;
  onToggleMute: () => void;
  onChangeVolume: (vol: number) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onOpenDisclosure: () => void;
}

export function Navbar({
  view,
  coins,
  dailyStreak,
  muted,
  volume,
  theme,
  weakSpotCount,
  onNavigate,
  onToggleMute,
  onChangeVolume,
  onChangeTheme,
  onOpenDisclosure,
}: NavbarProps) {
  const inQuizRun =
    view === 'quiz' ||
    view === 'quick-quiz' ||
    view === 'td-3d' ||
    view === 'skytiles-3d' ||
    view === 'bossraid-3d' ||
    view === 'recap';
  const inStandaloneGame =
    view === 'games' ||
    view === 'chess' ||
    view === 'wordle' ||
    view === 'vault-defuse' ||
    view === 'laser-golf';

  const desktop = typeof window !== 'undefined' ? window.studyfortDesktop : undefined;
  const [winState, setWinState] = useState({ maximized: false, fullscreen: false });
  const [showVol, setShowVol] = useState(false);

  useEffect(() => {
    if (!desktop) return;
    void desktop.getWindowState().then(setWinState);
    return desktop.onWindowState(setWinState);
  }, [desktop]);

  const handleFullscreen = () => {
    if (desktop) {
      void desktop.toggleFullscreen();
    } else if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen?.();
    }
  };

  const tabs: {
    id: MainTabId;
    label: string;
    icon: typeof Home;
    active: boolean;
  }[] = [
    { id: 'home', label: 'Home', icon: Home, active: view === 'home' },
    { id: 'quiz', label: 'Quiz', icon: BookOpenCheck, active: inQuizRun },
    { id: 'games', label: 'Games', icon: Gamepad2, active: inStandaloneGame },
    { id: 'experiment', label: 'Experiment', icon: FlaskConical, active: view === 'experiment' },
    { id: 'progress', label: 'Progress', icon: BarChart3, active: view === 'progress' },
  ];

  const VolIcon = muted || volume <= 0.01 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <header className="desktop-drag sticky top-0 z-40 flex h-[54px] shrink-0 items-center justify-between gap-2 border-b border-[var(--sf-border)] bg-[var(--sf-surface)] px-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
      {/* Left: Brand */}
      <div className="desktop-no-drag flex items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 text-left transition hover:opacity-90 cursor-pointer"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
            <Castle className="h-4.5 w-4.5" />
          </div>
          <div className="leading-tight">
            <div className="font-display text-[15px] font-bold tracking-tight text-[var(--sf-text)]">
              StudyFort <span className="text-blue-500">3D</span>
            </div>
            <div className="hidden text-[10px] font-semibold text-[var(--sf-muted)] sm:block">
              {desktop ? 'Desktop v2.0' : 'Offline 3D Studio'}
            </div>
          </div>
        </button>
      </div>

      {/* Center: Clean 5-Tab Bar (Home, Quiz, Games, Experiment, Progress) */}
      <nav
        className="desktop-no-drag flex items-center gap-0.5 rounded-full border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-1"
        aria-label="Primary Navigation"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                tab.active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-[var(--sf-muted)] hover:bg-[var(--sf-surface)] hover:text-[var(--sf-text)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
              {tab.id === 'progress' && weakSpotCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.2 tabular-nums text-[10px] font-extrabold ${
                    tab.active ? 'bg-white/25 text-white' : 'bg-orange-500 text-white'
                  }`}
                >
                  {weakSpotCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Right: Coins + Streak + Light/Dark Switcher + Volume + Info + Fullscreen + Native Window Controls */}
      <div className="desktop-no-drag flex items-center gap-1.5">
        <div
          className="flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/12 px-2.5 py-1 tabular-nums text-xs font-extrabold text-amber-700 dark:text-amber-300"
          title="Study Coins"
        >
          <Coins className="h-3.5 w-3.5 text-amber-500" />
          <span>{coins}</span>
        </div>

        <div
          className="hidden items-center gap-1 rounded-full border border-orange-400/35 bg-orange-500/12 px-2 py-1 tabular-nums text-xs font-extrabold text-orange-700 dark:text-orange-300 xl:flex"
          title="Daily Study Streak"
        >
          <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
          <span>{Math.max(1, dailyStreak)}d</span>
        </div>

        {/* Light | Dark Theme Switcher */}
        <div
          className="flex items-center rounded-full border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-0.5 text-[11px] font-bold"
          role="group"
          aria-label="Theme Switcher"
        >
          <button
            type="button"
            onClick={() => onChangeTheme('light')}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 transition cursor-pointer ${
              theme === 'light'
                ? 'bg-[var(--sf-surface)] text-slate-900 shadow-sm'
                : 'text-[var(--sf-muted)] hover:text-[var(--sf-text)]'
            }`}
            title="Switch to Tactile Warm Light Mode"
          >
            <Sun className="h-3.5 w-3.5 text-amber-500" />
            <span className="hidden lg:inline">Light</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('dark')}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 transition cursor-pointer ${
              theme === 'dark'
                ? 'bg-[#2D3542] text-white shadow-sm'
                : 'text-[var(--sf-muted)] hover:text-[var(--sf-text)]'
            }`}
            title="Switch to Obsidian Charcoal Dark Mode"
          >
            <Moon className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden lg:inline">Dark</span>
          </button>
        </div>

        <div
          className="hidden items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 2xl:flex"
          title="100% Offline Desktop App — Zero Login or Paid AI APIs"
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          <span>Offline Mode</span>
        </div>

        {/* Master Volume Slider + Mute Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowVol((v) => !v)}
            title="Audio Volume & Mute"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
          >
            <VolIcon className={`h-4 w-4 ${muted ? 'text-[var(--sf-muted)]' : ''}`} />
          </button>

          {showVol && (
            <div className="animate-pop absolute right-0 top-10 z-50 flex w-52 items-center gap-2.5 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3.5 py-2.5 shadow-xl">
              <button
                type="button"
                onClick={onToggleMute}
                className="rounded-lg bg-[var(--sf-surface-2)] p-1.5 text-[var(--sf-text)] hover:opacity-90 cursor-pointer"
                title={muted ? 'Unmute' : 'Mute'}
              >
                <VolIcon className="h-4 w-4" />
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : Math.round(volume * 100)}
                onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                className="h-1.5 flex-1 accent-blue-600 cursor-pointer"
                aria-label="Master Volume"
              />
              <span className="w-8 text-right tabular-nums text-[11px] font-bold text-[var(--sf-muted)]">
                {muted ? '0%' : `${Math.round(volume * 100)}%`}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenDisclosure}
          title="Cosmo Hacks 2026 AI, Stockfish GPLv3 & Credits Disclosure"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[var(--sf-muted)] hover:bg-[var(--sf-surface-2)] hover:text-blue-500 cursor-pointer"
        >
          <Info className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleFullscreen}
          title="Toggle Fullscreen (F11)"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[var(--sf-muted)] hover:bg-[var(--sf-surface-2)] hover:text-[var(--sf-text)] cursor-pointer"
        >
          {winState.fullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>

        {desktop && (
          <div className="ml-0.5 flex items-center gap-0.5 border-l border-[var(--sf-border)] pl-1.5">
            <button
              type="button"
              onClick={() => void desktop.minimize()}
              title="Minimize"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--sf-muted)] hover:bg-[var(--sf-surface-2)] hover:text-[var(--sf-text)] cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void desktop.toggleMaximize()}
              title={winState.maximized ? 'Restore' : 'Maximize'}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--sf-muted)] hover:bg-[var(--sf-surface-2)] hover:text-[var(--sf-text)] cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void desktop.close()}
              title="Close StudyFort 3D"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--sf-muted)] hover:bg-rose-500 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
