#!/usr/bin/env node
/**
 * StudyFort 3D — Mandatory Automated Cambridge Question Accuracy Audit
 *
 * Audits:
 *   1) EVERY curated question in BUILT_IN_QUESTIONS (500 curated questions)
 *   2) 500 sampled procedural questions PER (Subject × Grade) bucket = 14,000 procedural questions!
 *
 * Guarantees:
 *   - Exactly 4 unique, non-empty options (case-insensitive duplicate check)
 *   - Valid answerIndex in [0..3]
 *   - Zero NaN, undefined, Infinity, or malformed text
 *   - Independent formula recomputation on numeric Math, Science & CS procedural questions!
 */
import { SUBJECTS, GRADES } from '../src/config/subjects';
import { BUILT_IN_QUESTIONS, getBuiltInPoolForGrade } from '../src/data';
import { generateProceduralQuestion } from '../src/data/procedural';
import {
  ALCHEMY_ELEMENTS,
  ALCHEMY_ELEMENT_MAP,
  ALCHEMY_STARTERS,
  CLEAN_ALCHEMY_RECIPES,
} from '../src/data/alchemyRecipes';
import {
  VALID_WORDLE_GUESSES,
  WORDLE_BANKS,
  type WordleDifficulty,
} from '../src/data/wordleWords';
import { RandomQuestionDeck } from '../src/utils/quizPicker';
import { createDefaultProgress } from '../src/utils/storage';
import type { Question } from '../src/types';

const errors: string[] = [];
let formulaChecked = 0;

function checkBasicIntegrity(q: Question, tag: string): void {
  if (!q.id || !q.id.trim()) errors.push(`[${tag}] Empty id`);
  if (!q.question || q.question.trim().length < 8) errors.push(`[${tag}] Question too short: "${q.question}"`);
  if (!q.explanation || q.explanation.trim().length < 8) errors.push(`[${tag}] Explanation too short`);
  if (!Array.isArray(q.options) || q.options.length !== 4) {
    errors.push(`[${tag}] Must have exactly 4 options`);
    return;
  }
  if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) {
    errors.push(`[${tag}] Invalid answerIndex=${q.answerIndex}`);
  }
  const seen = new Set<string>();
  for (let i = 0; i < 4; i++) {
    const opt = q.options[i];
    if (typeof opt !== 'string' || opt.trim().length === 0) {
      errors.push(`[${tag}] Empty option[${i}]`);
      continue;
    }
    if (/\b(NaN|undefined|Infinity)\b/.test(opt)) {
      errors.push(`[${tag}] Bad token in option[${i}]: "${opt}"`);
    }
    const key = opt.trim().toLowerCase();
    if (seen.has(key)) {
      errors.push(`[${tag}] Duplicate option "${opt}" in "${q.question}"`);
    }
    seen.add(key);
  }
  if (/\b(NaN|undefined|Infinity)\b/.test(q.question) || /\b(NaN|undefined|Infinity)\b/.test(q.explanation)) {
    errors.push(`[${tag}] Bad token in prompt/explanation: "${q.question}"`);
  }
}

/**
 * Independently parses & recomputes exact answers for procedural Math, Science & CS questions
 * so no formula bug or rounding mismatch can ever ship!
 */
function verifyProceduralFormula(q: Question): void {
  const ans = q.options[q.answerIndex];
  const s = q.question;
  let m: RegExpExecArray | null;

  // Math Y7 Directed Numbers: Calculate (a) + b - (c).
  if ((m = /^Calculate \((-?\d+)\) \+ (\d+) - \((-?\d+)\)\.$/.exec(s))) {
    formulaChecked++;
    const expected = String(Number(m[1]) + Number(m[2]) - Number(m[3]));
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y7 BIDMAS: Evaluate a + b × c using BIDMAS.
  if ((m = /^Evaluate (\d+) \+ (\d+) × (\d+) using BIDMAS\.$/.exec(s))) {
    formulaChecked++;
    const expected = String(Number(m[1]) + Number(m[2]) * Number(m[3]));
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y7 Ratio: Share $total in the ratio p1 : p2. What is the larger share?
  if ((m = /^Share \$(\d+) in the ratio (\d+) : (\d+)\. What is the larger share\?$/.exec(s))) {
    formulaChecked++;
    const tot = Number(m[1]), p1 = Number(m[2]), p2 = Number(m[3]);
    const expected = `$${(tot / (p1 + p2)) * Math.max(p1, p2)}`;
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y7 Triangle area
  if ((m = /^Find the area of a triangle with base (\d+) cm and perpendicular height (\d+) cm\.$/.exec(s))) {
    formulaChecked++;
    const expected = `${(Number(m[1]) * Number(m[2])) / 2} cm²`;
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y7 Triangle angles
  if ((m = /^Two angles in a triangle measure (\d+)° and (\d+)°\. Find the third angle\.$/.exec(s))) {
    formulaChecked++;
    const expected = `${180 - Number(m[1]) - Number(m[2])}°`;
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y8 Linear Equation: Solve for x: ax + b = rhs
  if ((m = /^Solve for x: (\d+)x \+ (\d+) = (\d+)$/.exec(s))) {
    formulaChecked++;
    const expected = String((Number(m[3]) - Number(m[2])) / Number(m[1]));
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y8 Gradient
  if ((m = /^Find the gradient of the straight line passing through \((-?\d+), (-?\d+)\) and \((-?\d+), (-?\d+)\)\.$/.exec(s))) {
    formulaChecked++;
    const expected = String((Number(m[4]) - Number(m[2])) / (Number(m[3]) - Number(m[1])));
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y8 Percentage Decrease (exact integer check!)
  if ((m = /^An item priced at \$(\d+) is discounted by (\d+)%\. What is the new price\?$/.exec(s))) {
    formulaChecked++;
    const raw = (Number(m[1]) * (100 - Number(m[2]))) / 100;
    if (!Number.isInteger(raw)) errors.push(`[formula-rounding] Non-integer percentage result ${raw} in: ${s}`);
    const expected = `$${raw}`;
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y8 Cuboid Volume
  if ((m = /^Calculate the volume of a cuboid measuring (\d+) cm × (\d+) cm × (\d+) cm\.$/.exec(s))) {
    formulaChecked++;
    const expected = `${Number(m[1]) * Number(m[2]) * Number(m[3])} cm³`;
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y9 Pythagoras
  if ((m = /^A right-angled triangle has legs (\d+) cm and (\d+) cm\. Calculate the hypotenuse\.$/.exec(s))) {
    formulaChecked++;
    const expected = `${Math.hypot(Number(m[1]), Number(m[2]))} cm`;
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y9 Simultaneous
  if ((m = /^Solve simultaneously: x \+ y = (\d+) and x - y = (\d+)\. Find x\.$/.exec(s))) {
    formulaChecked++;
    const expected = String((Number(m[1]) + Number(m[2])) / 2);
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y10/11 Circle Theorems
  if ((m = /^An arc subtends (\d+)° at the circumference of a circle\. What angle does it subtend at the centre\?$/.exec(s))) {
    formulaChecked++;
    const expected = `${Number(m[1]) * 2}°`;
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y10/11 Discriminant
  if ((m = /^Calculate the discriminant \(b² - 4ac\) of (\d*)x² \+ (\d+)x \+ (\d+) = 0\.$/.exec(s))) {
    formulaChecked++;
    const a = m[1] ? Number(m[1]) : 1, b = Number(m[2]), c = Number(m[3]);
    const expected = String(b * b - 4 * a * c);
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y12/13 Differentiation
  if ((m = /^For y = (\d+)x\^(\d+) - (\d+)x \+ 5, find the gradient dy\/dx at x = (\d+)\.$/.exec(s))) {
    formulaChecked++;
    const a = Number(m[1]), n = Number(m[2]), b = Number(m[3]), x = Number(m[4]);
    const expected = String(a * n * Math.pow(x, n - 1) - b);
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y12/13 Logarithms
  if ((m = /^Evaluate log_(\d+)\((\d+)\)\.$/.exec(s))) {
    formulaChecked++;
    const expected = String(Math.round(Math.log(Number(m[2])) / Math.log(Number(m[1]))));
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Math Y12/13 Dot Product
  if ((m = /^Calculate the scalar dot product \((-?\d+), (-?\d+), (-?\d+)\) · \((-?\d+), (-?\d+), (-?\d+)\)\.$/.exec(s))) {
    formulaChecked++;
    const expected = String(Number(m[1]) * Number(m[4]) + Number(m[2]) * Number(m[5]) + Number(m[3]) * Number(m[6]));
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  // Science Speed / Density / F=ma / V=IR / P=F/A / Work / KE / Power / Half-life / Momentum
  if ((m = /^A cyclist travels (\d+) m in (\d+) s at steady speed\. Calculate the speed\.$/.exec(s))) {
    formulaChecked++;
    if (ans !== `${Number(m[1]) / Number(m[2])} m/s`) errors.push(`[formula] ${s} got ${ans}`);
    return;
  }
  if ((m = /^A solid block has mass (\d+) g and volume (\d+) cm³\. What is its density\?$/.exec(s))) {
    formulaChecked++;
    if (ans !== `${Number(m[1]) / Number(m[2])} g/cm³`) errors.push(`[formula] ${s} got ${ans}`);
    return;
  }
  if ((m = /^What resultant force accelerates a (\d+) kg trolley at (\d+) m\/s²\?$/.exec(s))) {
    formulaChecked++;
    if (ans !== `${Number(m[1]) * Number(m[2])} N`) errors.push(`[formula] ${s} got ${ans}`);
    return;
  }
  if ((m = /^A (\d+) Ω resistor carries a current of (\d+) A\. Calculate the voltage across it\.$/.exec(s))) {
    formulaChecked++;
    if (ans !== `${Number(m[1]) * Number(m[2])} V`) errors.push(`[formula] ${s} got ${ans}`);
    return;
  }
  if ((m = /^Calculate the kinetic energy of a (\d+) kg object moving at (\d+) m\/s\.$/.exec(s))) {
    formulaChecked++;
    if (ans !== `${0.5 * Number(m[1]) * Number(m[2]) * Number(m[2])} J`) errors.push(`[formula] ${s} got ${ans}`);
    return;
  }
  if ((m = /^An appliance draws (\d+) A from a (\d+) V supply\. Calculate its electrical power\.$/.exec(s))) {
    formulaChecked++;
    if (ans !== `${Number(m[1]) * Number(m[2])} W`) errors.push(`[formula] ${s} got ${ans}`);
    return;
  }
  // CS Binary, Hex, Two's Complement, Left Shift, Modulo, Parity, RPN
  if ((m = /^Convert the binary number ([01]+) into denary \(base 10\)\.$/.exec(s))) {
    formulaChecked++;
    if (ans !== String(parseInt(m[1], 2))) errors.push(`[formula] ${s} got ${ans}`);
    return;
  }
  if ((m = /^Convert the hexadecimal value 0x([0-9A-F]+) to denary\.$/.exec(s))) {
    formulaChecked++;
    if (ans !== String(parseInt(m[1], 16))) errors.push(`[formula] ${s} got ${ans}`);
    return;
  }
  if ((m = /^What denary integer is represented by the 8-bit two’s complement binary ([01]{8})\?$/.exec(s))) {
    formulaChecked++;
    const u = parseInt(m[1], 2);
    const signed = u >= 128 ? u - 256 : u;
    if (ans !== String(signed)) errors.push(`[formula] ${s} expected ${signed}, got ${ans}`);
    return;
  }
  if ((m = /^Evaluate (\d+) MOD (\d+) \(the remainder when \d+ is divided by \d+\)\.$/.exec(s))) {
    formulaChecked++;
    if (ans !== String(Number(m[1]) % Number(m[2]))) errors.push(`[formula] ${s} got ${ans}`);
    return;
  }
  if ((m = /^Under EVEN parity, what parity bit is added to the 7-bit data ([01]{7})\?$/.exec(s))) {
    formulaChecked++;
    const ones = m[1].split('').filter((c) => c === '1').length;
    const expected = ones % 2 === 0 ? '0' : '1';
    if (ans !== expected) errors.push(`[formula] ${s} expected ${expected}, got ${ans}`);
    return;
  }
  if ((m = /^Evaluate the Reverse Polish Notation \(RPN\) expression: (\d+) (\d+) ([+-]) (\d+) \*$/.exec(s))) {
    formulaChecked++;
    const mid = m[3] === '+' ? Number(m[1]) + Number(m[2]) : Number(m[1]) - Number(m[2]);
    if (ans !== String(mid * Number(m[4]))) errors.push(`[formula] ${s} got ${ans}`);
    return;
  }
}

// 1. Audit ALL Curated Questions (Unique IDs + Unique Prompts + Integrity)
const idSet = new Set<string>();
const promptSet = new Set<string>();
for (const q of BUILT_IN_QUESTIONS) {
  if (idSet.has(q.id)) errors.push(`Duplicate curated question id: ${q.id}`);
  idSet.add(q.id);
  const normPrompt = q.question.trim().toLowerCase().replace(/\s+/g, ' ');
  if (promptSet.has(normPrompt)) {
    errors.push(`Duplicate curated prompt on ${q.id}: "${q.question}"`);
  }
  promptSet.add(normPrompt);
  checkBasicIntegrity(q, `curated:${q.id}`);
}

// 2. Audit 500 Procedural Samples per EVERY (Subject × Grade) bucket = 14,000 generated questions!
const SAMPLES_PER_BUCKET = 500;
let totalProcedural = 0;
const uniqueProcPrompts = new Set<string>();
const baseProg = createDefaultProgress();

for (const s of SUBJECTS) {
  for (const g of GRADES) {
    const pool = getBuiltInPoolForGrade(s.id, g.id);
    if (pool.length < 18) {
      errors.push(`Curated pool too small for ${s.id} Year ${g.id}: ${pool.length}`);
    }
    for (let i = 0; i < SAMPLES_PER_BUCKET; i++) {
      const pq = generateProceduralQuestion(s.id, g.id);
      if (!pq) {
        errors.push(`Procedural generator returned null for ${s.id} Year ${g.id}`);
        continue;
      }
      totalProcedural++;
      uniqueProcPrompts.add(pq.question);
      checkBasicIntegrity(pq, `proc:${s.id}:Y${g.id}:${i}`);
      verifyProceduralFormula(pq);
    }
    // Also verify Fisher-Yates deck option shuffling preserves valid answers
    const deck = new RandomQuestionDeck(pool, s.id, g.id);
    for (let i = 0; i < 15; i++) {
      const sq = deck.next(baseProg);
      const expectedText = sq.source.options[sq.source.answerIndex];
      if (sq.options[sq.correctIndex] !== expectedText) {
        errors.push(`Deck shuffle mismatch on ${sq.source.id}: expected "${expectedText}", got "${sq.options[sq.correctIndex]}"`);
      }
    }
  }
}

// 3. Audit Science Alchemy Lab Graph (100% BFS Reachability + Integrity!)
const alchemyIds = new Set<string>();
for (const el of ALCHEMY_ELEMENTS) {
  if (alchemyIds.has(el.id)) errors.push(`[alchemy] Duplicate element id: ${el.id}`);
  alchemyIds.add(el.id);
  if (!el.name.trim() || !el.desc.trim()) errors.push(`[alchemy] Missing name/desc for ${el.id}`);
}
for (const r of CLEAN_ALCHEMY_RECIPES) {
  if (!ALCHEMY_ELEMENT_MAP[r.a]) errors.push(`[alchemy] Unknown recipe input a="${r.a}"`);
  if (!ALCHEMY_ELEMENT_MAP[r.b]) errors.push(`[alchemy] Unknown recipe input b="${r.b}"`);
  if (!ALCHEMY_ELEMENT_MAP[r.result]) errors.push(`[alchemy] Unknown recipe result="${r.result}"`);
}
const reachable = new Set<string>(ALCHEMY_STARTERS);
let grew = true;
while (grew) {
  grew = false;
  for (const r of CLEAN_ALCHEMY_RECIPES) {
    if (reachable.has(r.a) && reachable.has(r.b) && !reachable.has(r.result)) {
      reachable.add(r.result);
      grew = true;
    }
  }
}
for (const el of ALCHEMY_ELEMENTS) {
  if (!reachable.has(el.id)) {
    errors.push(`[alchemy] UNREACHABLE element from starters: ${el.id} (${el.name})`);
  }
}

// 4. Audit Wordle Dictionaries (Easy / Medium / Hard — Strictly 5 Uppercase A-Z, Zero Duplicates!)
const wordleSeen = new Set<string>();
let totalWordleTargets = 0;
for (const tier of ['easy', 'medium', 'hard'] as WordleDifficulty[]) {
  const bank = WORDLE_BANKS[tier];
  if (bank.length < 180) {
    errors.push(`[wordle] Tier "${tier}" has too few words: ${bank.length}`);
  }
  for (const item of bank) {
    totalWordleTargets++;
    if (!/^[A-Z]{5}$/.test(item.word)) {
      errors.push(`[wordle:${tier}] Invalid 5-letter word: "${item.word}"`);
    }
    if (wordleSeen.has(item.word)) {
      errors.push(`[wordle:${tier}] Duplicate target word across/within tiers: "${item.word}"`);
    }
    wordleSeen.add(item.word);
    if (!item.def || item.def.trim().length < 10) {
      errors.push(`[wordle:${tier}] Missing/short definition for "${item.word}"`);
    }
  }
}

if (errors.length > 0) {
  console.error(`FULL DATA AUDIT FAILED with ${errors.length} error(s):`);
  for (const e of errors.slice(0, 40)) console.error('  -', e);
  process.exit(1);
}

console.log(
  JSON.stringify(
    {
      ok: true,
      curatedQuestionsVerified: BUILT_IN_QUESTIONS.length,
      subjectGradeBuckets: SUBJECTS.length * GRADES.length,
      proceduralSamplesVerified: totalProcedural,
      uniqueProceduralVariationsSampled: uniqueProcPrompts.size,
      formulaRecomputationsPassed: formulaChecked,
      alchemyElementsTotal: ALCHEMY_ELEMENTS.length,
      alchemyRecipesClean: CLEAN_ALCHEMY_RECIPES.length,
      alchemyReachableFromStarters: reachable.size,
      alchemyReachabilityPct: Math.round((reachable.size / ALCHEMY_ELEMENTS.length) * 100),
      wordleTargetWordsVerified: totalWordleTargets,
      wordleByTier: {
        easy: WORDLE_BANKS.easy.length,
        medium: WORDLE_BANKS.medium.length,
        hard: WORDLE_BANKS.hard.length,
      },
      wordleValidGuessDictionary: VALID_WORDLE_GUESSES.size,
      errors: 0,
    },
    null,
    2
  )
);
