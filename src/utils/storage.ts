import type {
  GameSessionResult,
  PlayerProgress,
  Question,
  QuestionStat,
} from '../types';
import { normalizeYearTier } from '../config/subjects';

const STORAGE_KEY = 'studyfort_save_v3';
const LEGACY_KEYS = ['studyfort_progress_v2', 'studyfort_progress_v1'];
const MAX_RECENT_SESSIONS = 25;

export function getLocalDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(now = new Date()): string {
  const yest = new Date(now.getTime() - 86_400_000);
  return getLocalDateKey(yest);
}

export function createDefaultProgress(): PlayerProgress {
  return {
    version: 3,
    xp: 0,
    dailyStreak: 0,
    lastActiveDate: '',
    totalAnswered: 0,
    totalCorrect: 0,
    bestStreak: 0,
    gamesPlayed: 0,
    gamesWon: 0,
    tdBestWave: 0,
    tdMapsCleared: [],
    duelBestScore: 0,
    dungeonBestRooms: 0,
    meteorBestScore: 0,
    muted: false,
    questionStats: {},
    recentSessions: [],
    lastUpdated: Date.now(),
  };
}

function sanitizeProgress(rawObj: unknown): PlayerProgress {
  const base = createDefaultProgress();
  if (!rawObj || typeof rawObj !== 'object') return base;
  const p = rawObj as Record<string, unknown>;

  const rawStats =
    p.questionStats && typeof p.questionStats === 'object'
      ? (p.questionStats as Record<string, QuestionStat>)
      : {};
  const questionStats: Record<string, QuestionStat> = {};
  for (const [k, v] of Object.entries(rawStats)) {
    if (!v || typeof v !== 'object') continue;
    questionStats[k] = {
      correct: Math.max(0, Number(v.correct) || 0),
      wrong: Math.max(0, Number(v.wrong) || 0),
      streak: Math.max(0, Number(v.streak) || 0),
      lastSeen: Number(v.lastSeen) || 0,
      isWeakSpot: Boolean(v.isWeakSpot),
    };
  }

  const rawSessions = Array.isArray(p.recentSessions) ? p.recentSessions : [];
  const recentSessions: GameSessionResult[] = rawSessions
    .filter((s) => s && typeof s === 'object')
    .slice(0, MAX_RECENT_SESSIONS)
    .map((s) => {
      const rec = s as Record<string, unknown>;
      const rawGame = String(rec.game ?? 'tower-defense');
      const game =
        rawGame === 'boss-rush'
          ? 'boss-duel'
          : (['tower-defense', 'boss-duel', 'dungeon-escape', 'meteor-defender'].includes(rawGame)
              ? (rawGame as GameSessionResult['game'])
              : 'tower-defense');
      return {
        id: String(rec.id ?? `s_${Date.now()}`),
        game,
        subject: (['english', 'math', 'science', 'cs'].includes(String(rec.subject))
          ? (rec.subject as GameSessionResult['subject'])
          : 'math'),
        yearTier: normalizeYearTier(String(rec.yearTier ?? rec.grade ?? 'y10-11')),
        deckTitle: String(rec.deckTitle ?? 'Cambridge Session'),
        weakSpotOnly: Boolean(rec.weakSpotOnly),
        victory: Boolean(rec.victory),
        score: Math.max(0, Number(rec.score) || 0),
        xpEarned: Math.max(0, Number(rec.xpEarned) || 0),
        goldEarned: rec.goldEarned !== undefined ? Number(rec.goldEarned) : undefined,
        wavesCleared: rec.wavesCleared !== undefined ? Number(rec.wavesCleared) : undefined,
        totalWaves: rec.totalWaves !== undefined ? Number(rec.totalWaves) : undefined,
        mapName: rec.mapName ? String(rec.mapName) : undefined,
        bossName: rec.bossName ? String(rec.bossName) : undefined,
        roomsCleared: rec.roomsCleared !== undefined ? Number(rec.roomsCleared) : undefined,
        totalRooms: rec.totalRooms !== undefined ? Number(rec.totalRooms) : undefined,
        meteorsStopped: rec.meteorsStopped !== undefined ? Number(rec.meteorsStopped) : undefined,
        timeRemaining: rec.timeRemaining !== undefined ? Number(rec.timeRemaining) : undefined,
        answered: Math.max(0, Number(rec.answered) || 0),
        correct: Math.max(0, Number(rec.correct) || 0),
        maxStreak: Math.max(0, Number(rec.maxStreak) || 0),
        newlyMasteredIds: Array.isArray(rec.newlyMasteredIds)
          ? rec.newlyMasteredIds.map(String)
          : [],
        missed: Array.isArray(rec.missed) ? (rec.missed as Question[]) : [],
        timestamp: Number(rec.timestamp) || Date.now(),
      };
    });

  return {
    version: 3,
    xp: Math.max(0, Number(p.xp) || Number(p.totalCorrect || 0) * 15),
    dailyStreak: Math.max(0, Number(p.dailyStreak) || 0),
    lastActiveDate: typeof p.lastActiveDate === 'string' ? p.lastActiveDate : '',
    totalAnswered: Math.max(0, Number(p.totalAnswered) || 0),
    totalCorrect: Math.max(0, Number(p.totalCorrect) || 0),
    bestStreak: Math.max(0, Number(p.bestStreak) || 0),
    gamesPlayed: Math.max(0, Number(p.gamesPlayed) || recentSessions.length),
    gamesWon: Math.max(0, Number(p.gamesWon) || recentSessions.filter((s) => s.victory).length),
    tdBestWave: Math.max(0, Number(p.tdBestWave) || 0),
    tdMapsCleared: Array.isArray(p.tdMapsCleared) ? p.tdMapsCleared.map(String) : [],
    duelBestScore: Math.max(0, Number(p.duelBestScore ?? p.brBestScore) || 0),
    dungeonBestRooms: Math.max(0, Number(p.dungeonBestRooms) || 0),
    meteorBestScore: Math.max(0, Number(p.meteorBestScore) || 0),
    muted: Boolean(p.muted),
    questionStats,
    recentSessions,
    lastUpdated: Number(p.lastUpdated) || Date.now(),
  };
}

export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const key of LEGACY_KEYS) {
        const legacy = window.localStorage.getItem(key);
        if (legacy) {
          raw = legacy;
          break;
        }
      }
    }
    if (!raw) return createDefaultProgress();
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: PlayerProgress): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const payload: PlayerProgress = { ...progress, version: 3, lastUpdated: Date.now() };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function serializeProgressBackup(progress: PlayerProgress): string {
  return JSON.stringify(
    {
      app: 'StudyFort',
      exportedAt: new Date().toISOString(),
      progress: { ...progress, version: 3 },
    },
    null,
    2
  );
}

export function parseProgressBackup(
  rawJson: string
): { progress: PlayerProgress | null; error?: string } {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const candidate =
      parsed.app === 'StudyFort' && parsed.progress && typeof parsed.progress === 'object'
        ? parsed.progress
        : parsed;
    if (!candidate || typeof candidate !== 'object') {
      return { progress: null, error: 'File is not a valid StudyFort save backup.' };
    }
    const c = candidate as Record<string, unknown>;
    if (c.totalAnswered === undefined && c.questionStats === undefined) {
      return { progress: null, error: 'Backup file is missing StudyFort progress fields.' };
    }
    return { progress: sanitizeProgress(candidate) };
  } catch {
    return { progress: null, error: 'Could not read JSON backup file.' };
  }
}

export function downloadProgressBackup(progress: PlayerProgress): void {
  const blob = new Blob([serializeProgressBackup(progress)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `studyfort-save-${getLocalDateKey()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function bumpDailyStreak(progress: PlayerProgress): { dailyStreak: number; lastActiveDate: string } {
  const today = getLocalDateKey();
  if (progress.lastActiveDate === today) {
    return {
      dailyStreak: Math.max(1, progress.dailyStreak),
      lastActiveDate: today,
    };
  }
  if (progress.lastActiveDate === getYesterdayKey()) {
    return { dailyStreak: progress.dailyStreak + 1, lastActiveDate: today };
  }
  return { dailyStreak: 1, lastActiveDate: today };
}

/**
 * Updates per-question mastery, XP, daily streak, and Weak-Spot status.
 * Procedural questions award XP/accuracy without polluting the static Weak-Spot bank.
 * Static Cambridge questions enter Weak Spots on a miss and clear after 2 right answers in a row.
 */
export function recordAnswer(
  progress: PlayerProgress,
  questionId: string,
  isCorrect: boolean,
  currentSessionStreak: number,
  isProcedural = false
): { next: PlayerProgress; newlyMastered: boolean; becameWeakSpot: boolean; xpGain: number } {
  const { dailyStreak, lastActiveDate } = bumpDailyStreak(progress);
  const xpGain = isCorrect ? 15 + Math.min(currentSessionStreak, 5) * 3 : 3;

  if (isProcedural) {
    return {
      next: {
        ...progress,
        xp: progress.xp + xpGain,
        dailyStreak,
        lastActiveDate,
        totalAnswered: progress.totalAnswered + 1,
        totalCorrect: progress.totalCorrect + (isCorrect ? 1 : 0),
        bestStreak: Math.max(progress.bestStreak, currentSessionStreak),
        lastUpdated: Date.now(),
      },
      newlyMastered: false,
      becameWeakSpot: false,
      xpGain,
    };
  }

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
    xp: progress.xp + xpGain + (newlyMastered ? 25 : 0),
    dailyStreak,
    lastActiveDate,
    totalAnswered: progress.totalAnswered + 1,
    totalCorrect: progress.totalCorrect + (isCorrect ? 1 : 0),
    bestStreak: Math.max(progress.bestStreak, currentSessionStreak),
    questionStats: {
      ...progress.questionStats,
      [questionId]: nextStat,
    },
    lastUpdated: Date.now(),
  };

  return { next, newlyMastered, becameWeakSpot, xpGain };
}

export function recordSession(
  progress: PlayerProgress,
  session: GameSessionResult
): PlayerProgress {
  const { dailyStreak, lastActiveDate } = bumpDailyStreak(progress);
  const tdMapsCleared =
    session.game === 'tower-defense' && session.victory && session.mapName
      ? Array.from(new Set([...progress.tdMapsCleared, session.mapName]))
      : progress.tdMapsCleared;

  return {
    ...progress,
    xp: progress.xp + session.xpEarned,
    dailyStreak,
    lastActiveDate,
    gamesPlayed: progress.gamesPlayed + 1,
    gamesWon: progress.gamesWon + (session.victory ? 1 : 0),
    tdBestWave:
      session.game === 'tower-defense'
        ? Math.max(progress.tdBestWave, session.wavesCleared ?? 0)
        : progress.tdBestWave,
    tdMapsCleared,
    duelBestScore:
      session.game === 'boss-duel'
        ? Math.max(progress.duelBestScore, session.score)
        : progress.duelBestScore,
    dungeonBestRooms:
      session.game === 'dungeon-escape'
        ? Math.max(progress.dungeonBestRooms, session.roomsCleared ?? 0)
        : progress.dungeonBestRooms,
    meteorBestScore:
      session.game === 'meteor-defender'
        ? Math.max(progress.meteorBestScore, session.score)
        : progress.meteorBestScore,
    recentSessions: [session, ...progress.recentSessions].slice(0, MAX_RECENT_SESSIONS),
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
