import type { PlayerProgress, Question } from '../types';

export interface ShuffledQuestion {
  source: Question;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  isWeakSpot: boolean;
}

function randomShuffle<T>(arr: T[]): T[] {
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
  const shuffled = randomShuffle(indexed);
  const correctIndex = shuffled.findIndex((i) => i.isCorrect) as 0 | 1 | 2 | 3;
  return {
    source: question,
    options: [shuffled[0].text, shuffled[1].text, shuffled[2].text, shuffled[3].text],
    correctIndex,
    isWeakSpot: Boolean(progress.questionStats[question.id]?.isWeakSpot),
  };
}

/**
 * Picks the next question with smart Weak-Spot priority.
 * Avoids repeating the most recently asked questions when the pool has enough items.
 */
export function pickNextQuestion(
  pool: Question[],
  progress: PlayerProgress,
  recentIds: string[],
  preferWeakSpot = false
): ShuffledQuestion {
  if (pool.length === 0) {
    throw new Error('Cannot pick from an empty question pool.');
  }

  const weak = pool.filter((q) => progress.questionStats[q.id]?.isWeakSpot);
  const avoidSet = new Set(recentIds.slice(-Math.min(4, Math.max(0, pool.length - 1))));
  const nonRecent = pool.filter((q) => !avoidSet.has(q.id));
  const candidates = nonRecent.length > 0 ? nonRecent : pool;

  const weakCandidates = candidates.filter((q) => progress.questionStats[q.id]?.isWeakSpot);
  let chosen: Question;

  if (weakCandidates.length > 0 && (preferWeakSpot || Math.random() < 0.48)) {
    chosen = weakCandidates[Math.floor(Math.random() * weakCandidates.length)];
  } else if (weak.length > 0 && preferWeakSpot) {
    chosen = weak[Math.floor(Math.random() * weak.length)];
  } else {
    // Slightly prefer unseen questions first so players explore the whole grade deck
    const unseen = candidates.filter((q) => !progress.questionStats[q.id]);
    const bucket = unseen.length > 0 && Math.random() < 0.65 ? unseen : candidates;
    chosen = bucket[Math.floor(Math.random() * bucket.length)];
  }

  return shuffleQuestionOptions(chosen, progress);
}
