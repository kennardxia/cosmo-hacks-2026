import type { GradeId, SubjectId } from '../types';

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
  bossGlyph: string;
}

export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'english',
    name: 'English',
    shortName: 'ENG',
    tagline: 'Grammar, vocabulary, rhetoric & literary devices',
    accentHex: '#a78bfa',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-400/30',
    borderClass: 'hover:border-violet-400/50',
    activeBgClass: 'bg-violet-500/15 border-violet-400 text-violet-100 shadow-lg shadow-violet-950/50',
    textClass: 'text-violet-300',
    barClass: 'bg-violet-400',
    bossName: 'Lexicon Golem',
    bossTitle: 'Keeper of Forgotten Syntax',
    bossColor: '#a78bfa',
    bossGlow: 'rgba(167, 139, 250, 0.35)',
    bossGlyph: 'BOOK',
  },
  {
    id: 'math',
    name: 'Math',
    shortName: 'MATH',
    tagline: 'Algebra, geometry, probability & calculus basics',
    accentHex: '#f5b041',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    borderClass: 'hover:border-amber-400/50',
    activeBgClass: 'bg-amber-500/15 border-amber-400 text-amber-100 shadow-lg shadow-amber-950/50',
    textClass: 'text-amber-300',
    barClass: 'bg-amber-400',
    bossName: 'Apex Automaton',
    bossTitle: 'Titan of Theorems',
    bossColor: '#f5b041',
    bossGlow: 'rgba(245, 176, 65, 0.35)',
    bossGlyph: 'SIGMA',
  },
  {
    id: 'science',
    name: 'Science',
    shortName: 'SCI',
    tagline: 'Physics, chemistry, biology & Earth systems',
    accentHex: '#34d399',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    borderClass: 'hover:border-emerald-400/50',
    activeBgClass: 'bg-emerald-500/15 border-emerald-400 text-emerald-100 shadow-lg shadow-emerald-950/50',
    textClass: 'text-emerald-300',
    barClass: 'bg-emerald-400',
    bossName: 'Bio-Titan',
    bossTitle: 'Sovereign of Elements',
    bossColor: '#34d399',
    bossGlow: 'rgba(52, 211, 153, 0.35)',
    bossGlyph: 'ATOM',
  },
  {
    id: 'cs',
    name: 'Computer Science',
    shortName: 'CS',
    tagline: 'Binary, algorithms, networks, security & Big-O',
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
    bossGlyph: 'CODE',
  },
];

export const SUBJECT_MAP: Record<SubjectId, SubjectMeta> = {
  english: SUBJECTS[0],
  math: SUBJECTS[1],
  science: SUBJECTS[2],
  cs: SUBJECTS[3],
};

export interface GradeMeta {
  id: GradeId;
  label: string;
  shortLabel: string;
  description: string;
  tierMultiplier: number;
}

export const GRADES: GradeMeta[] = [
  {
    id: '6-8',
    label: 'Grades 6–8',
    shortLabel: 'G6–8',
    description: 'Middle School Foundations',
    tierMultiplier: 1.0,
  },
  {
    id: '9-10',
    label: 'Grades 9–10',
    shortLabel: 'G9–10',
    description: 'Early High School Core',
    tierMultiplier: 1.15,
  },
  {
    id: '11-12',
    label: 'Grades 11–12',
    shortLabel: 'G11–12',
    description: 'Upper High School Challenge',
    tierMultiplier: 1.3,
  },
];

export const GRADE_MAP: Record<GradeId, GradeMeta> = {
  '6-8': GRADES[0],
  '9-10': GRADES[1],
  '11-12': GRADES[2],
};
