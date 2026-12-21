import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Delete,
  Flame,
  RefreshCw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { GameSessionResult, PlayerProgress } from '../../types';
import {
  VALID_WORDLE_GUESSES,
  WORDLE_BANKS,
  pickRandomWord,
  type WordleDifficulty,
  type WordleEntry,
} from '../../data/wordleWords';
import { sfx } from '../../utils/audio';

interface WordleViewProps {
  progress: PlayerProgress;
  onWordleComplete: (won: boolean, session: GameSessionResult) => void;
  onBack: () => void;
}

type TileState = 'empty' | 'typing' | 'correct' | 'present' | 'absent';

const KEY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL'],
];

const MAX_ROWS = 6;

function evaluateGuess(guess: string, target: string): TileState[] {
  const res: TileState[] = Array(5).fill('absent');
  const remaining: Record<string, number> = {};
  for (let i = 0; i < 5; i++) {
    if (guess[i] === target[i]) {
      res[i] = 'correct';
    } else {
      remaining[target[i]] = (remaining[target[i]] ?? 0) + 1;
    }
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] === 'correct') continue;
    const ch = guess[i];
    if ((remaining[ch] ?? 0) > 0) {
      res[i] = 'present';
      remaining[ch] -= 1;
    }
  }
  return res;
}

export function WordleView({ progress, onWordleComplete, onBack }: WordleViewProps) {
  const [diff, setDiff] = useState<WordleDifficulty>('medium');
  const [entry, setEntry] = useState<WordleEntry>(() => pickRandomWord('medium'));
  const [guesses, setGuesses] = useState<string[]>([]);
  const [evals, setEvals] = useState<TileState[][]>([]);
  const [current, setCurrent] = useState('');
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [toast, setToast] = useState<string | null>(null);
  const [flipRow, setFlipRow] = useState<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 1800);
  };

  const startNewWord = (nextDiff: WordleDifficulty = diff) => {
    sfx.click();
    setDiff(nextDiff);
    setEntry(pickRandomWord(nextDiff, entry.word));
    setGuesses([]);
    setEvals([]);
    setCurrent('');
    setStatus('playing');
    setToast(null);
    setFlipRow(null);
  };

  const submitGuess = useCallback(() => {
    if (status !== 'playing') return;
    if (current.length !== 5) {
      showToast('Enter a 5-letter word!');
      sfx.wrong();
      return;
    }
    if (!VALID_WORDLE_GUESSES.has(current)) {
      showToast('Not in dictionary — try another English word');
      sfx.wrong();
      return;
    }

    const rowIdx = guesses.length;
    const rowEval = evaluateGuess(current, entry.word);
    const nextGuesses = [...guesses, current];
    const nextEvals = [...evals, rowEval];
    setGuesses(nextGuesses);
    setEvals(nextEvals);
    setCurrent('');
    setFlipRow(rowIdx);
    sfx.tileFlip();

    const won = current === entry.word;
    const lost = !won && nextGuesses.length >= MAX_ROWS;

    if (won || lost) {
      setStatus(won ? 'won' : 'lost');
      if (won) sfx.victory();
      else sfx.defeat();

      const mult = diff === 'hard' ? 2 : diff === 'medium' ? 1.3 : 1;
      const xp = won ? Math.round((70 - nextGuesses.length * 8) * mult) : 15;
      const coins = won ? Math.round((40 - nextGuesses.length * 4) * mult) : 5;

      onWordleComplete(won, {
        id: `wdl_${Date.now().toString(36)}`,
        game: 'wordle',
        subject: 'english',
        yearTier: diff === 'hard' ? 'y12-13' : diff === 'medium' ? 'y10-11' : 'y7-9',
        deckTitle: `Wordle (${diff}) · ${entry.word}`,
        weakSpotOnly: false,
        victory: won,
        score: won ? Math.round((7 - nextGuesses.length) * 150 * mult) : 0,
        xpEarned: Math.max(15, xp),
        coinsEarned: Math.max(5, coins),
        metaNote: won ? `Solved in ${nextGuesses.length}/6` : `Missed · ${entry.word}`,
        answered: nextGuesses.length,
        correct: won ? 1 : 0,
        maxStreak: won ? progress.wordleStats.currentStreak + 1 : 0,
        newlyMasteredIds: [],
        missed: [],
        timestamp: Date.now(),
      });
    }
  }, [current, diff, entry.word, evals, guesses, onWordleComplete, progress.wordleStats.currentStreak, status]);

  const handleKey = useCallback(
    (k: string) => {
      if (status !== 'playing') return;
      if (k === 'ENTER') {
        submitGuess();
      } else if (k === 'DEL' || k === 'BACKSPACE') {
        setCurrent((c) => c.slice(0, -1));
      } else if (/^[A-Z]$/.test(k) && current.length < 5) {
        sfx.click();
        setCurrent((c) => c + k);
      }
    },
    [current.length, status, submitGuess]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if (k === 'ENTER' || k === 'BACKSPACE' || /^[A-Z]$/.test(k)) {
        if (status === 'playing') {
          e.preventDefault();
          handleKey(k);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKey, status]);

  // Compute keyboard color priority
  const keyColors: Record<string, TileState> = {};
  const priority: Record<TileState, number> = {
    correct: 4,
    present: 3,
    absent: 2,
    typing: 1,
    empty: 0,
  };
  guesses.forEach((g, r) => {
    for (let c = 0; c < 5; c++) {
      const ch = g[c];
      const st = evals[r][c];
      if (!keyColors[ch] || priority[st] > priority[keyColors[ch]]) {
        keyColors[ch] = st;
      }
    }
  });

  const tileCls = (st: TileState) => {
    if (st === 'correct') return 'bg-emerald-500 border-emerald-600 text-white';
    if (st === 'present') return 'bg-amber-400 border-amber-500 text-slate-950';
    if (st === 'absent') return 'bg-slate-500 border-slate-600 text-white dark:bg-slate-700';
    if (st === 'typing') return 'bg-[var(--sf-surface)] border-blue-500 text-[var(--sf-text)]';
    return 'bg-[var(--sf-surface-2)] border-[var(--sf-border)] text-[var(--sf-text)]';
  };

  return (
    <div className="flex h-[calc(100vh-54px)] flex-col overflow-hidden bg-[var(--sf-bg)]">
      {/* Slim Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[var(--sf-border)] bg-[var(--sf-surface)] px-5 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-1.5 text-xs font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Games
          </button>
          <span className="font-display text-base font-bold text-[var(--sf-text)]">
            Wordle · English Vocabulary
          </span>
          <span className="rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
            {WORDLE_BANKS.easy.length + WORDLE_BANKS.medium.length + WORDLE_BANKS.hard.length}{' '}
            Defined Words
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-0.5">
            {(['easy', 'medium', 'hard'] as WordleDifficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => startNewWord(d)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition cursor-pointer ${
                  diff === d
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-[var(--sf-muted)] hover:text-[var(--sf-text)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/12 px-2.5 py-1 tabular-nums text-xs font-extrabold text-orange-700 dark:text-orange-300">
            <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
            {progress.wordleStats.currentStreak}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-1 tabular-nums text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
            <Trophy className="h-3.5 w-3.5" />
            {progress.wordleStats.won}/{progress.wordleStats.played}
          </span>

          <button
            type="button"
            onClick={() => startNewWord(diff)}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Cancel / New Word
          </button>
        </div>
      </div>

      {/* Main Board Area */}
      <div className="flex flex-1 flex-col items-center justify-between gap-4 overflow-y-auto px-4 py-5">
        {toast && (
          <div className="animate-pop fixed top-[68px] z-30 rounded-full bg-slate-900 px-4 py-1.5 text-xs font-bold text-white shadow-lg">
            {toast}
          </div>
        )}

        {/* 6x5 Tile Grid */}
        <div className="grid grid-rows-6 gap-2">
          {Array.from({ length: MAX_ROWS }).map((_, r) => {
            const isSubmitted = r < guesses.length;
            const isTyping = r === guesses.length && status === 'playing';
            const word = isSubmitted ? guesses[r] : isTyping ? current : '';
            return (
              <div key={r} className="grid grid-cols-5 gap-2">
                {Array.from({ length: 5 }).map((__, c) => {
                  const ch = word[c] ?? '';
                  const st: TileState = isSubmitted
                    ? evals[r][c]
                    : ch
                      ? 'typing'
                      : 'empty';
                  return (
                    <div
                      key={c}
                      className={`flex h-13 w-13 items-center justify-center rounded-xl border-2 border-b-4 font-display text-2xl font-bold uppercase sm:h-14 sm:w-14 ${
                        isSubmitted && flipRow === r ? 'animate-pop' : ''
                      } ${tileCls(st)}`}
                    >
                      {ch}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Post-Round Vocabulary Definition Card */}
        {status !== 'playing' && (
          <div
            className={`studio-card animate-pop flex w-full max-w-lg flex-wrap items-center justify-between gap-4 rounded-2xl border-2 p-4 ${
              status === 'won'
                ? 'border-emerald-500/45 bg-emerald-500/10'
                : 'border-rose-500/45 bg-rose-500/10'
            }`}
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4.5 w-4.5 text-blue-500" />
                <span className="font-display text-base font-bold text-[var(--sf-text)]">
                  {status === 'won' ? 'Brilliant!' : 'Word Revealed:'} {entry.word}
                </span>
                <span className="rounded-full bg-[var(--sf-surface)] px-2 py-0.5 text-[10.5px] font-bold italic text-[var(--sf-muted)]">
                  {entry.pos}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--sf-text)]">{entry.def}</p>
            </div>
            <button
              type="button"
              onClick={() => startNewWord(diff)}
              className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 font-display text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Next Word
            </button>
          </div>
        )}

        {/* On-Screen Tactile Keyboard */}
        <div className="w-full max-w-xl space-y-1.5">
          {KEY_ROWS.map((row, ri) => (
            <div key={ri} className="flex justify-center gap-1.5">
              {row.map((k) => {
                const st = keyColors[k] ?? 'empty';
                const wide = k === 'ENTER' || k === 'DEL';
                let cls =
                  'bg-[var(--sf-surface)] border-[var(--sf-border)] text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)]';
                if (st === 'correct') cls = 'bg-emerald-500 border-emerald-600 text-white';
                else if (st === 'present') cls = 'bg-amber-400 border-amber-500 text-slate-950';
                else if (st === 'absent') cls = 'bg-slate-500 border-slate-600 text-white dark:bg-slate-700';

                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleKey(k)}
                    className={`btn-tactile flex h-11 items-center justify-center rounded-xl border-2 border-b-4 text-xs font-extrabold transition cursor-pointer ${
                      wide ? 'px-3.5 sm:px-4' : 'w-9 sm:w-10'
                    } ${cls}`}
                  >
                    {k === 'DEL' ? (
                      <Delete className="h-4 w-4" />
                    ) : k === 'ENTER' ? (
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3 w-3" />
                        OK
                      </span>
                    ) : (
                      k
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
