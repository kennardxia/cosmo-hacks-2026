import { useEffect, useState } from 'react';
import {
  BarChart3,
  Castle,
  Coins,
  Flame,
  Info,
  Maximize2,
  Minimize2,
  Minus,
  Play,
  Shield,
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

  const playActive = view === 'hub' || inGame || view === 'recap';

  return (
    <header className="desktop-drag sticky top-0 z-40 flex h-[48px] shrink-0 items-center justify-between gap-2 border-b border-[#D7A647]/30 bg-gradient-to-b from-[#172933] to-[#112028] px-3 shadow-[0_3px_14px_rgba(0,0,0,0.45)]">
      {/* Left: Refined Game Studio Emblem + Underlined Tab Bar (Matches Reference Mockups!) */}
      <div className="desktop-no-drag flex h-full items-center gap-4">
        <button
          type="button"
          onClick={() => onNavigate('hub')}
          className="flex items-center gap-2.5 text-left transition hover:opacity-95 cursor-pointer"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5B860]/60 bg-gradient-to-b from-[#23433B] to-[#132924] text-[#F5C451] shadow-inner">
            <Castle className="h-4.5 w-4.5" />
          </div>
          <div className="leading-tight">
            <div className="font-display text-[15px] font-bold tracking-tight text-[#F6F3EA]">
              StudyFort <span className="text-[#F5C451]">3D</span>
            </div>
            <div className="text-[10px] font-semibold text-slate-400">
              {desktop ? 'Desktop v2.0' : 'Offline 3D Studio'}
            </div>
          </div>
        </button>

        <div className="h-6 w-px bg-white/10" />

        <nav className="flex h-full items-stretch gap-1">
          <button
            type="button"
            onClick={() => onNavigate('hub')}
            className={`relative flex items-center gap-1.5 px-3.5 text-xs font-bold transition cursor-pointer ${
              playActive
                ? 'bg-gradient-to-t from-[#F5C451]/16 to-transparent text-[#FCE38A]'
                : 'text-slate-300 hover:bg-white/6 hover:text-white'
            }`}
          >
            <Play className={`h-3.5 w-3.5 ${playActive ? 'fill-[#F5C451] text-[#F5C451]' : ''}`} />
            <span>Play 3D</span>
            {playActive && (
              <span className="absolute inset-x-1 bottom-0 h-[3px] rounded-t-full bg-gradient-to-r from-[#D49123] via-[#FCE38A] to-[#D49123]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('vault')}
            className={`relative flex items-center gap-1.5 px-3.5 text-xs font-bold transition cursor-pointer ${
              view === 'vault'
                ? 'bg-gradient-to-t from-[#F5C451]/16 to-transparent text-[#FCE38A]'
                : 'text-slate-300 hover:bg-white/6 hover:text-white'
            }`}
          >
            <Shield className={`h-3.5 w-3.5 ${view === 'vault' ? 'text-[#F5C451]' : ''}`} />
            <span>3D Vault</span>
            {view === 'vault' && (
              <span className="absolute inset-x-1 bottom-0 h-[3px] rounded-t-full bg-gradient-to-r from-[#D49123] via-[#FCE38A] to-[#D49123]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('progress')}
            className={`relative flex items-center gap-1.5 px-3.5 text-xs font-bold transition cursor-pointer ${
              view === 'progress'
                ? 'bg-gradient-to-t from-[#38BDF8]/16 to-transparent text-[#7DD3FC]'
                : 'text-slate-300 hover:bg-white/6 hover:text-white'
            }`}
          >
            <BarChart3 className={`h-3.5 w-3.5 ${view === 'progress' ? 'text-[#38BDF8]' : ''}`} />
            <span>Progress</span>
            {weakSpotCount > 0 && (
              <span className="rounded-full bg-[#EF5B3B] px-1.5 py-0.2 tabular-nums text-[10px] font-extrabold text-white">
                {weakSpotCount}
              </span>
            )}
            {view === 'progress' && (
              <span className="absolute inset-x-1 bottom-0 h-[3px] rounded-t-full bg-gradient-to-r from-[#0284C7] via-[#7DD3FC] to-[#0284C7]" />
            )}
          </button>
        </nav>
      </div>

      {/* Right: Sculpted Resource Pills + Utility Icons + Native Window Controls */}
      <div className="desktop-no-drag flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-full border border-[#D7A647]/45 bg-[#0D1A21] px-2.5 py-1 tabular-nums text-xs font-extrabold text-[#FCE38A] shadow-inner">
          <Coins className="h-3.5 w-3.5 text-[#F5C451]" />
          <span>{coins}</span>
        </div>

        <div
          className="hidden items-center gap-1.5 rounded-full border border-white/14 bg-[#0D1A21] px-2.5 py-1 tabular-nums text-xs font-bold text-slate-200 md:flex"
          title={`${rank.title} · ${xp} XP`}
        >
          <span className="text-[#FCE38A]">Lv.{rank.level}</span>
          <span className="text-white/20">·</span>
          <span className="inline-flex items-center gap-0.5 text-[#FFA68A]">
            <Flame className="h-3.5 w-3.5 fill-[#F97316] text-[#F97316]" />
            {Math.max(1, dailyStreak)}d
          </span>
        </div>

        <div
          className="hidden items-center gap-1.5 rounded-full border border-emerald-400/30 bg-[#102624] px-2.5 py-1 text-[11px] font-bold text-emerald-300 lg:flex"
          title="100% Offline Desktop & 3D Engine"
        >
          <WifiOff className="h-3 w-3" />
          <span>Offline 3D</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenDisclosure}
            title="Cosmo Hacks 2026 AI & Credits Disclosure"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/12 bg-[#0E1C24] text-slate-300 hover:border-[#D7A647]/50 hover:text-[#FCE38A] cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/12 bg-[#0E1C24] text-slate-200 hover:border-[#D7A647]/50 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#F5C451]" />
            )}
          </button>

          <button
            type="button"
            onClick={handleFullscreen}
            title="Toggle Fullscreen (F11)"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/12 bg-[#0E1C24] text-slate-200 hover:border-[#D7A647]/50 cursor-pointer"
          >
            {winState.fullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {desktop && (
          <div className="ml-0.5 flex items-center gap-0.5 border-l border-white/12 pl-1.5">
            <button
              type="button"
              onClick={() => void desktop.minimize()}
              title="Minimize"
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void desktop.toggleMaximize()}
              title={winState.maximized ? 'Restore' : 'Maximize'}
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => void desktop.close()}
              title="Close StudyFort 3D"
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-[#DC2626] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
