import type { CustomDeck, Question, SubjectId, YearTierId } from '../types';
import { normalizeYearTier } from '../config/subjects';

export interface ParseResult {
  questions: Question[];
  errors: string[];
}

function makeDeckId(): string {
  return `deck_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Parses pipe-separated or CSV lines into validated Question objects.
 * Accepted format per line:
 *   Question | Correct | Wrong1 | Wrong2 | Wrong3 | Optional Explanation
 */
export function parseLinesToQuestions(
  rawText: string,
  subject: SubjectId,
  yearTier: YearTierId,
  deckId: string
): ParseResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const questions: Question[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const isPipe = line.includes('|');
    const parts = isPipe ? line.split('|').map((p) => p.trim()) : splitCsvLine(line);

    if (idx === 0 && /^question$/i.test(parts[0] ?? '')) {
      return;
    }

    if (parts.length < 5) {
      errors.push(
        `Line ${lineNum}: Expected at least 5 fields (Question | Correct | Wrong1 | Wrong2 | Wrong3).`
      );
      return;
    }

    const [qText, correct, w1, w2, w3, explanation] = parts;
    if (!qText || !correct || !w1 || !w2 || !w3) {
      errors.push(`Line ${lineNum}: Question and all 4 answer choices must be non-empty.`);
      return;
    }

    questions.push({
      id: `${deckId}_q${questions.length + 1}`,
      subject,
      yearTier,
      topic: 'Custom Class Deck',
      question: qText,
      options: [correct, w1, w2, w3],
      answerIndex: 0,
      explanation: explanation || `Correct answer: ${correct}.`,
      difficulty: yearTier === 'y7-9' ? 1 : yearTier === 'y10-11' ? 2 : 3,
      customDeckId: deckId,
    });
  });

  return { questions, errors };
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function buildCustomDeck(
  name: string,
  description: string,
  subject: SubjectId,
  yearTier: YearTierId,
  rawText: string
): { deck: CustomDeck | null; errors: string[] } {
  const cleanName = name.trim();
  const errors: string[] = [];
  if (!cleanName) errors.push('Please enter a deck name.');

  const deckId = makeDeckId();
  const parsed = parseLinesToQuestions(rawText, subject, yearTier, deckId);
  errors.push(...parsed.errors);

  if (parsed.questions.length < 3) {
    errors.push('Add at least 3 valid questions so games can cycle smoothly.');
  }

  if (errors.length > 0) {
    return { deck: null, errors };
  }

  return {
    deck: {
      id: deckId,
      name: cleanName,
      description: description.trim() || `Custom ${parsed.questions.length}-question study pack`,
      subject,
      yearTier,
      createdAt: Date.now(),
      questions: parsed.questions,
    },
    errors: [],
  };
}

interface SharedDeckPayload {
  v: 1;
  n: string;
  d: string;
  s: SubjectId;
  g: YearTierId | string;
  q: Array<[string, string, string, string, string, string]>;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64: string): Uint8Array {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeDeckToShareUrl(deck: CustomDeck, baseUrl?: string): string {
  const payload: SharedDeckPayload = {
    v: 1,
    n: deck.name,
    d: deck.description,
    s: deck.subject,
    g: deck.yearTier,
    q: deck.questions.map((item) => {
      const correct = item.options[item.answerIndex];
      const wrongs = item.options.filter((_, idx) => idx !== item.answerIndex);
      return [
        item.question,
        correct,
        wrongs[0] ?? '',
        wrongs[1] ?? '',
        wrongs[2] ?? '',
        item.explanation,
      ];
    }),
  };

  const json = JSON.stringify(payload);
  const encoded = bytesToBase64Url(new TextEncoder().encode(json));
  const base =
    baseUrl ??
    (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '');
  return `${base}#deck=${encoded}`;
}

export function decodeDeckFromHash(hash: string): CustomDeck | null {
  if (!hash || !hash.includes('deck=')) return null;
  try {
    const match = hash.match(/deck=([A-Za-z0-9\-_]+)/);
    if (!match) return null;
    const json = new TextDecoder().decode(base64UrlToBytes(match[1]));
    const payload = JSON.parse(json) as Partial<SharedDeckPayload>;
    if (payload.v !== 1 || !payload.n || !Array.isArray(payload.q) || payload.q.length === 0) {
      return null;
    }

    const validSubjects: SubjectId[] = ['english', 'math', 'science', 'cs'];
    const subject: SubjectId = validSubjects.includes(payload.s as SubjectId)
      ? (payload.s as SubjectId)
      : 'cs';
    const yearTier = normalizeYearTier(String(payload.g ?? 'y10-11'));

    const deckId = `shared_${hashCode(payload.n + json.length)}`;
    const questions: Question[] = payload.q
      .filter((row) => Array.isArray(row) && row.length >= 5 && row[0] && row[1])
      .map((row, idx) => ({
        id: `${deckId}_q${idx + 1}`,
        subject,
        yearTier,
        topic: 'Shared Class Deck',
        question: String(row[0]),
        options: [String(row[1]), String(row[2]), String(row[3]), String(row[4])],
        answerIndex: 0,
        explanation: String(row[5] || `Correct answer: ${row[1]}.`),
        difficulty: yearTier === 'y7-9' ? 1 : yearTier === 'y10-11' ? 2 : 3,
        customDeckId: deckId,
      }));

    if (questions.length < 3) return null;

    return {
      id: deckId,
      name: String(payload.n),
      description: String(payload.d || 'Shared StudyFort deck'),
      subject,
      yearTier,
      createdAt: Date.now(),
      questions,
    };
  } catch {
    return null;
  }
}

function hashCode(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function exportDeckAsJson(deck: CustomDeck): void {
  const blob = new Blob([JSON.stringify(deck, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${deck.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'studyfort-deck'}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseDeckJsonFile(rawJson: string): { deck: CustomDeck | null; error?: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<CustomDeck> & { grade?: string };
    if (!parsed.name || !Array.isArray(parsed.questions) || parsed.questions.length < 3) {
      return { deck: null, error: 'JSON must include a name and at least 3 valid questions.' };
    }
    const validSubjects: SubjectId[] = ['english', 'math', 'science', 'cs'];
    const subject: SubjectId = validSubjects.includes(parsed.subject as SubjectId)
      ? (parsed.subject as SubjectId)
      : 'math';
    const yearTier = normalizeYearTier(String(parsed.yearTier ?? parsed.grade ?? 'y10-11'));
    const deckId = makeDeckId();

    const questions: Question[] = parsed.questions.map((q, idx) => {
      if (!q.question || !Array.isArray(q.options) || q.options.length !== 4) {
        throw new Error(`Invalid question at index ${idx}`);
      }
      const ai = Number(q.answerIndex);
      if (ai < 0 || ai > 3) {
        throw new Error(`Invalid answerIndex at index ${idx}`);
      }
      return {
        id: `${deckId}_q${idx + 1}`,
        subject,
        yearTier,
        topic: String(q.topic || 'Imported Deck'),
        question: String(q.question),
        options: [
          String(q.options[0]),
          String(q.options[1]),
          String(q.options[2]),
          String(q.options[3]),
        ],
        answerIndex: ai as 0 | 1 | 2 | 3,
        explanation: String(q.explanation || `Correct answer: ${q.options[ai]}.`),
        difficulty: yearTier === 'y7-9' ? 1 : yearTier === 'y10-11' ? 2 : 3,
        customDeckId: deckId,
      };
    });

    return {
      deck: {
        id: deckId,
        name: String(parsed.name),
        description: String(parsed.description || `Imported ${questions.length}-question deck`),
        subject,
        yearTier,
        createdAt: Date.now(),
        questions,
      },
    };
  } catch (err) {
    return {
      deck: null,
      error: err instanceof Error ? err.message : 'Unable to read JSON deck file.',
    };
  }
}

export const SAMPLE_DECK_TEXT = `What energy source powers photosynthesis in plants? | Sunlight | Soil minerals | Nitrogen gas | Sound waves | Chlorophyll absorbs sunlight to convert CO2 and water into glucose.
In Cambridge IGCSE 0478, what is the hexadecimal value of binary 1111 1010? | FA | EF | F8 | A5 | 1111 = 15 (F) and 1010 = 10 (A), giving FA in hexadecimal.
Solve the IGCSE 0580 equation: 3x + 5 = 20 | x = 5 | x = 4 | x = 6 | x = 7 | Subtract 5 to obtain 3x = 15, then divide both sides by 3.
In IGCSE 0500 reading analysis, what is an "implicit" meaning? | A meaning suggested indirectly rather than stated outright | A word printed in bold type | The dictionary spelling of a noun | A direct quotation from a textbook | Implicit meanings must be inferred from clues, tone, and context.`;
