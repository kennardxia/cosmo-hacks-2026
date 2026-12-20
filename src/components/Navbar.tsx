import { BarChart3, Castle, Flame, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppView } from '../types';
import { computeRank } from '../config/subjects';

interface NavbarProps {
  view: AppView;
  xp: number;
  dailyStreak: number;
  muted: boolean;
  weakSpotCount: number;
  onNavigate: (view: AppView) => void;
  onToggleMute: () => void;
}

export function Navbar({
  view,
  xp,
  dailyStreak,
  muted,
  weakSpotCount,
  onNavigate,
  onToggleMute,
}: NavbarProps) {
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const rank = computeRank(xp);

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
        className={`btn-chunky inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold transition sm:text-sm cursor-pointer ${
          active
            ? 'border-[#135032] bg-[#1F7A4C] text-white shadow-[0_3px_0_#135032]'
            : 'border-transparent bg-transparent text-[#5A5243] hover:border-[#D7C9AE] hover:bg-[#FAF5EA] hover:text-[#1C241E]'
        }`}
      >
        {icon}
        <span>{label}</span>
        {badge !== undefined && badge > 0 && (
          <span
            className={`ml-0.5 rounded-full px-1.5 py-0.2 font-mono text-[10px] font-extrabold ${
              active ? 'bg-white text-[#C84B31]' : 'bg-[#FBEAE4] text-[#9E3520] border border-[#E7B5A5]'
            }`}
          >
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b-2 border-[#D7C9AE] bg-[#FFFDF8]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('hub')}
          className="flex items-center gap-2.5 text-left transition hover:opacity-90 cursor-pointer"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#135032] bg-[#1F7A4C] text-[#F7C948] shadow-[0_3px_0_#135032]">
            <Castle className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-lg font-bold leading-none text-[#1C241E]">StudyFort</p>
            <p className="mt-0.5 text-[11px] font-bold text-[#7B6F5B]">Cambridge Study Kingdom</p>
          </div>
        </button>

        <nav className="flex items-center gap-1.5">
          {navBtn('hub', 'Play', <Castle className="h-4 w-4" />)}
          {navBtn('progress', 'Progress', <BarChart3 className="h-4 w-4" />, weakSpotCount)}
        </nav>

        <div className="flex items-center gap-2">
          <div
            className="hidden items-center gap-2 rounded-xl border-2 border-[#E7C677] bg-[#FEF3D9] px-2.5 py-1 text-xs font-extrabold text-[#9A5F0C] md:inline-flex"
            title={`${rank.title} — ${xp} XP`}
          >
            <span>Lv.{rank.level}</span>
            <span className="text-[#C4A564]">·</span>
            <span className="font-mono">{xp} XP</span>
            {dailyStreak > 0 && (
              <>
                <span className="text-[#C4A564]">·</span>
                <span className="inline-flex items-center gap-0.5 text-[#C84B31]">
                  <Flame className="h-3.5 w-3.5 fill-[#C84B31]" />
                  {dailyStreak}d
                </span>
              </>
            )}
          </div>

          <span
            className={`hidden items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold lg:inline-flex ${
              online
                ? 'border-[#9CD5B6] bg-[#E3F5EB] text-[#145333]'
                : 'border-[#E7C677] bg-[#FEF3D9] text-[#9A5F0C]'
            }`}
            title="Auto-saves locally & works fully offline"
          >
            {online ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {online ? 'Offline Ready' : 'Offline Mode'}
          </span>

          <button
            type="button"
            onClick={onToggleMute}
            className="btn-chunky flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#D7C9AE] bg-[#FAF5EA] text-[#3B3226] hover:bg-[#EDE4D2] cursor-pointer"
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={muted ? 'Unmute SFX' : 'Mute SFX'}
          >
            {muted ? <VolumeX className="h-4 w-4 text-[#C84B31]" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
