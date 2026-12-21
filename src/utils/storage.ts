import type {
  ChessSavedGame,
  GameModeId,
  GameSessionResult,
  GradeId,
  HeroSkinId,
  PlayerProgress,
  Question,
  QuestionStat,
  SessionActivityId,
  SubjectId,
  ThemeMode,
  TopicStat,
} from '../types';
import { normalizeDifficulty, normalizeGrade, normalizeYearTier } from '../config/subjects';
import { HERO_SKIN_MAP } from '../config/skins';

const DEFAULT_ALCHEMY_STARTERS = ['hydrogen', 'oxygen', 'carbon', 'water', 'energy', 'earth'];

const STORAGE_KEY = 'studyfort_save_v4';
const LEGACY_KEYS = ['studyfort_save_v3', 'studyfort_progress_v2', 'studyfort_progress_v1'];
const MAX_RECENT_SESSIONS = 60;
const VALID_SKINS = new Set<HeroSkinId>([
  'knight',
  'ranger',
  'frostmage',
  'cyber',
  'paladin',
  'dragonrider',
]);
const VALID_SUBJECTS = new Set<SubjectId>(['english', 'math', 'science', 'cs']);

export function getLocalDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(now = new Date()): string {
  return getLocalDateKey(new Date(now.getTime() - 86_400_000));
}

/**
 * Formats a Unix ms timestamp cleanly as: "Mon, 21 Dec 2026 · 17:42"
 */
export function formatSessionTimestamp(ts: number): string {
  const d = new Date(ts || Date.now());
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()} · ${hh}:${mm}`;
}

export function createDefaultProgress(): PlayerProgress {
  return {
    version: 4,
    xp: 0,
    coins: 60,
    dailyStreak: 0,
    lastActiveDate: '',
    totalAnswered: 0,
    totalCorrect: 0,
    bestStreak: 0,
    gamesPlayed: 0,
    gamesWon: 0,
    tdBestWave: 0,
    tdMapsCleared: [],
    skyTilesBestScore: 0,
    skyTilesWins: 0,
    bossRaidBestScore: 0,
    bossRaidDefeated: [],
    unlockedSkins: ['knight'],
    equippedSkin: 'knight',
    muted: false,
    volume: 0.72,
    theme: 'light',
    questionStats: {},
    topicStats: {},
    savedWeakQuestions: {},
    recentSessions: [],
    alchemyDiscovered: [...DEFAULT_ALCHEMY_STARTERS],
    chessReviews: [],
    wordleStats: { played: 0, won: 0, currentStreak: 0, bestStreak: 0 },
    vaultDefuseWins: 0,
    laserGolfWins: 0,
    lastUpdated: Date.now(),
  };
}

function normalizeActivityId(raw: string): SessionActivityId {
  if (
    raw === 'weak-drill' ||
    raw === 'quick-quiz' ||
    raw === 'chess' ||
    raw === 'wordle' ||
    raw === 'vault-defuse' ||
    raw === 'laser-golf' ||
    raw === 'alchemy'
  ) {
    return raw;
  }
  if (raw === 'td-3d' || raw === 'tower-defense') return 'td-3d';
  if (raw === 'skytiles-3d' || raw === 'runner-3d' || raw === 'meteor-defender') {
    return 'skytiles-3d';
  }
  if (
    raw === 'bossraid-3d' ||
    raw === 'arena-3d' ||
    raw === 'boss-duel' ||
    raw === 'boss-rush' ||
    raw === 'dungeon-escape'
  ) {
    return 'bossraid-3d';
  }
  return 'td-3d';
}

function normalizeGameId(raw: string): GameModeId {
  const act = normalizeActivityId(raw);
  if (act === 'td-3d' || act === 'skytiles-3d' || act === 'bossraid-3d') return act;
  return 'td-3d';
}

function normalizeSubject(raw: unknown): SubjectId {
  const s = String(raw ?? 'math') as SubjectId;
  return VALID_SUBJECTS.has(s) ? s : 'math';
}

export function sanitizeProgress(rawObj: unknown): PlayerProgress {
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
      addedAt: v.addedAt ? Number(v.addedAt) : undefined,
      subject: v.subject ? normalizeSubject(v.subject) : undefined,
      grade: v.grade ? normalizeGrade(v.grade) : undefined,
      topic: typeof v.topic === 'string' ? v.topic : undefined,
    };
  }

  const rawTopics =
    p.topicStats && typeof p.topicStats === 'object'
      ? (p.topicStats as Record<string, TopicStat>)
      : {};
  const topicStats: Record<string, TopicStat> = {};
  for (const [k, v] of Object.entries(rawTopics)) {
    if (!v || typeof v !== 'object') continue;
    topicStats[k] = {
      key: k,
      subject: normalizeSubject(v.subject),
      grade: normalizeGrade(v.grade),
      topic: String(v.topic ?? k),
      correct: Math.max(0, Number(v.correct) || 0),
      wrong: Math.max(0, Number(v.wrong) || 0),
      lastSeen: Number(v.lastSeen) || Date.now(),
    };
  }

  const rawSavedWeak =
    p.savedWeakQuestions && typeof p.savedWeakQuestions === 'object'
      ? (p.savedWeakQuestions as Record<string, Question>)
      : {};
  const savedWeakQuestions: Record<string, Question> = {};
  for (const [k, q] of Object.entries(rawSavedWeak)) {
    if (!q || typeof q !== 'object' || !Array.isArray(q.options) || q.options.length !== 4) continue;
    if (questionStats[k]?.isWeakSpot) {
      savedWeakQuestions[k] = q;
    }
  }

  const rawSessions = Array.isArray(p.recentSessions) ? p.recentSessions : [];
  const recentSessions: GameSessionResult[] = rawSessions
    .filter((s) => s && typeof s === 'object')
    .slice(0, MAX_RECENT_SESSIONS)
    .map((s) => {
      const rec = s as Record<string, unknown>;
      const yearTier = normalizeYearTier(String(rec.yearTier ?? rec.grade ?? 'y10-11'));
      const grade: GradeId = rec.grade ? normalizeGrade(rec.grade) : normalizeGrade(yearTier);
      return {
        id: String(rec.id ?? `s_${Date.now()}`),
        game: normalizeActivityId(String(rec.game ?? 'td-3d')),
        subject: normalizeSubject(rec.subject),
        yearTier,
        grade,
        difficulty: rec.difficulty ? normalizeDifficulty(rec.difficulty) : undefined,
        deckTitle: String(rec.deckTitle ?? 'Cambridge Session'),
        weakSpotOnly: Boolean(rec.weakSpotOnly),
        victory: Boolean(rec.victory),
        score: Math.max(0, Number(rec.score) || 0),
        xpEarned: Math.max(0, Number(rec.xpEarned) || 0),
        coinsEarned: Math.max(0, Number(rec.coinsEarned) || 0),
        metaNote: typeof rec.metaNote === 'string' ? rec.metaNote : undefined,
        wavesCleared: rec.wavesCleared !== undefined ? Number(rec.wavesCleared) : undefined,
        totalWaves: rec.totalWaves !== undefined ? Number(rec.totalWaves) : undefined,
        mapName: rec.mapName ? String(rec.mapName) : undefined,
        roundsSurvived: rec.roundsSurvived !== undefined ? Number(rec.roundsSurvived) : undefined,
        totalRounds: rec.totalRounds !== undefined ? Number(rec.totalRounds) : undefined,
        placement: rec.placement !== undefined ? Number(rec.placement) : undefined,
        bossName: rec.bossName ? String(rec.bossName) : undefined,
        bossPhaseReached:
          rec.bossPhaseReached !== undefined ? Number(rec.bossPhaseReached) : undefined,
        critsLanded: rec.critsLanded !== undefined ? Number(rec.critsLanded) : undefined,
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

  const unlockedRaw = Array.isArray(p.unlockedSkins) ? p.unlockedSkins : ['knight'];
  const unlockedSet = new Set<HeroSkinId>(['knight']);
  for (const sk of unlockedRaw) {
    if (VALID_SKINS.has(sk as HeroSkinId)) unlockedSet.add(sk as HeroSkinId);
  }
  const unlockedSkins = Array.from(unlockedSet);
  const rawEquipped = String(p.equippedSkin ?? 'knight') as HeroSkinId;
  const equippedSkin = unlockedSet.has(rawEquipped) ? rawEquipped : 'knight';
  const theme: ThemeMode = p.theme === 'dark' ? 'dark' : 'light';

  return {
    version: 4,
    xp: Math.max(0, Number(p.xp) || Number(p.totalCorrect || 0) * 15),
    coins: Math.max(
      0,
      p.coins !== undefined ? Number(p.coins) || 0 : 60 + Number(p.totalCorrect || 0) * 8
    ),
    dailyStreak: Math.max(0, Number(p.dailyStreak) || 0),
    lastActiveDate: typeof p.lastActiveDate === 'string' ? p.lastActiveDate : '',
    totalAnswered: Math.max(0, Number(p.totalAnswered) || 0),
    totalCorrect: Math.max(0, Number(p.totalCorrect) || 0),
    bestStreak: Math.max(0, Number(p.bestStreak) || 0),
    gamesPlayed: Math.max(0, Number(p.gamesPlayed) || recentSessions.length),
    gamesWon: Math.max(0, Number(p.gamesWon) || recentSessions.filter((s) => s.victory).length),
    tdBestWave: Math.max(0, Number(p.tdBestWave) || 0),
    tdMapsCleared: Array.isArray(p.tdMapsCleared) ? p.tdMapsCleared.map(String) : [],
    skyTilesBestScore: Math.max(
      0,
      Number(p.skyTilesBestScore ?? p.runnerBestScore ?? p.meteorBestScore) || 0
    ),
    skyTilesWins: Math.max(0, Number(p.skyTilesWins) || 0),
    bossRaidBestScore: Math.max(
      0,
      Number(p.bossRaidBestScore ?? p.arenaBestScore ?? p.duelBestScore ?? p.brBestScore) || 0
    ),
    bossRaidDefeated: Array.isArray(p.bossRaidDefeated) ? p.bossRaidDefeated.map(String) : [],
    unlockedSkins,
    equippedSkin,
    muted: Boolean(p.muted),
    volume:
      typeof p.volume === 'number' && Number.isFinite(p.volume)
        ? Math.max(0, Math.min(1, p.volume))
        : 0.72,
    theme,
    lastPlayed:
      p.lastPlayed && typeof p.lastPlayed === 'object'
        ? {
            subject: normalizeSubject((p.lastPlayed as Record<string, unknown>).subject),
            grade: normalizeGrade((p.lastPlayed as Record<string, unknown>).grade),
            game: normalizeGameId(String((p.lastPlayed as Record<string, unknown>).game ?? 'td-3d')),
            difficulty: (p.lastPlayed as Record<string, unknown>).difficulty
              ? normalizeDifficulty((p.lastPlayed as Record<string, unknown>).difficulty)
              : 'medium',
          }
        : undefined,
    questionStats,
    topicStats,
    savedWeakQuestions,
    recentSessions,
    alchemyDiscovered: Array.isArray(p.alchemyDiscovered)
      ? Array.from(new Set([...DEFAULT_ALCHEMY_STARTERS, ...p.alchemyDiscovered.map(String)]))
      : [...DEFAULT_ALCHEMY_STARTERS],
    chessReviews: Array.isArray(p.chessReviews)
      ? (p.chessReviews.slice(0, 20) as ChessSavedGame[])
      : [],
    wordleStats:
      p.wordleStats && typeof p.wordleStats === 'object'
        ? {
            played: Math.max(0, Number((p.wordleStats as Record<string, unknown>).played) || 0),
            won: Math.max(0, Number((p.wordleStats as Record<string, unknown>).won) || 0),
            currentStreak: Math.max(
              0,
              Number((p.wordleStats as Record<string, unknown>).currentStreak) || 0
            ),
            bestStreak: Math.max(
              0,
              Number((p.wordleStats as Record<string, unknown>).bestStreak) || 0
            ),
          }
        : { played: 0, won: 0, currentStreak: 0, bestStreak: 0 },
    vaultDefuseWins: Math.max(0, Number(p.vaultDefuseWins) || 0),
    laserGolfWins: Math.max(0, Number(p.laserGolfWins) || 0),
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
  const payload: PlayerProgress = { ...progress, version: 4, lastUpdated: Date.now() };
  const serialized = JSON.stringify(payload);
  let ok = false;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
    ok = true;
  } catch {
    ok = false;
  }
  if (window.studyfortDesktop) {
    void window.studyfortDesktop.writeSave(serialized);
    ok = true;
  }
  return ok;
}

export async function hydrateDesktopProgress(
  fallback: PlayerProgress
): Promise<{ progress: PlayerProgress; savePath?: string }> {
  if (typeof window === 'undefined' || !window.studyfortDesktop) {
    return { progress: fallback };
  }
  try {
    const res = await window.studyfortDesktop.loadSave();
    if (res.ok && res.data) {
      const parsed = sanitizeProgress(JSON.parse(res.data));
      const chosen =
        fallback.totalAnswered > parsed.totalAnswered && fallback.lastUpdated > parsed.lastUpdated
          ? fallback
          : parsed;
      saveProgress(chosen);
      return { progress: chosen, savePath: res.path };
    }
    saveProgress(fallback);
    return { progress: fallback, savePath: res.path };
  } catch {
    return { progress: fallback };
  }
}

export function serializeProgressBackup(progress: PlayerProgress): string {
  return JSON.stringify(
    {
      app: 'StudyFort3D',
      exportedAt: new Date().toISOString(),
      progress: { ...progress, version: 4 },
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
      (parsed.app === 'StudyFort3D' || parsed.app === 'StudyFort') &&
      parsed.progress &&
      typeof parsed.progress === 'object'
        ? parsed.progress
        : parsed;
    if (!candidate || typeof candidate !== 'object') {
      return { progress: null, error: 'File is not a valid StudyFort 3D save backup.' };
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

export async function exportProgressBackup(
  progress: PlayerProgress
): Promise<{ ok: boolean; canceled?: boolean; message: string }> {
  const filename = `studyfort-3d-save-${getLocalDateKey()}.json`;
  const json = serializeProgressBackup(progress);
  if (typeof window !== 'undefined' && window.studyfortDesktop) {
    const res = await window.studyfortDesktop.exportSaveDialog(filename, json);
    if (res.canceled) return { ok: false, canceled: true, message: 'Export cancelled.' };
    if (!res.ok) return { ok: false, message: res.error ?? 'Failed to export save file.' };
    return { ok: true, message: `Saved backup to ${res.filePath}` };
  }
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return { ok: true, message: `Downloaded ${filename}!` };
}

function bumpDailyStreak(progress: PlayerProgress): { dailyStreak: number; lastActiveDate: string } {
  const today = getLocalDateKey();
  if (progress.lastActiveDate === today) {
    return { dailyStreak: Math.max(1, progress.dailyStreak), lastActiveDate: today };
  }
  if (progress.lastActiveDate === getYesterdayKey()) {
    return { dailyStreak: progress.dailyStreak + 1, lastActiveDate: today };
  }
  return { dailyStreak: 1, lastActiveDate: today };
}

/**
 * Records any curated OR procedural answer:
 * - Updates per-topic accuracy (`topicStats`) for the Weakness Checker breakdown.
 * - Flags EVERY missed question (curated OR procedural!) as an active Weak Spot (`streak = 0`).
 * - Clears a Weak Spot strictly after 2 CONSECUTIVE correct answers (`streak >= 2`).
 */
export function recordAnswer(
  progress: PlayerProgress,
  questionId: string,
  isCorrect: boolean,
  currentSessionStreak: number,
  isProcedural = false,
  questionObj?: Question
): {
  next: PlayerProgress;
  newlyMastered: boolean;
  becameWeakSpot: boolean;
  xpGain: number;
  coinsGain: number;
} {
  const now = Date.now();
  const { dailyStreak, lastActiveDate } = bumpDailyStreak(progress);
  const xpGain = isCorrect ? 15 + Math.min(currentSessionStreak, 5) * 3 : 3;
  const coinsGain = isCorrect ? 10 + Math.min(currentSessionStreak, 5) * 2 : 2;

  // 1. Update per-topic accuracy tracker
  let nextTopicStats = progress.topicStats;
  if (questionObj) {
    const g: GradeId = questionObj.grade ?? normalizeGrade(questionObj.yearTier);
    const cleanTopic = questionObj.topic.replace(/\s*·\s*.*$/, '').trim() || questionObj.topic;
    const tKey = `${questionObj.subject}|${g}|${cleanTopic}`;
    const prevT = progress.topicStats[tKey] ?? {
      key: tKey,
      subject: questionObj.subject,
      grade: g,
      topic: cleanTopic,
      correct: 0,
      wrong: 0,
      lastSeen: now,
    };
    nextTopicStats = {
      ...progress.topicStats,
      [tKey]: {
        ...prevT,
        correct: prevT.correct + (isCorrect ? 1 : 0),
        wrong: prevT.wrong + (isCorrect ? 0 : 1),
        lastSeen: now,
      },
    };
  }

  // 2. If procedural AND answered correctly AND not already tracked as weak -> just log totals & topicStats
  const existingStat = progress.questionStats[questionId];
  if (isProcedural && isCorrect && !existingStat?.isWeakSpot) {
    return {
      next: {
        ...progress,
        xp: progress.xp + xpGain,
        coins: progress.coins + coinsGain,
        dailyStreak,
        lastActiveDate,
        totalAnswered: progress.totalAnswered + 1,
        totalCorrect: progress.totalCorrect + 1,
        bestStreak: Math.max(progress.bestStreak, currentSessionStreak),
        topicStats: nextTopicStats,
        lastUpdated: now,
      },
      newlyMastered: false,
      becameWeakSpot: false,
      xpGain,
      coinsGain,
    };
  }

  // 3. Curated questions OR any weak-spot / missed procedural question
  const prevStat: QuestionStat = existingStat ?? {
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
    lastSeen: now,
    isWeakSpot: isNowWeak,
    addedAt: isNowWeak ? prevStat.addedAt ?? now : undefined,
    subject: questionObj?.subject ?? prevStat.subject,
    grade: questionObj
      ? questionObj.grade ?? normalizeGrade(questionObj.yearTier)
      : prevStat.grade,
    topic: questionObj?.topic ?? prevStat.topic,
  };

  const nextSavedWeak = { ...progress.savedWeakQuestions };
  if (isNowWeak && questionObj && isProcedural) {
    nextSavedWeak[questionId] = questionObj;
  } else if (!isNowWeak && nextSavedWeak[questionId]) {
    delete nextSavedWeak[questionId];
  }

  return {
    next: {
      ...progress,
      xp: progress.xp + xpGain + (newlyMastered ? 25 : 0),
      coins: progress.coins + coinsGain + (newlyMastered ? 15 : 0),
      dailyStreak,
      lastActiveDate,
      totalAnswered: progress.totalAnswered + 1,
      totalCorrect: progress.totalCorrect + (isCorrect ? 1 : 0),
      bestStreak: Math.max(progress.bestStreak, currentSessionStreak),
      questionStats: { ...progress.questionStats, [questionId]: nextStat },
      topicStats: nextTopicStats,
      savedWeakQuestions: nextSavedWeak,
      lastUpdated: now,
    },
    newlyMastered,
    becameWeakSpot,
    xpGain,
    coinsGain,
  };
}

export function recordSession(
  progress: PlayerProgress,
  session: GameSessionResult
): PlayerProgress {
  const { dailyStreak, lastActiveDate } = bumpDailyStreak(progress);
  const tdMapsCleared =
    session.game === 'td-3d' && session.victory && session.mapName
      ? Array.from(new Set([...progress.tdMapsCleared, session.mapName]))
      : progress.tdMapsCleared;
  const bossRaidDefeated =
    session.game === 'bossraid-3d' && session.victory && session.bossName
      ? Array.from(new Set([...progress.bossRaidDefeated, session.bossName]))
      : progress.bossRaidDefeated;

  const isGameRun = session.game !== 'weak-drill' && session.game !== 'alchemy';
  const is3dQuizMode =
    session.game === 'td-3d' || session.game === 'skytiles-3d' || session.game === 'bossraid-3d';

  return {
    ...progress,
    xp: progress.xp + session.xpEarned,
    coins: progress.coins + session.coinsEarned,
    dailyStreak,
    lastActiveDate,
    gamesPlayed: progress.gamesPlayed + (isGameRun ? 1 : 0),
    gamesWon: progress.gamesWon + (isGameRun && session.victory ? 1 : 0),
    tdBestWave:
      session.game === 'td-3d'
        ? Math.max(progress.tdBestWave, session.wavesCleared ?? 0)
        : progress.tdBestWave,
    tdMapsCleared,
    skyTilesBestScore:
      session.game === 'skytiles-3d'
        ? Math.max(progress.skyTilesBestScore, session.score)
        : progress.skyTilesBestScore,
    skyTilesWins:
      session.game === 'skytiles-3d' && session.victory
        ? progress.skyTilesWins + 1
        : progress.skyTilesWins,
    bossRaidBestScore:
      session.game === 'bossraid-3d'
        ? Math.max(progress.bossRaidBestScore, session.score)
        : progress.bossRaidBestScore,
    bossRaidDefeated,
    vaultDefuseWins:
      progress.vaultDefuseWins + (session.game === 'vault-defuse' && session.victory ? 1 : 0),
    laserGolfWins:
      progress.laserGolfWins + (session.game === 'laser-golf' && session.victory ? 1 : 0),
    recentSessions: [session, ...progress.recentSessions].slice(0, MAX_RECENT_SESSIONS),
    lastPlayed: is3dQuizMode
      ? {
          subject: session.subject,
          grade: session.grade ?? normalizeGrade(session.yearTier),
          game: session.game as GameModeId,
          difficulty: session.difficulty ?? progress.lastPlayed?.difficulty ?? 'medium',
        }
      : progress.lastPlayed,
    lastUpdated: Date.now(),
  };
}

export function saveChessReviewRecord(
  progress: PlayerProgress,
  review: ChessSavedGame
): PlayerProgress {
  const filtered = progress.chessReviews.filter((r) => r.id !== review.id);
  return {
    ...progress,
    chessReviews: [review, ...filtered].slice(0, 20),
    lastUpdated: Date.now(),
  };
}

export function clearSessionHistory(
  progress: PlayerProgress,
  modeFilter?: SessionActivityId | 'all'
): PlayerProgress {
  const nextSessions =
    !modeFilter || modeFilter === 'all'
      ? []
      : progress.recentSessions.filter((s) => s.game !== modeFilter);
  const nextChess =
    !modeFilter || modeFilter === 'all' || modeFilter === 'chess' ? [] : progress.chessReviews;
  return {
    ...progress,
    recentSessions: nextSessions,
    chessReviews: nextChess,
    lastUpdated: Date.now(),
  };
}

export function unlockOrEquipSkin(
  progress: PlayerProgress,
  skinId: HeroSkinId
): { next: PlayerProgress; unlockedNow: boolean; error?: string } {
  const spec = HERO_SKIN_MAP[skinId];
  if (!spec) return { next: progress, unlockedNow: false, error: 'Unknown hero skin.' };

  if (progress.unlockedSkins.includes(skinId)) {
    return {
      next: { ...progress, equippedSkin: skinId, lastUpdated: Date.now() },
      unlockedNow: false,
    };
  }

  if (progress.coins < spec.price) {
    return {
      next: progress,
      unlockedNow: false,
      error: `Need ${spec.price - progress.coins} more Study Coins!`,
    };
  }

  return {
    next: {
      ...progress,
      coins: progress.coins - spec.price,
      unlockedSkins: [...progress.unlockedSkins, skinId],
      equippedSkin: skinId,
      lastUpdated: Date.now(),
    },
    unlockedNow: true,
  };
}

export function isQuestionMastered(stat: QuestionStat | undefined): boolean {
  if (!stat) return false;
  return !stat.isWeakSpot && stat.streak >= 1 && stat.correct >= 1;
}

/**
 * Returns ALL active Weak-Spot questions (both curated AND saved procedural misses),
 * sorted most recently missed first!
 */
export function getWeakSpotQuestions(
  allQuestions: Question[],
  progress: PlayerProgress
): Question[] {
  const map = new Map<string, Question>();
  for (const q of allQuestions) {
    if (progress.questionStats[q.id]?.isWeakSpot) {
      map.set(q.id, q);
    }
  }
  for (const [id, q] of Object.entries(progress.savedWeakQuestions ?? {})) {
    if (progress.questionStats[id]?.isWeakSpot && !map.has(id)) {
      map.set(id, q);
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    const ta = progress.questionStats[a.id]?.addedAt ?? progress.questionStats[a.id]?.lastSeen ?? 0;
    const tb = progress.questionStats[b.id]?.addedAt ?? progress.questionStats[b.id]?.lastSeen ?? 0;
    return tb - ta;
  });
}

/**
 * Computes topics ranked from LOWEST accuracy to highest for the Weakness Checker breakdown.
 */
export function getWeakestTopics(
  progress: PlayerProgress,
  allQuestions: Question[]
): { key: string; subject: SubjectId; grade: GradeId; topic: string; accuracy: number; attempts: number; wrong: number }[] {
  const agg = new Map<
    string,
    { subject: SubjectId; grade: GradeId; topic: string; correct: number; wrong: number }
  >();

  // 1. Primary source: live topicStats (tracks both curated + procedural)
  for (const [key, t] of Object.entries(progress.topicStats ?? {})) {
    if (t.correct + t.wrong === 0) continue;
    agg.set(key, {
      subject: t.subject,
      grade: t.grade,
      topic: t.topic,
      correct: t.correct,
      wrong: t.wrong,
    });
  }

  // 2. Fallback hydration for older saves that had questionStats before topicStats existed
  if (agg.size === 0) {
    for (const q of allQuestions) {
      const st = progress.questionStats[q.id];
      if (!st || st.correct + st.wrong === 0) continue;
      const g: GradeId = q.grade ?? normalizeGrade(q.yearTier);
      const cleanTopic = q.topic.replace(/\s*·\s*.*$/, '').trim() || q.topic;
      const key = `${q.subject}|${g}|${cleanTopic}`;
      const cur = agg.get(key) ?? { subject: q.subject, grade: g, topic: cleanTopic, correct: 0, wrong: 0 };
      cur.correct += st.correct;
      cur.wrong += st.wrong;
      agg.set(key, cur);
    }
  }

  return Array.from(agg.entries())
    .map(([key, v]) => {
      const attempts = v.correct + v.wrong;
      return {
        key,
        subject: v.subject,
        grade: v.grade,
        topic: v.topic,
        accuracy: attempts > 0 ? Math.round((v.correct / attempts) * 100) : 0,
        attempts,
        wrong: v.wrong,
      };
    })
    .filter((item) => item.wrong > 0 || item.accuracy < 90)
    .sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong);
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
