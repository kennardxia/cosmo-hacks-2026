import type {
  GameModeId,
  GameSessionResult,
  HeroSkinId,
  PlayerProgress,
  Question,
  QuestionStat,
} from '../types';
import { normalizeGrade, normalizeYearTier } from '../config/subjects';
import { HERO_SKIN_MAP } from '../config/skins';

const STORAGE_KEY = 'studyfort_save_v4';
const LEGACY_KEYS = ['studyfort_save_v3', 'studyfort_progress_v2', 'studyfort_progress_v1'];
const MAX_RECENT_SESSIONS = 25;
const VALID_SKINS = new Set<HeroSkinId>([
  'knight',
  'ranger',
  'frostmage',
  'cyber',
  'paladin',
  'dragonrider',
]);

export function getLocalDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(now = new Date()): string {
  return getLocalDateKey(new Date(now.getTime() - 86_400_000));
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
    questionStats: {},
    recentSessions: [],
    lastUpdated: Date.now(),
  };
}

function normalizeGameId(raw: string): GameModeId {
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
    };
  }

  const rawSessions = Array.isArray(p.recentSessions) ? p.recentSessions : [];
  const recentSessions: GameSessionResult[] = rawSessions
    .filter((s) => s && typeof s === 'object')
    .slice(0, MAX_RECENT_SESSIONS)
    .map((s) => {
      const rec = s as Record<string, unknown>;
      return {
        id: String(rec.id ?? `s_${Date.now()}`),
        game: normalizeGameId(String(rec.game ?? 'td-3d')),
        subject: ['english', 'math', 'science', 'cs'].includes(String(rec.subject))
          ? (rec.subject as GameSessionResult['subject'])
          : 'math',
        yearTier: normalizeYearTier(String(rec.yearTier ?? rec.grade ?? 'y10-11')),
        deckTitle: String(rec.deckTitle ?? 'Cambridge Session'),
        weakSpotOnly: Boolean(rec.weakSpotOnly),
        victory: Boolean(rec.victory),
        score: Math.max(0, Number(rec.score) || 0),
        xpEarned: Math.max(0, Number(rec.xpEarned) || 0),
        coinsEarned: Math.max(0, Number(rec.coinsEarned) || 0),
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
    lastPlayed:
      p.lastPlayed && typeof p.lastPlayed === 'object'
        ? {
            subject: ['english', 'math', 'science', 'cs'].includes(
              String((p.lastPlayed as Record<string, unknown>).subject)
            )
              ? ((p.lastPlayed as Record<string, unknown>).subject as PlayerProgress['lastPlayed'] extends infer T
                  ? T extends { subject: infer S }
                    ? S
                    : never
                  : never)
              : 'math',
            grade: normalizeGrade((p.lastPlayed as Record<string, unknown>).grade),
            game: normalizeGameId(String((p.lastPlayed as Record<string, unknown>).game ?? 'td-3d')),
          }
        : undefined,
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
  const payload: PlayerProgress = { ...progress, version: 4, lastUpdated: Date.now() };
  const serialized = JSON.stringify(payload);
  let ok = false;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
    ok = true;
  } catch {
    ok = false;
  }
  // Mirror atomically to native Electron userData/studyfort-save.json when running as desktop app
  if (window.studyfortDesktop) {
    void window.studyfortDesktop.writeSave(serialized);
    ok = true;
  }
  return ok;
}

/**
 * Hydrates progress from native Electron `userData/studyfort-save.json` on app launch.
 * Seamlessly migrates any localStorage `studyfort_save_v4` data if the desktop file does not yet exist.
 */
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
      // Pick the richer/newer state if localStorage already has newer activity
      const chosen =
        fallback.totalAnswered > parsed.totalAnswered && fallback.lastUpdated > parsed.lastUpdated
          ? fallback
          : parsed;
      saveProgress(chosen);
      return { progress: chosen, savePath: res.path };
    }
    // First desktop launch: migrate localStorage state directly into userData/studyfort-save.json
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

export function recordAnswer(
  progress: PlayerProgress,
  questionId: string,
  isCorrect: boolean,
  currentSessionStreak: number,
  isProcedural = false
): {
  next: PlayerProgress;
  newlyMastered: boolean;
  becameWeakSpot: boolean;
  xpGain: number;
  coinsGain: number;
} {
  const { dailyStreak, lastActiveDate } = bumpDailyStreak(progress);
  const xpGain = isCorrect ? 15 + Math.min(currentSessionStreak, 5) * 3 : 3;
  const coinsGain = isCorrect ? 10 + Math.min(currentSessionStreak, 5) * 2 : 2;

  if (isProcedural) {
    return {
      next: {
        ...progress,
        xp: progress.xp + xpGain,
        coins: progress.coins + coinsGain,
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
      coinsGain,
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
      lastUpdated: Date.now(),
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

  return {
    ...progress,
    xp: progress.xp + session.xpEarned,
    coins: progress.coins + session.coinsEarned,
    dailyStreak,
    lastActiveDate,
    gamesPlayed: progress.gamesPlayed + 1,
    gamesWon: progress.gamesWon + (session.victory ? 1 : 0),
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
    recentSessions: [session, ...progress.recentSessions].slice(0, MAX_RECENT_SESSIONS),
    lastPlayed: {
      subject: session.subject,
      grade: session.grade ?? normalizeGrade(session.yearTier),
      game: session.game,
    },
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
