import { useEffect, useState } from 'react';
import {
  BarChart3,
  Castle,
  CheckCircle2,
  Coins,
  Flame,
  Home,
  Info,
  Maximize2,
  Minimize2,
  Minus,
  Play,
  Shirt,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppView } from '../types';

interface NavbarProps {
  view: AppView;
  coins: number;
  dailyStreak: number;
  muted: boolean;
  volume: number;
  weakSpotCount: number;
  onNavigate: (view: 'home' | 'hub' | 'vault' | 'progress') => void;
  onToggleMute: () => void;
  onChangeVolume: (vol: number) => void;
  onOpenDisclosure: () => void;
}

export function Navbar({
  view,
  coins,
  dailyStreak,
  muted,
  volume,
  weakSpotCount,
  onNavigate,
  onToggleMute,
  onChangeVolume,
  onOpenDisclosure,
}: NavbarProps) {
  const inGame = view === 'td-3d' || view === 'skytiles-3d' || view === 'bossraid-3d';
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
    id: 'home' | 'hub' | 'vault' | 'progress';
    label: string;
    icon: typeof Home;
    active: boolean;
    activeClass: string;
  }[] = [
    {
      id: 'home',
      label: 'Home',
      icon: Home,
      active: view === 'home',
      activeClass: 'bg-blue-600 text-white shadow-sm',
    },
    {
      id: 'hub',
      label: 'Play',
      icon: Play,
      active: view === 'hub' || inGame || view === 'recap',
      activeClass: 'bg-blue-600 text-white shadow-sm',
    },
    {
      id: 'vault',
      label: 'Skins',
      icon: Shirt,
      active: view === 'vault',
      activeClass: 'bg-amber-400 text-slate-900 shadow-sm',
    },
    {
      id: 'progress',
      label: 'Progress',
      icon: BarChart3,
      active: view === 'progress',
      activeClass: 'bg-emerald-600 text-white shadow-sm',
    },
  ];

  const VolIcon = muted || volume <= 0.01 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <header className="desktop-drag sticky top-0 z-40 flex h-[54px] shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      {/* Left: Clean Brand Logo */}
      <div className="desktop-no-drag flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left transition hover:opacity-90 cursor-pointer"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
            <Castle className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="font-display text-base font-bold tracking-tight text-slate-900">
              StudyFort <span className="text-blue-600">3D</span>
            </div>
            <div className="text-[10.5px] font-semibold text-slate-500">
              {desktop ? 'Desktop v2.0' : 'Offline 3D Studio'}
            </div>
          </div>
        </button>
      </div>

      {/* Center: 4 Simple Clean Navigation Tabs */}
      <nav className="desktop-no-drag flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                tab.active
                  ? tab.activeClass
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${tab.id === 'hub' && tab.active ? 'fill-current' : ''}`} />
              <span>{tab.label}</span>
              {tab.id === 'progress' && weakSpotCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.2 tabular-nums text-[10px] font-extrabold ${
                    tab.active ? 'bg-white/25 text-white' : 'bg-rose-500 text-white'
                  }`}
                >
                  {weakSpotCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Right: Clean Resource Pills + Master Volume Slider + Info + Native Window Controls */}
      <div className="desktop-no-drag flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 tabular-nums text-xs font-extrabold text-amber-800">
          <Coins className="h-3.5 w-3.5 text-amber-500" />
          <span>{coins}</span>
        </div>

        <div
          className="hidden items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 tabular-nums text-xs font-extrabold text-orange-700 md:flex"
          title="Daily Study Streak"
        >
          <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
          <span>{Math.max(1, dailyStreak)}d</span>
        </div>

        <div
          className="hidden items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 lg:flex"
          title="100% Offline Desktop App — Zero Login or Paid AI APIs"
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          <span>Offline 3D</span>
        </div>

        {/* Volume Slider Popover + Mute Toggle */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowVol((v) => !v)}
            title="Audio Volume & Mute"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <VolIcon className={`h-4 w-4 ${muted ? 'text-slate-400' : 'text-slate-700'}`} />
          </button>

          {showVol && (
            <div className="animate-pop absolute right-0 top-10 z-50 flex w-52 items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xl">
              <button
                type="button"
                onClick={onToggleMute}
                className="rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-slate-200 cursor-pointer"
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
              <span className="w-8 text-right tabular-nums text-[11px] font-bold text-slate-600">
                {muted ? '0%' : `${Math.round(volume * 100)}%`}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenDisclosure}
          title="Cosmo Hacks 2026 AI & Credits Disclosure"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-blue-600 cursor-pointer"
        >
          <Info className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleFullscreen}
          title="Toggle Fullscreen (F11)"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          {winState.fullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>

        {desktop && (
          <div className="ml-0.5 flex items-center gap-0.5 border-l border-slate-200 pl-2">
            <button
              type="button"
              onClick={() => void desktop.minimize()}
              title="Minimize"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void desktop.toggleMaximize()}
              title={winState.maximized ? 'Restore' : 'Maximize'}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => void desktop.close()}
              title="Close StudyFort 3D"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-500 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
