import type { Question, SubjectId, YearTierId } from '../types';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function uniqueDistractors(correct: string, candidates: string[]): [string, string, string, string] {
  const seen = new Set<string>([correct.trim().toLowerCase()]);
  const wrongs: string[] = [];
  for (const c of candidates) {
    const key = c.trim().toLowerCase();
    if (!seen.has(key) && c.trim().length > 0) {
      seen.add(key);
      wrongs.push(c);
    }
    if (wrongs.length === 3) break;
  }
  let bump = 1;
  while (wrongs.length < 3) {
    const fallback = `${correct} (${bump++})`;
    if (!seen.has(fallback.toLowerCase())) {
      seen.add(fallback.toLowerCase());
      wrongs.push(fallback);
    }
  }
  return [correct, wrongs[0], wrongs[1], wrongs[2]];
}

let procCounter = 1;
function makeId(prefix: string): string {
  return `proc-${prefix}-${Date.now().toString(36)}-${procCounter++}`;
}

/**
 * Generates mathematically verified Cambridge Mathematics questions on the fly
 * so every run stays fresh and unpredictable.
 */
function generateMathQuestion(yearTier: YearTierId): Question {
  const variant = randInt(0, 3);

  if (yearTier === 'y7-9') {
    if (variant === 0) {
      // Linear equation ax + b = c
      const a = randInt(2, 7);
      const x = randInt(2, 12);
      const b = randInt(3, 18);
      const c = a * x + b;
      const opts = uniqueDistractors(String(x), [
        String(x + 1),
        String(Math.max(1, x - 2)),
        String(x + 3),
        String(Math.round((c + b) / a)),
      ]);
      return {
        id: makeId('m79-lin'),
        subject: 'math',
        yearTier,
        topic: 'Linear Equations · 0862',
        difficulty: 1,
        isProcedural: true,
        question: `Solve for x: ${a}x + ${b} = ${c}`,
        options: opts,
        answerIndex: 0,
        explanation: `Subtract ${b} to get ${a}x = ${c - b}, then divide by ${a} → x = ${x}.`,
      };
    }
    if (variant === 1) {
      // Percentage of a multiple of 20
      const pct = [15, 20, 25, 30, 35, 40, 45, 60][randInt(0, 7)];
      const base = randInt(2, 12) * 20;
      const ans = (pct * base) / 100;
      const opts = uniqueDistractors(String(ans), [
        String(ans + 10),
        String(Math.max(2, ans - 8)),
        String(Math.round(ans * 1.5)),
        String(ans + 5),
      ]);
      return {
        id: makeId('m79-pct'),
        subject: 'math',
        yearTier,
        topic: 'Percentages · 0862',
        difficulty: 1,
        isProcedural: true,
        question: `Calculate ${pct}% of ${base}.`,
        options: opts,
        answerIndex: 0,
        explanation: `${pct}% = ${pct}/100, and (${pct} × ${base}) ÷ 100 = ${ans}.`,
      };
    }
    if (variant === 2) {
      // Index laws a^m * a^n
      const base = randInt(2, 6);
      const m = randInt(2, 6);
      const n = randInt(2, 5);
      const ans = `${base}^${m + n}`;
      const opts = uniqueDistractors(ans, [
        `${base}^${m * n}`,
        `${base * 2}^${m + n}`,
        `${base}^${Math.abs(m - n) + 1}`,
        `${base}^${m + n + 1}`,
      ]);
      return {
        id: makeId('m79-idx'),
        subject: 'math',
        yearTier,
        topic: 'Index Laws · 0862',
        difficulty: 1,
        isProcedural: true,
        question: `Simplify using index laws: ${base}^${m} × ${base}^${n}`,
        options: opts,
        answerIndex: 0,
        explanation: `When multiplying powers with the same base (${base}), add indices: ${m} + ${n} = ${m + n}.`,
      };
    }
    // Triangle area
    const b = randInt(3, 10) * 2;
    const h = randInt(3, 12);
    const area = (b * h) / 2;
    const opts = uniqueDistractors(`${area} cm²`, [
      `${b * h} cm²`,
      `${area + b} cm²`,
      `${Math.max(4, area - h)} cm²`,
      `${b + h} cm²`,
    ]);
    return {
      id: makeId('m79-area'),
      subject: 'math',
      yearTier,
      topic: 'Mensuration · 0862',
      difficulty: 1,
      isProcedural: true,
      question: `Find the area of a triangle with base ${b} cm and perpendicular height ${h} cm.`,
      options: opts,
      answerIndex: 0,
      explanation: `Area = ½ × base × height = ½ × ${b} × ${h} = ${area} cm².`,
    };
  }

  if (yearTier === 'y10-11') {
    if (variant === 0) {
      // Gradient between two integer points
      const m = [-3, -2, -1, 2, 3, 4][randInt(0, 5)];
      const x1 = randInt(-3, 4);
      const y1 = randInt(-4, 5);
      const dx = randInt(2, 5);
      const x2 = x1 + dx;
      const y2 = y1 + m * dx;
      const opts = uniqueDistractors(String(m), [
        String(-m),
        String(m + 2),
        String(m - 2),
        String(y2 - y1),
      ]);
      const fmt = (n: number) => (n < 0 ? `(${n})` : String(n));
      return {
        id: makeId('m10-grad'),
        subject: 'math',
        yearTier,
        topic: 'Coordinate Geometry · 0580',
        difficulty: 2,
        isProcedural: true,
        question: `Find the gradient of the straight line passing through (${x1}, ${y1}) and (${x2}, ${y2}).`,
        options: opts,
        answerIndex: 0,
        explanation: `m = (${y2} − ${fmt(y1)}) / (${x2} − ${fmt(x1)}) = ${y2 - y1} / ${dx} = ${m}.`,
      };
    }
    if (variant === 1) {
      // Reverse bearing (authentic 3-figure bearings)
      const b = randInt(15, 165);
      const pad3 = (deg: number) => `${String(((deg % 360) + 360) % 360).padStart(3, '0')}°`;
      const padded = pad3(b);
      const back = b + 180;
      const opts = uniqueDistractors(pad3(back), [
        pad3(180 - b),
        pad3(360 - b),
        pad3(b + 90),
        pad3(back - 15),
      ]);
      return {
        id: makeId('m10-bear'),
        subject: 'math',
        yearTier,
        topic: 'Bearings · 0580',
        difficulty: 2,
        isProcedural: true,
        question: `The bearing of lighthouse Q from harbour P is ${padded}. What is the three-figure back-bearing of P from Q?`,
        options: opts,
        answerIndex: 0,
        explanation: `Since ${padded} < 180°, add 180° for the reverse bearing: ${b}° + 180° = ${pad3(back)}.`,
      };
    }
    if (variant === 2) {
      // Circle theorem: angle at centre = 2 * angle at circumference
      const circ = randInt(22, 68);
      const centre = circ * 2;
      const opts = uniqueDistractors(`${centre}°`, [
        `${180 - circ}°`,
        `${Math.round(circ / 2)}°`,
        `${circ + 45}°`,
        `${centre + 10}°`,
      ]);
      return {
        id: makeId('m10-circ'),
        subject: 'math',
        yearTier,
        topic: 'Circle Theorems · 0580',
        difficulty: 2,
        isProcedural: true,
        question: `An arc subtends ${circ}° at the circumference of a circle. What angle does the same arc subtend at the centre?`,
        options: opts,
        answerIndex: 0,
        explanation: `The angle at the centre is twice the angle at the circumference: 2 × ${circ}° = ${centre}°.`,
      };
    }
    // Quadratic roots sum/product factored (x - r1)(x - r2) = 0
    const r1 = randInt(1, 6);
    const r2 = randInt(r1 + 1, 9);
    const sum = r1 + r2;
    const prod = r1 * r2;
    const ans = `x = ${r1} and x = ${r2}`;
    const opts = uniqueDistractors(ans, [
      `x = -${r1} and x = -${r2}`,
      `x = ${r1} and x = -${r2}`,
      `x = 1 and x = ${prod}`,
      `x = ${r1 + 1} and x = ${r2 - 1}`,
    ]);
    return {
      id: makeId('m10-quad'),
      subject: 'math',
      yearTier,
      topic: 'Quadratics · 0580',
      difficulty: 2,
      isProcedural: true,
      question: `Solve the quadratic equation: x² − ${sum}x + ${prod} = 0`,
      options: opts,
      answerIndex: 0,
      explanation: `Factorise into (x − ${r1})(x − ${r2}) = 0, giving roots x = ${r1} and x = ${r2}.`,
    };
  }

  // Years 12-13 · AS & A Level 9709
  if (variant === 0) {
    // Power rule derivative d/dx (a x^n + b x)
    const a = randInt(2, 6);
    const n = randInt(3, 5);
    const b = randInt(2, 9);
    const ans = `${a * n}x^${n - 1} + ${b}`;
    const opts = uniqueDistractors(ans, [
      `${a * n}x^${n} + ${b}`,
      `${a}x^${n - 1} + ${b}`,
      `${a * (n - 1)}x^${n - 1} + ${b}`,
      `${a * n}x^${n - 1}`,
    ]);
    return {
      id: makeId('m12-diff'),
      subject: 'math',
      yearTier,
      topic: 'Differentiation (P1) · 9709',
      difficulty: 2,
      isProcedural: true,
      question: `Differentiate f(x) = ${a}x^${n} + ${b}x − 7 with respect to x.`,
      options: opts,
      answerIndex: 0,
      explanation: `Apply power rule: ${a}×${n}x^${n - 1} + ${b} = ${ans} (constant −7 differentiates to 0).`,
    };
  }
  if (variant === 1) {
    // Definite integral ∫_0^k 2x dx = k^2
    const k = randInt(2, 7);
    const mult = randInt(1, 3) * 2; // 2, 4, or 6
    const ans = (mult / 2) * k * k;
    const opts = uniqueDistractors(String(ans), [
      String(mult * k),
      String(ans * 2),
      String(ans + k),
      String(Math.max(1, ans - k)),
    ]);
    return {
      id: makeId('m12-int'),
      subject: 'math',
      yearTier,
      topic: 'Integration (P1) · 9709',
      difficulty: 2,
      isProcedural: true,
      question: `Evaluate the definite integral ∫₀^${k} ${mult}x dx.`,
      options: opts,
      answerIndex: 0,
      explanation: `Antiderivative is ${mult / 2}x². At x = ${k}: ${mult / 2} × ${k}² = ${ans}.`,
    };
  }
  if (variant === 2) {
    // SUVAT v = u + at (Mechanics M1)
    const u = randInt(2, 10);
    const a = randInt(2, 6);
    const t = randInt(3, 8);
    const v = u + a * t;
    const opts = uniqueDistractors(`${v} m/s`, [
      `${a * t} m/s`,
      `${u + a + t} m/s`,
      `${v + a} m/s`,
      `${Math.max(1, v - u)} m/s`,
    ]);
    return {
      id: makeId('m12-suvat'),
      subject: 'math',
      yearTier,
      topic: 'Kinematics (M1) · 9709',
      difficulty: 2,
      isProcedural: true,
      question: `A particle starts at u = ${u} m/s with constant acceleration a = ${a} m/s². Find its velocity after t = ${t} s.`,
      options: opts,
      answerIndex: 0,
      explanation: `Using SUVAT v = u + at: v = ${u} + (${a} × ${t}) = ${v} m/s.`,
    };
  }
  // Binomial expectation E(X) = np (S1)
  const n = [20, 40, 50, 60, 80, 100][randInt(0, 5)];
  const p = [0.2, 0.25, 0.3, 0.4, 0.5][randInt(0, 4)];
  const mean = Math.round(n * p * 100) / 100;
  const opts = uniqueDistractors(String(mean), [
    String(Math.round(n * (1 - p) * 100) / 100),
    String(Math.round((mean / 2) * 100) / 100),
    String(mean + 5),
    String(Math.max(1, mean - 4)),
  ]);
  return {
    id: makeId('m12-bin'),
    subject: 'math',
    yearTier,
    topic: 'Binomial Distribution (S1) · 9709',
    difficulty: 2,
    isProcedural: true,
    question: `Given X ~ B(${n}, ${p}), find the expected value E(X).`,
    options: opts,
    answerIndex: 0,
    explanation: `For a Binomial distribution X ~ B(n, p), E(X) = n × p = ${n} × ${p} = ${mean}.`,
  };
}

/**
 * Generates verified Cambridge Computer Science questions (binary, hex, parity, logic, RPN).
 */
function generateCsQuestion(yearTier: YearTierId): Question {
  const variant = randInt(0, 2);

  if (yearTier === 'y7-9') {
    if (variant === 0) {
      // 5-bit binary to denary
      const val = randInt(9, 29);
      const bin = val.toString(2).padStart(5, '0');
      const opts = uniqueDistractors(String(val), [
        String(val + 2),
        String(val - 2),
        String(val + 4),
        String(val - 1),
      ]);
      return {
        id: makeId('cs79-bin'),
        subject: 'cs',
        yearTier,
        topic: 'Binary Representation · 0860',
        difficulty: 1,
        isProcedural: true,
        question: `Convert the 5-bit binary number ${bin}₂ to denary (base 10).`,
        options: opts,
        answerIndex: 0,
        explanation: `Add place values (16, 8, 4, 2, 1) where bits are 1 in ${bin}₂ → ${val}.`,
      };
    }
    // Denary to 4-bit binary
    const val = randInt(5, 15);
    const bin = val.toString(2).padStart(4, '0');
    const opts = uniqueDistractors(bin, [
      ((val ^ 1) & 15).toString(2).padStart(4, '0'),
      ((val ^ 2) & 15).toString(2).padStart(4, '0'),
      ((val ^ 4) & 15).toString(2).padStart(4, '0'),
      ((val ^ 8) & 15).toString(2).padStart(4, '0'),
    ]);
    return {
      id: makeId('cs79-d2b'),
      subject: 'cs',
      yearTier,
      topic: 'Binary Representation · 0860',
      difficulty: 1,
      isProcedural: true,
      question: `Convert denary ${val} into 4-bit binary.`,
      options: opts,
      answerIndex: 0,
      explanation: `${val} in base-2 place values (8, 4, 2, 1) is ${bin}₂.`,
    };
  }

  if (yearTier === 'y10-11') {
    if (variant === 0) {
      // Hex to denary
      const hi = randInt(1, 15);
      const lo = randInt(1, 15);
      const val = hi * 16 + lo;
      const hex = val.toString(16).toUpperCase().padStart(2, '0');
      const opts = uniqueDistractors(String(val), [
        String(val + 16),
        String(Math.max(1, val - 16)),
        String(hi * 10 + lo),
        String(val + 1),
      ]);
      return {
        id: makeId('cs10-hex'),
        subject: 'cs',
        yearTier,
        topic: 'Hexadecimal · 0478',
        difficulty: 2,
        isProcedural: true,
        question: `Convert hexadecimal ${hex}₁₆ to denary (base 10).`,
        options: opts,
        answerIndex: 0,
        explanation: `${hex}₁₆ = (${hi} × 16) + ${lo} = ${hi * 16} + ${lo} = ${val}.`,
      };
    }
    if (variant === 1) {
      // Even parity check — complete 8-bit byte
      const bits = Array.from({ length: 7 }, () => randInt(0, 1)).join('');
      const ones = bits.split('').filter((b) => b === '1').length;
      const parityBit = ones % 2 === 0 ? '0' : '1';
      const wrongParity = parityBit === '0' ? '1' : '0';
      const flippedFirst = (bits[0] === '0' ? '1' : '0') + bits.slice(1);
      const flippedLast = bits.slice(0, 6) + (bits[6] === '0' ? '1' : '0');
      const correctByte = `${bits}${parityBit}`;
      return {
        id: makeId('cs10-par'),
        subject: 'cs',
        yearTier,
        topic: 'Error Detection · 0478',
        difficulty: 2,
        isProcedural: true,
        question: `Using EVEN parity (appended as the rightmost bit), which 8-bit byte correctly encodes the 7-bit data pattern ${bits}?`,
        options: uniqueDistractors(correctByte, [
          `${bits}${wrongParity}`,
          `${flippedFirst}${parityBit}`,
          `${flippedLast}${parityBit}`,
          `${flippedFirst}${wrongParity}`,
        ]),
        answerIndex: 0,
        explanation: `${bits} contains ${ones} one(s), so appending parity bit ${parityBit} gives ${correctByte} with an even total of 1s.`,
      };
    }
    // 8-bit two's complement of small negative integer
    const mag = randInt(3, 18);
    const tc = (256 - mag).toString(2).padStart(8, '0');
    const signMag = `1${mag.toString(2).padStart(7, '0')}`;
    const onesComp = (255 - mag).toString(2).padStart(8, '0');
    const pos = mag.toString(2).padStart(8, '0');
    return {
      id: makeId('cs10-tc'),
      subject: 'cs',
      yearTier,
      topic: "Two's Complement · 0478",
      difficulty: 3,
      isProcedural: true,
      question: `What is the 8-bit two’s complement binary representation of −${mag}?`,
      options: uniqueDistractors(tc, [onesComp, signMag, pos]),
      answerIndex: 0,
      explanation: `Invert +${mag} (${pos}) → ${onesComp}, then add 1 → ${tc}.`,
    };
  }

  // Years 12-13 · AS & A Level 9618: RPN or Hash Table Modulo Slot
  if (variant === 0) {
    const tableSize = [7, 11, 13, 17][randInt(0, 3)];
    const key = randInt(25, 199);
    const slot = key % tableSize;
    const opts = uniqueDistractors(String(slot), [
      String((slot + 1) % tableSize),
      String((slot + 2) % tableSize),
      String(Math.floor(key / tableSize)),
      String(tableSize - slot),
    ]);
    return {
      id: makeId('cs12-hash'),
      subject: 'cs',
      yearTier,
      topic: 'Hash Tables · 9618',
      difficulty: 2,
      isProcedural: true,
      question: `A hash table of size ${tableSize} uses hash function h(k) = k MOD ${tableSize}. Which index slot does key ${key} map to?`,
      options: opts,
      answerIndex: 0,
      explanation: `${key} = ${Math.floor(key / tableSize)} × ${tableSize} + ${slot}, so ${key} MOD ${tableSize} = ${slot}.`,
    };
  }
  const a = randInt(2, 9);
  const b = randInt(2, 8);
  const c = randInt(2, 6);
  const op1 = randInt(0, 1) === 0 ? '+' : '-';
  const mid = op1 === '+' ? a + b : a - b;
  const ans = mid * c;
  const expr = `${a} ${b} ${op1} ${c} *`;
  const wrong1 = op1 === '+' ? a + b * c : a - b * c;
  const opts = uniqueDistractors(String(ans), [
    String(wrong1),
    String(ans + c),
    String(ans - b),
    String(a * b + c),
  ]);
  return {
    id: makeId('cs12-rpn'),
    subject: 'cs',
    yearTier,
    topic: 'Reverse Polish Notation · 9618',
    difficulty: 3,
    isProcedural: true,
    question: `Evaluate the Reverse Polish Notation (postfix) expression: ${expr}`,
    options: opts,
    answerIndex: 0,
    explanation: `First compute (${a} ${op1} ${b}) = ${mid}, then multiply by ${c} → ${ans}.`,
  };
}

export function generateProceduralQuestion(
  subject: SubjectId,
  yearTier: YearTierId
): Question | null {
  if (subject === 'math') return generateMathQuestion(yearTier);
  if (subject === 'cs') return generateCsQuestion(yearTier);
  return null;
}
