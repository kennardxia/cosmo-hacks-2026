import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Home,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { GameSessionResult } from '../types';

interface StudyRecapViewProps {
  session: GameSessionResult;
  onPlayAgain: () => void;
  onOpenVault: () => void;
  onBackHub: () => void;
}

const GAME_TITLES = {
  'td-3d': 'Bastion 3D Tower Defense',
  'skytiles-3d': 'SkyTiles 3D: Quiz Drop',
  'bossraid-3d': 'Boss Raid 3D: Relic Duel',
} as const;

export function StudyRecapView({
  session,
  onPlayAgain,
  onOpenVault,
  onBackHub,
}: StudyRecapViewProps) {
  const accuracy =
    session.answered > 0 ? Math.round((session.correct / session.answered) * 100) : 0;

  return (
    <div className="h-[calc(100vh-46px)] overflow-y-auto px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl pb-8">
        <div className="hud-card overflow-hidden rounded-3xl">
          {/* Victory / Defeat Header */}
          <div
            className={`p-6 sm:p-8 ${
              session.victory
                ? 'bg-gradient-to-r from-[#14532D] via-[#1F7A4C] to-[#0F3D29]'
                : 'bg-gradient-to-r from-[#7F1D1D] via-[#B91C1C] to-[#450A0A]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="rounded-full bg-black/35 px-3 py-1 font-mono text-xs font-extrabold uppercase tracking-wider text-white/90">
                  {GAME_TITLES[session.game]} · {session.deckTitle}
                </span>
                <h1 className="mt-2.5 font-display text-3xl font-bold text-white sm:text-4xl">
                  {session.victory
                    ? session.game === 'skytiles-3d'
                      ? '#1 Crown Champion!'
                      : session.game === 'bossraid-3d'
                        ? `${session.bossName ?? 'Subject Boss'} Defeated!`
                        : '3D Victory Achieved!'
                    : 'Run Complete — Great Revision!'}
                </h1>
              </div>
              <Trophy
                className={`h-14 w-14 ${session.victory ? 'text-[#F5B731]' : 'text-white/40'}`}
              />
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-black/30 px-3.5 py-1.5 font-mono text-xs font-extrabold text-[#FFD97D]">
                <Sparkles className="h-4 w-4 text-[#38BDF8]" />+{session.xpEarned} XP Saved
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-black/30 px-3.5 py-1.5 font-mono text-xs font-extrabold text-[#FFD97D]">
                <Coins className="h-4 w-4 text-[#F5B731]" />+{session.coinsEarned} Study Coins
              </span>
              {session.newlyMasteredIds.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400/20 px-3.5 py-1.5 font-mono text-xs font-extrabold text-emerald-200">
                  <CheckCircle2 className="h-4 w-4" />
                  {session.newlyMasteredIds.length} Weak Spot Cleared!
                </span>
              )}
            </div>
          </div>

          {/* Summary Metrics */}
          <div className="grid grid-cols-2 gap-3 p-6 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-center">
              <div className="text-[11px] font-bold uppercase text-slate-400">Score</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-[#FFD97D]">
                {session.score.toLocaleString()}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-center">
              <div className="text-[11px] font-bold uppercase text-slate-400">Accuracy</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-emerald-300">
                {accuracy}%
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-center">
              <div className="text-[11px] font-bold uppercase text-slate-400">Best Streak</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-white">
                {session.maxStreak}×
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-center">
              <div className="text-[11px] font-bold uppercase text-slate-400">
                {session.game === 'td-3d'
                  ? 'Waves'
                  : session.game === 'skytiles-3d'
                    ? 'Placement'
                    : 'Critical Hits'}
              </div>
              <div className="mt-1 font-mono text-xl font-extrabold text-sky-300">
                {session.game === 'td-3d'
                  ? `${session.wavesCleared ?? 0}/${session.totalWaves ?? 10}`
                  : session.game === 'skytiles-3d'
                    ? `#${session.placement ?? 1} of 8`
                    : `${session.critsLanded ?? 0} Crits`}
              </div>
            </div>
          </div>

          {/* Missed Questions Study Review */}
          {session.missed.length > 0 && (
            <div className="border-t border-white/10 px-6 py-5">
              <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-white">
                <AlertTriangle className="h-4.5 w-4.5 text-[#EF5B3B]" />
                Added to Weak-Spot Queue — Review Missed Concepts ({session.missed.length})
              </h2>
              <div className="space-y-2.5">
                {session.missed.map((q, idx) => (
                  <div
                    key={`${q.id}-${idx}`}
                    className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs"
                  >
                    <div className="mb-1 flex items-center gap-2">
                      <span className="rounded bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                        {q.topic}
                      </span>
                    </div>
                    <div className="font-bold text-white">{q.question}</div>
                    <div className="mt-1 font-semibold text-emerald-300">
                      Correct Answer: {q.options[q.answerIndex]}
                    </div>
                    <p className="mt-0.5 text-slate-300">{q.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0B1419]/70 px-6 py-4">
            <button
              type="button"
              onClick={onBackHub}
              className="btn-game inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <Home className="h-4 w-4" />
              3D Kingdom Hub
            </button>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenVault}
                className="btn-game inline-flex items-center gap-1.5 rounded-xl border border-[#F5B731]/50 bg-[#F5B731]/18 px-4 py-2.5 text-xs font-extrabold text-[#FFD97D] cursor-pointer"
              >
                <Shield className="h-4 w-4" />
                Spend Coins in 3D Vault
              </button>
              <button
                type="button"
                onClick={onPlayAgain}
                className="btn-game inline-flex items-center gap-1.5 rounded-xl bg-[#22C55E] px-5 py-2.5 font-display text-xs font-bold text-[#072011] shadow-[0_3px_0_#15803D] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Play Again (Fresh Random Deck)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
