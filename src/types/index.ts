export type SubjectId = 'english' | 'math' | 'science' | 'cs';

export type YearTierId = 'y7-9' | 'y10-11' | 'y12-13';

export type GameModeId = 'tower-defense' | 'boss-rush';

export type AppView = 'hub' | 'tower-defense' | 'boss-rush' | 'decks' | 'progress' | 'recap';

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
  customDeckId?: string;
}

export interface CustomDeck {
  id: string;
  name: string;
  subject: SubjectId;
  yearTier: YearTierId;
  description: string;
  createdAt: number;
  questions: Question[];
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
  customDeckId?: string;
  weakSpotOnly?: boolean;
  victory: boolean;
  score: number;
  goldEarned?: number;
  wavesCleared?: number;
  totalWaves?: number;
  bossName?: string;
  timeRemaining?: number;
  answered: number;
  correct: number;
  maxStreak: number;
  newlyMasteredIds: string[];
  missed: Question[];
  timestamp: number;
}

export interface PlayerProgress {
  totalAnswered: number;
  totalCorrect: number;
  bestStreak: number;
  tdBestWave: number;
  brBestScore: number;
  muted: boolean;
  questionStats: Record<string, QuestionStat>;
  customDecks: CustomDeck[];
  recentSessions: GameSessionResult[];
  lastUpdated: number;
}

export interface ActiveSelection {
  subject: SubjectId;
  yearTier: YearTierId;
  customDeckId: string | null;
  weakSpotOnly: boolean;
}
