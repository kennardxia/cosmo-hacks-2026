export type SubjectId = 'english' | 'math' | 'science' | 'cs';

export type YearTierId = 'y7-9' | 'y10-11' | 'y12-13';

export type GameModeId = 'tower-defense' | 'boss-duel' | 'dungeon-escape' | 'meteor-defender';

export type AppView =
  | 'hub'
  | 'tower-defense'
  | 'boss-duel'
  | 'dungeon-escape'
  | 'meteor-defender'
  | 'progress'
  | 'recap';

export interface Question {
  id: string;
  subject: SubjectId;
  yearTier: YearTierId;
  topic: string;
  question: string;
  options: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: 1 | 2 | 3;
  isProcedural?: boolean;
}

export interface QuestionStat {
  correct: number;
  wrong: number;
  streak: number;
  lastSeen: number;
  isWeakSpot: boolean;
}

export interface GameSessionResult {
  id: string;
  game: GameModeId;
  subject: SubjectId;
  yearTier: YearTierId;
  deckTitle: string;
  weakSpotOnly?: boolean;
  victory: boolean;
  score: number;
  xpEarned: number;
  goldEarned?: number;
  wavesCleared?: number;
  totalWaves?: number;
  mapName?: string;
  bossName?: string;
  roomsCleared?: number;
  totalRooms?: number;
  meteorsStopped?: number;
  timeRemaining?: number;
  answered: number;
  correct: number;
  maxStreak: number;
  newlyMasteredIds: string[];
  missed: Question[];
  timestamp: number;
}

export interface PlayerProgress {
  version: 3;
  xp: number;
  dailyStreak: number;
  lastActiveDate: string; // YYYY-MM-DD local date
  totalAnswered: number;
  totalCorrect: number;
  bestStreak: number;
  gamesPlayed: number;
  gamesWon: number;
  tdBestWave: number;
  tdMapsCleared: string[];
  duelBestScore: number;
  dungeonBestRooms: number;
  meteorBestScore: number;
  muted: boolean;
  questionStats: Record<string, QuestionStat>;
  recentSessions: GameSessionResult[];
  lastUpdated: number;
}

export interface ActiveSelection {
  subject: SubjectId;
  yearTier: YearTierId;
  weakSpotOnly: boolean;
}
