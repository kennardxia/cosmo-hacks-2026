import type {
  CustomDeck,
  GameSessionResult,
  PlayerProgress,
  Question,
  QuestionStat,
} from '../types';
import { normalizeYearTier } from '../config/subjects';

const STORAGE_KEY = 'studyfort_progress_v2';
const LEGACY_KEY = 'studyfort_progress_v1';
const MAX_RECENT_SESSIONS = 15;

export function createDefaultProgress(): PlayerProgress {
  return {
    totalAnswered: 0,
    totalCorrect: 0,
    bestStreak: 0,
    tdBestWave: 0,
    brBestScore: 0,
    muted: false,
    questionStats: {},
    customDecks: [],
    recentSessions: [],
    lastUpdated: Date.now(),
  };
}

function migrateCustomDeck(raw: unknown): CustomDeck | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  if (!d.id || !d.name || !Array.isArray(d.questions)) return null;
  const yearTier = normalizeYearTier(String(d.yearTier ?? d.grade ?? 'y10-11'));
  const questions: Question[] = (d.questions as Array<Record<string, unknown>>)
    .filter((q) => q && typeof q.question === 'string' && Array.isArray(q.options))
    .map((q, idx) => ({
      id: String(q.id ?? `${d.id}_q${idx + 1}`),
      subject: (q.subject as CustomDeck['subject']) ?? (d.subject as CustomDeck['subject']) ?? 'cs',
      yearTier: normalizeYearTier(String(q.yearTier ?? q.grade ?? yearTier)),
      topic: String(q.topic ?? 'Custom Deck'),
      question: String(q.question),
      options: q.options as [string, string, string, string],
      answerIndex: Number(q.answerIndex ?? 0) as 0 | 1 | 2 | 3,
      explanation: String(q.explanation ?? ''),
      difficulty: (Number(q.difficulty ?? 2) as 1 | 2 | 3),
      customDeckId: String(d.id),
    }));
  if (questions.length === 0) return null;
  return {
    id: String(d.id),
    name: String(d.name),
    subject: (d.subject as CustomDeck['subject']) ?? 'cs',
    yearTier,
    description: String(d.description ?? ''),
    createdAt: Number(d.createdAt ?? Date.now()),
    questions,
  };
}

export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const customDecks = Array.isArray(parsed.customDecks)
      ? parsed.customDecks.map(migrateCustomDeck).filter((d): d is CustomDeck => d !== null)
      : [];
    const recentSessions = Array.isArray(parsed.recentSessions)
      ? parsed.recentSessions.map((s) => ({
          ...s,
          yearTier: normalizeYearTier(
            (s as unknown as { yearTier?: string; grade?: string }).yearTier ??
              (s as unknown as { grade?: string }).grade
          ),
        }))
      : [];

    return {
      ...createDefaultProgress(),
      ...parsed,
      questionStats: parsed.questionStats ?? {},
      customDecks,
      recentSessions,
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...progress, lastUpdated: Date.now() })
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Updates per-question mastery and Weak-Spot status.
 * A wrong answer flags the question as a Weak Spot.
 * Answering it correctly twice in a row clears the Weak-Spot flag (mastered recovery!).
 */
export function recordAnswer(
  progress: PlayerProgress,
  questionId: string,
  isCorrect: boolean,
  currentSessionStreak: number
): { next: PlayerProgress; newlyMastered: boolean; becameWeakSpot: boolean } {
  const prevStat: QuestionStat = progress.questionStats[questionId] ?? {
    correct: 0,
    wrong: 0,
    streak: 0,
    lastSeen: 0,
    isWeakSpot: false,
  };

  const nextStreak = isCorrect ? prevStat.streak + 1 : 0;
  const wasWeak = prevStat.isWeakSpot;
  const isNowWeak = isCorrect ? (wasWeak ? nextStreak < 2 : false) : true;
  const newlyMastered = wasWeak && !isNowWeak;
  const becameWeakSpot = !wasWeak && isNowWeak;

  const nextStat: QuestionStat = {
    correct: prevStat.correct + (isCorrect ? 1 : 0),
    wrong: prevStat.wrong + (isCorrect ? 0 : 1),
    streak: nextStreak,
    lastSeen: Date.now(),
    isWeakSpot: isNowWeak,
  };

  const next: PlayerProgress = {
    ...progress,
    totalAnswered: progress.totalAnswered + 1,
    totalCorrect: progress.totalCorrect + (isCorrect ? 1 : 0),
    bestStreak: Math.max(progress.bestStreak, currentSessionStreak),
    questionStats: {
      ...progress.questionStats,
      [questionId]: nextStat,
    },
    lastUpdated: Date.now(),
  };

  return { next, newlyMastered, becameWeakSpot };
}

export function recordSession(
  progress: PlayerProgress,
  session: GameSessionResult
): PlayerProgress {
  return {
    ...progress,
    tdBestWave:
      session.game === 'tower-defense'
        ? Math.max(progress.tdBestWave, session.wavesCleared ?? 0)
        : progress.tdBestWave,
    brBestScore:
      session.game === 'boss-rush'
        ? Math.max(progress.brBestScore, session.score)
        : progress.brBestScore,
    recentSessions: [session, ...progress.recentSessions].slice(0, MAX_RECENT_SESSIONS),
    lastUpdated: Date.now(),
  };
}

export function addCustomDeck(progress: PlayerProgress, deck: CustomDeck): PlayerProgress {
  const existingIdx = progress.customDecks.findIndex((d) => d.id === deck.id);
  const customDecks =
    existingIdx >= 0
      ? progress.customDecks.map((d, i) => (i === existingIdx ? deck : d))
      : [deck, ...progress.customDecks];
  return {
    ...progress,
    customDecks,
    lastUpdated: Date.now(),
  };
}

export function removeCustomDeck(progress: PlayerProgress, deckId: string): PlayerProgress {
  return {
    ...progress,
    customDecks: progress.customDecks.filter((d) => d.id !== deckId),
    lastUpdated: Date.now(),
  };
}

export function isQuestionMastered(stat: QuestionStat | undefined): boolean {
  if (!stat) return false;
  return !stat.isWeakSpot && stat.streak >= 1 && stat.correct >= 1;
}

export function getWeakSpotQuestions(
  allQuestions: Question[],
  progress: PlayerProgress
): Question[] {
  return allQuestions.filter((q) => progress.questionStats[q.id]?.isWeakSpot);
}

export function getPoolStats(questions: Question[], progress: PlayerProgress) {
  let mastered = 0;
  let weakSpots = 0;
  let seen = 0;
  let totalCorrect = 0;
  let totalAttempts = 0;

  for (const q of questions) {
    const stat = progress.questionStats[q.id];
    if (!stat) continue;
    seen += 1;
    totalCorrect += stat.correct;
    totalAttempts += stat.correct + stat.wrong;
    if (stat.isWeakSpot) weakSpots += 1;
    else if (isQuestionMastered(stat)) mastered += 1;
  }

  return {
    total: questions.length,
    seen,
    mastered,
    weakSpots,
    accuracy: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0,
  };
}
