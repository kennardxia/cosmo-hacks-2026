import type { PlayerProgress, Question, SubjectId, YearTierId } from '../types';
import { generateProceduralQuestion } from '../data/procedural';

export interface ShuffledQuestion {
  source: Question;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  isWeakSpot: boolean;
}

export function fisherYatesShuffle<T>(arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function shuffleQuestionOptions(
  question: Question,
  progress: PlayerProgress
): ShuffledQuestion {
  const indexed = question.options.map((text, idx) => ({
    text,
    isCorrect: idx === question.answerIndex,
  }));
  const shuffled = fisherYatesShuffle(indexed);
  const correctIndex = shuffled.findIndex((i) => i.isCorrect) as 0 | 1 | 2 | 3;
  return {
    source: question,
    options: [shuffled[0].text, shuffled[1].text, shuffled[2].text, shuffled[3].text],
    correctIndex,
    isWeakSpot: !question.isProcedural && Boolean(progress.questionStats[question.id]?.isWeakSpot),
  };
}

/**
 * Shuffled-Bag Randomizer:
 * - Never starts deterministically at Question #1!
 * - Cycles through a full Fisher-Yates shuffled bag before repeating any question.
 * - Mixes in fresh procedural Cambridge Math & CS questions (~28% chance when not Weak-Spot-only).
 * - Prioritises Weak Spots cleanly when preferWeakSpot is true or on weighted draws.
 */
export class RandomQuestionDeck {
  private pool: Question[];
  private subject: SubjectId;
  private yearTier: YearTierId;
  private weakSpotOnly: boolean;
  private bag: Question[] = [];
  private lastId: string | null = null;

  constructor(
    pool: Question[],
    subject: SubjectId,
    yearTier: YearTierId,
    weakSpotOnly = false
  ) {
    this.pool = pool;
    this.subject = subject;
    this.yearTier = yearTier;
    this.weakSpotOnly = weakSpotOnly;
    this.refillBag();
  }

  private refillBag() {
    this.bag = fisherYatesShuffle(this.pool);
    // Prevent boundary repeat when refilling
    if (this.bag.length > 1 && this.bag[this.bag.length - 1].id === this.lastId) {
      const swapIdx = Math.floor(Math.random() * (this.bag.length - 1));
      [this.bag[this.bag.length - 1], this.bag[swapIdx]] = [
        this.bag[swapIdx],
        this.bag[this.bag.length - 1],
      ];
    }
  }

  next(progress: PlayerProgress, preferWeakSpot = false): ShuffledQuestion {
    if (this.pool.length === 0) {
      throw new Error('Cannot draw from an empty question pool.');
    }

    const weakInPool = this.pool.filter(
      (q) => progress.questionStats[q.id]?.isWeakSpot && q.id !== this.lastId
    );

    if (weakInPool.length > 0 && (preferWeakSpot || Math.random() < 0.35)) {
      const pick = weakInPool[Math.floor(Math.random() * weakInPool.length)];
      this.lastId = pick.id;
      return shuffleQuestionOptions(pick, progress);
    }

    // Mix in fresh procedural Cambridge questions for Math & CS for endless variety
    if (!this.weakSpotOnly && !preferWeakSpot && Math.random() < 0.28) {
      const proc = generateProceduralQuestion(this.subject, this.yearTier);
      if (proc) {
        this.lastId = proc.id;
        return shuffleQuestionOptions(proc, progress);
      }
    }

    if (this.bag.length === 0) {
      this.refillBag();
    }

    let drawn = this.bag.pop()!;
    if (drawn.id === this.lastId && this.bag.length > 0) {
      const alt = this.bag.pop()!;
      this.bag.unshift(drawn);
      drawn = alt;
    }
    this.lastId = drawn.id;
    return shuffleQuestionOptions(drawn, progress);
  }
}

export function pickNextQuestion(
  pool: Question[],
  progress: PlayerProgress,
  recentIds: string[],
  preferWeakSpot = false
): ShuffledQuestion {
  const avoidSet = new Set(recentIds.slice(-Math.min(6, Math.max(0, pool.length - 1))));
  const fresh = pool.filter((q) => !avoidSet.has(q.id));
  const candidates = fresh.length > 0 ? fresh : pool;
  const weak = candidates.filter((q) => progress.questionStats[q.id]?.isWeakSpot);
  const bucket =
    weak.length > 0 && (preferWeakSpot || Math.random() < 0.4) ? weak : candidates;
  const chosen = bucket[Math.floor(Math.random() * bucket.length)];
  return shuffleQuestionOptions(chosen, progress);
}
