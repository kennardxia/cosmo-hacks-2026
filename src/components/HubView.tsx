import { useState } from 'react';
import {
  AlertTriangle,
  Atom,
  BookOpen,
  Castle,
  Cpu,
  Gamepad2,
  Grid2x2,
  GraduationCap,
  Move3d,
  Pause,
  Play,
  RotateCw,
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
import { LauncherShowcase3D } from './LauncherShowcase3D';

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

const ANIM_TABS: { id: 'idle' | 'run' | 'jump' | 'attack' | 'hit'; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'run', label: 'Run' },
  { id: 'jump', label: 'Jump' },
  { id: 'attack', label: 'Attack' },
  { id: 'hit', label: 'Hit' },
];

export function HubView({
  subject,
  yearTier,
  progress,
  onSelectSubject,
  onSelectYearTier,
  onLaunchGame,
  onOpenVault,
}: HubViewProps) {
  const [selectedMode, setSelectedMode] = useState<GameModeId>('td-3d');
  const [previewClip, setPreviewClip] = useState<'idle' | 'run' | 'jump' | 'attack' | 'hit'>('idle');
  const [clipNonce, setClipNonce] = useState(0);
  const [autoSpin, setAutoSpin] = useState(true);

  const rank = computeRank(progress.xp);
  const weakSpots = getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress);
  const activeSubject = SUBJECT_MAP[subject];
  const activeYear = YEAR_TIER_MAP[yearTier];
  const activeSyl = activeSubject.syllabuses[yearTier];
  const skin = HERO_SKIN_MAP[progress.equippedSkin];

  const gameModes: {
    id: GameModeId;
    title: string;
    tag: string;
    accent: string;
    borderActive: string;
    btnClass: string;
    icon: typeof Castle;
    summary: string;
    record: string;
    controls: string;
    stageLabel: string;
  }[] = [
    {
      id: 'td-3d',
      title: 'Bastion 3D Tower Defense',
      tag: '3 Biomes · 10 Waves',
      accent: '#22C55E',
      borderActive: 'border-[#22C55E] bg-[#22C55E]/14 shadow-[0_0_24px_rgba(34,197,94,0.22)]',
      btnClass: 'bg-[#22C55E] text-[#072011] shadow-[0_4px_0_#15803D]',
      icon: Castle,
      summary:
        'Build 4 sculpted towers across floating cliff islands, orbit 360°, stop the Winged Dragon Boss, and rain 3-Crystal Orbital Meteors.',
      record: `Best: Wave ${progress.tdBestWave}/10 · ${progress.tdMapsCleared.length}/3 Biomes`,
      controls: 'Click Pedestals · Right-Drag Orbit · [G] Quiz Gold · [M] Meteor',
      stageLabel: 'Live Sculta Fortress + Flapping BoneDry Dragon',
    },
    {
      id: 'skytiles-3d',
      title: 'SkyTiles 3D: Quiz Drop',
      tag: '8-Player Sky Survival',
      accent: '#38BDF8',
      borderActive: 'border-[#38BDF8] bg-[#38BDF8]/14 shadow-[0_0_24px_rgba(56,189,248,0.22)]',
      btnClass: 'bg-[#38BDF8] text-[#071D2B] shadow-[0_4px_0_#0369A1]',
      icon: Grid2x2,
      summary:
        'Sprint and jump onto A/B/C/D sky tiles against 7 animated AI rivals before wrong tiles shatter and drop everyone into the clouds!',
      record: `High Score: ${progress.skyTilesBestScore.toLocaleString()} · ${progress.skyTilesWins} Crowns`,
      controls: 'WASD / Arrows Move · Space Jump · [F] 50/50 Hint Perk',
      stageLabel: 'Live Sculta SkyTiles Arena + Animated BoneDry Rivals',
    },
    {
      id: 'bossraid-3d',
      title: 'Boss Raid 3D: Relic Duel',
      tag: '1v1 · 3 Boss Phases',
      accent: '#EF5B3B',
      borderActive: 'border-[#EF5B3B] bg-[#EF5B3B]/14 shadow-[0_0_24px_rgba(239,91,59,0.24)]',
      btnClass: 'bg-[#EF5B3B] text-white shadow-[0_4px_0_#991B1B]',
      icon: Swords,
      summary: `Challenge ${activeSubject.bossName} inside a sculpted stone colosseum! Dash past red attack telegraphs and answer in <6s for Critical Staggers!`,
      record: `Best: ${progress.bossRaidBestScore.toLocaleString()} · ${progress.bossRaidDefeated.length}/4 Bosses`,
      controls: 'WASD Move · Space Dash · Collect 3 Shards · [E] Spellcast Burst',
      stageLabel: `Live Sculta Colosseum · Hero vs ${activeSubject.bossName}`,
    },
  ];

  const activeGame = gameModes.find((g) => g.id === selectedMode) ?? gameModes[0];

  return (
    <div className="launcher-bg h-[calc(100vh-48px)] w-full overflow-hidden">
      <div className="mx-auto grid h-full max-w-[1600px] grid-cols-1 gap-3.5 p-3.5 lg:grid-cols-12">
        {/* LEFT COLUMN: INTERACTIVE STUDIO GAME LAUNCHER & CAMBRIDGE COMMAND CENTER */}
        <div className="flex flex-col gap-2.5 overflow-y-auto pr-1 lg:col-span-7">
          {/* 1. Studio Hero Banner + Scholar Rank */}
          <div className="relative shrink-0 overflow-hidden rounded-3xl border-2 border-[#F5B731]/40 bg-gradient-to-r from-[#132E27] via-[#17362E] to-[#1A2B36] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_28px_rgba(0,0,0,0.4)]">
            <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#F5B731]/16 blur-3xl" />
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/18 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                  <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                  Cosmo Hacks 2026 · 100% Offline Cambridge 3D Studio
                </div>
                <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
                  Welcome to <span className="text-[#F5B731]">StudyFort 3D</span>
                </h1>
                <p className="mt-0.5 truncate text-xs text-slate-200/90">
                  Pick your Cambridge syllabus, inspect live 3D worlds, and play at 60 FPS.
                </p>
              </div>

              {/* Scholar Rank Medallion */}
              <div className="shrink-0 rounded-2xl border border-[#F5B731]/25 bg-[#0A141A]/75 px-3.5 py-2 shadow-inner">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-sky-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    Lv.{rank.level} · {rank.title}
                  </span>
                  <span className="tabular-nums text-xs font-extrabold text-[#FFD97D]">
                    <Trophy className="mr-1 inline h-3.5 w-3.5 text-[#F5B731]" />
                    {progress.gamesWon} Wins
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-44 overflow-hidden rounded-full bg-white/12">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#F5B731]"
                    style={{ width: `${rank.pct}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between tabular-nums text-[11px] font-semibold text-slate-300">
                  <span>{progress.xp} XP</span>
                  <span>
                    {progress.dailyStreak > 0 ? `${progress.dailyStreak}d Streak` : 'Start Streak'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Interactive Cambridge Curriculum Loadout */}
          <section className="hud-card shrink-0 rounded-3xl px-4 py-3">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold text-white sm:text-base">
                    1. Cambridge Study Loadout
                  </span>
                  <span className="rounded-md border border-[#F5B731]/35 bg-[#F5B731]/20 px-2 py-0.5 tabular-nums text-[11px] font-extrabold text-[#FFE299]">
                    {activeYear.pathwayName} · {activeSubject.shortName} {activeSyl.code}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-300/85">{activeSyl.coursebook}</p>
              </div>

              {/* Year Tier Segmented Control */}
              <div className="inline-flex rounded-xl border border-white/14 bg-[#091217] p-1">
                {YEAR_TIERS.map((tier) => {
                  const active = tier.id === yearTier;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => onSelectYearTier(tier.id)}
                      className={`rounded-lg px-2.5 py-1 text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#F5B731] text-[#1A1204] shadow-[0_2px_0_#9A5F0C]'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <div className="text-[11px] font-extrabold leading-tight">{tier.label}</div>
                      <div
                        className={`text-[10px] font-bold ${active ? 'text-[#3F2A06]' : 'text-slate-400'}`}
                      >
                        {tier.pathwayName}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Locked Cambridge Subject Cards */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                    className={`rounded-2xl border-2 p-2.5 text-left transition cursor-pointer ${
                      active
                        ? s.activeCardClass
                        : 'border-white/10 bg-[#0B151B]/90 hover:border-white/25 hover:bg-[#112028]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15"
                        style={{ backgroundColor: `${s.accentHex}26`, color: s.accentHex }}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="rounded bg-black/40 px-1.5 py-0.5 tabular-nums text-[10px] font-bold text-slate-200">
                        {s.syllabuses[yearTier].code}
                      </span>
                    </div>
                    <div className="mt-2 font-display text-sm font-bold text-white">{s.name}</div>
                    <div className="mt-1 flex items-center justify-between text-[11px] font-semibold text-slate-400">
                      <span>Mastery</span>
                      <span className="tabular-nums font-bold text-slate-200">
                        {stats.mastered}/{stats.total}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/12">
                      <div
                        className={`h-full rounded-full ${s.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Weak-Spot Quick Rematch Strip */}
          {weakSpots.length > 0 && (
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#EF5B3B]/50 bg-[#EF5B3B]/15 px-4 py-2">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-[#EF5B3B]" />
                <div className="text-xs">
                  <strong className="text-white">
                    {weakSpots.length} Cambridge Weak Spot{weakSpots.length > 1 ? 's' : ''}
                  </strong>{' '}
                  <span className="text-[#FFC4B8]">
                    — answer right 2× in a row to master &amp; earn bonus coins!
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onLaunchGame(selectedMode, true)}
                className="btn-game rounded-xl bg-[#EF5B3B] px-3 py-1.5 text-xs font-extrabold text-white shadow-[0_3px_0_#991B1B] cursor-pointer"
              >
                Drill Weak Spots
              </button>
            </div>
          )}

          {/* 3. Interactive 3D Game Selector (Clicking switches live 3D Stage on right!) */}
          <section className="flex shrink-0 flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-sm font-bold text-white sm:text-base">
                <Gamepad2 className="h-4.5 w-4.5 text-[#F5B731]" />
                2. Select 3D World to Preview &amp; Play
              </h2>
              <span className="text-[11px] font-semibold text-slate-400">
                Click a card to inspect its live 3D scene →
              </span>
            </div>

            <div className="grid gap-2">
              {gameModes.map((mode) => {
                const Icon = mode.icon;
                const isSelected = mode.id === selectedMode;
                return (
                  <div
                    key={mode.id}
                    onClick={() => setSelectedMode(mode.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedMode(mode.id);
                    }}
                    className={`group flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-2.5 transition cursor-pointer ${
                      isSelected
                        ? mode.borderActive
                        : 'border-white/10 bg-[#101D24]/90 hover:border-white/25 hover:bg-[#14252E]'
                    }`}
                  >
                    <div className="flex flex-1 items-start gap-3 min-w-[230px]">
                      <div
                        className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15"
                        style={{ backgroundColor: `${mode.accent}24`, color: mode.accent }}
                      >
                        <Icon className="h-5.5 w-5.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-white">
                            {mode.title}
                          </h3>
                          <span className="rounded-md bg-black/35 px-2 py-0.5 font-mono text-[10px] font-extrabold text-slate-200">
                            {mode.tag}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11.5px] leading-snug text-slate-300">{mode.summary}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                          <span className="tabular-nums font-bold text-[#FFD97D]">{mode.record}</span>
                          <span className="text-slate-400">{mode.controls}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLaunchGame(mode.id);
                      }}
                      className={`btn-game flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-4 font-display text-xs font-bold cursor-pointer ${mode.btnClass}`}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Launch
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: LIVE INTERACTIVE 3D SCULTA + BONEDRY SHOWCASE STAGE */}
        <div className="relative flex min-h-[340px] flex-col overflow-hidden rounded-3xl border-2 border-[#F5B731]/25 bg-[#0D1A22] shadow-[0_18px_45px_rgba(0,0,0,0.48)] lg:col-span-5">
          {/* Live Three.js WebGL Stage */}
          <div className="relative flex-1">
            <LauncherShowcase3D
              selectedMode={selectedMode}
              skinId={progress.equippedSkin}
              subject={subject}
              previewClip={previewClip}
              clipNonce={clipNonce}
              autoSpin={autoSpin}
            />

            {/* Top Stage Badges + Auto-Spin Control */}
            <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
              <span className="hud-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-emerald-200">
                <Sparkles className="h-3.5 w-3.5 text-[#F5B731]" />
                {activeGame.stageLabel}
              </span>
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAutoSpin((s) => !s)}
                  title={autoSpin ? 'Pause 3D turntable spin' : 'Resume 3D turntable spin'}
                  className="hud-panel inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-white/35 cursor-pointer"
                >
                  {autoSpin ? <Pause className="h-3 w-3 text-[#F5B731]" /> : <RotateCw className="h-3 w-3 text-emerald-300" />}
                  {autoSpin ? 'Spinning' : 'Paused'}
                </button>
                <span className="hud-panel inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-sky-200">
                  <Move3d className="h-3 w-3" />
                  Drag 360°
                </span>
              </div>
            </div>

            {/* Bottom Stage Animation Tester Bar */}
            <div className="pointer-events-auto absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
              <div className="hud-panel flex items-center gap-1 rounded-xl p-1">
                <span className="px-1.5 text-[10px] font-extrabold tracking-wide text-slate-300">
                  ANIM:
                </span>
                {ANIM_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setPreviewClip(tab.id);
                      setClipNonce((n) => n + 1);
                    }}
                    className={`rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                      previewClip === tab.id
                        ? 'bg-[#F5B731] text-[#1A1204] shadow-[0_2px_0_#9A5F0C]'
                        : 'text-slate-200 hover:bg-white/12'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onOpenVault}
                className="hud-panel btn-game inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#FFD97D] hover:border-[#F5B731]/65 cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5 text-[#F5B731]" />
                {skin.name} · Armory
              </button>
            </div>
          </div>

          {/* Primary Launch Footer Bar right under 3D Preview */}
          <div className="flex items-center justify-between gap-3 border-t border-[#D7A647]/30 bg-[#112029] px-4 py-3.5">
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FCE38A]/80">
                Ready to Play · {activeYear.shortLabel} {activeSubject.name}
              </div>
              <div className="truncate font-display text-base font-bold text-white">
                {activeGame.title}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onLaunchGame(selectedMode)}
              className="btn-game btn-gold-embossed inline-flex shrink-0 items-center gap-2 rounded-2xl px-6 py-3 font-display text-sm font-bold cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              PLAY NOW
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
