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
  darkAccentHex: string;
  softBgClass: string;
  badgeClass: string;
  activeCardClass: string;
  barClass: string;
  bossName: string;
  bossTitle: string;
  bossPrimary: string;
  bossSecondary: string;
  syllabuses: Record<YearTierId, SyllabusRef>;
}

// Warm editorial / storybook fantasy palette — ZERO purple AI-slop!
export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'english',
    name: 'English',
    shortName: 'ENG',
    tagline: 'Reading analysis, rhetoric, linguistics & craft',
    accentHex: '#C84B31',
    darkAccentHex: '#8E2F1C',
    softBgClass: 'bg-[#FBEAE4]',
    badgeClass: 'bg-[#FBEAE4] text-[#9E3520] border-[#E7B5A5]',
    activeCardClass:
      'bg-[#FFF5F2] border-[#C84B31] ring-2 ring-[#C84B31]/20 shadow-[0_5px_0_#C84B31]',
    barClass: 'bg-[#C84B31]',
    bossName: 'Quill Warden',
    bossTitle: 'Keeper of Ancient Rhetoric',
    bossPrimary: '#C84B31',
    bossSecondary: '#F2B632',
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
    tagline: 'Number, algebra, geometry, calculus & probability',
    accentHex: '#D98A1C',
    darkAccentHex: '#9A5F0C',
    softBgClass: 'bg-[#FEF3D9]',
    badgeClass: 'bg-[#FEF3D9] text-[#9A5F0C] border-[#EDD08A]',
    activeCardClass:
      'bg-[#FFFBF0] border-[#D98A1C] ring-2 ring-[#D98A1C]/20 shadow-[0_5px_0_#D98A1C]',
    barClass: 'bg-[#D98A1C]',
    bossName: 'Brass Automaton',
    bossTitle: 'Titan of Theorems',
    bossPrimary: '#D98A1C',
    bossSecondary: '#5D4037',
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
        coursebook: 'Cambridge IGCSE Mathematics Core and Extended Coursebook (Morrison & Hamshaw, CUP)',
        keyTopics: ['Bounds & Quadratics', 'Circle Theorems & Bearings', 'Sine/Cosine Rules', 'Vectors & Mensuration'],
      },
      'y12-13': {
        code: '9709',
        pathway: 'Cambridge International AS & A Level Mathematics',
        coursebook: 'Cambridge International AS & A Level Mathematics Coursebooks (Pemberton & Gilbey, CUP)',
        keyTopics: ['Pure Calculus & Series', 'Binomial & Radians', 'Mechanics (SUVAT)', 'Probability Distributions'],
      },
    },
  },
  {
    id: 'science',
    name: 'Science',
    shortName: 'SCI',
    tagline: 'Biology, chemistry, physics & Earth systems',
    accentHex: '#1F7A4C',
    darkAccentHex: '#145333',
    softBgClass: 'bg-[#E3F5EB]',
    badgeClass: 'bg-[#E3F5EB] text-[#145333] border-[#9CD5B6]',
    activeCardClass:
      'bg-[#F2FBF6] border-[#1F7A4C] ring-2 ring-[#1F7A4C]/20 shadow-[0_5px_0_#1F7A4C]',
    barClass: 'bg-[#1F7A4C]',
    bossName: 'Moss Colossus',
    bossTitle: 'Sovereign of Elements',
    bossPrimary: '#1F7A4C',
    bossSecondary: '#8BC34A',
    syllabuses: {
      'y7-9': {
        code: '0893',
        pathway: 'Cambridge Lower Secondary Science (Stages 7–9)',
        coursebook: "Cambridge Lower Secondary Science Learner's Books 7–9 (Mary Jones et al., CUP)",
        keyTopics: ['Cells & Photosynthesis', 'Particle Theory & Acids', 'Forces, Waves & Circuits', 'Earth & Space'],
      },
      'y10-11': {
        code: '0654',
        pathway: 'Cambridge IGCSE Sciences (0654 / 0610 / 0620 / 0625)',
        coursebook: 'Cambridge IGCSE Biology, Chemistry & Physics Coursebooks (Jones, Harwood & Sang, CUP)',
        keyTopics: ['Osmosis & Enzymes', 'Stoichiometry & Electrolysis', 'Thermal, Waves & Circuits', 'Nuclear & Space Physics'],
      },
      'y12-13': {
        code: '9700/01/02',
        pathway: 'Cambridge International AS & A Level Sciences (9700 / 9701 / 9702)',
        coursebook: 'Cambridge International AS & A Level Biology, Chemistry & Physics Coursebooks (Jones, Ryan & Sang, CUP)',
        keyTopics: ['Transcription & Immunity', 'Energetics, Equilibria & NMR', 'Superposition & Kirchhoff', 'Quantum & Nuclear Physics'],
      },
    },
  },
  {
    id: 'cs',
    name: 'Computer Science',
    shortName: 'CS',
    tagline: 'Data representation, hardware, algorithms & security',
    accentHex: '#0F6CBD',
    darkAccentHex: '#0A4B84',
    softBgClass: 'bg-[#E3F1FD]',
    badgeClass: 'bg-[#E3F1FD] text-[#0A4B84] border-[#A3CEF5]',
    activeCardClass:
      'bg-[#F2F9FF] border-[#0F6CBD] ring-2 ring-[#0F6CBD]/20 shadow-[0_5px_0_#0F6CBD]',
    barClass: 'bg-[#0F6CBD]',
    bossName: 'Iron Cipher',
    bossTitle: 'Warden of the Stack',
    bossPrimary: '#0F6CBD',
    bossSecondary: '#38BDF8',
    syllabuses: {
      'y7-9': {
        code: '0860',
        pathway: 'Cambridge Lower Secondary Computing (Stages 7–9)',
        coursebook: "Cambridge Lower Secondary Computing Learner's Books 7–9 (Ellis & Lawrey, CUP)",
        keyTopics: ['Abstraction & Algorithms', 'Binary & Data Validation', 'Packets & Topologies', 'Cybersecurity & Ethics'],
      },
      'y10-11': {
        code: '0478',
        pathway: 'Cambridge IGCSE Computer Science',
        coursebook: 'Cambridge IGCSE & O Level Computer Science Coursebook (Lawrey & Ellis, CUP)',
        keyTopics: ["Two's Complement & Hex", 'Fetch-Decode-Execute Cycle', 'Logic Gates & SQL', 'Trace Tables & Verification'],
      },
      'y12-13': {
        code: '9618',
        pathway: 'Cambridge International AS & A Level Computer Science',
        coursebook: 'Cambridge International AS & A Level Computer Science Coursebook (Langfield & Duddell, CUP)',
        keyTopics: ['Floating-Point & RISC/CISC', '3NF Normalization', 'ADTs, Trees & Recursion', 'Compilers, Cryptography & AI'],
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
  if (raw === 'y7-9' || raw === '6-8') return 'y7-9';
  if (raw === 'y10-11' || raw === '9-10') return 'y10-11';
  if (raw === 'y12-13' || raw === '11-12') return 'y12-13';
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
