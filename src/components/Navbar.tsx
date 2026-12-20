import { BarChart3, Castle, FolderPlus, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppView } from '../types';

interface NavbarProps {
  view: AppView;
  muted: boolean;
  weakSpotCount: number;
  onNavigate: (view: AppView) => void;
  onToggleMute: () => void;
}

export function Navbar({
  view,
  muted,
  weakSpotCount,
  onNavigate,
  onToggleMute,
}: NavbarProps) {
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  const navBtn = (target: AppView, label: string, icon: React.ReactNode, badge?: number) => {
    const active = view === target;
    return (
      <button
        type="button"
        onClick={() => onNavigate(target)}
        className={`relative inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm cursor-pointer ${
          active
            ? 'bg-slate-800 text-white border border-slate-600/80'
            : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
        }`}
      >
        {icon}
        <span className="hidden sm:inline">{label}</span>
        {badge !== undefined && badge > 0 && (
          <span className="ml-0.5 rounded-full bg-rose-500/25 px-1.5 py-0.2 font-mono text-[10px] font-bold text-rose-300 border border-rose-400/35">
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0B1020]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('hub')}
          className="flex items-center gap-2.5 text-left transition hover:opacity-90 cursor-pointer"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-400/20 to-sky-500/15 text-amber-300">
            <Castle className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-base font-bold leading-none text-white sm:text-lg">
              StudyFort
            </p>
            <p className="mt-0.5 text-[10px] font-medium tracking-wide text-slate-400">
              Offline Study Game Hub
            </p>
          </div>
        </button>

        <nav className="flex items-center gap-1 sm:gap-1.5">
          {navBtn('hub', 'Play', <Castle className="h-4 w-4" />)}
          {navBtn('decks', 'Custom Decks', <FolderPlus className="h-4 w-4" />)}
          {navBtn('progress', 'Progress', <BarChart3 className="h-4 w-4" />, weakSpotCount)}
        </nav>

        <div className="flex items-center gap-2">
          <span
            className={`hidden items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold md:inline-flex ${
              online
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/35 bg-amber-500/15 text-amber-200'
            }`}
            title="StudyFort works fully offline via Service Worker & localStorage"
          >
            {online ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {online ? 'Offline Ready' : 'Offline Mode'}
          </span>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/80 text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer"
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={muted ? 'Unmute SFX' : 'Mute SFX'}
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
