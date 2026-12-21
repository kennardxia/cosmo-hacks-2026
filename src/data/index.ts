import type { GradeId, PlayerProgress, Question, SubjectId, YearTierId } from '../types';
import { GRADE_MAP, SUBJECT_MAP, YEAR_TIER_MAP, gradeToTier } from '../config/subjects';
import { getWeakSpotQuestions } from '../utils/storage';
import { ENGLISH_QUESTIONS } from './english';
import { ENGLISH_EXTRA_QUESTIONS } from './englishExtra';
import { MATH_QUESTIONS } from './math';
import { MATH_EXTRA_QUESTIONS } from './mathExtra';
import { SCIENCE_QUESTIONS } from './science';
import { SCIENCE_EXTRA_QUESTIONS } from './scienceExtra';
import { CS_QUESTIONS } from './cs';
import { CS_EXTRA_QUESTIONS } from './csExtra';
import { GRADE_EXTRA_QUESTIONS } from './gradeExtras';
import { GRADE_EXTRA_QUESTIONS_2 } from './gradeExtras2';

export const BUILT_IN_QUESTIONS: Question[] = [
  ...ENGLISH_QUESTIONS,
  ...ENGLISH_EXTRA_QUESTIONS,
  ...MATH_QUESTIONS,
  ...MATH_EXTRA_QUESTIONS,
  ...SCIENCE_QUESTIONS,
  ...SCIENCE_EXTRA_QUESTIONS,
  ...CS_QUESTIONS,
  ...CS_EXTRA_QUESTIONS,
  ...GRADE_EXTRA_QUESTIONS,
  ...GRADE_EXTRA_QUESTIONS_2,
];

export function getBuiltInPool(subject: SubjectId, yearTier: YearTierId): Question[] {
  return BUILT_IN_QUESTIONS.filter((q) => q.subject === subject && q.yearTier === yearTier);
}

/**
 * Returns a tailored curated question pool for an INDIVIDUAL Cambridge grade (Year 7..Year 13):
 * includes all exact-grade items PLUS matching progressive difficulty questions from its tier
 * so every single grade has a rich, grade-appropriate bank (20–30+ curated + endless procedural).
 */
export function getBuiltInPoolForGrade(subject: SubjectId, grade: GradeId): Question[] {
  const tier = gradeToTier(grade);
  const tierQuestions = BUILT_IN_QUESTIONS.filter(
    (q) => q.subject === subject && q.yearTier === tier
  );

  // Separate explicit-grade questions vs tier-shared core questions
  const exactGrade = tierQuestions.filter((q) => q.grade === grade);
  const sharedCore = tierQuestions.filter((q) => q.grade === undefined);

  // Filter shared core by progressive difficulty per grade while guaranteeing >= 18 curated items
  let preferred = sharedCore;
  if (grade === 7) preferred = sharedCore.filter((q) => q.difficulty <= 2);
  else if (grade === 8) preferred = sharedCore.filter((q) => q.difficulty <= 2 || q.difficulty === 3);
  else if (grade === 9) preferred = sharedCore.filter((q) => q.difficulty >= 2);
  else if (grade === 10) preferred = sharedCore.filter((q) => q.difficulty <= 2);
  else if (grade === 11) preferred = sharedCore.filter((q) => q.difficulty >= 2);
  else if (grade === 12) preferred = sharedCore.filter((q) => q.difficulty <= 2);
  else if (grade === 13) preferred = sharedCore.filter((q) => q.difficulty >= 2);

  const combined = [...exactGrade, ...(preferred.length >= 12 ? preferred : sharedCore)];
  return combined;
}

export function resolveActivePool(
  subject: SubjectId,
  yearTierOrGrade: YearTierId | GradeId,
  weakSpotOnly: boolean,
  progress: PlayerProgress
): { pool: Question[]; title: string } {
  if (weakSpotOnly) {
    const weak = getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress);
    if (weak.length > 0) {
      return { pool: weak, title: 'Weak-Spot Review' };
    }
  }

  const sMeta = SUBJECT_MAP[subject];
  if (typeof yearTierOrGrade === 'number') {
    const gMeta = GRADE_MAP[yearTierOrGrade];
    const syl = sMeta.syllabuses[gMeta.tier];
    return {
      pool: getBuiltInPoolForGrade(subject, yearTierOrGrade),
      title: `${gMeta.label} ${sMeta.shortName} · Cambridge ${syl.code}`,
    };
  }

  const builtIn = getBuiltInPool(subject, yearTierOrGrade);
  const yMeta = YEAR_TIER_MAP[yearTierOrGrade];
  const syl = sMeta.syllabuses[yearTierOrGrade];
  return {
    pool: builtIn,
    title: `${sMeta.name} · ${yMeta.label} (${syl.code})`,
  };
}
