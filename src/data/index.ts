import type { PlayerProgress, Question, SubjectId, YearTierId } from '../types';
import { SUBJECT_MAP, YEAR_TIER_MAP } from '../config/subjects';
import { ENGLISH_QUESTIONS } from './english';
import { ENGLISH_EXTRA_QUESTIONS } from './englishExtra';
import { MATH_QUESTIONS } from './math';
import { MATH_EXTRA_QUESTIONS } from './mathExtra';
import { SCIENCE_QUESTIONS } from './science';
import { SCIENCE_EXTRA_QUESTIONS } from './scienceExtra';
import { CS_QUESTIONS } from './cs';
import { CS_EXTRA_QUESTIONS } from './csExtra';

export const BUILT_IN_QUESTIONS: Question[] = [
  ...ENGLISH_QUESTIONS,
  ...ENGLISH_EXTRA_QUESTIONS,
  ...MATH_QUESTIONS,
  ...MATH_EXTRA_QUESTIONS,
  ...SCIENCE_QUESTIONS,
  ...SCIENCE_EXTRA_QUESTIONS,
  ...CS_QUESTIONS,
  ...CS_EXTRA_QUESTIONS,
];

export function getBuiltInPool(subject: SubjectId, yearTier: YearTierId): Question[] {
  return BUILT_IN_QUESTIONS.filter((q) => q.subject === subject && q.yearTier === yearTier);
}

export function resolveActivePool(
  subject: SubjectId,
  yearTier: YearTierId,
  weakSpotOnly: boolean,
  progress: PlayerProgress
): { pool: Question[]; title: string } {
  if (weakSpotOnly) {
    const weak = BUILT_IN_QUESTIONS.filter((q) => progress.questionStats[q.id]?.isWeakSpot);
    if (weak.length > 0) {
      return { pool: weak, title: 'Weak-Spot Review' };
    }
  }

  const builtIn = getBuiltInPool(subject, yearTier);
  const sMeta = SUBJECT_MAP[subject];
  const yMeta = YEAR_TIER_MAP[yearTier];
  const syl = sMeta.syllabuses[yearTier];
  return {
    pool: builtIn,
    title: `${sMeta.name} · ${yMeta.label} (${syl.code})`,
  };
}
