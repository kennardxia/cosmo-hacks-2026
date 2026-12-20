import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  Clock,
  Flame,
  Heart,
  ShieldPlus,
  Swords,
  Zap,
} from 'lucide-react';
import type {
  GameSessionResult,
  PlayerProgress,
  Question,
  SubjectId,
  YearTierId,
} from '../../types';
import { SUBJECT_MAP, YEAR_TIER_MAP } from '../../config/subjects';
import { RandomQuestionDeck, type ShuffledQuestion } from '../../utils/quizPicker';
import { sfx } from '../../utils/audio';

interface BossDuelViewProps {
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

const OPTION_KEYS = ['A', 'B', 'C', 'D'] as const;
const MAX_PLAYER_HP = 5;
const STARTING_TIME = 95;
const CRIT_WINDOW_MS = 6000;

interface DamagePopup {
  id: number;
  side: 'hero' | 'boss';
  text: string;
  color: string;
}

function KnightSvg({ lunging, hurt, shielded }: { lunging: boolean; hurt: boolean; shielded: boolean }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={`h-24 w-24 sm:h-28 sm:w-28 drop-shadow-md ${
        lunging ? 'animate-lunge-right' : hurt ? 'animate-shake' : 'animate-float-slow'
      }`}
    >
      {/* Shield Ward Aura */}
      {shielded && (
        <circle cx="60" cy="64" r="48" fill="rgba(15, 108, 189, 0.14)" stroke="#0F6CBD" strokeWidth="3.5" strokeDasharray="7 5" />
      )}
      {/* Shadow */}
      <ellipse cx="58" cy="108" rx="30" ry="7" fill="rgba(28,36,30,0.22)" />
      {/* Cape */}
      <path d="M40 52 L24 96 L52 92 Z" fill="#C84B31" stroke="#1C241E" strokeWidth="3" strokeLinejoin="round" />
      {/* Body Armour */}
      <rect x="40" y="50" width="34" height="38" rx="8" fill="#CBD5E1" stroke="#1C241E" strokeWidth="3" />
      <rect x="47" y="57" width="20" height="22" rx="4" fill="#1F7A4C" stroke="#1C241E" strokeWidth="2" />
      {/* Helmet + Plume */}
      <path d="M48 22 C52 10 68 10 72 22 Z" fill="#C84B31" stroke="#1C241E" strokeWidth="2.5" />
      <rect x="42" y="22" width="30" height="26" rx="8" fill="#E2E8F0" stroke="#1C241E" strokeWidth="3" />
      <rect x="52" y="31" width="16" height="6" rx="2" fill="#1C241E" />
      {/* Sword */}
      <path d="M78 58 L106 30" stroke="#F8FAFC" strokeWidth="6" strokeLinecap="round" />
      <path d="M78 58 L106 30" stroke="#1C241E" strokeWidth="2" strokeLinecap="round" />
      <path d="M74 52 L84 62" stroke="#D98A1C" strokeWidth="5" strokeLinecap="round" />
      {/* Kite Shield */}
      <path d="M30 56 H50 V74 C50 84 40 90 40 90 C40 90 30 84 30 74 Z" fill="#1F7A4C" stroke="#1C241E" strokeWidth="3" />
      <path d="M40 61 V83 M34 70 H46" stroke="#F7C948" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function BossMonsterSvg({
  primary,
  secondary,
  lunging,
  hurt,
}: {
  primary: string;
  secondary: string;
  lunging: boolean;
  hurt: boolean;
}) {
  return (
    <svg
      viewBox="0 0 130 130"
      className={`h-24 w-24 sm:h-30 sm:w-30 drop-shadow-md ${
        lunging ? 'animate-lunge-left' : hurt ? 'animate-shake brightness-125' : 'animate-float-slow'
      }`}
    >
      <ellipse cx="66" cy="116" rx="38" ry="8" fill="rgba(28,36,30,0.24)" />
      {/* Horns */}
      <path d="M42 36 L24 14 L48 26 Z" fill="#FDE68A" stroke="#1C241E" strokeWidth="3" strokeLinejoin="round" />
      <path d="M88 36 L106 14 L82 26 Z" fill="#FDE68A" stroke="#1C241E" strokeWidth="3" strokeLinejoin="round" />
      {/* Heavy Shoulders & Torso */}
      <rect x="30" y="46" width="70" height="54" rx="16" fill={primary} stroke="#1C241E" strokeWidth="3.5" />
      <rect x="42" y="58" width="46" height="32" rx="8" fill={secondary} stroke="#1C241E" strokeWidth="2.5" />
      {/* Boss Head */}
      <circle cx="65" cy="40" r="22" fill={primary} stroke="#1C241E" strokeWidth="3.5" />
      {/* Fierce glowing eyes */}
      <polygon points="50,36 60,40 52,44" fill="#FEF08A" stroke="#1C241E" strokeWidth="1.5" />
      <polygon points="80,36 70,40 78,44" fill="#FEF08A" stroke="#1C241E" strokeWidth="1.5" />
      {/* Crown Emblem */}
      <polygon points="52,22 58,12 65,20 72,12 78,22" fill="#F7C948" stroke="#1C241E" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Mace */}
      <line x1="28" y1="78" x2="10" y2="48" stroke="#6D4C2F" strokeWidth="5" strokeLinecap="round" />
      <circle cx="12" cy="44" r="10" fill="#475569" stroke="#1C241E" strokeWidth="3" />
    </svg>
  );
}

export function BossDuelView({
  subject,
  yearTier,
  deckTitle,
  weakSpotOnly,
  pool,
  progress,
  onAnswerRecorded,
  onComplete,
  onExit,
}: BossDuelViewProps) {
  const subjectMeta = SUBJECT_MAP[subject];
  const yearMeta = YEAR_TIER_MAP[yearTier];
  const bossMaxHp = Math.round(1050 * yearMeta.tierMultiplier);

  const deckRef = useRef(new RandomQuestionDeck(pool, subject, yearTier, weakSpotOnly));
  const [bossHp, setBossHp] = useState(bossMaxHp);
  const [playerHp, setPlayerHp] = useState(MAX_PLAYER_HP);
  const [shieldActive, setShieldActive] = useState(false);
  const [potions, setPotions] = useState(1);
  const [timeLeft, setTimeLeft] = useState(STARTING_TIME);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [heroAnim, setHeroAnim] = useState<'idle' | 'lunge' | 'hurt'>('idle');
  const [bossAnim, setBossAnim] = useState<'idle' | 'lunge' | 'hurt'>('idle');
  const [popups, setPopups] = useState<DamagePopup[]>([]);
  const [qStartTime, setQStartTime] = useState<number>(() => performance.now());
  const [critPct, setCritPct] = useState(100);

  const missedRef = useRef<Question[]>([]);
  const newlyMasteredRef = useRef<string[]>([]);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const finishedRef = useRef(false);
  const popupIdRef = useRef(1);

  const [currentQ, setCurrentQ] = useState<ShuffledQuestion>(() =>
    deckRef.current.next(progress, weakSpotOnly)
  );

  const endSession = useCallback(
    (
      victory: boolean,
      finalScore: number,
      finalAnswered: number,
      finalCorrect: number,
      finalMaxStreak: number,
      finalTimeLeft: number
    ) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (victory) sfx.victory();
      else sfx.defeat();

      const xpEarned = finalCorrect * 14 + (victory ? 110 : 20);
      onComplete({
        id: `duel_${Date.now().toString(36)}`,
        game: 'boss-duel',
        subject,
        yearTier,
        deckTitle,
        weakSpotOnly,
        victory,
        score: finalScore,
        xpEarned,
        bossName: subjectMeta.bossName,
        timeRemaining: Math.max(0, finalTimeLeft),
        answered: finalAnswered,
        correct: finalCorrect,
        maxStreak: finalMaxStreak,
        newlyMasteredIds: newlyMasteredRef.current,
        missed: missedRef.current,
        timestamp: Date.now(),
      });
    },
    [deckTitle, onComplete, subject, subjectMeta.bossName, weakSpotOnly, yearTier]
  );

  useEffect(() => {
    if (finishedRef.current || selectedIdx !== null || timeLeft <= 0) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [selectedIdx, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current && bossHp > 0 && playerHp > 0) {
      endSession(false, score, answeredCount, correctCount, maxStreak, 0);
    }
  }, [answeredCount, bossHp, correctCount, endSession, maxStreak, playerHp, score, timeLeft]);

  useEffect(() => {
    if (selectedIdx !== null || finishedRef.current) return;
    const id = window.setInterval(() => {
      const elapsed = performance.now() - qStartTime;
      const pct = Math.max(0, Math.round(((CRIT_WINDOW_MS - elapsed) / CRIT_WINDOW_MS) * 100));
      setCritPct(pct);
    }, 80);
    return () => window.clearInterval(id);
  }, [qStartTime, selectedIdx]);

  const spawnPopup = (side: 'hero' | 'boss', text: string, color: string) => {
    const id = popupIdRef.current++;
    setPopups((prev) => [...prev, { id, side, text, color }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 850);
  };

  const handleUseShieldPotion = () => {
    if (potions <= 0 || finishedRef.current) return;
    setPotions((p) => p - 1);
    if (playerHp < MAX_PLAYER_HP) {
      setPlayerHp((h) => Math.min(MAX_PLAYER_HP, h + 1));
      spawnPopup('hero', '+1 HP HEAL!', '#1F7A4C');
    } else {
      setShieldActive(true);
      spawnPopup('hero', 'SHIELD UP!', '#0F6CBD');
    }
    sfx.upgrade();
  };

  const advanceQuestion = useCallback(() => {
    const next = deckRef.current.next(progressRef.current, weakSpotOnly);
    setCurrentQ(next);
    setSelectedIdx(null);
    setQStartTime(performance.now());
    setCritPct(100);
  }, [weakSpotOnly]);

  const handleChoose = useCallback(
    (idx: number) => {
      if (selectedIdx !== null || finishedRef.current) return;
      setSelectedIdx(idx);
      const isCorrect = idx === currentQ.correctIndex;
      const elapsedMs = performance.now() - qStartTime;
      const nextAnswered = answeredCount + 1;
      setAnsweredCount(nextAnswered);

      if (isCorrect) {
        const nextStreak = streak + 1;
        const nextMaxStreak = Math.max(maxStreak, nextStreak);
        const nextCorrect = correctCount + 1;
        const isSpeedCrit = elapsedMs <= CRIT_WINDOW_MS;
        const baseDmg = 140;
        const streakBonus = Math.min(nextStreak - 1, 5) * 30;
        const dmg = Math.round((baseDmg + streakBonus) * (isSpeedCrit ? 1.6 : 1));
        const pts = dmg + (isSpeedCrit ? 65 : 0);
        const nextBossHp = Math.max(0, bossHp - dmg);
        const nextScore = score + pts;

        setStreak(nextStreak);
        setMaxStreak(nextMaxStreak);
        setCorrectCount(nextCorrect);
        setBossHp(nextBossHp);
        setScore(nextScore);
        if (nextStreak > 0 && nextStreak % 3 === 0) {
          setPotions((p) => Math.min(3, p + 1));
          spawnPopup('hero', '+1 WARD POTION!', '#D98A1C');
        }

        setHeroAnim('lunge');
        setBossAnim('hurt');
        window.setTimeout(() => {
          setHeroAnim('idle');
          setBossAnim('idle');
        }, 380);

        const { newlyMastered } = onAnswerRecorded(
          currentQ.source.id,
          true,
          nextStreak,
          currentQ.source.isProcedural
        );
        if (newlyMastered) newlyMasteredRef.current.push(currentQ.source.id);

        sfx.hitBoss(isSpeedCrit || nextStreak >= 3);
        spawnPopup('boss', isSpeedCrit ? `CRIT -${dmg}!` : `-${dmg}`, isSpeedCrit ? '#D98A1C' : '#1F7A4C');

        if (nextBossHp <= 0) {
          const finalScore = nextScore + timeLeft * 12 + playerHp * 85;
          window.setTimeout(() => {
            endSession(true, finalScore, nextAnswered, nextCorrect, nextMaxStreak, timeLeft);
          }, 550);
          return;
        }
      } else {
        setStreak(0);
        if (!currentQ.source.isProcedural) missedRef.current.push(currentQ.source);
        onAnswerRecorded(currentQ.source.id, false, 0, currentQ.source.isProcedural);
        sfx.wrong();

        setBossAnim('lunge');
        if (shieldActive) {
          setShieldActive(false);
          spawnPopup('hero', 'BLOCKED!', '#0F6CBD');
          window.setTimeout(() => setBossAnim('idle'), 380);
          return;
        }

        const nextPlayerHp = Math.max(0, playerHp - 1);
        setPlayerHp(nextPlayerHp);
        setHeroAnim('hurt');
        window.setTimeout(() => {
          setHeroAnim('idle');
          setBossAnim('idle');
        }, 380);
        spawnPopup('hero', '-1 HP!', '#C84B31');

        if (nextPlayerHp <= 0) {
          window.setTimeout(() => {
            endSession(false, score, nextAnswered, correctCount, maxStreak, timeLeft);
          }, 650);
          return;
        }
      }
    },
    [
      answeredCount,
      bossHp,
      correctCount,
      currentQ,
      endSession,
      maxStreak,
      onAnswerRecorded,
      playerHp,
      qStartTime,
      score,
      selectedIdx,
      shieldActive,
      streak,
      timeLeft,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedIdx !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          advanceQuestion();
        }
        return;
      }
      const key = e.key.toLowerCase();
      const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      if (key in map) {
        e.preventDefault();
        handleChoose(map[key]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advanceQuestion, handleChoose, selectedIdx]);

  const bossPct = Math.max(0, Math.round((bossHp / bossMaxHp) * 100));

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
              <Swords className="h-5 w-5 text-[#C84B31]" />
              <h1 className="font-display text-xl font-bold text-[#1C241E]">Colosseum Boss Duel</h1>
            </div>
            <p className="text-xs font-semibold text-[#6A5F4D]">{deckTitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-xl border-2 border-[#E7C677] bg-[#FEF3D9] px-3 py-1.5 font-mono text-sm font-extrabold text-[#9A5F0C]">
            {score.toLocaleString()} pts
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 font-mono text-sm font-extrabold ${
              timeLeft <= 15
                ? 'animate-pulse border-[#C84B31] bg-[#FBEAE4] text-[#9E3520]'
                : 'border-[#A3CEF5] bg-[#E3F1FD] text-[#0A4B84]'
            }`}
          >
            <Clock className="h-4 w-4" />
            {timeLeft}s
          </span>
          <button
            type="button"
            disabled={potions <= 0}
            onClick={handleUseShieldPotion}
            className={`btn-chunky inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
              potions > 0
                ? 'border-[#1F7A4C] bg-[#E3F5EB] text-[#145333] shadow-[0_3px_0_#1F7A4C] hover:bg-[#D2F0DF]'
                : 'cursor-not-allowed border-[#D7C9AE] bg-[#EDE4D2] text-[#8E8270]'
            }`}
            title="Restores +1 HP or grants Shield Ward (earn +1 every 3-streak)"
          >
            <ShieldPlus className="h-4 w-4" />
            Ward ({potions})
          </button>
        </div>
      </div>

      {/* Sunlit Colosseum Stage */}
      <div className="relative overflow-hidden rounded-3xl border-[3px] border-[#8C6A43] bg-gradient-to-b from-[#BCE3F7] via-[#E9F5EA] to-[#DFC58B] p-5 sm:p-7 shadow-[0_6px_0_#725536]">
        {/* Distant arena pillars silhouette */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-[#D0B173] border-t-2 border-[#B39052]" />

        <div className="relative grid grid-cols-2 items-end gap-4">
          {/* HERO SIDE */}
          <div className="relative flex flex-col items-center">
            {popups
              .filter((p) => p.side === 'hero')
              .map((p) => (
                <div
                  key={p.id}
                  className="animate-dmg-float pointer-events-none absolute -top-2 left-1/2 z-20 font-display text-xl font-extrabold"
                  style={{ color: p.color, textShadow: '0 2px 0 #FFFDF8' }}
                >
                  {p.text}
                </div>
              ))}
            <KnightSvg lunging={heroAnim === 'lunge'} hurt={heroAnim === 'hurt'} shielded={shieldActive} />
            <div className="mt-2 rounded-xl border-2 border-[#8C6A43] bg-[#FFFDF8]/95 px-3 py-1.5 text-center shadow-sm">
              <p className="font-display text-sm font-bold text-[#1C241E]">
                Scholar Knight {shieldActive && '🛡️'}
              </p>
              <div className="mt-1 flex items-center justify-center gap-1">
                {Array.from({ length: MAX_PLAYER_HP }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`h-4 w-4 ${
                      i < playerHp ? 'fill-[#C84B31] text-[#C84B31]' : 'text-[#D7C9AE]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* BOSS SIDE */}
          <div className="relative flex flex-col items-center">
            {popups
              .filter((p) => p.side === 'boss')
              .map((p) => (
                <div
                  key={p.id}
                  className="animate-dmg-float pointer-events-none absolute -top-2 left-1/2 z-20 font-display text-2xl font-extrabold"
                  style={{ color: p.color, textShadow: '0 2px 0 #FFFDF8' }}
                >
                  {p.text}
                </div>
              ))}
            <BossMonsterSvg
              primary={subjectMeta.bossPrimary}
              secondary={subjectMeta.bossSecondary}
              lunging={bossAnim === 'lunge'}
              hurt={bossAnim === 'hurt'}
            />
            <div className="mt-2 w-full max-w-[210px] rounded-xl border-2 border-[#8C6A43] bg-[#FFFDF8]/95 px-3 py-1.5 text-center shadow-sm">
              <p className="font-display text-sm font-bold text-[#1C241E]">{subjectMeta.bossName}</p>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full border border-[#D7C9AE] bg-[#EDE4D2]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${bossPct}%`, backgroundColor: subjectMeta.bossPrimary }}
                />
              </div>
              <p className="mt-0.5 font-mono text-[10px] font-bold text-[#6A5F4D]">
                {bossHp} / {bossMaxHp} HP ({yearMeta.shortLabel})
              </p>
            </div>
          </div>
        </div>

        {/* Status pills */}
        <div className="relative mt-4 flex flex-wrap items-center justify-center gap-2">
          {streak >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#C84B31] bg-[#FFF5F2] px-3 py-1 text-xs font-extrabold text-[#9E3520]">
              <Flame className="h-3.5 w-3.5 text-[#C84B31]" />
              {streak}× Combo Streak!
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-[#8C6A43]/40 bg-[#FFFDF8]/90 px-3 py-1 text-xs font-bold text-[#3B3226]">
            <Zap className={`h-3.5 w-3.5 ${critPct > 0 ? 'text-[#D98A1C]' : 'text-[#9B907E]'}`} />
            {critPct > 0 ? 'Speed CRIT Ready (1.6× DMG)' : 'Normal Attack'}
          </span>
        </div>
      </div>

      {/* Battle Question Card */}
      <div className="game-card mt-5 overflow-hidden rounded-3xl">
        <div className="h-1.5 w-full bg-[#EDE4D2]">
          <div
            className="h-full bg-gradient-to-r from-[#D98A1C] to-[#F7C948] transition-all duration-75"
            style={{ width: `${critPct}%` }}
          />
        </div>

        <div className="p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#D7C9AE] bg-[#FAF5EA] px-2.5 py-0.5 font-mono text-xs font-bold text-[#5A5243]">
              Round {answeredCount + (selectedIdx === null ? 1 : 0)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#A3CEF5] bg-[#E3F1FD] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0A4B84]">
              <BookMarked className="h-3 w-3" />
              {currentQ.source.topic}
            </span>
            {currentQ.isWeakSpot && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E7B5A5] bg-[#FBEAE4] px-2.5 py-0.5 text-xs font-bold text-[#9E3520]">
                <AlertTriangle className="h-3.5 w-3.5" />
                Weak Spot
              </span>
            )}
          </div>

          <p className="font-display text-lg font-bold leading-snug text-[#1C241E] sm:text-xl">
            {currentQ.source.question}
          </p>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {currentQ.options.map((opt, idx) => {
              const isPicked = selectedIdx === idx;
              const isRight = idx === currentQ.correctIndex;
              let cls =
                'border-[#D7C9AE] bg-[#FAF5EA] text-[#1C241E] hover:border-[#1F7A4C] hover:bg-[#F2FBF6]';
              if (selectedIdx !== null) {
                if (isRight) cls = 'border-[#1F7A4C] bg-[#E3F5EB] text-[#145333]';
                else if (isPicked) cls = 'border-[#C84B31] bg-[#FBEAE4] text-[#9E3520]';
                else cls = 'border-[#E6DCC8] bg-[#FAF5EA]/50 text-[#9B907E]';
              }

              return (
                <button
                  key={`${currentQ.source.id}-${idx}`}
                  type="button"
                  disabled={selectedIdx !== null}
                  onClick={() => handleChoose(idx)}
                  className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition ${cls} ${
                    selectedIdx === null ? 'cursor-pointer active:translate-y-[1px]' : 'cursor-default'
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#D7C9AE] bg-[#FFFDF8] font-mono text-xs font-extrabold text-[#3B3226]">
                    {OPTION_KEYS[idx]}
                  </span>
                  <span className="flex-1">{opt}</span>
                </button>
              );
            })}
          </div>

          {selectedIdx !== null && bossHp > 0 && playerHp > 0 && (
            <div className="animate-pop-in mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#D7C9AE] bg-[#FAF5EA] p-4">
              <p className="max-w-xl text-sm font-medium text-[#3B3226]">
                <strong
                  className={
                    selectedIdx === currentQ.correctIndex ? 'text-[#1F7A4C]' : 'text-[#C84B31]'
                  }
                >
                  {selectedIdx === currentQ.correctIndex ? 'Direct Hit! ' : 'Boss Counter! '}
                </strong>
                {currentQ.source.explanation}
              </p>
              <button
                type="button"
                onClick={advanceQuestion}
                className="btn-chunky rounded-xl bg-[#1F7A4C] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#135032] hover:bg-[#19673F] cursor-pointer"
              >
                Next Strike →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
