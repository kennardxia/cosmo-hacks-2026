import { BarChart3, Castle, Coins, Flame, Gamepad2, Shield, Sparkles, Volume2, VolumeX, WifiOff } from 'lucide-react';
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
}: NavbarProps) {
  const inGame = view === 'td-3d' || view === 'runner-3d' || view === 'arena-3d';
  const rank = computeRank(xp);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B1419]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('hub')}
          className="flex items-center gap-2.5 text-left transition hover:opacity-90 cursor-pointer"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#34D399]/60 bg-gradient-to-br from-[#1F7A4C] to-[#114B2F] text-white shadow-[0_3px_0_#0A2E1C]">
            <Castle className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-lg font-bold tracking-tight text-white">
                StudyFort
              </span>
              <span className="rounded-md bg-[#F5B731] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#11191E]">
                3D
              </span>
            </div>
            <div className="hidden text-[11px] font-medium text-slate-400 sm:block">
              Cambridge 3D Game World
            </div>
          </div>
        </button>

        {/* Core Navigation */}
        <nav className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
          <button
            type="button"
            onClick={() => onNavigate('hub')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm cursor-pointer ${
              view === 'hub' || inGame || view === 'recap'
                ? 'bg-[#22C55E] text-[#081A10] shadow-[0_2px_0_#14532D]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Gamepad2 className="h-4 w-4" />
            <span>Play 3D</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('vault')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm cursor-pointer ${
              view === 'vault'
                ? 'bg-[#F5B731] text-[#1A1204] shadow-[0_2px_0_#9A5F0C]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Shield className="h-4 w-4" />
            <span className="hidden sm:inline">3D Vault</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('progress')}
            className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm cursor-pointer ${
              view === 'progress'
                ? 'bg-[#38BDF8] text-[#071A26] shadow-[0_2px_0_#0369A1]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Progress</span>
            {weakSpotCount > 0 && (
              <span className="rounded-full bg-[#EF5B3B] px-1.5 py-0.2 font-mono text-[10px] font-extrabold text-white">
                {weakSpotCount}
              </span>
            )}
          </button>
        </nav>

        {/* Right HUD Pills */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-[#F5B731]/35 bg-[#F5B731]/15 px-2.5 py-1.5 font-mono text-xs font-extrabold text-[#FFD97D]">
            <Coins className="h-3.5 w-3.5 text-[#F5B731]" />
            <span>{coins}</span>
          </div>

          <div
            className="hidden items-center gap-2 rounded-xl border border-white/12 bg-white/6 px-2.5 py-1.5 text-xs font-bold text-slate-200 md:flex"
            title={`${rank.title} · ${xp} XP`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span>Lv.{rank.level}</span>
            {dailyStreak > 0 && (
              <>
                <span className="text-slate-600">·</span>
                <span className="inline-flex items-center gap-0.5 text-[#FF9B85]">
                  <Flame className="h-3.5 w-3.5 fill-[#EF5B3B] text-[#EF5B3B]" />
                  {dailyStreak}d
                </span>
              </>
            )}
          </div>

          <div
            className="hidden items-center gap-1 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 lg:flex"
            title="100% Offline WebGL 3D Engine"
          >
            <WifiOff className="h-3.5 w-3.5" />
            <span>Offline 3D</span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-slate-200 transition hover:bg-white/15 cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-[#F5B731]" />}
          </button>
        </div>
      </div>
    </header>
  );
}
