import { useCallback, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Crown,
  Flame,
  Gem,
  KeyRound,
  Lock,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type {
  GameSessionResult,
  PlayerProgress,
  Question,
  SubjectId,
  YearTierId,
} from '../../types';
import { RandomQuestionDeck, type ShuffledQuestion } from '../../utils/quizPicker';
import { sfx } from '../../utils/audio';
import { QuizModal } from '../../components/QuizModal';

interface DungeonEscapeViewProps {
  subject: SubjectId;
  yearTier: YearTierId;
  deckTitle: string;
  weakSpotOnly: boolean;
  pool: Question[];
  progress: PlayerProgress;
  onAnswerRecorded: (
    questionId: string,
    isCorrect: boolean,
    sessionStreak: number,
    isProcedural?: boolean
  ) => { newlyMastered: boolean };
  onComplete: (result: GameSessionResult) => void;
  onExit: () => void;
}

type ChamberKind = 'safe' | 'treasure' | 'trap' | 'sanctum';

interface ChamberChoice {
  id: string;
  kind: ChamberKind;
  name: string;
  rewardText: string;
  riskText: string;
  points: number;
  bonusTorch?: boolean;
  keyReward: number;
  damageOnFail: number;
}

interface DungeonFloor {
  floor: number;
  title: string;
  options: [ChamberChoice, ChamberChoice];
}

const DUNGEON_FLOORS: DungeonFloor[] = [
  {
    floor: 1,
    title: 'Outer Temple Gate',
    options: [
      {
        id: 'f1-safe',
        kind: 'safe',
        name: 'Mossy Passage',
        rewardText: '+120 pts · +1 Relic Key',
        riskText: '-1 Torch if wrong',
        points: 120,
        keyReward: 1,
        damageOnFail: 1,
      },
      {
        id: 'f1-chest',
        kind: 'treasure',
        name: 'Gilded Alcove',
        rewardText: '+210 pts · +1 Key · +1 Torch',
        riskText: '-2 Torches if wrong',
        points: 210,
        bonusTorch: true,
        keyReward: 1,
        damageOnFail: 2,
      },
    ],
  },
  {
    floor: 2,
    title: 'Hall of Pillars',
    options: [
      {
        id: 'f2-safe',
        kind: 'safe',
        name: 'Lantern Bridge',
        rewardText: '+150 pts · +1 Relic Key',
        riskText: '-1 Torch if wrong',
        points: 150,
        keyReward: 1,
        damageOnFail: 1,
      },
      {
        id: 'f2-trap',
        kind: 'trap',
        name: 'Dart Corridor',
        rewardText: '+260 pts · +2 Relic Keys',
        riskText: '-2 Torches if wrong',
        points: 260,
        keyReward: 2,
        damageOnFail: 2,
      },
    ],
  },
  {
    floor: 3,
    title: 'Sunken Library',
    options: [
      {
        id: 'f3-safe',
        kind: 'safe',
        name: 'Scribe Gallery',
        rewardText: '+180 pts · +1 Torch',
        riskText: '-1 Torch if wrong',
        points: 180,
        bonusTorch: true,
        keyReward: 1,
        damageOnFail: 1,
      },
      {
        id: 'f3-chest',
        kind: 'treasure',
        name: 'Amber Chest Vault',
        rewardText: '+300 pts · +2 Relic Keys',
        riskText: '-2 Torches if wrong',
        points: 300,
        keyReward: 2,
        damageOnFail: 2,
      },
    ],
  },
  {
    floor: 4,
    title: 'Clockwork Chamber',
    options: [
      {
        id: 'f4-safe',
        kind: 'safe',
        name: 'Gear Walkway',
        rewardText: '+200 pts · +1 Relic Key',
        riskText: '-1 Torch if wrong',
        points: 200,
        keyReward: 1,
        damageOnFail: 1,
      },
      {
        id: 'f4-trap',
        kind: 'trap',
        name: 'Pendulum Vault',
        rewardText: '+340 pts · +1 Key · +1 Torch',
        riskText: '-2 Torches if wrong',
        points: 340,
        bonusTorch: true,
        keyReward: 1,
        damageOnFail: 2,
      },
    ],
  },
  {
    floor: 5,
    title: 'Inner Sanctum Door',
    options: [
      {
        id: 'f5-safe',
        kind: 'sanctum',
        name: 'Silver Seal',
        rewardText: '+280 pts · Unlock Crown',
        riskText: '-1 Torch if wrong',
        points: 280,
        keyReward: 1,
        damageOnFail: 1,
      },
      {
        id: 'f5-chest',
        kind: 'sanctum',
        name: 'Royal Crown Seal',
        rewardText: '+480 pts · Grand Victory Bonus',
        riskText: '-2 Torches if wrong',
        points: 480,
        keyReward: 2,
        damageOnFail: 2,
      },
    ],
  },
];

const MAX_TORCHES = 5;

export function DungeonEscapeView({
  subject,
  yearTier,
  deckTitle,
  weakSpotOnly,
  pool,
  progress,
  onAnswerRecorded,
  onComplete,
  onExit,
}: DungeonEscapeViewProps) {
  const deckRef = useRef(new RandomQuestionDeck(pool, subject, yearTier, weakSpotOnly));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [floorIdx, setFloorIdx] = useState(0);
  const [torches, setTorches] = useState(MAX_TORCHES);
  const [keys, setKeys] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [log, setLog] = useState<string[]>([
    'You entered the Ancient Study Temple. Choose a chamber path to unlock the Crown!',
  ]);
  const [pendingChamber, setPendingChamber] = useState<ChamberChoice | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<ShuffledQuestion | null>(null);

  const statsRef = useRef({
    answered: 0,
    correct: 0,
    maxStreak: 0,
    missed: [] as Question[],
    newlyMasteredIds: [] as string[],
  });

  const finishRun = useCallback(
    (victory: boolean, roomsCleared: number, finalScore: number) => {
      if (victory) sfx.victory();
      else sfx.defeat();
      const s = statsRef.current;
      onComplete({
        id: `dng_${Date.now().toString(36)}`,
        game: 'dungeon-escape',
        subject,
        yearTier,
        deckTitle,
        weakSpotOnly,
        victory,
        score: finalScore,
        xpEarned: roomsCleared * 25 + (victory ? 120 : 20),
        roomsCleared,
        totalRooms: DUNGEON_FLOORS.length,
        answered: s.answered,
        correct: s.correct,
        maxStreak: s.maxStreak,
        newlyMasteredIds: s.newlyMasteredIds,
        missed: s.missed,
        timestamp: Date.now(),
      });
    },
    [deckTitle, onComplete, subject, weakSpotOnly, yearTier]
  );

  const chooseChamber = (chamber: ChamberChoice) => {
    setPendingChamber(chamber);
    const preferWeak = chamber.kind === 'sanctum' || weakSpotOnly;
    setActiveQuiz(deckRef.current.next(progressRef.current, preferWeak));
    sfx.click();
  };

  const pendingOutcomeRef = useRef<{
    victory: boolean;
    failed: boolean;
    nextFloor: number;
    finalScore: number;
  } | null>(null);

  const handleAnswered = (isCorrect: boolean) => {
    if (!activeQuiz || !pendingChamber) return { rewardLabel: '' };
    const s = statsRef.current;
    s.answered += 1;

    if (isCorrect) {
      s.correct += 1;
      const nextStreak = streak + 1;
      s.maxStreak = Math.max(s.maxStreak, nextStreak);
      setStreak(nextStreak);
      const { newlyMastered } = onAnswerRecorded(
        activeQuiz.source.id,
        true,
        nextStreak,
        activeQuiz.source.isProcedural
      );
      if (newlyMastered) s.newlyMasteredIds.push(activeQuiz.source.id);

      const streakBonus = Math.min(nextStreak - 1, 4) * 35;
      const gained = pendingChamber.points + streakBonus;
      const nextScore = score + gained;
      const nextKeys = keys + pendingChamber.keyReward;
      const nextTorches = pendingChamber.bonusTorch
        ? Math.min(MAX_TORCHES, torches + 1)
        : torches;

      setScore(nextScore);
      setKeys(nextKeys);
      setTorches(nextTorches);
      setLog((prev) => [
        `Unlocked ${pendingChamber.name}! +${gained} pts, +${pendingChamber.keyReward} key${
          pendingChamber.bonusTorch ? ', +1 torch' : ''
        }.`,
        ...prev,
      ]);
      sfx.chest();

      const nextFloor = floorIdx + 1;
      const isWin = nextFloor >= DUNGEON_FLOORS.length;
      pendingOutcomeRef.current = {
        victory: isWin,
        failed: false,
        nextFloor,
        finalScore: isWin ? nextScore + nextTorches * 75 + nextKeys * 40 : nextScore,
      };
      return { rewardLabel: `+${gained} pts · Unlocked!` };
    } else {
      setStreak(0);
      if (!activeQuiz.source.isProcedural) s.missed.push(activeQuiz.source);
      onAnswerRecorded(activeQuiz.source.id, false, 0, activeQuiz.source.isProcedural);
      const nextTorches = Math.max(0, torches - pendingChamber.damageOnFail);
      setTorches(nextTorches);
      setLog((prev) => [
        `Trap triggered in ${pendingChamber.name}! Lost ${pendingChamber.damageOnFail} torch(es).`,
        ...prev,
      ]);
      sfx.wrong();

      pendingOutcomeRef.current = {
        victory: false,
        failed: nextTorches <= 0,
        nextFloor: floorIdx,
        finalScore: score,
      };
      return { rewardLabel: `-${pendingChamber.damageOnFail} Torch · Try another door!` };
    }
  };

  const handleContinue = () => {
    const out = pendingOutcomeRef.current;
    setActiveQuiz(null);
    setPendingChamber(null);
    pendingOutcomeRef.current = null;
    if (!out) return;
    if (out.victory) {
      finishRun(true, DUNGEON_FLOORS.length, out.finalScore);
    } else if (out.failed) {
      finishRun(false, floorIdx, out.finalScore);
    } else {
      setFloorIdx(out.nextFloor);
    }
  };

  const currentFloor = DUNGEON_FLOORS[floorIdx];

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 sm:py-8">
      {/* Top Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="btn-chunky inline-flex items-center gap-1.5 rounded-xl border-2 border-[#D7C9AE] bg-[#FFFDF8] px-3 py-2 text-xs font-bold text-[#3B3226] shadow-[0_3px_0_#CBBBA0] hover:bg-[#FAF5EA] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Hub
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-[#D98A1C]" />
              <h1 className="font-display text-xl font-bold text-[#1C241E]">Dungeon Escape</h1>
            </div>
            <p className="text-xs font-semibold text-[#6A5F4D]">{deckTitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#E7C677] bg-[#FEF3D9] px-3 py-1.5 font-mono text-sm font-extrabold text-[#9A5F0C]">
            <KeyRound className="h-4 w-4 text-[#D98A1C]" />
            {keys} Keys
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#E7B5A5] bg-[#FBEAE4] px-3 py-1.5 font-mono text-sm font-extrabold text-[#9E3520]">
            <Flame className="h-4 w-4 fill-[#C84B31] text-[#C84B31]" />
            {torches}/{MAX_TORCHES} Torches
          </span>
          <span className="rounded-xl border-2 border-[#9CD5B6] bg-[#E3F5EB] px-3 py-1.5 font-mono text-sm font-extrabold text-[#145333]">
            {score} pts
          </span>
        </div>
      </div>

      {/* Visual 5-Room Temple Map Progress */}
      <div className="game-card mb-5 rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-[#6A5F4D]">
          <span>Temple Expedition Map</span>
          <span>
            Chamber {floorIdx + 1} of {DUNGEON_FLOORS.length}
          </span>
        </div>
        <div className="relative flex items-center justify-between gap-2">
          <div className="pointer-events-none absolute inset-x-6 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#E5D9C3]" />
          <div
            className="pointer-events-none absolute left-6 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#1F7A4C] transition-all duration-300"
            style={{ width: `${(floorIdx / (DUNGEON_FLOORS.length - 1)) * 88}%` }}
          />
          {DUNGEON_FLOORS.map((f, idx) => {
            const cleared = idx < floorIdx;
            const current = idx === floorIdx;
            const isFinal = idx === DUNGEON_FLOORS.length - 1;
            return (
              <div key={f.floor} className="relative z-10 flex flex-col items-center gap-1.5">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl border-2 font-display text-sm font-bold transition ${
                    cleared
                      ? 'border-[#135032] bg-[#1F7A4C] text-white'
                      : current
                        ? 'scale-110 border-[#A66A08] bg-[#F2B632] text-[#1C241E] shadow-md'
                        : 'border-[#CBBBA0] bg-[#FAF5EA] text-[#8E8270]'
                  }`}
                >
                  {isFinal ? <Crown className="h-5 w-5" /> : cleared ? '✓' : f.floor}
                </div>
                <span className="hidden text-[10px] font-bold text-[#5A5243] sm:block">
                  {f.title.split(' ')[0]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Choose Your Door / Chamber */}
      <div className="game-card rounded-3xl p-6">
        <div className="text-center">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#E7C677] bg-[#FEF3D9] px-3 py-1 font-mono text-xs font-extrabold text-[#9A5F0C]">
            FLOOR {currentFloor.floor} · {currentFloor.title.toUpperCase()}
          </span>
          <h2 className="font-display mt-2.5 text-2xl font-bold text-[#1C241E]">
            Choose Your Path Ahead
          </h2>
          <p className="mt-1 text-sm text-[#5A5243]">
            Safe paths protect your torches. High-risk vaults grant bonus treasure, keys, and extra
            torches!
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {currentFloor.options.map((ch) => {
            const isRisky = ch.damageOnFail > 1;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => chooseChamber(ch)}
                className={`btn-chunky group relative flex flex-col justify-between rounded-2xl border-2 p-5 text-left cursor-pointer ${
                  ch.kind === 'treasure' || ch.kind === 'sanctum'
                    ? 'border-[#D98A1C] bg-[#FFFBF0] shadow-[0_5px_0_#D98A1C] hover:bg-[#FEF3D9]'
                    : ch.kind === 'trap'
                      ? 'border-[#C84B31] bg-[#FFF5F2] shadow-[0_5px_0_#C84B31] hover:bg-[#FBEAE4]'
                      : 'border-[#1F7A4C] bg-[#F2FBF6] shadow-[0_5px_0_#1F7A4C] hover:bg-[#E3F5EB]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 ${
                        ch.kind === 'treasure' || ch.kind === 'sanctum'
                          ? 'border-[#E7C677] bg-[#FEF3D9] text-[#9A5F0C]'
                          : ch.kind === 'trap'
                            ? 'border-[#E7B5A5] bg-[#FBEAE4] text-[#9E3520]'
                            : 'border-[#9CD5B6] bg-[#E3F5EB] text-[#145333]'
                      }`}
                    >
                      {ch.kind === 'treasure' ? (
                        <Gem className="h-5 w-5" />
                      ) : ch.kind === 'trap' ? (
                        <ShieldAlert className="h-5 w-5" />
                      ) : ch.kind === 'sanctum' ? (
                        <Crown className="h-5 w-5" />
                      ) : (
                        <Lock className="h-5 w-5" />
                      )}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase ${
                        isRisky
                          ? 'bg-[#C84B31] text-white'
                          : 'bg-[#1F7A4C] text-white'
                      }`}
                    >
                      {isRisky ? 'High Risk · High Reward' : 'Steady Route'}
                    </span>
                  </div>
                  <h3 className="font-display mt-3 text-xl font-bold text-[#1C241E]">{ch.name}</h3>
                  <p className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold text-[#1F7A4C]">
                    <Sparkles className="h-3.5 w-3.5" />
                    {ch.rewardText}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#9E3520]">Risk: {ch.riskText}</p>
                </div>

                <div className="mt-4 rounded-xl border border-[#1C241E]/15 bg-white/80 py-2 text-center text-xs font-extrabold text-[#1C241E] transition group-hover:bg-white">
                  Solve Seal &amp; Enter →
                </div>
              </button>
            );
          })}
        </div>

        {/* Expedition Log */}
        <div className="mt-6 rounded-2xl border-2 border-[#E2D6BF] bg-[#FAF5EA] p-3.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7B6F5B]">
            Explorer Log
          </p>
          <ul className="mt-1.5 space-y-1 text-xs font-medium text-[#3B3226]">
            {log.slice(0, 3).map((entry, i) => (
              <li key={i}>• {entry}</li>
            ))}
          </ul>
        </div>
      </div>

      {activeQuiz && pendingChamber && (
        <QuizModal
          question={activeQuiz}
          streak={streak}
          title={`Unlock: ${pendingChamber.name}`}
          onAnswered={(ok) => handleAnswered(ok)}
          onContinue={handleContinue}
          allowSkipClose={false}
        />
      )}
    </div>
  );
}
