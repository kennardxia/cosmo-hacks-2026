import {
  AlertTriangle,
  Atom,
  BookOpen,
  Castle,
  Cpu,
  Crown,
  Flame,
  Grid2x2,
  Move3d,
  Play,
  Shield,
  Sigma,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import type { GameModeId, PlayerProgress, SubjectId, YearTierId } from '../types';
import {
  SUBJECT_MAP,
  SUBJECTS,
  YEAR_TIER_MAP,
  YEAR_TIERS,
  computeRank,
} from '../config/subjects';
import { HERO_SKIN_MAP } from '../config/skins';
import { BUILT_IN_QUESTIONS, getBuiltInPool } from '../data';
import { getPoolStats, getWeakSpotQuestions } from '../utils/storage';
import { Hub3DCanvas } from './Hub3DCanvas';

interface HubViewProps {
  subject: SubjectId;
  yearTier: YearTierId;
  progress: PlayerProgress;
  onSelectSubject: (subject: SubjectId) => void;
  onSelectYearTier: (tier: YearTierId) => void;
  onLaunchGame: (mode: GameModeId, weakSpotOnly?: boolean) => void;
  onOpenVault: () => void;
}

const SUBJECT_ICONS: Record<SubjectId, typeof BookOpen> = {
  english: BookOpen,
  math: Sigma,
  science: Atom,
  cs: Cpu,
};

export function HubView({
  subject,
  yearTier,
  progress,
  onSelectSubject,
  onSelectYearTier,
  onLaunchGame,
  onOpenVault,
}: HubViewProps) {
  const rank = computeRank(progress.xp);
  const weakSpots = getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress);
  const activeSubject = SUBJECT_MAP[subject];
  const activeYear = YEAR_TIER_MAP[yearTier];
  const activeSyl = activeSubject.syllabuses[yearTier];
  const skin = HERO_SKIN_MAP[progress.equippedSkin];

  return (
    <div className="relative h-[calc(100vh-46px)] w-full overflow-hidden">
      {/* FULL-VIEWPORT LIVE 3D FLOATING KINGDOM CANVAS (100% OF WINDOW!) */}
      <Hub3DCanvas skinId={progress.equippedSkin} subject={subject} />

      {/* Subtle edge gradients so floating HUD stays razor-sharp without darkening the bright 3D island */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#091318]/75 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#091318]/92 via-[#091318]/45 to-transparent" />

      {/* TOP FLOATING BAR: CAMBRIDGE LOADOUT (LEFT) + HERO & ORBIT CHIPS (RIGHT) */}
      <div className="pointer-events-none absolute inset-x-4 top-3.5 flex flex-wrap items-start justify-between gap-3">
        {/* Left: Compact Cambridge Year & Subject Loadout Dock */}
        <div className="pointer-events-auto hud-panel max-w-2xl rounded-2xl p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-[#F5B731]/20 px-2 py-0.5 font-mono text-[11px] font-extrabold text-[#FFD97D]">
                {activeYear.pathwayName} {activeSubject.shortName} {activeSyl.code}
              </span>
              <span
                className="hidden max-w-[260px] truncate text-[11px] font-medium text-slate-300 sm:inline"
                title={activeSyl.coursebook}
              >
                {activeSyl.coursebook}
              </span>
            </div>

            {/* Year Tier Switcher */}
            <div className="inline-flex rounded-lg border border-white/12 bg-black/35 p-0.5">
              {YEAR_TIERS.map((tier) => {
                const active = tier.id === yearTier;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => onSelectYearTier(tier.id)}
                    title={`${tier.label} · ${tier.pathwayName}`}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold transition cursor-pointer ${
                      active
                        ? 'bg-[#F5B731] text-[#1A1204]'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {tier.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Locked Cambridge Subject Chips */}
          <div className="grid grid-cols-4 gap-1.5">
            {SUBJECTS.map((s) => {
              const Icon = SUBJECT_ICONS[s.id];
              const stats = getPoolStats(getBuiltInPool(s.id, yearTier), progress);
              const pct = stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0;
              const active = s.id === subject;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectSubject(s.id)}
                  title={`${s.name} (${s.syllabuses[yearTier].code}) — ${s.tagline}`}
                  className={`rounded-xl border px-2.5 py-1.5 text-left transition cursor-pointer ${
                    active
                      ? s.activeCardClass
                      : 'border-white/10 bg-black/25 hover:border-white/25 hover:bg-white/8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: s.accentHex }} />
                    <span className="font-mono text-[10px] font-bold text-slate-300">
                      {stats.mastered}/{stats.total}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate font-display text-xs font-bold text-white">
                    {s.name}
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${s.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Rank, 3D Hero Vault Button & Orbit Hint */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <span className="hud-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-sky-200">
              <Move3d className="h-3.5 w-3.5 text-sky-300" />
              Drag to Orbit 3D Island
            </span>
            <button
              type="button"
              onClick={onOpenVault}
              className="hud-panel btn-game inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-[#FFD97D] hover:border-[#F5B731]/65 cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5 text-[#F5B731]" />
              {skin.name} · 3D Vault ({progress.unlockedSkins.length}/6)
            </button>
          </div>

          <div className="hud-panel flex items-center gap-3 rounded-2xl px-3.5 py-2">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
                <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
                Lv.{rank.level} · {rank.title}
              </div>
              <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-full bg-white/12">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#F5B731]"
                  style={{ width: `${rank.pct}%` }}
                />
              </div>
            </div>
            <div className="border-l border-white/12 pl-3 font-mono text-xs font-extrabold text-[#FFD97D]">
              <Trophy className="mr-1 inline h-3.5 w-3.5 text-[#F5B731]" />
              {progress.gamesWon}
            </div>
          </div>

          {weakSpots.length > 0 && (
            <button
              type="button"
              onClick={() => onLaunchGame('skytiles-3d', true)}
              className="btn-game inline-flex items-center gap-2 rounded-xl border-2 border-[#EF5B3B]/70 bg-[#2C100C]/90 px-3 py-1.5 text-xs font-extrabold text-[#FFB09E] shadow-lg hover:bg-[#3B1510] cursor-pointer"
              title="Drill missed Cambridge questions until answered correctly 2x in a row"
            >
              <AlertTriangle className="h-4 w-4 text-[#EF5B3B]" />
              {weakSpots.length} Weak Spot{weakSpots.length > 1 ? 's' : ''} — Quick Rematch
            </button>
          )}
        </div>
      </div>

      {/* BOTTOM FLOATING STUDIO GAME LAUNCHER DOCK (3 CORE 3D GAMES) */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4">
        <div className="mx-auto grid max-w-6xl gap-3 md:grid-cols-3">
          {/* GAME 1: BASTION 3D TOWER DEFENSE */}
          <div className="pointer-events-auto hud-panel group flex items-center justify-between gap-3 rounded-2xl border-emerald-400/35 p-3.5 transition hover:-translate-y-1 hover:border-emerald-400/75">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-emerald-400/50 bg-gradient-to-br from-[#1F7A4C] to-[#0F3D26] text-[#86EFAC] shadow-inner">
                <Castle className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate font-display text-base font-bold text-white">
                    Bastion 3D TD
                  </h2>
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.2 font-mono text-[10px] font-extrabold text-emerald-300">
                    3 Biomes
                  </span>
                </div>
                <p className="truncate text-[11px] text-slate-300">
                  Orbit cam · 4 Sculta towers · 3D Meteor
                </p>
                <div className="mt-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  Best: Wave {progress.tdBestWave}/10 · {progress.tdMapsCleared.length}/3 cleared
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onLaunchGame('td-3d')}
              className="btn-game flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#22C55E] px-4 font-display text-xs font-bold text-[#072011] shadow-[0_4px_0_#15803D] hover:brightness-105 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Play
            </button>
          </div>

          {/* GAME 2: SKYTILES 3D: QUIZ DROP (NEW!) */}
          <div className="pointer-events-auto hud-panel group flex items-center justify-between gap-3 rounded-2xl border-sky-400/40 p-3.5 transition hover:-translate-y-1 hover:border-sky-300/80">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-sky-300/50 bg-gradient-to-br from-[#0284C7] to-[#0C4A6E] text-[#BAE6FD] shadow-inner">
                <Grid2x2 className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate font-display text-base font-bold text-white">
                    SkyTiles 3D
                  </h2>
                  <span className="rounded bg-sky-500/25 px-1.5 py-0.2 font-mono text-[10px] font-extrabold text-sky-200">
                    8-Player
                  </span>
                </div>
                <p className="truncate text-[11px] text-slate-300">
                  WASD + Jump · Survive 8 Quiz Drops
                </p>
                <div className="mt-0.5 font-mono text-[10px] font-bold text-sky-300">
                  Best: {progress.skyTilesBestScore.toLocaleString()} pts ·{' '}
                  <Crown className="inline h-3 w-3 text-[#F5B731]" /> {progress.skyTilesWins}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onLaunchGame('skytiles-3d')}
              className="btn-game flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#38BDF8] px-4 font-display text-xs font-bold text-[#071D2B] shadow-[0_4px_0_#0369A1] hover:brightness-105 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Play
            </button>
          </div>

          {/* GAME 3: BOSS RAID 3D: RELIC DUEL (NEW!) */}
          <div className="pointer-events-auto hud-panel group flex items-center justify-between gap-3 rounded-2xl border-[#EF5B3B]/45 p-3.5 transition hover:-translate-y-1 hover:border-[#EF5B3B]/85">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#EF5B3B]/55 bg-gradient-to-br from-[#C84B31] to-[#6B1D12] text-[#FDBA74] shadow-inner">
                <Swords className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate font-display text-base font-bold text-white">
                    Boss Raid 3D
                  </h2>
                  <span className="rounded bg-[#EF5B3B]/25 px-1.5 py-0.2 font-mono text-[10px] font-extrabold text-[#FFB09E]">
                    3 Phases
                  </span>
                </div>
                <p className="truncate text-[11px] text-slate-300">
                  1v1 vs {activeSubject.bossName} · Dash + Crits
                </p>
                <div className="mt-0.5 font-mono text-[10px] font-bold text-[#FF9B85]">
                  Best: {progress.bossRaidBestScore.toLocaleString()} pts ·{' '}
                  <Flame className="inline h-3 w-3 text-[#F5B731]" /> {progress.bossRaidDefeated.length}/4 Bosses
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onLaunchGame('bossraid-3d')}
              className="btn-game flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#EF5B3B] px-4 font-display text-xs font-bold text-white shadow-[0_4px_0_#991B1B] hover:brightness-105 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Play
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
