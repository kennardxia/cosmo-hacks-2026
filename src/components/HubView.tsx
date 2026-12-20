import {
  AlertTriangle,
  Atom,
  BookOpen,
  Castle,
  Coins,
  Cpu,
  Flame,
  Gamepad2,
  Move3d,
  Play,
  Shield,
  Sigma,
  Sparkles,
  Swords,
  Trophy,
  Zap,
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
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6">
      {/* HERO: LIVE INTERACTIVE 3D FLOATING ISLAND STAGE */}
      <section className="relative mb-6 h-[340px] sm:h-[400px] overflow-hidden rounded-3xl border-2 border-white/15 shadow-[0_18px_50px_rgba(0,0,0,0.5)]">
        <Hub3DCanvas skinId={progress.equippedSkin} subject={subject} />

        {/* Subtle bottom & left vignette for crisp overlay readability */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#091318]/85 via-[#091318]/30 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#091318]/90 to-transparent" />

        {/* Top-Right Interactive 3D Hint & Hero Skin Chip */}
        <div className="absolute top-3.5 right-3.5 flex flex-wrap items-center gap-2">
          <span className="hud-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-sky-200">
            <Move3d className="h-3.5 w-3.5 text-sky-300" />
            Drag to Orbit 3D Island
          </span>
          <button
            type="button"
            onClick={onOpenVault}
            className="hud-panel btn-game inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-[#FFD97D] hover:border-[#F5B731]/60 cursor-pointer"
          >
            <Shield className="h-3.5 w-3.5 text-[#F5B731]" />
            {skin.name} · Change 3D Hero
          </button>
        </div>

        {/* Left Hero Overlay */}
        <div className="pointer-events-none absolute inset-y-0 left-0 flex max-w-xl flex-col justify-between p-5 sm:p-8">
          <div>
            <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-950/70 px-3 py-1 text-xs font-bold text-emerald-300 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Cambridge Pathway · 300+ Randomised Questions · Real WebGL 3D
            </div>
            <h1 className="font-display text-3xl font-bold leading-tight text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.65)] sm:text-5xl">
              Play Real 3D Games.
              <span className="block text-[#F5B731]">Master Cambridge.</span>
            </h1>
            <p className="mt-2.5 max-w-md text-xs font-medium leading-relaxed text-slate-200 drop-shadow sm:text-sm">
              Command 3D fortress towers, smash glowing quiz gates at full sprint, or dash through
              a 3D monster arena—100% offline with instant save & unlockable 3D heroes.
            </p>
          </div>

          {/* Bottom Live Rank + Quick Launch Strip */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onLaunchGame('runner-3d')}
              className="btn-game inline-flex items-center gap-2 rounded-2xl border-2 border-[#FDE68A] bg-[#F5B731] px-5 py-2.5 font-display text-sm font-bold text-[#1A1204] shadow-[0_4px_0_#9A5F0C] hover:brightness-105 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Quick Play: Sky Runner 3D
            </button>

            <div className="hud-panel flex items-center gap-3 rounded-2xl px-3.5 py-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Lv.{rank.level} · {rank.title}
                </div>
                <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#F5B731]"
                    style={{ width: `${rank.pct}%` }}
                  />
                </div>
              </div>
              <div className="border-l border-white/10 pl-3 font-mono text-xs font-extrabold text-[#FFD97D]">
                <Trophy className="mr-1 inline h-3.5 w-3.5 text-[#F5B731]" />
                {progress.gamesWon} Wins
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STEP 1 & 2: COMPACT CAMBRIDGE LOADOUT DOCK */}
      <section className="hud-card mb-6 rounded-3xl p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-white sm:text-lg">
              Study Loadout — Pick Cambridge Year & Subject
            </h2>
            <p className="text-xs text-slate-400">
              {activeSyl.pathway} ({activeSyl.code}) · {activeSyl.coursebook}
            </p>
          </div>

          {/* Year Tier Pills */}
          <div className="inline-flex rounded-2xl border border-white/12 bg-[#0B1419] p-1">
            {YEAR_TIERS.map((tier) => {
              const active = tier.id === yearTier;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => onSelectYearTier(tier.id)}
                  className={`rounded-xl px-3 py-1.5 text-left transition cursor-pointer ${
                    active
                      ? 'bg-[#F5B731] text-[#1A1204] shadow-[0_2px_0_#9A5F0C]'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-extrabold">{tier.label}</div>
                  <div className={`text-[10px] font-semibold ${active ? 'text-[#3F2A06]' : 'text-slate-400'}`}>
                    {tier.pathwayName}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4 Locked Cambridge Subject Cards */}
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {SUBJECTS.map((s) => {
            const Icon = SUBJECT_ICONS[s.id];
            const stats = getPoolStats(getBuiltInPool(s.id, yearTier), progress);
            const pct = stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0;
            const syl = s.syllabuses[yearTier];
            const active = s.id === subject;

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSubject(s.id)}
                className={`group rounded-2xl border-2 p-3.5 text-left transition cursor-pointer ${
                  active
                    ? s.activeCardClass
                    : 'border-white/10 bg-[#0D171D] hover:border-white/25 hover:bg-[#122028]'
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15"
                    style={{ backgroundColor: `${s.accentHex}28`, color: s.accentHex }}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <span className="rounded-md border border-white/12 bg-black/30 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                    {syl.code}
                  </span>
                </div>
                <div className="font-display text-sm font-bold text-white sm:text-base">{s.name}</div>
                <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">{s.tagline}</div>
                <div className="mt-2.5">
                  <div className="mb-1 flex justify-between text-[10px] font-bold text-slate-400">
                    <span>Mastered</span>
                    <span className="font-mono text-slate-200">
                      {stats.mastered}/{stats.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${s.barClass} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* WEAK-SPOT TARGETED RETRY BANNER */}
      {weakSpots.length > 0 && (
        <section className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#EF5B3B]/45 bg-[#EF5B3B]/15 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EF5B3B] text-white">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-white">
                {weakSpots.length} Cambridge Weak Spot{weakSpots.length > 1 ? 's' : ''} Waiting for Rematch
              </div>
              <p className="text-xs text-[#FFC4B8]">
                Answer missed questions right 2× in a row inside any 3D game to clear & earn bonus XP + Coins!
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onLaunchGame('runner-3d', true)}
              className="btn-game rounded-xl bg-[#EF5B3B] px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_#991B1B] cursor-pointer"
            >
              Drill in Sky Runner 3D
            </button>
            <button
              type="button"
              onClick={() => onLaunchGame('arena-3d', true)}
              className="btn-game rounded-xl border border-[#EF5B3B]/60 bg-black/30 px-3.5 py-2 text-xs font-extrabold text-[#FFB09E] cursor-pointer"
            >
              Drill in Arena 3D
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: CHOOSE YOUR 3D GAME */}
      <section className="mb-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gamepad2 className="h-5 w-5 text-[#F5B731]" />
            <h2 className="font-display text-xl font-bold text-white">
              Choose Your 3D World — {activeSubject.name} · {activeYear.label}
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-400">
            All 3 games run live 60 FPS WebGL 3D & award Study Coins
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {/* GAME 1: BASTION 3D TOWER DEFENSE */}
          <div className="hud-card group flex flex-col justify-between overflow-hidden rounded-3xl transition hover:-translate-y-1 hover:border-[#22C55E]/60">
            <div>
              <div className="relative h-36 overflow-hidden bg-gradient-to-br from-[#195E38] via-[#2B8A50] to-[#0D2F24] p-5">
                <div className="absolute -right-6 -bottom-6 h-32 w-32 rounded-full bg-[#F5B731]/20 blur-2xl" />
                <div className="flex items-center justify-between">
                  <span className="rounded-lg border border-emerald-300/40 bg-black/35 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200">
                    3D Strategy · Orbit Cam
                  </span>
                  <Castle className="h-9 w-9 text-[#86EFAC] drop-shadow" />
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-white">Bastion 3D TD</h3>
                <p className="text-xs font-semibold text-emerald-100/90">
                  Best Wave: {progress.tdBestWave}/10 · {progress.tdMapsCleared.length}/3 Biomes Cleared
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs leading-relaxed text-slate-300">
                  Orbit & zoom across 3 sunlit 3D biomes (*Emerald Valley, Sunstone Gorge, Frostpeak*).
                  Click 3D stone pedestals to build & upgrade 4 towers, stop winged 3D Dragon Bosses,
                  and call down 3D Orbital Meteors!
                </p>
                <div className="mt-3.5 flex flex-wrap gap-1.5 text-[11px] font-bold text-slate-300">
                  <span className="rounded-lg bg-white/8 px-2 py-1">3 Biomes</span>
                  <span className="rounded-lg bg-white/8 px-2 py-1">4 Towers Lv3</span>
                  <span className="rounded-lg bg-white/8 px-2 py-1">3D Meteor</span>
                </div>
              </div>
            </div>
            <div className="p-5 pt-0">
              <button
                type="button"
                onClick={() => onLaunchGame('td-3d')}
                className="btn-game flex w-full items-center justify-center gap-2 rounded-2xl bg-[#22C55E] px-4 py-3 font-display text-sm font-bold text-[#072011] shadow-[0_4px_0_#15803D] hover:brightness-105 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Launch Bastion 3D TD
              </button>
            </div>
          </div>

          {/* GAME 2: SKY RUNNER 3D (QUIZ GATES) */}
          <div className="hud-card group flex flex-col justify-between overflow-hidden rounded-3xl transition hover:-translate-y-1 hover:border-[#F5B731]/65">
            <div>
              <div className="relative h-36 overflow-hidden bg-gradient-to-br from-[#0F5288] via-[#1C7EC2] to-[#D98218] p-5">
                <div className="absolute -right-6 -bottom-6 h-32 w-32 rounded-full bg-[#FDE047]/30 blur-2xl" />
                <div className="flex items-center justify-between">
                  <span className="rounded-lg border border-amber-200/45 bg-black/35 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                    3D Action Runner · Zero Pause
                  </span>
                  <Zap className="h-9 w-9 text-[#FDE047] drop-shadow" />
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-white">Sky Runner 3D</h3>
                <p className="text-xs font-semibold text-amber-100/95">
                  High Score: {progress.runnerBestScore.toLocaleString()} pts
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs leading-relaxed text-slate-300">
                  Sprint down a floating 4-lane 3D sky highway! Use <kbd className="rounded bg-white/15 px-1 font-mono text-[10px]">A/D</kbd> to weave,{' '}
                  <kbd className="rounded bg-white/15 px-1 font-mono text-[10px]">Space</kbd> to leap over barriers, scoop spinning 3D coins,
                  and smash straight through the glowing <strong className="text-amber-300">A / B / C / D</strong> Answer Gate!
                </p>
                <div className="mt-3.5 flex flex-wrap gap-1.5 text-[11px] font-bold text-slate-300">
                  <span className="rounded-lg bg-white/8 px-2 py-1">4 Lanes + Jump</span>
                  <span className="rounded-lg bg-white/8 px-2 py-1">Turbo Smash</span>
                  <span className="rounded-lg bg-white/8 px-2 py-1">10 Sky Zones</span>
                </div>
              </div>
            </div>
            <div className="p-5 pt-0">
              <button
                type="button"
                onClick={() => onLaunchGame('runner-3d')}
                className="btn-game flex w-full items-center justify-center gap-2 rounded-2xl bg-[#F5B731] px-4 py-3 font-display text-sm font-bold text-[#1A1204] shadow-[0_4px_0_#9A5F0C] hover:brightness-105 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Launch Sky Runner 3D
              </button>
            </div>
          </div>

          {/* GAME 3: ARENA SURVIVORS 3D */}
          <div className="hud-card group flex flex-col justify-between overflow-hidden rounded-3xl transition hover:-translate-y-1 hover:border-[#EF5B3B]/65">
            <div>
              <div className="relative h-36 overflow-hidden bg-gradient-to-br from-[#8E2A1B] via-[#C84B31] to-[#3B1D14] p-5">
                <div className="absolute -right-6 -bottom-6 h-32 w-32 rounded-full bg-[#F97316]/30 blur-2xl" />
                <div className="flex items-center justify-between">
                  <span className="rounded-lg border border-orange-200/45 bg-black/35 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-orange-200">
                    3D Action-RPG · WASD + Dash
                  </span>
                  <Swords className="h-9 w-9 text-[#FDBA74] drop-shadow" />
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-white">
                  Arena Survivors 3D
                </h3>
                <p className="text-xs font-semibold text-orange-100/95">
                  Best Score: {progress.arenaBestScore.toLocaleString()} pts · Boss: {activeSubject.bossName}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs leading-relaxed text-slate-300">
                  Run freely in 360° across a 3D colosseum with <kbd className="rounded bg-white/15 px-1 font-mono text-[10px]">WASD</kbd> &{' '}
                  <kbd className="rounded bg-white/15 px-1 font-mono text-[10px]">Space</kbd> Dash! Collect XP gems & Knowledge Shrines to answer
                  Cambridge questions and forge 3D Orbiting Fire Blades, Triple Bolts & Storm Auras!
                </p>
                <div className="mt-3.5 flex flex-wrap gap-1.5 text-[11px] font-bold text-slate-300">
                  <span className="rounded-lg bg-white/8 px-2 py-1">360° Movement</span>
                  <span className="rounded-lg bg-white/8 px-2 py-1">3D Power-Ups</span>
                  <span className="rounded-lg bg-white/8 px-2 py-1">Final 3D Boss</span>
                </div>
              </div>
            </div>
            <div className="p-5 pt-0">
              <button
                type="button"
                onClick={() => onLaunchGame('arena-3d')}
                className="btn-game flex w-full items-center justify-center gap-2 rounded-2xl bg-[#EF5B3B] px-4 py-3 font-display text-sm font-bold text-white shadow-[0_4px_0_#991B1B] hover:brightness-105 cursor-pointer"
              >
                <Flame className="h-4 w-4" />
                Launch Arena Survivors 3D
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM COIN VAULT PROMO BAR */}
      <section className="hud-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5B731]/20 text-[#F5B731]">
            <Coins className="h-6 w-6" />
          </div>
          <div>
            <div className="font-display text-sm font-bold text-white">
              3D Hero Vault — {progress.unlockedSkins.length}/6 Skins Unlocked ({progress.coins} Study Coins)
            </div>
            <p className="text-xs text-slate-400">
              Earn Study Coins from every Cambridge answer & game run to unlock new 3D heroes playable across every 3D world!
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenVault}
          className="btn-game inline-flex items-center gap-1.5 rounded-xl border border-[#F5B731]/50 bg-[#F5B731]/20 px-4 py-2 text-xs font-extrabold text-[#FFD97D] hover:bg-[#F5B731]/30 cursor-pointer"
        >
          <Shield className="h-4 w-4" />
          Open 3D Hero Vault
        </button>
      </section>
    </div>
  );
}
