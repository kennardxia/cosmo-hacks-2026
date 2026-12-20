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
  badgeClass: string;
  borderClass: string;
  activeBgClass: string;
  textClass: string;
  barClass: string;
  bossName: string;
  bossTitle: string;
  bossColor: string;
  bossGlow: string;
  syllabuses: Record<YearTierId, SyllabusRef>;
}

export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'english',
    name: 'English',
    shortName: 'ENG',
    tagline: 'Reading analysis, rhetoric, linguistics & craft',
    accentHex: '#a78bfa',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-400/30',
    borderClass: 'hover:border-violet-400/50',
    activeBgClass:
      'bg-violet-500/15 border-violet-400 text-violet-100 shadow-lg shadow-violet-950/50',
    textClass: 'text-violet-300',
    barClass: 'bg-violet-400',
    bossName: 'Lexicon Golem',
    bossTitle: 'Keeper of Forgotten Syntax',
    bossColor: '#a78bfa',
    bossGlow: 'rgba(167, 139, 250, 0.35)',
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
        coursebook: 'Cambridge International AS & A Level English Language Coursebook (Mike Gould & Marilyn Rankin, CUP)',
        keyTopics: ['Language Change', 'Child Language Acquisition', 'English in the World', 'Language & the Self'],
      },
    },
  },
  {
    id: 'math',
    name: 'Mathematics',
    shortName: 'MATH',
    tagline: 'Number, algebra, geometry, calculus & probability',
    accentHex: '#f5b041',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    borderClass: 'hover:border-amber-400/50',
    activeBgClass:
      'bg-amber-500/15 border-amber-400 text-amber-100 shadow-lg shadow-amber-950/50',
    textClass: 'text-amber-300',
    barClass: 'bg-amber-400',
    bossName: 'Apex Automaton',
    bossTitle: 'Titan of Theorems',
    bossColor: '#f5b041',
    bossGlow: 'rgba(245, 176, 65, 0.35)',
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
        coursebook: 'Cambridge IGCSE Mathematics Core and Extended Coursebook (Karen Morrison & Nick Hamshaw, CUP)',
        keyTopics: ['Bounds & Quadratics', 'Circle Theorems & Bearings', 'Sine/Cosine Rules', 'Vectors & Mensuration'],
      },
      'y12-13': {
        code: '9709',
        pathway: 'Cambridge International AS & A Level Mathematics',
        coursebook: 'Cambridge International AS & A Level Mathematics Coursebooks (Sue Pemberton & Julian Gilbey, CUP)',
        keyTopics: ['Pure Calculus & Series', 'Binomial & Radians', 'Mechanics (SUVAT)', 'Probability Distributions'],
      },
    },
  },
  {
    id: 'science',
    name: 'Science',
    shortName: 'SCI',
    tagline: 'Biology, chemistry, physics & Earth systems',
    accentHex: '#34d399',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    borderClass: 'hover:border-emerald-400/50',
    activeBgClass:
      'bg-emerald-500/15 border-emerald-400 text-emerald-100 shadow-lg shadow-emerald-950/50',
    textClass: 'text-emerald-300',
    barClass: 'bg-emerald-400',
    bossName: 'Bio-Titan',
    bossTitle: 'Sovereign of Elements',
    bossColor: '#34d399',
    bossGlow: 'rgba(52, 211, 153, 0.35)',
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
    accentHex: '#38bdf8',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    borderClass: 'hover:border-sky-400/50',
    activeBgClass: 'bg-sky-500/15 border-sky-400 text-sky-100 shadow-lg shadow-sky-950/50',
    textClass: 'text-sky-300',
    barClass: 'bg-sky-400',
    bossName: 'Null Sentinel',
    bossTitle: 'Warden of the Stack',
    bossColor: '#38bdf8',
    bossGlow: 'rgba(56, 189, 248, 0.35)',
    syllabuses: {
      'y7-9': {
        code: '0860',
        pathway: 'Cambridge Lower Secondary Computing (Stages 7–9)',
        coursebook: "Cambridge Lower Secondary Computing Learner's Books 7–9 (Victoria Ellis & Sarah Lawrey, CUP)",
        keyTopics: ['Abstraction & Algorithms', 'Binary & Data Validation', 'Packets & Topologies', 'Cybersecurity & Ethics'],
      },
      'y10-11': {
        code: '0478',
        pathway: 'Cambridge IGCSE Computer Science',
        coursebook: 'Cambridge IGCSE & O Level Computer Science Coursebook (Sarah Lawrey & Victoria Ellis, CUP)',
        keyTopics: ["Two's Complement & Hex", 'Fetch-Decode-Execute Cycle', 'Logic Gates & SQL', 'Trace Tables & Verification'],
      },
      'y12-13': {
        code: '9618',
        pathway: 'Cambridge International AS & A Level Computer Science',
        coursebook: 'Cambridge International AS & A Level Computer Science Coursebook (Sylvia Langfield & Dave Duddell, CUP)',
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
    ages: 'Ages 11–14 · Stages 7–9',
    tierMultiplier: 1.0,
  },
  {
    id: 'y10-11',
    label: 'Years 10–11',
    pathwayName: 'IGCSE',
    shortLabel: 'Y10–11',
    ages: 'Ages 14–16 · IGCSE',
    tierMultiplier: 1.15,
  },
  {
    id: 'y12-13',
    label: 'Years 12–13',
    pathwayName: 'AS & A Level',
    shortLabel: 'Y12–13',
    ages: 'Ages 16–18 · AS & A Level',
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
