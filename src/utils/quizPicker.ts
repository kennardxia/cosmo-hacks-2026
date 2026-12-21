import type { GradeId, PlayerProgress, Question, SubjectId, YearTierId } from '../types';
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
 * - True Fisher-Yates bag with no-repeat boundary protection.
 * - Mixes fresh grade-specific procedural Cambridge questions across ALL 4 subjects (~40% mix)
 *   for virtually endless variety alongside curated Cambridge questions.
 * - Prioritises Weak Spots cleanly until answered right twice in a row.
 */
export class RandomQuestionDeck {
  private pool: Question[];
  private subject: SubjectId;
  private targetLevel: YearTierId | GradeId;
  private weakSpotOnly: boolean;
  private bag: Question[] = [];
  private lastId: string | null = null;
  private recentTexts = new Set<string>();

  constructor(
    pool: Question[],
    subject: SubjectId,
    yearTierOrGrade: YearTierId | GradeId,
    weakSpotOnly = false
  ) {
    this.pool = pool;
    this.subject = subject;
    this.targetLevel = yearTierOrGrade;
    this.weakSpotOnly = weakSpotOnly;
    this.refillBag();
  }

  private refillBag() {
    this.bag = fisherYatesShuffle(this.pool);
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

    // Mix fresh procedural Cambridge questions across all 4 subjects (~38% chance)
    if (!this.weakSpotOnly && !preferWeakSpot && Math.random() < 0.38) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const proc = generateProceduralQuestion(this.subject, this.targetLevel);
        if (proc && !this.recentTexts.has(proc.question)) {
          this.recentTexts.add(proc.question);
          if (this.recentTexts.size > 40) this.recentTexts.clear();
          this.lastId = proc.id;
          return shuffleQuestionOptions(proc, progress);
        }
      }
    }

    if (this.bag.length === 0) {
      this.refillBag();
    }
    const chosen = this.bag.pop()!;
    this.lastId = chosen.id;
    return shuffleQuestionOptions(chosen, progress);
  }
}
