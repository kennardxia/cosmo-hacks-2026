import type { DifficultyTierId, GradeId, SubjectId, YearTierId } from '../types';

export interface DifficultyTierMeta {
  id: DifficultyTierId;
  label: string;
  shortLabel: string;
  timerSeconds: number;
  skyTilesSeconds: number;
  critWindowMs: number;
  xpMultiplier: number;
  coinMultiplier: number;
  tagline: string;
  badgeClass: string;
  activeClass: string;
}

export const DIFFICULTY_TIERS: DifficultyTierMeta[] = [
  {
    id: 'easy',
    label: 'Easy',
    shortLabel: 'Easy',
    timerSeconds: 25,
    skyTilesSeconds: 14,
    critWindowMs: 9000,
    xpMultiplier: 1.0,
    coinMultiplier: 1.0,
    tagline: '25s per question · Relaxed pace',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    activeClass: 'btn-primary-emerald',
  },
  {
    id: 'medium',
    label: 'Medium',
    shortLabel: 'Medium',
    timerSeconds: 18,
    skyTilesSeconds: 11,
    critWindowMs: 6500,
    xpMultiplier: 1.25,
    coinMultiplier: 1.25,
    tagline: '18s per question · 1.25× Rewards',
    badgeClass: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/30',
    activeClass: 'btn-primary-blue',
  },
  {
    id: 'hard',
    label: 'Hard',
    shortLabel: 'Hard',
    timerSeconds: 12,
    skyTilesSeconds: 8.5,
    critWindowMs: 4800,
    xpMultiplier: 1.6,
    coinMultiplier: 1.5,
    tagline: '12s per question · 1.6× Rewards',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
    activeClass: 'btn-primary-gold',
  },
  {
    id: 'extreme',
    label: 'Extreme Hard',
    shortLabel: 'Extreme',
    timerSeconds: 8,
    skyTilesSeconds: 6.5,
    critWindowMs: 3500,
    xpMultiplier: 2.2,
    coinMultiplier: 2.0,
    tagline: '8s per question · 2.2× Rewards',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35',
    activeClass: 'btn-primary-rose',
  },
];

export const DIFFICULTY_MAP: Record<DifficultyTierId, DifficultyTierMeta> = {
  easy: DIFFICULTY_TIERS[0],
  medium: DIFFICULTY_TIERS[1],
  hard: DIFFICULTY_TIERS[2],
  extreme: DIFFICULTY_TIERS[3],
};

export function normalizeDifficulty(raw: unknown): DifficultyTierId {
  if (raw === 'easy' || raw === 'medium' || raw === 'hard' || raw === 'extreme') return raw;
  return 'medium';
}

export interface SyllabusRef {
  code: string;
  pathway: string;
  coursebook: string;
  keyTopics: string[];
}

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  shortName: string;
  tagline: string;
  accentHex: string;
  accentNum: number;
  pillBgClass: string;
  pillTextClass: string;
  borderActiveClass: string;
  barClass: string;
  badgeClass: string;
  activeCardClass: string;
  bossName: string;
  bossTitle: string;
  bossPrimaryNum: number;
  bossSecondaryNum: number;
  syllabuses: Record<YearTierId, SyllabusRef>;
}

// Clean Tactile Warm Light Accents: Math Blue, Science Emerald, English Amber, CS Indigo
export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'math',
    name: 'Mathematics',
    shortName: 'Math',
    tagline: 'Algebra, geometry, calculus & statistics',
    accentHex: '#2563EB',
    accentNum: 0x2563eb,
    pillBgClass: 'bg-blue-50',
    pillTextClass: 'text-blue-700',
    borderActiveClass: 'border-blue-600 ring-2 ring-blue-100',
    barClass: 'bg-blue-600',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    activeCardClass: 'bg-white border-blue-600 ring-2 ring-blue-100',
    bossName: 'Brass Automaton',
    bossTitle: 'Titan of Theorems',
    bossPrimaryNum: 0xc88238,
    bossSecondaryNum: 0xe6b450,
    syllabuses: {
      'y7-9': {
        code: '0862',
        pathway: 'Cambridge Lower Secondary Mathematics',
        coursebook: "Cambridge Lower Secondary Mathematics Learner's Books 7–9 (CUP)",
        keyTopics: ['Integers & Fractions', 'Linear Graphs', 'Pythagoras & Quadratics', 'Probability'],
      },
      'y10-11': {
        code: '0580',
        pathway: 'Cambridge IGCSE Mathematics',
        coursebook: 'Cambridge IGCSE Mathematics Core & Extended (Morrison & Hamshaw, CUP)',
        keyTopics: ['Quadratics & Functions', 'Trigonometry', 'Circle Theorems & Vectors', 'Surds & Indices'],
      },
      'y12-13': {
        code: '9709',
        pathway: 'Cambridge AS & A Level Mathematics',
        coursebook: 'Cambridge International AS & A Level Mathematics (Pemberton & Gilbey, CUP)',
        keyTopics: ['Differentiation & Integration', 'Logarithms & Series', 'Kinematics (M1)', 'Probability (S1)'],
      },
    },
  },
  {
    id: 'science',
    name: 'Science',
    shortName: 'Science',
    tagline: 'Biology, chemistry & physics',
    accentHex: '#10B981',
    accentNum: 0x10b981,
    pillBgClass: 'bg-emerald-50',
    pillTextClass: 'text-emerald-700',
    borderActiveClass: 'border-emerald-600 ring-2 ring-emerald-100',
    barClass: 'bg-emerald-600',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    activeCardClass: 'bg-white border-emerald-600 ring-2 ring-emerald-100',
    bossName: 'Alchemist Titan',
    bossTitle: 'Sovereign of Elements',
    bossPrimaryNum: 0x15803d,
    bossSecondaryNum: 0x84cc16,
    syllabuses: {
      'y7-9': {
        code: '0893',
        pathway: 'Cambridge Lower Secondary Science',
        coursebook: "Cambridge Lower Secondary Science Learner's Books 7–9 (Mary Jones et al., CUP)",
        keyTopics: ['Cells & Organelles', 'Periodic Table & Acids', 'Forces, Pressure & Circuits', 'Rates of Reaction'],
      },
      'y10-11': {
        code: '0610/0620/0625',
        pathway: 'Cambridge IGCSE Biology, Chemistry & Physics',
        coursebook: 'Cambridge IGCSE Biology, Chemistry & Physics Coursebooks (CUP)',
        keyTopics: ['Enzymes & Genetics', 'Moles & Electrolysis', 'Waves, Energy & Circuits', 'Nuclear Physics'],
      },
      'y12-13': {
        code: '9700/9701/9702',
        pathway: 'Cambridge AS & A Level Sciences',
        coursebook: 'Cambridge International AS & A Level Science Coursebooks (CUP)',
        keyTopics: ['DNA & Calvin Cycle', 'VSEPR & Thermodynamics', 'Quantum & Fields', 'Organic Synthesis'],
      },
    },
  },
  {
    id: 'english',
    name: 'English',
    shortName: 'English',
    tagline: 'Rhetoric, grammar, literature & linguistics',
    accentHex: '#D97706',
    accentNum: 0xd97706,
    pillBgClass: 'bg-amber-50',
    pillTextClass: 'text-amber-800',
    borderActiveClass: 'border-amber-500 ring-2 ring-amber-100',
    barClass: 'bg-amber-500',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    activeCardClass: 'bg-white border-amber-500 ring-2 ring-amber-100',
    bossName: 'Quill Warden',
    bossTitle: 'Colossus of Rhetoric',
    bossPrimaryNum: 0xd9483b,
    bossSecondaryNum: 0xf5b731,
    syllabuses: {
      'y7-9': {
        code: '0861',
        pathway: 'Cambridge Lower Secondary English',
        coursebook: "Cambridge Lower Secondary English Learner's Books 7–9 (CUP)",
        keyTopics: ['Parts of Speech & Clauses', 'Persuasive Craft', 'Figurative Devices', 'Register & Audience'],
      },
      'y10-11': {
        code: '0500',
        pathway: 'Cambridge IGCSE First Language English',
        coursebook: 'Cambridge IGCSE First Language English (Marian Cox, CUP)',
        keyTopics: ["Writer's Effect", 'Summary Precision', 'Tone & Implicit Meaning', 'Discursive Craft'],
      },
      'y12-13': {
        code: '9093',
        pathway: 'Cambridge AS & A Level English Language',
        coursebook: 'Cambridge AS & A Level English Language (Gould & Rankin, CUP)',
        keyTopics: ['Pragmatics & Grice', 'Language Change', 'Child Language Acquisition', 'World Englishes'],
      },
    },
  },
  {
    id: 'cs',
    name: 'Computer Science',
    shortName: 'CompSci',
    tagline: 'Binary, logic, algorithms & architecture',
    accentHex: '#4F46E5',
    accentNum: 0x4f46e5,
    pillBgClass: 'bg-indigo-50',
    pillTextClass: 'text-indigo-700',
    borderActiveClass: 'border-indigo-600 ring-2 ring-indigo-100',
    barClass: 'bg-indigo-600',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    activeCardClass: 'bg-white border-indigo-600 ring-2 ring-indigo-100',
    bossName: 'Logic Colossus',
    bossTitle: 'Guardian of the Kernel',
    bossPrimaryNum: 0x3730a3,
    bossSecondaryNum: 0x38bdf8,
    syllabuses: {
      'y7-9': {
        code: '0860',
        pathway: 'Cambridge Lower Secondary Computing',
        coursebook: "Cambridge Lower Secondary Computing Learner's Books 7–9 (CUP)",
        keyTopics: ['Binary & Data', 'Logic Gates', 'Flowcharts & Trace Tables', 'Networks & Safety'],
      },
      'y10-11': {
        code: '0478',
        pathway: 'Cambridge IGCSE Computer Science',
        coursebook: 'Cambridge IGCSE & O Level Computer Science (Lawrey & Ellis, CUP)',
        keyTopics: ['Hex, Parity & Two’s Complement', 'Von Neumann CPU', 'Cybersecurity & SQL', 'Sorting & Logic'],
      },
      'y12-13': {
        code: '9618',
        pathway: 'Cambridge AS & A Level Computer Science',
        coursebook: 'Cambridge AS & A Level Computer Science (Langfield & Duddell, CUP)',
        keyTopics: ['TCP/IP, ACID & 3NF', 'De Morgan & RPN', 'Trees, Hashing & Big-O', 'OOP, OS & AI'],
      },
    },
  },
];

export const SUBJECT_MAP: Record<SubjectId, SubjectMeta> = {
  math: SUBJECTS[0],
  science: SUBJECTS[1],
  english: SUBJECTS[2],
  cs: SUBJECTS[3],
};

export interface GradeMeta {
  id: GradeId;
  label: string;
  shortLabel: string;
  stageLabel: string;
  tier: YearTierId;
  difficultyFocus: 1 | 2 | 3;
}

export const GRADES: GradeMeta[] = [
  { id: 7, label: 'Year 7', shortLabel: 'Y7', stageLabel: 'Cambridge Stage 7', tier: 'y7-9', difficultyFocus: 1 },
  { id: 8, label: 'Year 8', shortLabel: 'Y8', stageLabel: 'Cambridge Stage 8', tier: 'y7-9', difficultyFocus: 2 },
  { id: 9, label: 'Year 9', shortLabel: 'Y9', stageLabel: 'Cambridge Stage 9', tier: 'y7-9', difficultyFocus: 3 },
  { id: 10, label: 'Year 10', shortLabel: 'Y10', stageLabel: 'IGCSE Core & Found.', tier: 'y10-11', difficultyFocus: 1 },
  { id: 11, label: 'Year 11', shortLabel: 'Y11', stageLabel: 'IGCSE Extended', tier: 'y10-11', difficultyFocus: 3 },
  { id: 12, label: 'Year 12', shortLabel: 'Y12', stageLabel: 'Cambridge AS Level', tier: 'y12-13', difficultyFocus: 1 },
  { id: 13, label: 'Year 13', shortLabel: 'Y13', stageLabel: 'Cambridge A Level', tier: 'y12-13', difficultyFocus: 3 },
];

export const GRADE_MAP: Record<GradeId, GradeMeta> = {
  7: GRADES[0],
  8: GRADES[1],
  9: GRADES[2],
  10: GRADES[3],
  11: GRADES[4],
  12: GRADES[5],
  13: GRADES[6],
};

export function gradeToTier(grade: GradeId): YearTierId {
  return GRADE_MAP[grade].tier;
}

export function normalizeGrade(raw: unknown): GradeId {
  const n = Number(raw);
  if (n >= 7 && n <= 13 && Number.isInteger(n)) return n as GradeId;
  if (raw === 'y7-9') return 9;
  if (raw === 'y10-11') return 10;
  if (raw === 'y12-13') return 12;
  return 9;
}

export interface YearTierMeta {
  id: YearTierId;
  label: string;
  pathwayName: string;
  shortLabel: string;
  ages: string;
  tierMultiplier: number;
}

export const YEAR_TIERS: YearTierMeta[] = [
  {
    id: 'y7-9',
    label: 'Years 7–9',
    pathwayName: 'Lower Secondary',
    shortLabel: 'Y7–9',
    ages: 'Stages 7–9',
    tierMultiplier: 1.0,
  },
  {
    id: 'y10-11',
    label: 'Years 10–11',
    pathwayName: 'IGCSE',
    shortLabel: 'Y10–11',
    ages: 'IGCSE Core & Ext.',
    tierMultiplier: 1.15,
  },
  {
    id: 'y12-13',
    label: 'Years 12–13',
    pathwayName: 'AS & A Level',
    shortLabel: 'Y12–13',
    ages: 'AS & A Level',
    tierMultiplier: 1.3,
  },
];

export const YEAR_TIER_MAP: Record<YearTierId, YearTierMeta> = {
  'y7-9': YEAR_TIERS[0],
  'y10-11': YEAR_TIERS[1],
  'y12-13': YEAR_TIERS[2],
};

export function normalizeYearTier(raw: string | undefined): YearTierId {
  if (raw === 'y7-9' || raw === '6-8' || raw === 'middle') return 'y7-9';
  if (raw === 'y10-11' || raw === '9-10' || raw === 'high') return 'y10-11';
  if (raw === 'y12-13' || raw === '11-12' || raw === 'college') return 'y12-13';
  return 'y7-9';
}

export interface RankInfo {
  level: number;
  title: string;
  currentXpInLevel: number;
  xpForNext: number;
  pct: number;
}

const RANK_TITLES = [
  'Novice Scout',
  'Apprentice Scribe',
  'Bastion Squire',
  'Field Scholar',
  'Citadel Knight',
  'Royal Strategist',
  'Cambridge Champion',
  'Grandmaster Warden',
];

export function computeRank(xp: number): RankInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  const step = 250;
  const level = Math.floor(safeXp / step) + 1;
  const currentXpInLevel = safeXp % step;
  const title = RANK_TITLES[Math.min(level - 1, RANK_TITLES.length - 1)];
  return {
    level,
    title,
    currentXpInLevel,
    xpForNext: step,
    pct: Math.round((currentXpInLevel / step) * 100),
  };
}
