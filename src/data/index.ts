import type { CustomDeck, PlayerProgress, Question, SubjectId, YearTierId } from '../types';
import { SUBJECT_MAP, YEAR_TIER_MAP } from '../config/subjects';
import { ENGLISH_QUESTIONS } from './english';
import { MATH_QUESTIONS } from './math';
import { SCIENCE_QUESTIONS } from './science';
import { CS_QUESTIONS } from './cs';

export const BUILT_IN_QUESTIONS: Question[] = [
  ...ENGLISH_QUESTIONS,
  ...MATH_QUESTIONS,
  ...SCIENCE_QUESTIONS,
  ...CS_QUESTIONS,
];

export function getBuiltInPool(subject: SubjectId, yearTier: YearTierId): Question[] {
  return BUILT_IN_QUESTIONS.filter((q) => q.subject === subject && q.yearTier === yearTier);
}

export function getAllQuestions(customDecks: CustomDeck[]): Question[] {
  const custom = customDecks.flatMap((d) => d.questions);
  return [...BUILT_IN_QUESTIONS, ...custom];
}

export function resolveActivePool(
  subject: SubjectId,
  yearTier: YearTierId,
  customDeckId: string | null,
  weakSpotOnly: boolean,
  progress: PlayerProgress
): { pool: Question[]; title: string; isCustom: boolean } {
  if (customDeckId) {
    const deck = progress.customDecks.find((d) => d.id === customDeckId);
    if (deck && deck.questions.length > 0) {
      return { pool: deck.questions, title: deck.name, isCustom: true };
    }
  }

  if (weakSpotOnly) {
    const all = getAllQuestions(progress.customDecks);
    const weak = all.filter((q) => progress.questionStats[q.id]?.isWeakSpot);
    if (weak.length > 0) {
      return { pool: weak, title: 'Weak-Spot Review', isCustom: false };
    }
  }

  const builtIn = getBuiltInPool(subject, yearTier);
  const sMeta = SUBJECT_MAP[subject];
  const yMeta = YEAR_TIER_MAP[yearTier];
  const syl = sMeta.syllabuses[yearTier];
  return {
    pool: builtIn,
    title: `${sMeta.name} · ${yMeta.label} (${syl.code})`,
    isCustom: false,
  };
}
