import type { CustomDeck, GradeId, PlayerProgress, Question, SubjectId } from '../types';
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

export function getBuiltInPool(subject: SubjectId, grade: GradeId): Question[] {
  return BUILT_IN_QUESTIONS.filter((q) => q.subject === subject && q.grade === grade);
}

export function getAllQuestions(customDecks: CustomDeck[]): Question[] {
  const custom = customDecks.flatMap((d) => d.questions);
  return [...BUILT_IN_QUESTIONS, ...custom];
}

export function resolveActivePool(
  subject: SubjectId,
  grade: GradeId,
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

  const builtIn = getBuiltInPool(subject, grade);
  const label =
    subject === 'cs'
      ? 'Computer Science'
      : subject.charAt(0).toUpperCase() + subject.slice(1);
  return { pool: builtIn, title: `${label} · Grades ${grade}`, isCustom: false };
}
