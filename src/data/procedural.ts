import type { GradeId, Question, SubjectId, YearTierId } from '../types';
import { gradeToTier } from '../config/subjects';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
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
    const fallback = `${correct} + ${bump++}`;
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

// ============================================================================
// 1) MATHEMATICS PROCEDURAL GENERATOR (Years 7–13, thousands of variations)
// ============================================================================
function generateMathProcedural(grade: GradeId): Question {
  const yearTier = gradeToTier(grade);

  if (grade === 7) {
    const v = randInt(0, 3);
    if (v === 0) {
      const a = randInt(-12, -2);
      const b = randInt(5, 18);
      const c = randInt(-9, -1);
      const ans = a + b - c;
      return {
        id: makeId('m7-int'), subject: 'math', yearTier, grade, topic: 'Directed Numbers · Y7', difficulty: 1, isProcedural: true,
        question: `Calculate (${a}) + ${b} - (${c}).`,
        options: uniqueDistractors(String(ans), [String(a + b + c), String(ans + 2), String(ans - 4), String(-ans)]),
        answerIndex: 0,
        explanation: `(${a}) + ${b} = ${a + b}, then subtracting (${c}) adds ${-c}: ${a + b} + ${-c} = ${ans}.`,
      };
    }
    if (v === 1) {
      const a = randInt(2, 6);
      const b = randInt(3, 9);
      const c = randInt(2, 7);
      const ans = a + b * c;
      return {
        id: makeId('m7-bidmas'), subject: 'math', yearTier, grade, topic: 'Order of Operations · Y7', difficulty: 1, isProcedural: true,
        question: `Evaluate ${a} + ${b} × ${c} using BIDMAS.`,
        options: uniqueDistractors(String(ans), [String((a + b) * c), String(ans + c), String(ans - b), String(a * b + c)]),
        answerIndex: 0,
        explanation: `Multiply before adding: ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${ans}.`,
      };
    }
    if (v === 2) {
      const p1 = randInt(2, 5);
      const p2 = randInt(3, 7);
      const unit = randInt(4, 12);
      const total = (p1 + p2) * unit;
      const ans = Math.max(p1, p2) * unit;
      return {
        id: makeId('m7-ratio'), subject: 'math', yearTier, grade, topic: 'Sharing in a Ratio · Y7', difficulty: 1, isProcedural: true,
        question: `Share $${total} in the ratio ${p1} : ${p2}. What is the larger share?`,
        options: uniqueDistractors(`$${ans}`, [`$${Math.min(p1, p2) * unit}`, `$${ans + unit}`, `$${ans - unit}`, `$${total - unit}`]),
        answerIndex: 0,
        explanation: `Total parts = ${p1 + p2}. One part = $${total} ÷ ${p1 + p2} = $${unit}. Larger share = ${Math.max(p1, p2)} × $${unit} = $${ans}.`,
      };
    }
    const base = randInt(4, 14);
    const height = randInt(4, 12) * 2;
    const area = (base * height) / 2;
    return {
      id: makeId('m7-tri'), subject: 'math', yearTier, grade, topic: 'Area of Triangle · Y7', difficulty: 1, isProcedural: true,
      question: `Find the area of a triangle with base ${base} cm and perpendicular height ${height} cm.`,
      options: uniqueDistractors(`${area} cm²`, [`${base * height} cm²`, `${area + base} cm²`, `${base + height} cm²`]),
      answerIndex: 0,
      explanation: `Area = ½ × base × height = ½ × ${base} × ${height} = ${area} cm².`,
    };
  }

  if (grade === 8) {
    const v = randInt(0, 2);
    if (v === 0) {
      const a = randInt(2, 7);
      const x = randInt(2, 12);
      const b = randInt(3, 15);
      const rhs = a * x + b;
      return {
        id: makeId('m8-lin'), subject: 'math', yearTier, grade, topic: 'Linear Equations · Y8', difficulty: 2, isProcedural: true,
        question: `Solve for x: ${a}x + ${b} = ${rhs}`,
        options: uniqueDistractors(String(x), [String(x + 1), String(x - 1), String(x + 2), String(Math.max(1, Math.round((rhs + b) / a)))]),
        answerIndex: 0,
        explanation: `Subtract ${b} to get ${a}x = ${rhs - b}, then divide by ${a} → x = ${x}.`,
      };
    }
    if (v === 1) {
      const m = pick([-4, -3, -2, 2, 3, 4, 5]);
      const x1 = randInt(1, 5);
      const y1 = randInt(-3, 6);
      const dx = randInt(2, 4);
      const x2 = x1 + dx;
      const y2 = y1 + m * dx;
      return {
        id: makeId('m8-grad'), subject: 'math', yearTier, grade, topic: 'Linear Gradients · Y8', difficulty: 2, isProcedural: true,
        question: `Find the gradient of the straight line passing through (${x1}, ${y1}) and (${x2}, ${y2}).`,
        options: uniqueDistractors(String(m), [String(-m), String(m + 1), String(m - 2), String(dx)]),
        answerIndex: 0,
        explanation: `Gradient = (y₂ - y₁) / (x₂ - x₁) = (${y2} - ${y1}) / (${x2} - ${x1}) = ${y2 - y1} / ${dx} = ${m}.`,
      };
    }
    const pct = pick([10, 15, 20, 25, 30]);
    const price = randInt(4, 16) * 10;
    const ans = Math.round(price * (1 - pct / 100));
    return {
      id: makeId('m8-pct'), subject: 'math', yearTier, grade, topic: 'Percentage Decrease · Y8', difficulty: 2, isProcedural: true,
      question: `An item priced at $${price} is discounted by ${pct}%. What is the new price?`,
      options: uniqueDistractors(`$${ans}`, [`$${price - pct}`, `$${ans + 10}`, `$${Math.round(price * (1 + pct / 100))}`]),
      answerIndex: 0,
      explanation: `${pct}% of $${price} is $${(price * pct) / 100}, so $${price} - $${(price * pct) / 100} = $${ans}.`,
    };
  }

  if (grade === 9) {
    const v = randInt(0, 2);
    if (v === 0) {
      const triples: [number, number, number][] = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25]];
      const [a, b, c] = pick(triples);
      return {
        id: makeId('m9-pyth'), subject: 'math', yearTier, grade, topic: 'Pythagoras’ Theorem · Y9', difficulty: 3, isProcedural: true,
        question: `A right-angled triangle has legs ${a} cm and ${b} cm. Calculate the hypotenuse.`,
        options: uniqueDistractors(`${c} cm`, [`${a + b} cm`, `${c + 2} cm`, `${c - 1} cm`, `${b + 1} cm`]),
        answerIndex: 0,
        explanation: `c = √(${a}² + ${b}²) = √(${a * a + b * b}) = ${c} cm.`,
      };
    }
    if (v === 1) {
      const x = randInt(3, 11);
      const y = randInt(1, x - 1);
      return {
        id: makeId('m9-sim'), subject: 'math', yearTier, grade, topic: 'Simultaneous Equations · Y9', difficulty: 3, isProcedural: true,
        question: `Solve simultaneously: x + y = ${x + y} and x - y = ${x - y}. Find x.`,
        options: uniqueDistractors(String(x), [String(y), String(x + 1), String(x - 1), String(x + y)]),
        answerIndex: 0,
        explanation: `Adding the two equations gives 2x = ${2 * x}, so x = ${x}.`,
      };
    }
    const r1 = randInt(2, 7);
    const r2 = randInt(2, 8);
    const sum = r1 + r2;
    const prod = r1 * r2;
    return {
      id: makeId('m9-quad'), subject: 'math', yearTier, grade, topic: 'Factorising Quadratics · Y9', difficulty: 3, isProcedural: true,
      question: `Factorise x² + ${sum}x + ${prod}.`,
      options: uniqueDistractors(`(x + ${r1})(x + ${r2})`, [`(x - ${r1})(x - ${r2})`, `(x + ${r1 + 1})(x + ${Math.max(1, r2 - 1)})`, `(x + 1)(x + ${prod})`]),
      answerIndex: 0,
      explanation: `${r1} + ${r2} = ${sum} and ${r1} × ${r2} = ${prod}, giving (x + ${r1})(x + ${r2}).`,
    };
  }

  if (grade === 10 || grade === 11) {
    const v = randInt(0, 2);
    if (v === 0) {
      const m = randInt(2, 5);
      const c = randInt(-6, 7);
      const x = randInt(2, 6);
      const fx = m * x * x + c;
      return {
        id: makeId('m10-fn'), subject: 'math', yearTier, grade, topic: 'IGCSE Functions · 0580', difficulty: grade === 10 ? 2 : 3, isProcedural: true,
        question: `Given f(x) = ${m}x² ${c >= 0 ? `+ ${c}` : `- ${-c}`}, calculate f(${x}).`,
        options: uniqueDistractors(String(fx), [String(m * x + c), String(fx + m), String(fx - c * 2 || fx + 4), String((m * x) ** 2 + c)]),
        answerIndex: 0,
        explanation: `f(${x}) = ${m}(${x}²) ${c >= 0 ? `+ ${c}` : `- ${-c}`} = ${m * x * x} ${c >= 0 ? `+ ${c}` : `- ${-c}`} = ${fx}.`,
      };
    }
    if (v === 1) {
      const circ = randInt(28, 76);
      const centre = circ * 2;
      return {
        id: makeId('m11-circ'), subject: 'math', yearTier, grade, topic: 'IGCSE Circle Theorems · 0580', difficulty: 2, isProcedural: true,
        question: `An arc subtends ${circ}° at the circumference of a circle. What angle does it subtend at the centre?`,
        options: uniqueDistractors(`${centre}°`, [`${circ}°`, `${180 - circ}°`, `${Math.round(circ / 2)}°`, `${centre + 10}°`]),
        answerIndex: 0,
        explanation: `Angle at the centre is twice the angle at the circumference: 2 × ${circ}° = ${centre}°.`,
      };
    }
    const a = randInt(1, 3);
    const b = randInt(4, 10);
    const c = randInt(1, 5);
    const disc = b * b - 4 * a * c;
    return {
      id: makeId('m11-disc'), subject: 'math', yearTier, grade, topic: 'IGCSE Discriminant · 0580', difficulty: 3, isProcedural: true,
      question: `Calculate the discriminant (b² - 4ac) of ${a === 1 ? '' : a}x² + ${b}x + ${c} = 0.`,
      options: uniqueDistractors(String(disc), [String(b * b + 4 * a * c), String(disc + 4 * a), String(b - 4 * a * c), String(disc - 8)]),
      answerIndex: 0,
      explanation: `b² - 4ac = ${b}² - 4(${a})(${c}) = ${b * b} - ${4 * a * c} = ${disc}.`,
    };
  }

  // Years 12–13 (AS & A Level 9709)
  const v = randInt(0, 2);
  if (v === 0) {
    const a = randInt(2, 6);
    const n = randInt(3, 6);
    const b = randInt(2, 9);
    const x = randInt(1, 3);
    const grad = a * n * Math.pow(x, n - 1) - b;
    return {
      id: makeId('m12-diff'), subject: 'math', yearTier, grade, topic: 'AS/A2 Differentiation · 9709', difficulty: grade === 12 ? 2 : 3, isProcedural: true,
      question: `For y = ${a}x^${n} - ${b}x + 5, find the gradient dy/dx at x = ${x}.`,
      options: uniqueDistractors(String(grad), [String(grad + b), String(a * Math.pow(x, n) - b), String(grad - a), String(grad + 6)]),
      answerIndex: 0,
      explanation: `dy/dx = ${a * n}x^${n - 1} - ${b}. Substituting x = ${x} gives ${a * n * Math.pow(x, n - 1)} - ${b} = ${grad}.`,
    };
  }
  if (v === 1) {
    const k = randInt(2, 5);
    const base = pick([2, 3, 4, 5]);
    const val = Math.pow(base, k);
    return {
      id: makeId('m13-log'), subject: 'math', yearTier, grade, topic: 'Logarithms · 9709', difficulty: 3, isProcedural: true,
      question: `Evaluate log_${base}(${val}).`,
      options: uniqueDistractors(String(k), [String(k + 1), String(k - 1), String(base), String(val / base)]),
      answerIndex: 0,
      explanation: `Since ${base}^${k} = ${val}, log_${base}(${val}) = ${k}.`,
    };
  }
  const a = randInt(3, 8);
  const d = randInt(2, 6);
  const n = randInt(6, 12);
  const un = a + (n - 1) * d;
  return {
    id: makeId('m12-ap'), subject: 'math', yearTier, grade, topic: 'Arithmetic Progressions · 9709', difficulty: 2, isProcedural: true,
    question: `An arithmetic progression has first term a = ${a} and common difference d = ${d}. Find the ${n}th term.`,
    options: uniqueDistractors(String(un), [String(a + n * d), String(un - d), String(un + 2), String(a * n)]),
    answerIndex: 0,
    explanation: `u_n = a + (n - 1)d = ${a} + ${n - 1} × ${d} = ${un}.`,
  };
}

// ============================================================================
// 2) SCIENCE PROCEDURAL GENERATOR (Years 7–13, physics & chemistry formulas)
// ============================================================================
function generateScienceProcedural(grade: GradeId): Question {
  const yearTier = gradeToTier(grade);

  if (grade === 7) {
    const v = randInt(0, 1);
    if (v === 0) {
      const spd = randInt(3, 12);
      const time = randInt(4, 15);
      const dist = spd * time;
      return {
        id: makeId('s7-spd'), subject: 'science', yearTier, grade, topic: 'Speed & Distance · Y7', difficulty: 1, isProcedural: true,
        question: `A cyclist travels ${dist} m in ${time} s at steady speed. Calculate the speed.`,
        options: uniqueDistractors(`${spd} m/s`, [`${dist + time} m/s`, `${spd + 2} m/s`, `${Math.max(1, spd - 2)} m/s`]),
        answerIndex: 0,
        explanation: `Speed = distance ÷ time = ${dist} ÷ ${time} = ${spd} m/s.`,
      };
    }
    const dens = pick([2, 3, 4, 5, 8]);
    const vol = randInt(10, 40);
    const mass = dens * vol;
    return {
      id: makeId('s7-dens'), subject: 'science', yearTier, grade, topic: 'Density · Y7', difficulty: 1, isProcedural: true,
      question: `A solid block has mass ${mass} g and volume ${vol} cm³. What is its density?`,
      options: uniqueDistractors(`${dens} g/cm³`, [`${dens + 1} g/cm³`, `${dens * 2} g/cm³`, `${Math.max(0.5, dens / 2)} g/cm³`]),
      answerIndex: 0,
      explanation: `Density = mass ÷ volume = ${mass} ÷ ${vol} = ${dens} g/cm³.`,
    };
  }

  if (grade === 8 || grade === 9) {
    const v = randInt(0, 2);
    if (v === 0) {
      const m = randInt(2, 12);
      const a = randInt(2, 8);
      const f = m * a;
      return {
        id: makeId('s8-fma'), subject: 'science', yearTier, grade, topic: 'Forces (F = ma) · 0893', difficulty: 2, isProcedural: true,
        question: `What resultant force accelerates a ${m} kg trolley at ${a} m/s²?`,
        options: uniqueDistractors(`${f} N`, [`${m + a} N`, `${f + m} N`, `${Math.max(1, Math.round(m / a))} N`]),
        answerIndex: 0,
        explanation: `Using F = m × a: F = ${m} × ${a} = ${f} N.`,
      };
    }
    if (v === 1) {
      const current = randInt(2, 8);
      const res = randInt(3, 12);
      const volt = current * res;
      return {
        id: makeId('s9-ohm'), subject: 'science', yearTier, grade, topic: 'Ohm’s Law (V = IR) · 0893', difficulty: 3, isProcedural: true,
        question: `A ${res} Ω resistor carries a current of ${current} A. Calculate the voltage across it.`,
        options: uniqueDistractors(`${volt} V`, [`${res + current} V`, `${volt + res} V`, `${Math.max(1, volt - current)} V`]),
        answerIndex: 0,
        explanation: `Using V = I × R: V = ${current} × ${res} = ${volt} V.`,
      };
    }
    const p = randInt(3, 14);
    const area = randInt(2, 6);
    const force = p * area;
    return {
      id: makeId('s8-pres'), subject: 'science', yearTier, grade, topic: 'Pressure (P = F/A) · 0893', difficulty: 2, isProcedural: true,
      question: `A force of ${force} N acts uniformly on an area of ${area} m². Calculate the pressure.`,
      options: uniqueDistractors(`${p} Pa`, [`${force * area} Pa`, `${p + 2} Pa`, `${Math.max(1, p - 1)} Pa`]),
      answerIndex: 0,
      explanation: `Pressure = Force ÷ Area = ${force} ÷ ${area} = ${p} Pa.`,
    };
  }

  if (grade === 10 || grade === 11) {
    const v = randInt(0, 2);
    if (v === 0) {
      const m = randInt(2, 10) * 2;
      const spd = randInt(2, 8);
      const ke = 0.5 * m * spd * spd;
      return {
        id: makeId('s10-ke'), subject: 'science', yearTier, grade, topic: 'IGCSE Kinetic Energy · 0625', difficulty: 2, isProcedural: true,
        question: `Calculate the kinetic energy of a ${m} kg object moving at ${spd} m/s.`,
        options: uniqueDistractors(`${ke} J`, [`${m * spd * spd} J`, `${m * spd} J`, `${ke + m} J`]),
        answerIndex: 0,
        explanation: `KE = ½mv² = 0.5 × ${m} × ${spd}² = ${ke} J.`,
      };
    }
    if (v === 1) {
      const compounds: [string, number][] = [['H₂O', 18], ['CO₂', 44], ['CaCO₃', 100], ['NaOH', 40], ['CH₄', 16]];
      const [formula, mr] = pick(compounds);
      const mol = pick([0.5, 1.5, 2, 3, 4]);
      const mass = mol * mr;
      return {
        id: makeId('s11-mol'), subject: 'science', yearTier, grade, topic: 'IGCSE Stoichiometry · 0620', difficulty: 3, isProcedural: true,
        question: `How many moles are present in ${mass} g of ${formula} (Mr = ${mr})?`,
        options: uniqueDistractors(`${mol} mol`, [`${mol * 2} mol`, `${(mol + 0.5).toFixed(1)} mol`, `${Math.max(0.25, mol / 2)} mol`]),
        answerIndex: 0,
        explanation: `Moles = mass ÷ Mr = ${mass} ÷ ${mr} = ${mol} mol.`,
      };
    }
    const freq = pick([20, 25, 40, 50, 100]);
    const wl = pick([0.2, 0.4, 0.5, 1.5, 2.0]);
    const spd = Math.round(freq * wl * 10) / 10;
    return {
      id: makeId('s10-wave'), subject: 'science', yearTier, grade, topic: 'IGCSE Wave Equation · 0625', difficulty: 2, isProcedural: true,
      question: `A wave has frequency ${freq} Hz and wavelength ${wl} m. What is its wave speed?`,
      options: uniqueDistractors(`${spd} m/s`, [`${Math.round((freq / wl) * 10) / 10} m/s`, `${spd * 2} m/s`, `${spd + 10} m/s`]),
      answerIndex: 0,
      explanation: `v = f × λ = ${freq} × ${wl} = ${spd} m/s.`,
    };
  }

  // Years 12–13 (AS/A2 Sciences)
  const v = randInt(0, 1);
  if (v === 0) {
    const hl = pick([2, 4, 5, 8, 10]);
    const n = randInt(2, 4);
    const totalT = hl * n;
    const init = Math.pow(2, n) * randInt(5, 15);
    const rem = init / Math.pow(2, n);
    return {
      id: makeId('s12-hl'), subject: 'science', yearTier, grade, topic: 'AS/A2 Nuclear Decay · 9702', difficulty: 3, isProcedural: true,
      question: `A radioactive source has initial activity ${init} Bq and half-life ${hl} hours. What is its activity after ${totalT} hours?`,
      options: uniqueDistractors(`${rem} Bq`, [`${rem * 2} Bq`, `${Math.round(init / n)} Bq`, `${Math.max(1, rem / 2)} Bq`]),
      answerIndex: 0,
      explanation: `${totalT} ÷ ${hl} = ${n} half-lives, so activity halves ${n} times: ${init} ÷ 2^${n} = ${rem} Bq.`,
    };
  }
  const c = pick([0.2, 0.5, 1.0, 2.0]);
  const volDm = pick([0.25, 0.5, 1.5, 2.0]);
  const moles = Math.round(c * volDm * 100) / 100;
  return {
    id: makeId('s12-conc'), subject: 'science', yearTier, grade, topic: 'AS Solution Moles · 9701', difficulty: 2, isProcedural: true,
    question: `Calculate the number of moles of solute in ${volDm * 1000} cm³ of a ${c} mol/dm³ solution.`,
    options: uniqueDistractors(`${moles} mol`, [`${Math.round(moles * 2 * 100) / 100} mol`, `${Math.round((moles / 2) * 100) / 100} mol`, `${Math.round((c / volDm) * 100) / 100} mol`]),
    answerIndex: 0,
    explanation: `Volume = ${volDm} dm³. Moles = c × V = ${c} × ${volDm} = ${moles} mol.`,
  };
}

// ============================================================================
// 3) COMPUTER SCIENCE PROCEDURAL GENERATOR (Years 7–13)
// ============================================================================
function generateCsProcedural(grade: GradeId): Question {
  const yearTier = gradeToTier(grade);

  if (grade === 7) {
    const val = randInt(5, 31);
    const bin = val.toString(2).padStart(5, '0');
    return {
      id: makeId('c7-bin'), subject: 'cs', yearTier, grade, topic: 'Binary to Denary · Y7', difficulty: 1, isProcedural: true,
      question: `Convert the binary number ${bin} into denary (base 10).`,
      options: uniqueDistractors(String(val), [String(val + 2), String(val - 1), String(val + 4), String(val ^ 1)]),
      answerIndex: 0,
      explanation: `Summing the active place values of ${bin} gives ${val}.`,
    };
  }

  if (grade === 8) {
    const gates: [string, (a: number, b: number) => number, string][] = [
      ['AND', (a, b) => a & b, 'outputs 1 only when both inputs are 1'],
      ['OR', (a, b) => a | b, 'outputs 1 when at least one input is 1'],
      ['XOR', (a, b) => a ^ b, 'outputs 1 only when inputs differ'],
      ['NAND', (a, b) => (a & b) ^ 1, 'outputs the inverse of AND'],
    ];
    const [name, fn, desc] = pick(gates);
    const a = randInt(0, 1);
    const b = randInt(0, 1);
    const out = fn(a, b);
    return {
      id: makeId('c8-gate'), subject: 'cs', yearTier, grade, topic: 'Logic Gates · Y8', difficulty: 2, isProcedural: true,
      question: `A ${name} gate receives inputs A = ${a} and B = ${b}. What is its output?`,
      options: uniqueDistractors(String(out), [String(out ^ 1), '2', 'Error']),
      answerIndex: 0,
      explanation: `A ${name} gate ${desc}, so ${a} ${name} ${b} = ${out}.`,
    };
  }

  if (grade === 9) {
    const v = randInt(0, 1);
    if (v === 0) {
      const n = randInt(3, 6);
      const step = randInt(2, 4);
      let sum = 0;
      for (let i = 1; i <= n; i++) sum += i * step;
      return {
        id: makeId('c9-trace'), subject: 'cs', yearTier, grade, topic: 'Trace Tables · Y9', difficulty: 3, isProcedural: true,
        question: `Trace: total = 0; for i = 1 to ${n}: total = total + (i * ${step}). Final value of total?`,
        options: uniqueDistractors(String(sum), [String(sum - step), String(sum + step), String(n * step), String(sum + n)]),
        answerIndex: 0,
        explanation: `Sum of i × ${step} for i = 1..${n} equals ${sum}.`,
      };
    }
    const val = randInt(20, 240);
    const hex = val.toString(16).toUpperCase().padStart(2, '0');
    return {
      id: makeId('c9-hex'), subject: 'cs', yearTier, grade, topic: 'Hexadecimal · Y9', difficulty: 2, isProcedural: true,
      question: `Convert the hexadecimal value 0x${hex} to denary.`,
      options: uniqueDistractors(String(val), [String(val + 16), String(Math.max(1, val - 16)), String(val + 4), String(val - 2)]),
      answerIndex: 0,
      explanation: `${parseInt(hex[0], 16)} × 16 + ${parseInt(hex[1], 16)} = ${val}.`,
    };
  }

  if (grade === 10 || grade === 11) {
    const v = randInt(0, 1);
    if (v === 0) {
      const neg = randInt(2, 24);
      const twos = ((256 - neg) & 0xff).toString(2).padStart(8, '0');
      return {
        id: makeId('c10-twos'), subject: 'cs', yearTier, grade, topic: 'IGCSE Two’s Complement · 0478', difficulty: 3, isProcedural: true,
        question: `What denary integer is represented by the 8-bit two’s complement binary ${twos}?`,
        options: uniqueDistractors(`-${neg}`, [`-${neg + 1}`, `-${Math.max(1, neg - 1)}`, `${256 - neg}`, `-${neg + 2}`]),
        answerIndex: 0,
        explanation: `In 8-bit two’s complement, MSB = -128. ${twos} evaluates to -${neg}.`,
      };
    }
    const baseVal = randInt(5, 30);
    const shift = randInt(1, 2);
    const res = baseVal << shift;
    return {
      id: makeId('c10-shift'), subject: 'cs', yearTier, grade, topic: 'IGCSE Binary Shifts · 0478', difficulty: 2, isProcedural: true,
      question: `An unsigned integer ${baseVal} undergoes a logical LEFT shift by ${shift} bit${shift > 1 ? 's' : ''}. New denary value?`,
      options: uniqueDistractors(String(res), [String(baseVal + shift), String(baseVal * (shift + 1) + 1), String(Math.floor(baseVal / Math.pow(2, shift))), String(res + 2)]),
      answerIndex: 0,
      explanation: `Each logical left shift multiplies by 2: ${baseVal} × 2^${shift} = ${res}.`,
    };
  }

  // Years 12–13 (AS/A2 9618): RPN Evaluation & Modulo
  const a = randInt(2, 9);
  const b = randInt(2, 7);
  const c = randInt(2, 6);
  const op = pick(['+', '-'] as const);
  const mid = op === '+' ? a + b : a - b;
  const ans = mid * c;
  return {
    id: makeId('c12-rpn'), subject: 'cs', yearTier, grade, topic: 'AS/A2 Reverse Polish Notation · 9618', difficulty: 3, isProcedural: true,
    question: `Evaluate the Reverse Polish Notation (RPN) expression: ${a} ${b} ${op} ${c} *`,
    options: uniqueDistractors(String(ans), [String(a + b * c), String(ans + c), String(ans - b), String((a * b) + c)]),
    answerIndex: 0,
    explanation: `First evaluate (${a} ${op} ${b}) = ${mid}, then multiply by ${c} → ${ans}.`,
  };
}

// ============================================================================
// 4) ENGLISH PROCEDURAL GENERATOR (Years 7–13, structured grammar/rhetoric/linguistics)
// ============================================================================
function generateEnglishProcedural(grade: GradeId): Question {
  const yearTier = gradeToTier(grade);

  if (grade === 7 || grade === 8) {
    const bank: { q: string; a: string; w: string[]; exp: string; topic: string }[] = [
      {
        topic: 'Literary Devices · 0861',
        q: 'Identify the literary device: "The golden leaves danced merrily across the courtyard."',
        a: 'Personification', w: ['Simile', 'Oxymoron', 'Onomatopoeia'],
        exp: 'Assigning human movement and joy ("danced merrily") to leaves is personification.',
      },
      {
        topic: 'Literary Devices · 0861',
        q: 'Identify the literary device: "Her voice cut through the silence like a silver blade."',
        a: 'Simile', w: ['Metaphor', 'Alliteration', 'Hyperbole'],
        exp: 'Comparing two things explicitly using "like" or "as" is a simile.',
      },
      {
        topic: 'Literary Devices · 0861',
        q: 'Identify the literary device: "Silence was a heavy wool blanket over the sleeping town."',
        a: 'Metaphor', w: ['Simile', 'Pun', 'Rhetorical question'],
        exp: 'Directly equating silence with a heavy blanket without "like/as" is a metaphor.',
      },
      {
        topic: 'Sentence Craft · 0861',
        q: 'Which punctuation mark introduces a list or an emphatic explanation after a complete clause?',
        a: 'Colon (:)', w: ['Hyphen (-)', 'Apostrophe (’)', 'Question mark (?)'],
        exp: 'A colon follows an independent clause to introduce a list, quotation, or explanation.',
      },
    ];
    const item = pick(bank);
    return {
      id: makeId('e7-proc'), subject: 'english', yearTier, grade, topic: item.topic, difficulty: grade === 7 ? 1 : 2, isProcedural: true,
      question: item.q,
      options: uniqueDistractors(item.a, item.w),
      answerIndex: 0,
      explanation: item.exp,
    };
  }

  if (grade === 9 || grade === 10 || grade === 11) {
    const bank: { q: string; a: string; w: string[]; exp: string; topic: string }[] = [
      {
        topic: 'Rhetorical Devices · 0500',
        q: 'Identify the device: "Softly sighing sea-spray swept across the sand."',
        a: 'Sibilance', w: ['Plosive alliteration', 'Oxymoron', 'Hyperbole'],
        exp: 'Repeated soft "s" and "sh" sounds create sibilance, mimicking the hiss of the sea.',
      },
      {
        topic: 'Rhetorical Devices · 0500',
        q: 'Identify the device: "It was a deafening silence in the crowded examination hall."',
        a: 'Oxymoron', w: ['Simile', 'Anaphora', 'Pathetic fallacy'],
        exp: 'Pairing two directly contradictory terms ("deafening" + "silence") creates an oxymoron.',
      },
      {
        topic: 'Atmosphere & Setting · 0500',
        q: 'Describing dark storm clouds gathering just as the hero learns tragic news is an example of:',
        a: 'Pathetic fallacy', w: ['Hyperbole', 'Euphemism', 'Litotes'],
        exp: 'Pathetic fallacy mirrors characters’ emotions through weather or nature.',
      },
      {
        topic: 'Persuasive Rhetoric · 0500',
        q: 'Using three parallel phrases ("clean air, safer streets, brighter futures") is known as:',
        a: 'Rule of three (tricolon)', w: ['Irony', 'Enjambment', 'Ellipsis'],
        exp: 'A tricolon groups three rhythmic parallel items for memorable persuasive impact.',
      },
    ];
    const item = pick(bank);
    return {
      id: makeId('e10-proc'), subject: 'english', yearTier, grade, topic: item.topic, difficulty: 2, isProcedural: true,
      question: item.q,
      options: uniqueDistractors(item.a, item.w),
      answerIndex: 0,
      explanation: item.exp,
    };
  }

  // Years 12–13 (AS/A2 English Language 9093)
  const bank: { q: string; a: string; w: string[]; exp: string; topic: string }[] = [
    {
      topic: 'Pragmatics · 9093',
      q: 'In Grice’s Cooperative Principle, being deliberately vague or ambiguous flouts the Maxim of:',
      a: 'Manner', w: ['Quantity', 'Quality', 'Relation'],
      exp: 'The Maxim of Manner requires speakers to be clear, brief, and orderly.',
    },
    {
      topic: 'Semantic Change · 9093',
      q: 'The word "villain" once meant a farmworker and shifted to mean a wicked criminal. This change is:',
      a: 'Pejoration', w: ['Amelioration', 'Coinage', 'Blending'],
      exp: 'Pejoration occurs when a word develops increasingly negative connotations over time.',
    },
    {
      topic: 'Morphology · 9093',
      q: 'Creating the word "brunch" by fusing parts of "breakfast" and "lunch" is an example of:',
      a: 'Blending', w: ['Acronym', 'Back-formation', 'Conversion'],
      exp: 'Blending merges segments from two source words into a single new lexeme.',
    },
  ];
  const item = pick(bank);
  return {
    id: makeId('e12-proc'), subject: 'english', yearTier, grade, topic: item.topic, difficulty: 3, isProcedural: true,
    question: item.q,
    options: uniqueDistractors(item.a, item.w),
    answerIndex: 0,
    explanation: item.exp,
  };
}

/**
 * Generates a fresh, grade-aligned Cambridge procedural question for ANY of the 4 subjects
 * across individual grades Year 7 through Year 13!
 */
export function generateProceduralQuestion(
  subject: SubjectId,
  yearTierOrGrade: YearTierId | GradeId
): Question | null {
  const grade: GradeId =
    typeof yearTierOrGrade === 'number'
      ? yearTierOrGrade
      : yearTierOrGrade === 'y7-9'
        ? 8
        : yearTierOrGrade === 'y10-11'
          ? 10
          : 12;

  if (subject === 'math') return generateMathProcedural(grade);
  if (subject === 'science') return generateScienceProcedural(grade);
  if (subject === 'cs') return generateCsProcedural(grade);
  if (subject === 'english') return generateEnglishProcedural(grade);
  return null;
}
