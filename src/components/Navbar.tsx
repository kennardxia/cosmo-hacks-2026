import { useEffect, useState } from 'react';
import {
  BarChart3,
  Castle,
  Coins,
  Flame,
  Gamepad2,
  Info,
  Maximize2,
  Minimize2,
  Minus,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import type { AppView } from '../types';
import { computeRank } from '../config/subjects';

interface NavbarProps {
  view: AppView;
  xp: number;
  coins: number;
  dailyStreak: number;
  muted: boolean;
  weakSpotCount: number;
  onNavigate: (view: 'hub' | 'vault' | 'progress') => void;
  onToggleMute: () => void;
  onOpenDisclosure: () => void;
}

export function Navbar({
  view,
  xp,
  coins,
  dailyStreak,
  muted,
  weakSpotCount,
  onNavigate,
  onToggleMute,
  onOpenDisclosure,
}: NavbarProps) {
  const inGame = view === 'td-3d' || view === 'skytiles-3d' || view === 'bossraid-3d';
  const rank = computeRank(xp);
  const desktop = typeof window !== 'undefined' ? window.studyfortDesktop : undefined;
  const [winState, setWinState] = useState({ maximized: false, fullscreen: false });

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

  return (
    <header className="desktop-drag sticky top-0 z-40 flex h-[46px] shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0A1318]/96 px-3 backdrop-blur-md">
      {/* Left: Compact Brand + 3 Core Tabs */}
      <div className="desktop-no-drag flex items-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('hub')}
          className="flex items-center gap-2 text-left transition hover:opacity-90 cursor-pointer"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-400/50 bg-gradient-to-br from-[#1F7A4C] to-[#114B2F] text-white">
            <Castle className="h-4 w-4" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-display text-sm font-bold tracking-tight text-white">
              StudyFort
            </span>
            <span className="rounded bg-[#F5B731] px-1.5 py-0.2 font-mono text-[10px] font-extrabold text-[#11191E]">
              3D
            </span>
          </div>
        </button>

        <nav className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-0.5">
          <button
            type="button"
            onClick={() => onNavigate('hub')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
              view === 'hub' || inGame || view === 'recap'
                ? 'bg-[#22C55E] text-[#071D0F] shadow-[0_2px_0_#14532D]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>Play 3D</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('vault')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
              view === 'vault'
                ? 'bg-[#F5B731] text-[#1A1204] shadow-[0_2px_0_#9A5F0C]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>3D Vault</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('progress')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
              view === 'progress'
                ? 'bg-[#38BDF8] text-[#071A26] shadow-[0_2px_0_#0369A1]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Progress</span>
            {weakSpotCount > 0 && (
              <span className="rounded-full bg-[#EF5B3B] px-1.5 font-mono text-[10px] font-extrabold text-white">
                {weakSpotCount}
              </span>
            )}
          </button>
        </nav>
      </div>

      {/* Right: HUD Pills + Info + Audio + Native Window Controls */}
      <div className="desktop-no-drag flex items-center gap-1.5">
        <div className="flex items-center gap-1 rounded-lg border border-[#F5B731]/35 bg-[#F5B731]/15 px-2 py-1 font-mono text-xs font-extrabold text-[#FFD97D]">
          <Coins className="h-3.5 w-3.5 text-[#F5B731]" />
          <span>{coins}</span>
        </div>

        <div
          className="hidden items-center gap-1.5 rounded-lg border border-white/10 bg-white/6 px-2 py-1 text-xs font-bold text-slate-200 md:flex"
          title={`${rank.title} · ${xp} XP`}
        >
          <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
          <span>Lv.{rank.level}</span>
          {dailyStreak > 0 && (
            <span className="inline-flex items-center gap-0.5 border-l border-white/15 pl-1.5 text-[#FF9B85]">
              <Flame className="h-3.5 w-3.5 fill-[#EF5B3B] text-[#EF5B3B]" />
              {dailyStreak}d
            </span>
          )}
        </div>

        <div
          className="hidden items-center gap-1 rounded-lg border border-emerald-400/25 bg-emerald-500/12 px-2 py-1 text-[10px] font-bold text-emerald-300 lg:flex"
          title="100% Offline Desktop & 3D Engine"
        >
          <WifiOff className="h-3 w-3" />
          <span>{desktop ? 'Offline Desktop' : 'Offline 3D'}</span>
        </div>

        <button
          type="button"
          onClick={onOpenDisclosure}
          title="Cosmo Hacks 2026 AI & Credits Disclosure"
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/12 bg-white/6 text-slate-300 hover:bg-white/15 hover:text-[#F5B731] cursor-pointer"
        >
          <Info className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Unmute Audio' : 'Mute Audio'}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/12 bg-white/6 text-slate-200 hover:bg-white/15 cursor-pointer"
        >
          {muted ? (
            <VolumeX className="h-3.5 w-3.5 text-slate-400" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 text-[#F5B731]" />
          )}
        </button>

        <button
          type="button"
          onClick={handleFullscreen}
          title="Toggle Fullscreen (F11)"
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/12 bg-white/6 text-slate-200 hover:bg-white/15 cursor-pointer"
        >
          {winState.fullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>

        {desktop && (
          <div className="ml-1 flex items-center gap-0.5 border-l border-white/12 pl-1.5">
            <button
              type="button"
              onClick={() => void desktop.minimize()}
              title="Minimize"
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-white/12 hover:text-white cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void desktop.toggleMaximize()}
              title={winState.maximized ? 'Restore' : 'Maximize'}
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-white/12 hover:text-white cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => void desktop.close()}
              title="Close StudyFort 3D"
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-[#EF5B3B] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
