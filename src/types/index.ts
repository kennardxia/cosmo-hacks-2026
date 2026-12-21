export type SubjectId = 'english' | 'math' | 'science' | 'cs';

export type YearTierId = 'y7-9' | 'y10-11' | 'y12-13';

export type GradeId = 7 | 8 | 9 | 10 | 11 | 12 | 13;

export type DifficultyTierId = 'easy' | 'medium' | 'hard' | 'extreme';

export type GameModeId = 'td-3d' | 'skytiles-3d' | 'bossraid-3d';

export type StandaloneGameId = 'chess' | 'wordle' | 'vault-defuse' | 'laser-golf';

export type SessionActivityId =
  | GameModeId
  | StandaloneGameId
  | 'weak-drill'
  | 'quick-quiz'
  | 'alchemy';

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
  | 'quiz'
  | 'games'
  | 'experiment'
  | 'progress'
  | 'quick-quiz'
  | 'td-3d'
  | 'skytiles-3d'
  | 'bossraid-3d'
  | 'chess'
  | 'wordle'
  | 'vault-defuse'
  | 'laser-golf'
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

export type ChessMoveClass = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export interface ChessMoveReview {
  ply: number;
  san: string;
  uci: string;
  color: 'w' | 'b';
  fenBefore: string;
  fenAfter: string;
  evalBeforeCp: number;
  evalAfterCp: number;
  bestMoveUci: string;
  winChanceDrop: number;
  accuracy: number;
  classification: ChessMoveClass;
}

export interface ChessSavedGame {
  id: string;
  timestamp: number;
  playerColor: 'w' | 'b';
  difficultyLabel: string;
  skillLevel: number;
  result: string;
  pgn: string;
  whiteAccuracy: number;
  blackAccuracy: number;
  counts: Record<ChessMoveClass, number>;
  moves: ChessMoveReview[];
}

export interface WordleStats {
  played: number;
  won: number;
  currentStreak: number;
  bestStreak: number;
}

export interface GameSessionResult {
  id: string;
  game: SessionActivityId;
  subject: SubjectId;
  yearTier: YearTierId;
  grade?: GradeId;
  difficulty?: DifficultyTierId;
  deckTitle: string;
  weakSpotOnly: boolean;
  victory: boolean;
  score: number;
  xpEarned: number;
  coinsEarned: number;
  metaNote?: string;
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
  difficulty?: DifficultyTierId;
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
  alchemyDiscovered: string[];
  chessReviews: ChessSavedGame[];
  wordleStats: WordleStats;
  vaultDefuseWins: number;
  laserGolfWins: number;
  lastUpdated: number;
}

export interface ActiveSelection {
  subject: SubjectId;
  grade: GradeId;
  yearTier: YearTierId;
  difficulty: DifficultyTierId;
  weakSpotOnly: boolean;
}
