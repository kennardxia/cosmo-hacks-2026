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
    if (!seen.has(key) && c.trim().length > 0 && !c.includes('NaN') && !c.includes('undefined')) {
      seen.add(key);
      wrongs.push(c);
    }
    if (wrongs.length === 3) break;
  }
  let bump = 1;
  while (wrongs.length < 3) {
    const numMatch = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(correct.trim());
    const fallback = numMatch
      ? `${Number(numMatch[1]) + bump++ * 3}${numMatch[2]}`
      : `${correct} (variant ${bump++})`;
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
// 1) MATHEMATICS PROCEDURAL GENERATOR (Years 7–13, thousands of exact variations)
// ============================================================================
function generateMathProcedural(grade: GradeId): Question {
  const yearTier = gradeToTier(grade);

  if (grade === 7) {
    const v = randInt(0, 4);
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
      const a = randInt(2, 8);
      const b = randInt(3, 11);
      const c = randInt(2, 8);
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
      const p2 = p1 + randInt(1, 4);
      const unit = randInt(4, 15);
      const total = (p1 + p2) * unit;
      const ans = p2 * unit;
      return {
        id: makeId('m7-ratio'), subject: 'math', yearTier, grade, topic: 'Sharing in a Ratio · Y7', difficulty: 1, isProcedural: true,
        question: `Share $${total} in the ratio ${p1} : ${p2}. What is the larger share?`,
        options: uniqueDistractors(`$${ans}`, [`$${p1 * unit}`, `$${ans + unit}`, `$${ans - unit}`, `$${total - unit}`]),
        answerIndex: 0,
        explanation: `Total parts = ${p1 + p2}. One part = $${total} ÷ ${p1 + p2} = $${unit}. Larger share = ${p2} × $${unit} = $${ans}.`,
      };
    }
    if (v === 3) {
      const base = randInt(4, 16);
      const height = randInt(3, 12) * 2;
      const area = (base * height) / 2;
      return {
        id: makeId('m7-tri'), subject: 'math', yearTier, grade, topic: 'Area of Triangle · Y7', difficulty: 1, isProcedural: true,
        question: `Find the area of a triangle with base ${base} cm and perpendicular height ${height} cm.`,
        options: uniqueDistractors(`${area} cm²`, [`${base * height} cm²`, `${area + base} cm²`, `${base + height} cm²`]),
        answerIndex: 0,
        explanation: `Area = ½ × base × height = ½ × ${base} × ${height} = ${area} cm².`,
      };
    }
    const a = randInt(25, 85);
    const b = randInt(30, 75);
    const c = 180 - a - b;
    return {
      id: makeId('m7-ang'), subject: 'math', yearTier, grade, topic: 'Angles in a Triangle · Y7', difficulty: 1, isProcedural: true,
      question: `Two angles in a triangle measure ${a}° and ${b}°. Find the third angle.`,
      options: uniqueDistractors(`${c}°`, [`${c + 10}°`, `${c - 8}°`, `${360 - a - b}°`, `${a + b}°`]),
      answerIndex: 0,
      explanation: `Interior angles of a triangle sum to 180°: 180° - ${a}° - ${b}° = ${c}°.`,
    };
  }

  if (grade === 8) {
    const v = randInt(0, 3);
    if (v === 0) {
      const a = randInt(2, 8);
      const x = randInt(2, 14);
      const b = randInt(3, 18);
      const rhs = a * x + b;
      return {
        id: makeId('m8-lin'), subject: 'math', yearTier, grade, topic: 'Linear Equations · Y8', difficulty: 2, isProcedural: true,
        question: `Solve for x: ${a}x + ${b} = ${rhs}`,
        options: uniqueDistractors(String(x), [String(x + 1), String(x - 1), String(x + 2), String(x + 3)]),
        answerIndex: 0,
        explanation: `Subtract ${b} to get ${a}x = ${rhs - b}, then divide by ${a} → x = ${x}.`,
      };
    }
    if (v === 1) {
      const m = pick([-4, -3, -2, 2, 3, 4, 5]);
      const x1 = randInt(1, 5);
      const y1 = randInt(-3, 6);
      const dx = randInt(2, 5);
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
    if (v === 2) {
      // Exact integer discount: price is multiple of 20 so 10%, 15%, 20%, 25%, 30% are ALWAYS exact integers!
      const pct = pick([10, 15, 20, 25, 30]);
      const price = randInt(2, 14) * 20;
      const discount = (price * pct) / 100;
      const ans = price - discount;
      return {
        id: makeId('m8-pct'), subject: 'math', yearTier, grade, topic: 'Percentage Decrease · Y8', difficulty: 2, isProcedural: true,
        question: `An item priced at $${price} is discounted by ${pct}%. What is the new price?`,
        options: uniqueDistractors(`$${ans}`, [`$${price - pct}`, `$${ans + 10}`, `$${price + discount}`]),
        answerIndex: 0,
        explanation: `${pct}% of $${price} is $${discount}, so $${price} - $${discount} = $${ans}.`,
      };
    }
    const len = randInt(4, 12);
    const wid = randInt(3, 9);
    const ht = randInt(2, 7);
    const vol = len * wid * ht;
    return {
      id: makeId('m8-vol'), subject: 'math', yearTier, grade, topic: 'Volume of Cuboid · Y8', difficulty: 2, isProcedural: true,
      question: `Calculate the volume of a cuboid measuring ${len} cm × ${wid} cm × ${ht} cm.`,
      options: uniqueDistractors(`${vol} cm³`, [`${vol + len * wid} cm³`, `${2 * (len * wid + len * ht + wid * ht)} cm³`, `${len + wid + ht} cm³`]),
      answerIndex: 0,
      explanation: `Volume = length × width × height = ${len} × ${wid} × ${ht} = ${vol} cm³.`,
    };
  }

  if (grade === 9) {
    const v = randInt(0, 3);
    if (v === 0) {
      const triples: [number, number, number][] = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25], [12, 16, 20]];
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
      const x = randInt(3, 12);
      const y = randInt(1, x - 1);
      return {
        id: makeId('m9-sim'), subject: 'math', yearTier, grade, topic: 'Simultaneous Equations · Y9', difficulty: 3, isProcedural: true,
        question: `Solve simultaneously: x + y = ${x + y} and x - y = ${x - y}. Find x.`,
        options: uniqueDistractors(String(x), [String(y), String(x + 1), String(x - 1), String(x + y)]),
        answerIndex: 0,
        explanation: `Adding the two equations gives 2x = ${2 * x}, so x = ${x}.`,
      };
    }
    if (v === 2) {
      const r1 = randInt(2, 7);
      const r2 = r1 + randInt(1, 5);
      const sum = r1 + r2;
      const prod = r1 * r2;
      return {
        id: makeId('m9-quad'), subject: 'math', yearTier, grade, topic: 'Factorising Quadratics · Y9', difficulty: 3, isProcedural: true,
        question: `Factorise x² + ${sum}x + ${prod}.`,
        options: uniqueDistractors(`(x + ${r1})(x + ${r2})`, [`(x - ${r1})(x - ${r2})`, `(x + ${r1 + 1})(x + ${r2 + 1})`, `(x + 1)(x + ${prod})`]),
        answerIndex: 0,
        explanation: `${r1} + ${r2} = ${sum} and ${r1} × ${r2} = ${prod}, giving (x + ${r1})(x + ${r2}).`,
      };
    }
    const pRain = pick([15, 20, 25, 30, 35, 40, 45, 55, 65, 70]);
    const pNot = (100 - pRain) / 100;
    const pStr = (pRain / 100).toFixed(2);
    return {
      id: makeId('m9-prob'), subject: 'math', yearTier, grade, topic: 'Complementary Probability · Y9', difficulty: 2, isProcedural: true,
      question: `The probability that an event occurs is ${pStr}. What is the probability that it does NOT occur?`,
      options: uniqueDistractors(pNot.toFixed(2), [pStr, (pNot + 0.1).toFixed(2), Math.max(0.05, pNot - 0.1).toFixed(2)]),
      answerIndex: 0,
      explanation: `P(not A) = 1 - P(A) = 1 - ${pStr} = ${pNot.toFixed(2)}.`,
    };
  }

  if (grade === 10 || grade === 11) {
    const v = randInt(0, 3);
    if (v === 0) {
      const m = randInt(2, 5);
      const c = randInt(-6, 7);
      const x = randInt(2, 6);
      const fx = m * x * x + c;
      return {
        id: makeId('m10-fn'), subject: 'math', yearTier, grade, topic: 'IGCSE Functions · 0580', difficulty: grade === 10 ? 2 : 3, isProcedural: true,
        question: `Given f(x) = ${m}x² ${c >= 0 ? `+ ${c}` : `- ${-c}`}, calculate f(${x}).`,
        options: uniqueDistractors(String(fx), [String(m * x + c), String(fx + m), String(fx - 2 * m), String((m * x) ** 2 + c)]),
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
    if (v === 2) {
      const a = randInt(1, 3);
      const b = randInt(4, 11);
      const c = randInt(1, 6);
      const disc = b * b - 4 * a * c;
      return {
        id: makeId('m11-disc'), subject: 'math', yearTier, grade, topic: 'IGCSE Discriminant · 0580', difficulty: 3, isProcedural: true,
        question: `Calculate the discriminant (b² - 4ac) of ${a === 1 ? '' : a}x² + ${b}x + ${c} = 0.`,
        options: uniqueDistractors(String(disc), [String(b * b + 4 * a * c), String(disc + 4 * a), String(b - 4 * a * c), String(disc - 8)]),
        answerIndex: 0,
        explanation: `b² - 4ac = ${b}² - 4(${a})(${c}) = ${b * b} - ${4 * a * c} = ${disc}.`,
      };
    }
    // Midpoint of line segment
    const x1 = randInt(-6, 6) * 2;
    const y1 = randInt(-6, 6) * 2;
    const x2 = randInt(-6, 6) * 2;
    const y2 = randInt(-6, 6) * 2;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    return {
      id: makeId('m10-mid'), subject: 'math', yearTier, grade, topic: 'IGCSE Coordinate Geometry · 0580', difficulty: 2, isProcedural: true,
      question: `Find the midpoint of the line segment joining (${x1}, ${y1}) and (${x2}, ${y2}).`,
      options: uniqueDistractors(`(${mx}, ${my})`, [`(${mx + 1}, ${my})`, `(${mx}, ${my - 2})`, `(${x1 + x2}, ${y1 + y2})`]),
      answerIndex: 0,
      explanation: `Midpoint = ((${x1} + ${x2})/2, (${y1} + ${y2})/2) = (${mx}, ${my}).`,
    };
  }

  // Years 12–13 (AS & A Level 9709)
  const v = randInt(0, 3);
  if (v === 0) {
    const a = randInt(2, 6);
    const n = randInt(3, 5);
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
  if (v === 2) {
    const a = randInt(3, 9);
    const d = randInt(2, 7);
    const n = randInt(6, 14);
    const un = a + (n - 1) * d;
    return {
      id: makeId('m12-ap'), subject: 'math', yearTier, grade, topic: 'Arithmetic Progressions · 9709', difficulty: 2, isProcedural: true,
      question: `An arithmetic progression has first term a = ${a} and common difference d = ${d}. Find the ${n}th term.`,
      options: uniqueDistractors(String(un), [String(a + n * d), String(un - d), String(un + 2), String(a * n)]),
      answerIndex: 0,
      explanation: `u_n = a + (n - 1)d = ${a} + ${n - 1} × ${d} = ${un}.`,
    };
  }
  // Dot product of 3D vectors (A Level 9709)
  const ux = randInt(-4, 5), uy = randInt(-4, 5), uz = randInt(-4, 5);
  const vx = randInt(-4, 5), vy = randInt(-4, 5), vz = randInt(-4, 5);
  const dot = ux * vx + uy * vy + uz * vz;
  return {
    id: makeId('m13-dot'), subject: 'math', yearTier, grade, topic: '3D Vector Dot Product · 9709', difficulty: 3, isProcedural: true,
    question: `Calculate the scalar dot product (${ux}, ${uy}, ${uz}) · (${vx}, ${vy}, ${vz}).`,
    options: uniqueDistractors(String(dot), [String(dot + 2), String(dot - 3), String(ux + vx + uy + vy + uz + vz), String(-dot + 1)]),
    answerIndex: 0,
    explanation: `u · v = (${ux})(${vx}) + (${uy})(${vy}) + (${uz})(${vz}) = ${ux * vx} + ${uy * vy} + ${uz * vz} = ${dot}.`,
  };
}

// ============================================================================
// 2) SCIENCE PROCEDURAL GENERATOR (Years 7–13, physics & chemistry formulas)
// ============================================================================
function generateScienceProcedural(grade: GradeId): Question {
  const yearTier = gradeToTier(grade);

  if (grade === 7) {
    const v = randInt(0, 2);
    if (v === 0) {
      const spd = randInt(3, 14);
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
    if (v === 1) {
      const dens = pick([2, 3, 4, 5, 8]);
      const vol = randInt(10, 45);
      const mass = dens * vol;
      return {
        id: makeId('s7-dens'), subject: 'science', yearTier, grade, topic: 'Density · Y7', difficulty: 1, isProcedural: true,
        question: `A solid block has mass ${mass} g and volume ${vol} cm³. What is its density?`,
        options: uniqueDistractors(`${dens} g/cm³`, [`${dens + 1} g/cm³`, `${dens * 2} g/cm³`, `${dens / 2} g/cm³`]),
        answerIndex: 0,
        explanation: `Density = mass ÷ volume = ${mass} ÷ ${vol} = ${dens} g/cm³.`,
      };
    }
    const mass = randInt(3, 25);
    const weight = mass * 10;
    return {
      id: makeId('s7-wt'), subject: 'science', yearTier, grade, topic: 'Weight & Gravity · Y7', difficulty: 1, isProcedural: true,
      question: `Taking gravitational field strength g = 10 N/kg, calculate the weight of a ${mass} kg backpack.`,
      options: uniqueDistractors(`${weight} N`, [`${mass} N`, `${weight + 10} N`, `${mass * 5} N`]),
      answerIndex: 0,
      explanation: `Weight = mass × g = ${mass} × 10 = ${weight} N.`,
    };
  }

  if (grade === 8 || grade === 9) {
    const v = randInt(0, 3);
    if (v === 0) {
      const m = randInt(2, 12);
      const a = randInt(2, 8);
      const f = m * a;
      return {
        id: makeId('s8-fma'), subject: 'science', yearTier, grade, topic: 'Forces (F = ma) · 0893', difficulty: 2, isProcedural: true,
        question: `What resultant force accelerates a ${m} kg trolley at ${a} m/s²?`,
        options: uniqueDistractors(`${f} N`, [`${m + a} N`, `${f + m} N`, `${f + a} N`]),
        answerIndex: 0,
        explanation: `Using F = m × a: F = ${m} × ${a} = ${f} N.`,
      };
    }
    if (v === 1) {
      const current = randInt(2, 9);
      const res = randInt(3, 14);
      const volt = current * res;
      return {
        id: makeId('s9-ohm'), subject: 'science', yearTier, grade, topic: 'Ohm’s Law (V = IR) · 0893', difficulty: 3, isProcedural: true,
        question: `A ${res} Ω resistor carries a current of ${current} A. Calculate the voltage across it.`,
        options: uniqueDistractors(`${volt} V`, [`${res + current} V`, `${volt + res} V`, `${Math.max(1, volt - current)} V`]),
        answerIndex: 0,
        explanation: `Using V = I × R: V = ${current} × ${res} = ${volt} V.`,
      };
    }
    if (v === 2) {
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
    const force = randInt(10, 60);
    const dist = randInt(2, 9);
    const work = force * dist;
    return {
      id: makeId('s9-work'), subject: 'science', yearTier, grade, topic: 'Work Done (W = Fd) · 0893', difficulty: 2, isProcedural: true,
      question: `A constant force of ${force} N pushes a crate ${dist} m in the direction of the force. Calculate the work done.`,
      options: uniqueDistractors(`${work} J`, [`${force + dist} J`, `${work + force} J`, `${Math.round(work / 2)} J`]),
      answerIndex: 0,
      explanation: `Work done = Force × distance = ${force} × ${dist} = ${work} J.`,
    };
  }

  if (grade === 10 || grade === 11) {
    const v = randInt(0, 3);
    if (v === 0) {
      const m = randInt(2, 10) * 2;
      const spd = randInt(2, 9);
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
        options: uniqueDistractors(`${mol} mol`, [`${mol * 2} mol`, `${Number((mol + 0.5).toFixed(1))} mol`, `${mol / 2} mol`]),
        answerIndex: 0,
        explanation: `Moles = mass ÷ Mr = ${mass} ÷ ${mr} = ${mol} mol.`,
      };
    }
    if (v === 2) {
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
    const curr = randInt(2, 10);
    const volt = pick([6, 12, 24, 120, 230]);
    const power = curr * volt;
    return {
      id: makeId('s11-pwr'), subject: 'science', yearTier, grade, topic: 'IGCSE Electrical Power · 0625', difficulty: 2, isProcedural: true,
      question: `An appliance draws ${curr} A from a ${volt} V supply. Calculate its electrical power.`,
      options: uniqueDistractors(`${power} W`, [`${volt + curr} W`, `${power + volt} W`, `${Math.round(volt / curr)} W`]),
      answerIndex: 0,
      explanation: `Power P = I × V = ${curr} × ${volt} = ${power} W.`,
    };
  }

  // Years 12–13 (AS/A2 Sciences)
  const v = randInt(0, 2);
  if (v === 0) {
    const hl = pick([2, 4, 5, 8, 10]);
    const n = randInt(2, 4);
    const totalT = hl * n;
    const rem = randInt(5, 15);
    const init = rem * Math.pow(2, n);
    return {
      id: makeId('s12-hl'), subject: 'science', yearTier, grade, topic: 'AS/A2 Nuclear Decay · 9702', difficulty: 3, isProcedural: true,
      question: `A radioactive source has initial activity ${init} Bq and half-life ${hl} hours. What is its activity after ${totalT} hours?`,
      options: uniqueDistractors(`${rem} Bq`, [`${rem * 2} Bq`, `${Math.round(init / n)} Bq`, `${rem + 4} Bq`]),
      answerIndex: 0,
      explanation: `${totalT} ÷ ${hl} = ${n} half-lives, so activity halves ${n} times: ${init} ÷ 2^${n} = ${rem} Bq.`,
    };
  }
  if (v === 1) {
    const c = pick([0.2, 0.5, 1.0, 2.0]);
    const volDm = pick([0.25, 0.5, 1.5, 2.0]);
    const moles = Math.round(c * volDm * 1000) / 1000;
    return {
      id: makeId('s12-conc'), subject: 'science', yearTier, grade, topic: 'AS Solution Moles · 9701', difficulty: 2, isProcedural: true,
      question: `Calculate the number of moles of solute in ${volDm * 1000} cm³ of a ${c} mol/dm³ solution.`,
      options: uniqueDistractors(`${moles} mol`, [`${Math.round(moles * 2 * 1000) / 1000} mol`, `${Math.round((moles / 2) * 1000) / 1000} mol`, `${Math.round((c / volDm) * 1000) / 1000} mol`]),
      answerIndex: 0,
      explanation: `Volume = ${volDm} dm³. Moles = c × V = ${c} × ${volDm} = ${moles} mol.`,
    };
  }
  const m = randInt(2, 12);
  const vel = randInt(3, 15);
  const mom = m * vel;
  return {
    id: makeId('s13-mom'), subject: 'science', yearTier, grade, topic: 'AS/A2 Linear Momentum · 9702', difficulty: 2, isProcedural: true,
    question: `Calculate the linear momentum of a ${m} kg mass moving at ${vel} m/s.`,
    options: uniqueDistractors(`${mom} kg·m/s`, [`${0.5 * m * vel * vel} kg·m/s`, `${m + vel} kg·m/s`, `${mom + m} kg·m/s`]),
    answerIndex: 0,
    explanation: `Momentum p = m × v = ${m} × ${vel} = ${mom} kg·m/s.`,
  };
}

// ============================================================================
// 3) COMPUTER SCIENCE PROCEDURAL GENERATOR (Years 7–13)
// ============================================================================
function generateCsProcedural(grade: GradeId): Question {
  const yearTier = gradeToTier(grade);

  if (grade === 7) {
    const v = randInt(0, 1);
    if (v === 0) {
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
    const bytes = randInt(2, 16);
    const bits = bytes * 8;
    return {
      id: makeId('c7-bits'), subject: 'cs', yearTier, grade, topic: 'Bits & Bytes · Y7', difficulty: 1, isProcedural: true,
      question: `How many bits are contained in ${bytes} bytes?`,
      options: uniqueDistractors(`${bits} bits`, [`${bytes * 4} bits`, `${bytes * 10} bits`, `${bits + 8} bits`]),
      answerIndex: 0,
      explanation: `1 byte = 8 bits, so ${bytes} × 8 = ${bits} bits.`,
    };
  }

  if (grade === 8) {
    const v = randInt(0, 1);
    if (v === 0) {
      const gates: [string, (a: number, b: number) => number, string][] = [
        ['AND', (a, b) => a & b, 'outputs 1 only when both inputs are 1'],
        ['OR', (a, b) => a | b, 'outputs 1 when at least one input is 1'],
        ['XOR', (a, b) => a ^ b, 'outputs 1 only when inputs differ'],
        ['NAND', (a, b) => (a & b) ^ 1, 'outputs the inverse of AND'],
        ['NOR', (a, b) => (a | b) ^ 1, 'outputs 1 only when both inputs are 0'],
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
    const val = randInt(16, 127);
    const bin = val.toString(2).padStart(8, '0');
    return {
      id: makeId('c8-d2b'), subject: 'cs', yearTier, grade, topic: 'Denary to 8-bit Binary · Y8', difficulty: 2, isProcedural: true,
      question: `Convert the denary number ${val} to 8-bit binary.`,
      options: uniqueDistractors(bin, [(val ^ 1).toString(2).padStart(8, '0'), (val ^ 2).toString(2).padStart(8, '0'), (val ^ 4).toString(2).padStart(8, '0')]),
      answerIndex: 0,
      explanation: `${val} in 8-bit binary is ${bin}.`,
    };
  }

  if (grade === 9) {
    const v = randInt(0, 2);
    if (v === 0) {
      const n = randInt(3, 6);
      const step = randInt(2, 5);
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
    if (v === 1) {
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
    const a = randInt(17, 59);
    const b = randInt(3, 9);
    const mod = a % b;
    return {
      id: makeId('c9-mod'), subject: 'cs', yearTier, grade, topic: 'Modulo Operator · Y9', difficulty: 2, isProcedural: true,
      question: `Evaluate ${a} MOD ${b} (the remainder when ${a} is divided by ${b}).`,
      options: uniqueDistractors(String(mod), [String(Math.floor(a / b)), String((mod + 1) % b), String(mod + 2), String(b)]),
      answerIndex: 0,
      explanation: `${a} = ${Math.floor(a / b)} × ${b} + ${mod}, so ${a} MOD ${b} = ${mod}.`,
    };
  }

  if (grade === 10 || grade === 11) {
    const v = randInt(0, 2);
    if (v === 0) {
      const neg = randInt(2, 28);
      const twos = ((256 - neg) & 0xff).toString(2).padStart(8, '0');
      return {
        id: makeId('c10-twos'), subject: 'cs', yearTier, grade, topic: 'IGCSE Two’s Complement · 0478', difficulty: 3, isProcedural: true,
        question: `What denary integer is represented by the 8-bit two’s complement binary ${twos}?`,
        options: uniqueDistractors(`-${neg}`, [`-${neg + 1}`, `-${Math.max(1, neg - 1)}`, `${256 - neg}`, `-${neg + 2}`]),
        answerIndex: 0,
        explanation: `In 8-bit two’s complement, MSB = -128. ${twos} evaluates to -${neg}.`,
      };
    }
    if (v === 1) {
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
    // Even parity bit calculation (IGCSE 0478)
    const val = randInt(16, 126);
    const bits7 = val.toString(2).padStart(7, '0');
    const ones = bits7.split('').filter((ch) => ch === '1').length;
    const parityBit = ones % 2 === 0 ? '0' : '1';
    return {
      id: makeId('c11-par'), subject: 'cs', yearTier, grade, topic: 'IGCSE Parity Checks · 0478', difficulty: 2, isProcedural: true,
      question: `Under EVEN parity, what parity bit is added to the 7-bit data ${bits7}?`,
      options: uniqueDistractors(parityBit, [parityBit === '0' ? '1' : '0', '2', 'None']),
      answerIndex: 0,
      explanation: `${bits7} contains ${ones} one-bit${ones === 1 ? '' : 's'}, so adding ${parityBit} makes the total count of 1s even.`,
    };
  }

  // Years 12–13 (AS/A2 9618): RPN Evaluation & Binary Search Max Comparisons
  const v = randInt(0, 1);
  if (v === 0) {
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
  const k = randInt(4, 10);
  const n = Math.pow(2, k);
  return {
    id: makeId('c13-bigo'), subject: 'cs', yearTier, grade, topic: 'A2 Binary Search Steps · 9618', difficulty: 3, isProcedural: true,
    question: `What is log₂(${n}), representing the halving steps for binary search on ${n} sorted items?`,
    options: uniqueDistractors(String(k), [String(k + 2), String(k - 1), String(n / 2), String(k * 2)]),
    answerIndex: 0,
    explanation: `Since 2^${k} = ${n}, halving ${n} takes ${k} steps (log₂ ${n} = ${k}).`,
  };
}

// ============================================================================
// 4) ENGLISH PROCEDURAL GENERATOR (Years 7–13, combinatorial grammar/rhetoric/linguistics)
// ============================================================================
function generateEnglishProcedural(grade: GradeId): Question {
  const yearTier = gradeToTier(grade);

  if (grade === 7 || grade === 8) {
    const mode = randInt(0, 2);
    if (mode === 0) {
      // Combinatorial Word-Class Identification (hundreds of unique sentences!)
      const subjects = ['explorer', 'scholar', 'captain', 'inventor', 'musician', 'gardener'];
      const adjs = ['curious', 'determined', 'cautious', 'brilliant', 'patient', 'fearless'];
      const verbs = ['crossed', 'examined', 'repaired', 'sketched', 'studied', 'guarded'];
      const advs = ['carefully', 'swiftly', 'quietly', 'eagerly', 'steadily', 'calmly'];
      const objs = ['ancient map', 'brass compass', 'wooden bridge', 'old manuscript', 'stone lantern'];
      const s = pick(subjects), adj = pick(adjs), vb = pick(verbs), adv = pick(advs), obj = pick(objs);
      const askType = pick(['Adverb', 'Adjective', 'Verb'] as const);
      const ans = askType === 'Adverb' ? adv : askType === 'Adjective' ? adj : vb;
      const sentence = `The ${adj} ${s} ${vb} the ${obj} ${adv}.`;
      return {
        id: makeId('e7-wc'), subject: 'english', yearTier, grade, topic: 'Word Classes · 0861', difficulty: 1, isProcedural: true,
        question: `In "${sentence}", which word functions as the ${askType.toLowerCase()}?`,
        options: uniqueDistractors(ans, [adv, adj, vb, s, 'the']),
        answerIndex: 0,
        explanation: `"${ans}" is the ${askType.toLowerCase()} in this sentence.`,
      };
    }
    if (mode === 1) {
      // Combinatorial Active -> Passive Voice Transformations!
      const actors = ['The architect', 'The chef', 'The orchestra', 'The engineer', 'The curator'];
      const pairs: [string, string, string][] = [
        ['designed', 'was designed', 'the glass pavilion'],
        ['restored', 'was restored', 'the medieval clock'],
        ['composed', 'was composed', 'the festival anthem'],
        ['repaired', 'was repaired', 'the wooden footbridge'],
        ['discovered', 'was discovered', 'the sunken compass'],
      ];
      const actor = pick(actors);
      const [past, passiveVerb, obj] = pick(pairs);
      const capObj = obj[0].toUpperCase() + obj.slice(1);
      const correct = `${capObj} ${passiveVerb} by ${actor.toLowerCase()}.`;
      return {
        id: makeId('e8-pass'), subject: 'english', yearTier, grade, topic: 'Active & Passive Voice · 0861', difficulty: 2, isProcedural: true,
        question: `Rewrite in the passive voice: "${actor} ${past} ${obj}."`,
        options: uniqueDistractors(correct, [
          `${actor} had ${past} ${obj}.`,
          `${capObj} ${past} ${actor.toLowerCase()}.`,
          `${actor} is going to finish ${obj}.`,
        ]),
        answerIndex: 0,
        explanation: `Passive voice promotes "${obj}" to subject and uses "${passiveVerb} by ${actor.toLowerCase()}".`,
      };
    }
    const bank: { q: string; a: string; w: string[]; exp: string; topic: string }[] = [
      {
        topic: 'Literary Devices · 0861',
        q: 'Identify the device: "The golden leaves danced merrily across the courtyard."',
        a: 'Personification', w: ['Simile', 'Oxymoron', 'Onomatopoeia'],
        exp: 'Assigning human action ("danced merrily") to leaves is personification.',
      },
      {
        topic: 'Literary Devices · 0861',
        q: 'Identify the device: "Her voice cut through the silence like a silver blade."',
        a: 'Simile', w: ['Metaphor', 'Alliteration', 'Hyperbole'],
        exp: 'Comparing two things using "like" or "as" is a simile.',
      },
      {
        topic: 'Literary Devices · 0861',
        q: 'Identify the device: "Silence was a heavy wool blanket over the sleeping town."',
        a: 'Metaphor', w: ['Simile', 'Pun', 'Rhetorical question'],
        exp: 'Directly equating silence with a heavy blanket without "like/as" is a metaphor.',
      },
      {
        topic: 'Sentence Craft · 0861',
        q: 'Which punctuation mark introduces a list or explanation after a complete independent clause?',
        a: 'Colon (:)', w: ['Hyphen (-)', 'Apostrophe (’)', 'Question mark (?)'],
        exp: 'A colon follows an independent clause to introduce a list, quotation, or explanation.',
      },
    ];
    const item = pick(bank);
    return {
      id: makeId('e7-dev'), subject: 'english', yearTier, grade, topic: item.topic, difficulty: grade === 7 ? 1 : 2, isProcedural: true,
      question: item.q,
      options: uniqueDistractors(item.a, item.w),
      answerIndex: 0,
      explanation: item.exp,
    };
  }

  if (grade === 9 || grade === 10 || grade === 11) {
    const mode = randInt(0, 1);
    if (mode === 0) {
      // Combinatorial Clause Classification (Simple / Compound / Complex)
      const subs = ['Because', 'Although', 'Whenever', 'Unless', 'While'];
      const coords = ['and', 'but', 'so', 'yet'];
      const c1 = pick(['the tide rose quickly', 'the lantern flickered', 'the storm approached', 'the bell rang']);
      const c2 = pick(['the crew secured the sails', 'the scholars closed their notebooks', 'the guards lit the beacon', 'the audience fell silent']);
      const kind = pick(['Complex', 'Compound', 'Simple'] as const);
      if (kind === 'Complex') {
        const sub = pick(subs);
        return {
          id: makeId('e10-clx'), subject: 'english', yearTier, grade, topic: 'Sentence Structure · 0500', difficulty: 2, isProcedural: true,
          question: `Identify the sentence type: "${sub} ${c1}, ${c2}."`,
          options: uniqueDistractors('Complex sentence', ['Simple sentence', 'Compound sentence', 'Minor fragment']),
          answerIndex: 0,
          explanation: `Subordinating conjunction "${sub}" introduces a dependent clause joined to an independent clause → complex sentence.`,
        };
      }
      if (kind === 'Compound') {
        const conj = pick(coords);
        const cap1 = c1[0].toUpperCase() + c1.slice(1);
        return {
          id: makeId('e10-cmp'), subject: 'english', yearTier, grade, topic: 'Sentence Structure · 0500', difficulty: 2, isProcedural: true,
          question: `Identify the sentence type: "${cap1}, ${conj} ${c2}."`,
          options: uniqueDistractors('Compound sentence', ['Simple sentence', 'Complex sentence', 'Minor fragment']),
          answerIndex: 0,
          explanation: `Coordinating conjunction "${conj}" joins two equal independent clauses → compound sentence.`,
        };
      }
      const cap2 = c2[0].toUpperCase() + c2.slice(1);
      return {
        id: makeId('e10-smp'), subject: 'english', yearTier, grade, topic: 'Sentence Structure · 0500', difficulty: 2, isProcedural: true,
        question: `Identify the sentence type: "${cap2}."`,
        options: uniqueDistractors('Simple sentence', ['Compound sentence', 'Complex sentence', 'Compound-complex sentence']),
        answerIndex: 0,
        explanation: 'A single independent clause with one subject-verb unit is a simple sentence.',
      };
    }

    const bank: { q: string; a: string; w: string[]; exp: string; topic: string }[] = [
      {
        topic: 'Rhetorical Devices · 0500',
        q: 'Identify the device: "Softly sighing sea-spray swept across the sand."',
        a: 'Sibilance', w: ['Plosive alliteration', 'Oxymoron', 'Hyperbole'],
        exp: 'Repeated soft "s" sounds create sibilance, evoking the hiss of the sea.',
      },
      {
        topic: 'Rhetorical Devices · 0500',
        q: 'Identify the device: "It was a deafening silence in the crowded examination hall."',
        a: 'Oxymoron', w: ['Simile', 'Anaphora', 'Pathetic fallacy'],
        exp: 'Pairing two directly contradictory terms ("deafening" + "silence") creates an oxymoron.',
      },
      {
        topic: 'Atmosphere & Setting · 0500',
        q: 'Describing dark storm clouds gathering just as a character receives tragic news is:',
        a: 'Pathetic fallacy', w: ['Hyperbole', 'Euphemism', 'Litotes'],
        exp: 'Pathetic fallacy reflects human emotions through weather or nature.',
      },
      {
        topic: 'Persuasive Rhetoric · 0500',
        q: 'Grouping three parallel phrases ("clean air, safer streets, brighter futures") is known as:',
        a: 'Rule of three (tricolon)', w: ['Irony', 'Enjambment', 'Ellipsis'],
        exp: 'A tricolon clusters three rhythmic parallel items for persuasive impact.',
      },
      {
        topic: 'Persuasive Appeals · 0500',
        q: 'Supporting an argument with verified statistics and logical reasoning appeals primarily to:',
        a: 'Logos', w: ['Pathos', 'Bathos', 'Hyperbole'],
        exp: 'Logos appeals to logic, evidence, and reasoned proof.',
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
      topic: 'Pragmatics · 9093',
      q: 'In Grice’s Cooperative Principle, giving far too much or too little information flouts the Maxim of:',
      a: 'Quantity', w: ['Quality', 'Manner', 'Relation'],
      exp: 'The Maxim of Quantity governs making your contribution as informative as required.',
    },
    {
      topic: 'Semantic Change · 9093',
      q: 'The word "villain" shifted from "farmworker" to "wicked criminal". This semantic change is:',
      a: 'Pejoration', w: ['Amelioration', 'Coinage', 'Blending'],
      exp: 'Pejoration occurs when a word acquires increasingly negative connotations over time.',
    },
    {
      topic: 'Semantic Change · 9093',
      q: 'The word "nice" shifted from "foolish/ignorant" to "pleasant/kind". This semantic change is:',
      a: 'Amelioration', w: ['Pejoration', 'Narrowing', 'Clipping'],
      exp: 'Amelioration occurs when a word gains more positive or prestigious connotations.',
    },
    {
      topic: 'Morphology · 9093',
      q: 'Creating "brunch" by fusing parts of "breakfast" and "lunch" is an example of:',
      a: 'Blending', w: ['Acronym', 'Back-formation', 'Conversion'],
      exp: 'Blending merges parts of two source words into a single new lexeme.',
    },
    {
      topic: 'Morphology · 9093',
      q: 'Shortening "advertisement" to "ad" or "laboratory" to "lab" is an example of:',
      a: 'Clipping', w: ['Blending', 'Compounding', 'Eponym'],
      exp: 'Clipping shortens a longer polysyllabic word without changing its core meaning.',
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
