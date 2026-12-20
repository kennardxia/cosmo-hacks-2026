import {
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  Coins,
  Compass,
  Flame,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
} from 'lucide-react';
import type { GameModeId, GameSessionResult } from '../types';
import { SUBJECT_MAP } from '../config/subjects';

interface StudyRecapViewProps {
  session: GameSessionResult;
  onPlayAgain: (mode: GameModeId) => void;
  onRetryWeakSpots: () => void;
  onBackToHub: () => void;
}

const MODE_META: Record<GameModeId, { title: string; next: GameModeId }> = {
  'tower-defense': { title: 'Kingdom Bastion TD', next: 'boss-duel' },
  'boss-duel': { title: 'Colosseum Boss Duel', next: 'dungeon-escape' },
  'dungeon-escape': { title: 'Dungeon Escape', next: 'meteor-defender' },
  'meteor-defender': { title: 'Meteor Defender', next: 'tower-defense' },
};

export function StudyRecapView({
  session,
  onPlayAgain,
  onRetryWeakSpots,
  onBackToHub,
}: StudyRecapViewProps) {
  const subjectMeta = SUBJECT_MAP[session.subject];
  const modeInfo = MODE_META[session.game];
  const accuracy =
    session.answered > 0 ? Math.round((session.correct / session.answered) * 100) : 0;

  const uniqueMissed = Array.from(
    new Map(session.missed.map((q) => [q.id, q])).values()
  );

  const NextIcon =
    modeInfo.next === 'tower-defense'
      ? Shield
      : modeInfo.next === 'boss-duel'
        ? Swords
        : modeInfo.next === 'dungeon-escape'
          ? Compass
          : Target;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12 animate-pop-in">
      <div className="game-card overflow-hidden rounded-3xl">
        {/* Banner */}
        <div
          className={`border-b-2 px-6 py-8 text-center sm:px-8 ${
            session.victory
              ? 'border-[#9CD5B6] bg-gradient-to-b from-[#E3F5EB] to-[#FFFDF8]'
              : 'border-[#E7B5A5] bg-gradient-to-b from-[#FBEAE4] to-[#FFFDF8]'
          }`}
        >
          <div
            className={`mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border-2 ${
              session.victory
                ? 'border-[#A66A08] bg-[#F7C948] text-[#1C241E] shadow-[0_4px_0_#A66A08]'
                : 'border-[#8E2F1C] bg-[#C84B31] text-white shadow-[0_4px_0_#8E2F1C]'
            }`}
          >
            <Trophy className="h-8 w-8" />
          </div>
          <p className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#6A5F4D]">
            {modeInfo.title} · {session.deckTitle}
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold text-[#1C241E] sm:text-4xl">
            {session.victory ? 'Victory Achieved!' : 'Strong Effort — Progress Saved!'}
          </h1>
          <p className="mt-2 text-sm font-medium text-[#5A5243]">
            {session.victory
              ? session.game === 'tower-defense'
                ? `You defended all ${session.totalWaves} waves on ${session.mapName ?? 'the kingdom'}!`
                : session.game === 'boss-duel'
                  ? `You defeated ${session.bossName ?? subjectMeta.bossName} with ${session.timeRemaining ?? 0}s left!`
                  : session.game === 'dungeon-escape'
                    ? `You cleared all ${session.totalRooms} temple floors and claimed the Crown!`
                    : `You intercepted ${session.meteorsStopped ?? 0} meteor waves and saved the village!`
              : 'Every missed Cambridge concept was automatically saved to your Weak-Spot Queue.'}
          </p>
          <span className="mt-3 inline-flex items-center gap-1 rounded-full border border-[#E7C677] bg-[#FEF3D9] px-3 py-1 font-mono text-xs font-extrabold text-[#9A5F0C]">
            <Sparkles className="h-3.5 w-3.5" />+{session.xpEarned} XP Saved
          </span>
        </div>

        {/* Stat Strip */}
        <div className="grid grid-cols-2 gap-3 px-6 py-5 sm:grid-cols-4 sm:px-8">
          <div className="rounded-2xl border-2 border-[#E2D6BF] bg-[#FAF5EA] p-3.5 text-center">
            <p className="text-xs font-bold text-[#7B6F5B]">Score</p>
            <p className="font-display mt-1 text-2xl font-bold text-[#D98A1C]">
              {session.score.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border-2 border-[#E2D6BF] bg-[#FAF5EA] p-3.5 text-center">
            <p className="text-xs font-bold text-[#7B6F5B]">Accuracy</p>
            <p className="font-display mt-1 text-2xl font-bold text-[#1F7A4C]">{accuracy}%</p>
            <p className="text-[11px] font-semibold text-[#7B6F5B]">
              {session.correct}/{session.answered} right
            </p>
          </div>
          <div className="rounded-2xl border-2 border-[#E2D6BF] bg-[#FAF5EA] p-3.5 text-center">
            <p className="flex items-center justify-center gap-1 text-xs font-bold text-[#7B6F5B]">
              <Flame className="h-3.5 w-3.5 text-[#C84B31]" />
              Best Streak
            </p>
            <p className="font-display mt-1 text-2xl font-bold text-[#C84B31]">
              {session.maxStreak}
            </p>
          </div>
          <div className="rounded-2xl border-2 border-[#E2D6BF] bg-[#FAF5EA] p-3.5 text-center">
            {session.game === 'tower-defense' ? (
              <>
                <p className="flex items-center justify-center gap-1 text-xs font-bold text-[#7B6F5B]">
                  <Coins className="h-3.5 w-3.5 text-[#D98A1C]" />
                  Waves
                </p>
                <p className="font-display mt-1 text-2xl font-bold text-[#0F6CBD]">
                  {session.wavesCleared ?? 0}/{session.totalWaves ?? 10}
                </p>
              </>
            ) : session.game === 'dungeon-escape' ? (
              <>
                <p className="text-xs font-bold text-[#7B6F5B]">Floors</p>
                <p className="font-display mt-1 text-2xl font-bold text-[#D98A1C]">
                  {session.roomsCleared ?? 0}/{session.totalRooms ?? 5}
                </p>
              </>
            ) : session.game === 'meteor-defender' ? (
              <>
                <p className="text-xs font-bold text-[#7B6F5B]">Stopped</p>
                <p className="font-display mt-1 text-2xl font-bold text-[#0F6CBD]">
                  {session.meteorsStopped ?? 0}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-bold text-[#7B6F5B]">Recovered</p>
                <p className="font-display mt-1 text-2xl font-bold text-[#1F7A4C]">
                  {session.newlyMasteredIds.length}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Missed Concepts Review */}
        <div className="border-t-2 border-[#E2D6BF] px-6 py-6 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#1C241E]">
              {uniqueMissed.length > 0 ? (
                <>
                  <AlertTriangle className="h-5 w-5 text-[#C84B31]" />
                  Study Recap — Review {uniqueMissed.length} Missed{' '}
                  {uniqueMissed.length === 1 ? 'Concept' : 'Concepts'}
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5 text-[#1F7A4C]" />
                  Flawless Knowledge Run!
                </>
              )}
            </h2>
            {session.newlyMasteredIds.length > 0 && (
              <span className="rounded-full border border-[#9CD5B6] bg-[#E3F5EB] px-3 py-1 text-xs font-extrabold text-[#145333]">
                {session.newlyMasteredIds.length} Weak Spot(s) Cleared
              </span>
            )}
          </div>

          {uniqueMissed.length > 0 ? (
            <div className="mt-4 space-y-3">
              {uniqueMissed.map((q) => (
                <div
                  key={q.id}
                  className="rounded-2xl border-2 border-[#E2D6BF] bg-[#FAF5EA] p-4"
                >
                  <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-[#A3CEF5] bg-[#E3F1FD] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0A4B84]">
                    <BookMarked className="h-3 w-3" />
                    {q.topic}
                  </span>
                  <p className="font-bold text-[#1C241E]">{q.question}</p>
                  <p className="mt-1.5 text-sm font-extrabold text-[#1F7A4C]">
                    Answer: {q.options[q.answerIndex]}
                  </p>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-[#5A5243]">
                    {q.explanation}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm font-medium text-[#5A5243]">
              Every question answered accurately! Try another game mode or step up to the next
              Cambridge Year level.
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 border-t-2 border-[#E2D6BF] bg-[#FAF5EA] px-6 py-5 sm:px-8">
          <button
            type="button"
            onClick={() => onPlayAgain(session.game)}
            className="btn-chunky inline-flex min-w-[140px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#1F7A4C] px-4 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#135032] hover:bg-[#19673F] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>

          {uniqueMissed.length > 0 && (
            <button
              type="button"
              onClick={onRetryWeakSpots}
              className="btn-chunky inline-flex min-w-[160px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#C84B31] px-4 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#8E2F1C] hover:bg-[#B23F27] cursor-pointer"
            >
              <AlertTriangle className="h-4 w-4" />
              Retry Weak Spots
            </button>
          )}

          <button
            type="button"
            onClick={() => onPlayAgain(modeInfo.next)}
            className="btn-chunky inline-flex min-w-[160px] flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#D7C9AE] bg-[#FFFDF8] px-4 py-3 text-sm font-extrabold text-[#1C241E] shadow-[0_3px_0_#CBBBA0] hover:bg-[#EDE4D2] cursor-pointer"
          >
            <NextIcon className="h-4 w-4 text-[#D98A1C]" />
            Try {MODE_META[modeInfo.next].title.split(' ')[0]}
          </button>

          <button
            type="button"
            onClick={onBackToHub}
            className="btn-chunky inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-[#5A5243] hover:bg-[#EDE4D2] hover:text-[#1C241E] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Hub
          </button>
        </div>
      </div>
    </div>
  );
}
