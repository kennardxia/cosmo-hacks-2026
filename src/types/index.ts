export type SubjectId = 'english' | 'math' | 'science' | 'cs';

export type YearTierId = 'y7-9' | 'y10-11' | 'y12-13';

export type GradeId = 7 | 8 | 9 | 10 | 11 | 12 | 13;

export type GameModeId = 'td-3d' | 'skytiles-3d' | 'bossraid-3d';

export type SessionActivityId = GameModeId | 'weak-drill';

export type ThemeMode = 'light' | 'dark';

export type HeroSkinId =
  | 'knight'
  | 'ranger'
  | 'frostmage'
  | 'cyber'
  | 'paladin'
  | 'dragonrider';

export type AppView =
  | 'home'
  | 'hub'
  | 'td-3d'
  | 'skytiles-3d'
  | 'bossraid-3d'
  | 'vault'
  | 'progress'
  | 'recap';

export interface Question {
  id: string;
  subject: SubjectId;
  yearTier: YearTierId;
  grade?: GradeId;
  topic: string;
  difficulty: 1 | 2 | 3;
  question: string;
  options: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  explanation: string;
  isProcedural?: boolean;
}

export interface QuestionStat {
  correct: number;
  wrong: number;
  streak: number;
  lastSeen: number;
  isWeakSpot: boolean;
  addedAt?: number;
  subject?: SubjectId;
  grade?: GradeId;
  topic?: string;
}

export interface TopicStat {
  key: string;
  subject: SubjectId;
  grade: GradeId;
  topic: string;
  correct: number;
  wrong: number;
  lastSeen: number;
}

export interface GameSessionResult {
  id: string;
  game: SessionActivityId;
  subject: SubjectId;
  yearTier: YearTierId;
  grade?: GradeId;
  deckTitle: string;
  weakSpotOnly: boolean;
  victory: boolean;
  score: number;
  xpEarned: number;
  coinsEarned: number;
  // Game-specific stats
  wavesCleared?: number;
  totalWaves?: number;
  mapName?: string;
  roundsSurvived?: number;
  totalRounds?: number;
  placement?: number;
  bossName?: string;
  bossPhaseReached?: number;
  critsLanded?: number;
  // Learning stats
  answered: number;
  correct: number;
  maxStreak: number;
  newlyMasteredIds: string[];
  missed: Question[];
  timestamp: number;
}

export interface LastPlayedRef {
  subject: SubjectId;
  grade: GradeId;
  game: GameModeId;
}

export interface PlayerProgress {
  version: 4;
  xp: number;
  coins: number;
  dailyStreak: number;
  lastActiveDate: string;
  totalAnswered: number;
  totalCorrect: number;
  bestStreak: number;
  gamesPlayed: number;
  gamesWon: number;
  tdBestWave: number;
  tdMapsCleared: string[];
  skyTilesBestScore: number;
  skyTilesWins: number;
  bossRaidBestScore: number;
  bossRaidDefeated: string[];
  unlockedSkins: HeroSkinId[];
  equippedSkin: HeroSkinId;
  muted: boolean;
  volume: number;
  theme: ThemeMode;
  lastPlayed?: LastPlayedRef;
  questionStats: Record<string, QuestionStat>;
  topicStats: Record<string, TopicStat>;
  savedWeakQuestions: Record<string, Question>;
  recentSessions: GameSessionResult[];
  lastUpdated: number;
}

export interface ActiveSelection {
  subject: SubjectId;
  grade: GradeId;
  yearTier: YearTierId;
  weakSpotOnly: boolean;
}
