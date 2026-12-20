import type { SubjectId, YearTierId } from '../types';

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
  badgeClass: string;
  activeCardClass: string;
  barClass: string;
  bossName: string;
  bossTitle: string;
  bossPrimaryNum: number;
  bossSecondaryNum: number;
  syllabuses: Record<YearTierId, SyllabusRef>;
}

// High-contrast 3D Game Studio Palette — ZERO purple AI-slop!
export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'english',
    name: 'English',
    shortName: 'ENG',
    tagline: 'Rhetoric, linguistics, craft & reading mastery',
    accentHex: '#EF5B3B',
    accentNum: 0xef5b3b,
    badgeClass: 'bg-[#EF5B3B]/20 text-[#FF9B85] border-[#EF5B3B]/45',
    activeCardClass: 'bg-[#EF5B3B]/20 border-[#EF5B3B] shadow-[0_0_24px_rgba(239,91,59,0.28)]',
    barClass: 'bg-[#EF5B3B]',
    bossName: 'Quill Warden',
    bossTitle: 'Colossus of Ancient Rhetoric',
    bossPrimaryNum: 0xd9483b,
    bossSecondaryNum: 0xf5b731,
    syllabuses: {
      'y7-9': {
        code: '0861',
        pathway: 'Cambridge Lower Secondary English (Stages 7–9)',
        coursebook: "Cambridge Lower Secondary English Learner's Books 7–9 (CUP)",
        keyTopics: ['Figurative Language', 'Implicit Meaning', 'Register & Audience', 'Clauses & Punctuation'],
      },
      'y10-11': {
        code: '0500',
        pathway: 'Cambridge IGCSE First Language English',
        coursebook: 'Cambridge IGCSE First Language English Coursebook (Marian Cox, CUP)',
        keyTopics: ["Writer's Effect", 'Summary Precision', 'Directed & Discursive Writing', 'Tone & Bias'],
      },
      'y12-13': {
        code: '9093',
        pathway: 'Cambridge International AS & A Level English Language',
        coursebook: 'Cambridge International AS & A Level English Language Coursebook (Gould & Rankin, CUP)',
        keyTopics: ['Language Change', 'Child Language Acquisition', 'English in the World', 'Language & the Self'],
      },
    },
  },
  {
    id: 'math',
    name: 'Mathematics',
    shortName: 'MATH',
    tagline: 'Algebra, geometry, calculus, stats & procedural drills',
    accentHex: '#F5B731',
    accentNum: 0xf5b731,
    badgeClass: 'bg-[#F5B731]/20 text-[#FFD97D] border-[#F5B731]/45',
    activeCardClass: 'bg-[#F5B731]/20 border-[#F5B731] shadow-[0_0_24px_rgba(245,183,49,0.28)]',
    barClass: 'bg-[#F5B731]',
    bossName: 'Brass Automaton',
    bossTitle: 'Titan of Theorems',
    bossPrimaryNum: 0xd98a1c,
    bossSecondaryNum: 0x3b2f2f,
    syllabuses: {
      'y7-9': {
        code: '0862',
        pathway: 'Cambridge Lower Secondary Mathematics (Stages 7–9)',
        coursebook: "Cambridge Lower Secondary Mathematics Learner's Books 7–9 (Byrd, Byrd & Pearce, CUP)",
        keyTopics: ['Indices & Standard Form', 'Linear Equations', 'Pythagoras & Prisms', 'Statistics & Probability'],
      },
      'y10-11': {
        code: '0580',
        pathway: 'Cambridge IGCSE Mathematics (Core & Extended)',
        coursebook: 'Cambridge IGCSE Mathematics Core & Extended Coursebook (Morrison & Hamshaw, CUP)',
        keyTopics: ['Quadratics & Discriminant', 'Trigonometry & Bearings', 'Circle Theorems & Vectors', 'Functions & Surds'],
      },
      'y12-13': {
        code: '9709',
        pathway: 'Cambridge International AS & A Level Mathematics',
        coursebook: 'Cambridge International AS & A Level Mathematics Coursebooks (Pemberton & Gilbey, CUP)',
        keyTopics: ['Differentiation & Integration (P1/P3)', 'Series & Complex Numbers', 'Kinematics (M1)', 'Probability (S1)'],
      },
    },
  },
  {
    id: 'science',
    name: 'Science',
    shortName: 'SCI',
    tagline: 'Biology, chemistry, physics & Earth sciences',
    accentHex: '#22C55E',
    accentNum: 0x22c55e,
    badgeClass: 'bg-[#22C55E]/20 text-[#86EFAC] border-[#22C55E]/45',
    activeCardClass: 'bg-[#22C55E]/20 border-[#22C55E] shadow-[0_0_24px_rgba(34,197,94,0.28)]',
    barClass: 'bg-[#22C55E]',
    bossName: 'Alchemist Titan',
    bossTitle: 'Sovereign of Elements',
    bossPrimaryNum: 0x15803d,
    bossSecondaryNum: 0x84cc16,
    syllabuses: {
      'y7-9': {
        code: '0893',
        pathway: 'Cambridge Lower Secondary Science (Stages 7–9)',
        coursebook: "Cambridge Lower Secondary Science Learner's Books 7–9 (Mary Jones et al., CUP)",
        keyTopics: ['Cells & Respiration', 'Atomic Models & Neutralisation', 'Forces, Pressure & Waves', 'Circuits & Earth'],
      },
      'y10-11': {
        code: '0610/0620/0625',
        pathway: 'Cambridge IGCSE Biology, Chemistry & Physics',
        coursebook: 'Cambridge IGCSE Biology, Chemistry & Physics Coursebooks (Jones, Harwood & Sang, CUP)',
        keyTopics: ['Enzymes, Osmosis & Genetics', 'Moles, Electrolysis & Halogens', 'Kinematics, Circuits & Nuclear'],
      },
      'y12-13': {
        code: '9700/9701/9702',
        pathway: 'Cambridge International AS & A Level Sciences',
        coursebook: 'Cambridge International AS & A Level Biology, Chemistry & Physics Coursebooks (CUP)',
        keyTopics: ['DNA, PCR & Calvin Cycle (9700)', 'VSEPR, ΔG & Aromatics (9701)', 'Fields, Young Modulus & Quantum (9702)'],
      },
    },
  },
  {
    id: 'cs',
    name: 'Computer Science',
    shortName: 'CS',
    tagline: 'Binary, networks, algorithms, logic & procedural drills',
    accentHex: '#38BDF8',
    accentNum: 0x38bdf8,
    badgeClass: 'bg-[#38BDF8]/20 text-[#7DD3FC] border-[#38BDF8]/45',
    activeCardClass: 'bg-[#38BDF8]/20 border-[#38BDF8] shadow-[0_0_24px_rgba(56,189,248,0.28)]',
    barClass: 'bg-[#38BDF8]',
    bossName: 'Logic Colossus',
    bossTitle: 'Guardian of the Kernel',
    bossPrimaryNum: 0x0284c7,
    bossSecondaryNum: 0x22d3ee,
    syllabuses: {
      'y7-9': {
        code: '0860',
        pathway: 'Cambridge Lower Secondary Computing (Stages 7–9)',
        coursebook: "Cambridge Lower Secondary Computing Learner's Books 7–9 (Ellis & Lawrey, CUP)",
        keyTopics: ['Decomposition & Flowcharts', 'Binary & Logic Gates', 'Search, Loops & Validation', 'Networks & Ciphers'],
      },
      'y10-11': {
        code: '0478',
        pathway: 'Cambridge IGCSE Computer Science',
        coursebook: 'Cambridge IGCSE & O Level Computer Science Coursebook (Lawrey & Ellis, CUP)',
        keyTopics: ['Hex, Parity & Two’s Complement', 'Von Neumann CPU & Cache', 'Cybersecurity & SQL', 'Sorting & Logic'],
      },
      'y12-13': {
        code: '9618',
        pathway: 'Cambridge International AS & A Level Computer Science',
        coursebook: 'Cambridge International AS & A Level Computer Science Coursebook (Langfield & Duddell, CUP)',
        keyTopics: ['TCP/IP, ACID & 3NF', 'De Morgan, Half Adder & RPN', 'Hash Tables, Trees & Big-O', 'OOP, OS & AI'],
      },
    },
  },
];

export const SUBJECT_MAP: Record<SubjectId, SubjectMeta> = {
  english: SUBJECTS[0],
  math: SUBJECTS[1],
  science: SUBJECTS[2],
  cs: SUBJECTS[3],
};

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
  return 'y10-11';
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
