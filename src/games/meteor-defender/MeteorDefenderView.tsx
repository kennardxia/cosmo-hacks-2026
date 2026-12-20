import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  Flame,
  Heart,
  Sparkles,
  Target,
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

interface MeteorDefenderViewProps {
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

const CANVAS_W = 800;
const CANVAS_H = 380;
const TOTAL_ROUNDS = 10;
const MAX_SHIELD = 4;
const KEYS = ['A', 'B', 'C', 'D'] as const;
const LANE_X = [125, 308, 492, 675];
const LANE_COLORS = ['#C84B31', '#D98A1C', '#1F7A4C', '#0F6CBD'];

interface MeteorObj {
  idx: number;
  x: number;
  y: number;
  speed: number;
  radius: number;
  color: string;
  destroyed: boolean;
}

interface LaserBolt {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export function MeteorDefenderView({
  subject,
  yearTier,
  deckTitle,
  weakSpotOnly,
  pool,
  progress,
  onAnswerRecorded,
  onComplete,
  onExit,
}: MeteorDefenderViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const deckRef = useRef(new RandomQuestionDeck(pool, subject, yearTier, weakSpotOnly));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [round, setRound] = useState(1);
  const [shield, setShield] = useState(MAX_SHIELD);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [currentQ, setCurrentQ] = useState<ShuffledQuestion>(() =>
    deckRef.current.next(progress, weakSpotOnly)
  );
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    message: string;
    explanation: string;
  } | null>(null);

  const meteorsRef = useRef<MeteorObj[]>([]);
  const boltsRef = useRef<LaserBolt[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const cannonAngleRef = useRef(-Math.PI / 2);
  const shakeRef = useRef(0);
  const roundPausedRef = useRef(false);
  const finishedRef = useRef(false);

  const statsRef = useRef({
    answered: 0,
    correct: 0,
    streak: 0,
    maxStreak: 0,
    meteorsStopped: 0,
    score: 0,
    shield: MAX_SHIELD,
    round: 1,
    missed: [] as Question[],
    newlyMasteredIds: [] as string[],
  });

  const spawnRoundMeteors = useCallback((roundNum: number) => {
    const baseSpeed = 24 + roundNum * 3.4;
    meteorsRef.current = [0, 1, 2, 3].map((idx) => ({
      idx,
      x: LANE_X[idx],
      y: 36 + (idx % 2) * 14,
      speed: baseSpeed + (idx % 2) * 2.5,
      radius: 26,
      color: LANE_COLORS[idx],
      destroyed: false,
    }));
    roundPausedRef.current = false;
  }, []);

  const finishGame = useCallback(
    (victory: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      roundPausedRef.current = true;
      if (victory) sfx.victory();
      else sfx.defeat();
      const s = statsRef.current;
      onComplete({
        id: `met_${Date.now().toString(36)}`,
        game: 'meteor-defender',
        subject,
        yearTier,
        deckTitle,
        weakSpotOnly,
        victory,
        score: s.score,
        xpEarned: s.meteorsStopped * 16 + (victory ? 115 : 20),
        meteorsStopped: s.meteorsStopped,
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

  const spawnExplosion = (x: number, y: number, color: string, count = 18) => {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 60 + Math.random() * 140;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        size: 2.5 + Math.random() * 3,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
      });
    }
  };

  const resolveShot = useCallback(
    (pickedIdx: number | null) => {
      if (roundPausedRef.current || finishedRef.current) return;
      roundPausedRef.current = true;
      const s = statsRef.current;
      s.answered += 1;

      const isTimeout = pickedIdx === null;
      const isCorrect = pickedIdx === currentQ.correctIndex;
      const targetMeteor =
        pickedIdx !== null ? meteorsRef.current[pickedIdx] : meteorsRef.current[currentQ.correctIndex];

      if (targetMeteor) {
        const cx = CANVAS_W / 2;
        const cy = CANVAS_H - 42;
        cannonAngleRef.current = Math.atan2(targetMeteor.y - cy, targetMeteor.x - cx);
        if (!isTimeout) {
          boltsRef.current.push({
            x1: cx,
            y1: cy,
            x2: targetMeteor.x,
            y2: targetMeteor.y,
            color: isCorrect ? '#FDE047' : '#FB7185',
            life: 0.26,
            maxLife: 0.26,
          });
        }
      }

      if (isCorrect) {
        s.correct += 1;
        s.streak += 1;
        s.maxStreak = Math.max(s.maxStreak, s.streak);
        s.meteorsStopped += 1;
        const heightBonus = targetMeteor ? Math.max(0, Math.round((CANVAS_H - 90 - targetMeteor.y) * 0.6)) : 0;
        const gained = 120 + heightBonus + Math.min(s.streak - 1, 5) * 25;
        s.score += gained;
        setScore(s.score);
        setStreak(s.streak);

        const { newlyMastered } = onAnswerRecorded(
          currentQ.source.id,
          true,
          s.streak,
          currentQ.source.isProcedural
        );
        if (newlyMastered) s.newlyMasteredIds.push(currentQ.source.id);

        for (const m of meteorsRef.current) {
          m.destroyed = true;
          spawnExplosion(m.x, m.y, m.idx === pickedIdx ? '#FDE047' : '#F97316', m.idx === pickedIdx ? 22 : 9);
        }
        shakeRef.current = 5;
        sfx.hitBoss(s.streak >= 3);
        setFeedback({
          correct: true,
          message: `Meteor Intercepted! +${gained} pts`,
          explanation: currentQ.source.explanation,
        });
      } else {
        s.streak = 0;
        s.shield = Math.max(0, s.shield - 1);
        setStreak(0);
        setShield(s.shield);
        if (!currentQ.source.isProcedural) s.missed.push(currentQ.source);
        onAnswerRecorded(currentQ.source.id, false, 0, currentQ.source.isProcedural);
        shakeRef.current = 9;
        sfx.wrong();
        if (targetMeteor) spawnExplosion(targetMeteor.x, targetMeteor.y, '#C84B31', 18);
        setFeedback({
          correct: false,
          message: isTimeout
            ? 'Impact! Meteors breached the shield (-1 Shield)'
            : `Wrong target! Correct was ${KEYS[currentQ.correctIndex]} (-1 Shield)`,
          explanation: currentQ.source.explanation,
        });
      }
    },
    [currentQ, onAnswerRecorded]
  );

  const nextRound = useCallback(() => {
    const s = statsRef.current;
    setFeedback(null);
    if (s.shield <= 0) {
      finishGame(false);
      return;
    }
    if (s.round >= TOTAL_ROUNDS) {
      s.score += s.shield * 100;
      finishGame(true);
      return;
    }
    s.round += 1;
    setRound(s.round);
    setCurrentQ(deckRef.current.next(progressRef.current, weakSpotOnly));
    spawnRoundMeteors(s.round);
  }, [finishGame, spawnRoundMeteors, weakSpotOnly]);

  // Spawn wave 1 on mount
  useEffect(() => {
    spawnRoundMeteors(1);
  }, [spawnRoundMeteors]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (feedback) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          nextRound();
        }
        return;
      }
      const k = e.key.toLowerCase();
      const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      if (k in map) {
        e.preventDefault();
        resolveShot(map[k]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [feedback, nextRound, resolveShot]);

  const resolveShotRef = useRef(resolveShot);
  resolveShotRef.current = resolveShot;

  // 60 FPS Canvas Arcade Loop (mount once — zero flicker between rounds)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      shakeRef.current = Math.max(0, shakeRef.current - dt * 22);

      // Update meteors
      if (!roundPausedRef.current && !finishedRef.current) {
        let breached = false;
        for (const m of meteorsRef.current) {
          if (m.destroyed) continue;
          m.y += m.speed * dt;
          if (m.y >= CANVAS_H - 72) {
            breached = true;
          }
        }
        if (breached) {
          resolveShotRef.current(null);
        }
      }

      // Update bolts & sparks
      for (let i = boltsRef.current.length - 1; i >= 0; i--) {
        boltsRef.current[i].life -= dt;
        if (boltsRef.current[i].life <= 0) boltsRef.current.splice(i, 1);
      }
      for (let i = sparksRef.current.length - 1; i >= 0; i--) {
        const sp = sparksRef.current[i];
        sp.life -= dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 120 * dt;
        if (sp.life <= 0) sparksRef.current.splice(i, 1);
      }

      // Render crisp daytime sky + castle hills!
      ctx.save();
      if (shakeRef.current > 0.2) {
        ctx.translate(
          (Math.random() - 0.5) * shakeRef.current * 2,
          (Math.random() - 0.5) * shakeRef.current * 2
        );
      }

      const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      sky.addColorStop(0, '#1D4E89');
      sky.addColorStop(0.58, '#4F98CA');
      sky.addColorStop(1, '#F2D399');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Soft clouds
      ctx.fillStyle = 'rgba(255,253,248,0.28)';
      ctx.beginPath();
      ctx.arc(140, 86, 26, 0, Math.PI * 2);
      ctx.arc(170, 82, 32, 0, Math.PI * 2);
      ctx.arc(204, 88, 22, 0, Math.PI * 2);
      ctx.arc(610, 74, 24, 0, Math.PI * 2);
      ctx.arc(642, 70, 30, 0, Math.PI * 2);
      ctx.fill();

      // Danger horizon line
      ctx.strokeStyle = 'rgba(200, 75, 49, 0.4)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_H - 72);
      ctx.lineTo(CANVAS_W, CANVAS_H - 72);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rolling emerald hills
      ctx.fillStyle = '#53913A';
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_H);
      ctx.quadraticCurveTo(180, CANVAS_H - 96, 400, CANVAS_H - 58);
      ctx.quadraticCurveTo(620, CANVAS_H - 92, CANVAS_W, CANVAS_H - 42);
      ctx.lineTo(CANVAS_W, CANVAS_H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#3E7A2D';
      ctx.fillRect(0, CANVAS_H - 46, CANVAS_W, 46);

      // Little village cottages on left & right
      for (const hx of [88, 152, 646, 710]) {
        ctx.fillStyle = '#F5EFE2';
        ctx.strokeStyle = '#2A2118';
        ctx.lineWidth = 2;
        ctx.fillRect(hx - 16, CANVAS_H - 64, 32, 22);
        ctx.strokeRect(hx - 16, CANVAS_H - 64, 32, 22);
        ctx.fillStyle = '#C84B31';
        ctx.beginPath();
        ctx.moveTo(hx - 20, CANVAS_H - 64);
        ctx.lineTo(hx, CANVAS_H - 80);
        ctx.lineTo(hx + 20, CANVAS_H - 64);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Central Watchtower Cannon
      const cx = CANVAS_W / 2;
      const cy = CANVAS_H - 42;
      ctx.fillStyle = '#DDD3BE';
      ctx.strokeStyle = '#2A2118';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(cx - 28, CANVAS_H - 64, 56, 44, 6);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy - 16);
      ctx.rotate(cannonAngleRef.current);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-8, -8, 34, 16, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F2B632';
      ctx.fillRect(4, -8, 6, 16);
      ctx.restore();

      // Meteors (A / B / C / D)
      for (const m of meteorsRef.current) {
        if (m.destroyed) continue;
        // Fiery tail
        const tail = ctx.createLinearGradient(m.x, m.y, m.x, m.y - 54);
        tail.addColorStop(0, 'rgba(249, 115, 22, 0.85)');
        tail.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = tail;
        ctx.beginPath();
        ctx.moveTo(m.x - 18, m.y - 4);
        ctx.lineTo(m.x, m.y - 56);
        ctx.lineTo(m.x + 18, m.y - 4);
        ctx.closePath();
        ctx.fill();

        // Rocky meteor core with A/B/C/D badge
        ctx.fillStyle = m.color;
        ctx.strokeStyle = '#1C241E';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFDF8';
        ctx.font = '700 20px "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(KEYS[m.idx], m.x, m.y + 1);
      }

      // Cannon bolts
      for (const b of boltsRef.current) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1 - 16);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.restore();
      }

      // Sparks
      for (const sp of sparksRef.current) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (roundPausedRef.current || finishedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const wy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

    for (const m of meteorsRef.current) {
      if (!m.destroyed && Math.hypot(wx - m.x, wy - m.y) <= m.radius + 16) {
        resolveShot(m.idx);
        return;
      }
    }
  };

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
              <Target className="h-5 w-5 text-[#0F6CBD]" />
              <h1 className="font-display text-xl font-bold text-[#1C241E]">Meteor Defender</h1>
            </div>
            <p className="text-xs font-semibold text-[#6A5F4D]">{deckTitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-xl border-2 border-[#A3CEF5] bg-[#E3F1FD] px-3 py-1.5 font-mono text-sm font-extrabold text-[#0A4B84]">
            Wave {round}/{TOTAL_ROUNDS}
          </span>
          <span className="rounded-xl border-2 border-[#E7C677] bg-[#FEF3D9] px-3 py-1.5 font-mono text-sm font-extrabold text-[#9A5F0C]">
            {score} pts
          </span>
          {streak >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-xl border-2 border-[#C84B31] bg-[#FBEAE4] px-2.5 py-1.5 text-xs font-extrabold text-[#9E3520]">
              <Flame className="h-3.5 w-3.5" />
              {streak}×
            </span>
          )}
          <div className="inline-flex items-center gap-1 rounded-xl border-2 border-[#E7B5A5] bg-[#FFFDF8] px-3 py-1.5">
            {Array.from({ length: MAX_SHIELD }).map((_, i) => (
              <Heart
                key={i}
                className={`h-4 w-4 ${
                  i < shield ? 'fill-[#C84B31] text-[#C84B31]' : 'text-[#D7C9AE]'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Question Banner */}
      <div className="game-card mb-3 rounded-2xl p-4 sm:p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#A3CEF5] bg-[#E3F1FD] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0A4B84]">
            <BookMarked className="h-3 w-3" />
            {currentQ.source.topic}
          </span>
          {currentQ.isWeakSpot && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#E7B5A5] bg-[#FBEAE4] px-2.5 py-0.5 text-xs font-bold text-[#9E3520]">
              <AlertTriangle className="h-3 w-3" />
              Weak Spot
            </span>
          )}
          <span className="ml-auto text-xs font-semibold text-[#6A5F4D]">
            Click the matching meteor or press A–D!
          </span>
        </div>
        <p className="font-display text-lg font-bold text-[#1C241E] sm:text-xl">
          {currentQ.source.question}
        </p>
      </div>

      {/* Interactive Sky Canvas */}
      <div className="overflow-hidden rounded-2xl border-[3px] border-[#8C6A43] bg-[#1D4E89] p-1 shadow-[0_5px_0_#725536]">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onClick={handleCanvasClick}
          className="block aspect-[800/380] w-full cursor-crosshair rounded-xl touch-none"
        />
      </div>

      {/* Answer Legend / Quick Fire Buttons */}
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {currentQ.options.map((opt, idx) => {
          const isRight = idx === currentQ.correctIndex;
          return (
            <button
              key={`${currentQ.source.id}-${idx}`}
              type="button"
              disabled={feedback !== null}
              onClick={() => resolveShot(idx)}
              className={`btn-chunky flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-bold transition ${
                feedback
                  ? isRight
                    ? 'border-[#1F7A4C] bg-[#E3F5EB] text-[#145333]'
                    : 'border-[#E6DCC8] bg-[#FAF5EA]/60 text-[#9B907E]'
                  : 'border-[#D7C9AE] bg-[#FFFDF8] text-[#1C241E] shadow-[0_3px_0_#CBBBA0] hover:bg-[#FAF5EA] cursor-pointer'
              }`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold text-white"
                style={{ backgroundColor: LANE_COLORS[idx] }}
              >
                {KEYS[idx]}
              </span>
              <span className="flex-1">{opt}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          className={`animate-pop-in mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-4 ${
            feedback.correct
              ? 'border-[#1F7A4C] bg-[#E3F5EB]'
              : 'border-[#C84B31] bg-[#FBEAE4]'
          }`}
        >
          <div className="max-w-xl">
            <p
              className={`flex items-center gap-1.5 text-sm font-extrabold ${
                feedback.correct ? 'text-[#145333]' : 'text-[#9E3520]'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              {feedback.message}
            </p>
            <p className="mt-1 text-xs font-medium text-[#3B3226]">{feedback.explanation}</p>
          </div>
          <button
            type="button"
            onClick={nextRound}
            className="btn-chunky rounded-xl bg-[#1F7A4C] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#135032] hover:bg-[#19673F] cursor-pointer"
          >
            {shield <= 0 || round >= TOTAL_ROUNDS ? 'View Recap →' : 'Next Wave →'}
          </button>
        </div>
      )}
    </div>
  );
}
