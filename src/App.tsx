import { useCallback, useEffect, useState } from 'react';
import { Download, Info, X } from 'lucide-react';
import type {
  ActiveSelection,
  AppView,
  CustomDeck,
  GameModeId,
  GameSessionResult,
  PlayerProgress,
} from './types';
import { resolveActivePool, getAllQuestions } from './data';
import {
  addCustomDeck,
  createDefaultProgress,
  getWeakSpotQuestions,
  loadProgress,
  recordAnswer,
  recordSession,
  removeCustomDeck,
  saveProgress,
} from './utils/storage';
import { decodeDeckFromHash } from './utils/deckCodec';
import { sfx } from './utils/audio';
import { Navbar } from './components/Navbar';
import { HubView } from './components/HubView';
import { DeckBuilderView } from './components/DeckBuilderView';
import { ProgressView } from './components/ProgressView';
import { StudyRecapView } from './components/StudyRecapView';
import { TowerDefenseView } from './games/tower-defense/TowerDefenseView';
import { BossRushView } from './games/boss-rush/BossRushView';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const loaded = loadProgress();
    sfx.setMuted(loaded.muted);
    return loaded;
  });
  const [view, setView] = useState<AppView>('hub');
  const [selection, setSelection] = useState<ActiveSelection>({
    subject: 'math',
    grade: '9-10',
    customDeckId: null,
    weakSpotOnly: false,
  });
  const [lastSession, setLastSession] = useState<GameSessionResult | null>(null);
  const [sharedDeckPrompt, setSharedDeckPrompt] = useState<CustomDeck | null>(null);
  const [showDisclosure, setShowDisclosure] = useState(false);

  // Persist progress changes
  useEffect(() => {
    saveProgress(progress);
    sfx.setMuted(progress.muted);
  }, [progress]);

  // Detect shared deck link (#deck=...) on load
  useEffect(() => {
    const deck = decodeDeckFromHash(window.location.hash);
    if (deck) {
      setSharedDeckPrompt(deck);
    }
  }, []);

  const handleImportSharedDeck = () => {
    if (!sharedDeckPrompt) return;
    setProgress((prev) => addCustomDeck(prev, sharedDeckPrompt));
    setSelection({
      subject: sharedDeckPrompt.subject,
      grade: sharedDeckPrompt.grade,
      customDeckId: sharedDeckPrompt.id,
      weakSpotOnly: false,
    });
    setSharedDeckPrompt(null);
    window.history.replaceState(null, '', window.location.pathname);
    setView('hub');
  };

  const handleDismissSharedDeck = () => {
    setSharedDeckPrompt(null);
    window.history.replaceState(null, '', window.location.pathname);
  };

  const handleAnswerRecorded = useCallback(
    (questionId: string, isCorrect: boolean, sessionStreak: number) => {
      let newlyMastered = false;
      setProgress((prev) => {
        const res = recordAnswer(prev, questionId, isCorrect, sessionStreak);
        newlyMastered = res.newlyMastered;
        return res.next;
      });
      return { newlyMastered };
    },
    []
  );

  const handleSessionComplete = useCallback((result: GameSessionResult) => {
    setProgress((prev) => recordSession(prev, result));
    setLastSession(result);
    setView('recap');
  }, []);

  const handleLaunchGame = (mode: GameModeId, weakSpotOnly = false) => {
    sfx.click();
    setSelection((prev) => ({
      ...prev,
      weakSpotOnly,
      customDeckId: weakSpotOnly ? null : prev.customDeckId,
    }));
    setView(mode);
  };

  const handlePlayDeck = (deck: CustomDeck, mode: GameModeId) => {
    sfx.click();
    setSelection({
      subject: deck.subject,
      grade: deck.grade,
      customDeckId: deck.id,
      weakSpotOnly: false,
    });
    setView(mode);
  };

  const handleToggleMute = () => {
    setProgress((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const handleResetProgress = () => {
    setProgress((prev) => ({
      ...createDefaultProgress(),
      muted: prev.muted,
      customDecks: prev.customDecks,
    }));
  };

  const activeResolved = resolveActivePool(
    selection.subject,
    selection.grade,
    selection.customDeckId,
    selection.weakSpotOnly,
    progress
  );

  const allQuestions = getAllQuestions(progress.customDecks);
  const weakSpotCount = getWeakSpotQuestions(allQuestions, progress).length;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        view={view}
        muted={progress.muted}
        weakSpotCount={weakSpotCount}
        onNavigate={(next) => {
          sfx.click();
          setView(next);
        }}
        onToggleMute={handleToggleMute}
      />

      {/* Shared Deck Banner (from #deck= URL hash) */}
      {sharedDeckPrompt && (
        <div className="border-b border-amber-400/35 bg-amber-500/15 px-4 py-3">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-amber-100">
              Shared deck detected: <strong>{sharedDeckPrompt.name}</strong> (
              {sharedDeckPrompt.questions.length} questions)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleImportSharedDeck}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Save &amp; Play
              </button>
              <button
                type="button"
                onClick={handleDismissSharedDeck}
                className="rounded-lg p-1.5 text-amber-200/80 hover:bg-slate-900/40 cursor-pointer"
                aria-label="Dismiss shared deck banner"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        {view === 'hub' && (
          <HubView
            subject={selection.subject}
            grade={selection.grade}
            customDeckId={selection.customDeckId}
            progress={progress}
            onSelectSubject={(subject) => setSelection((p) => ({ ...p, subject, weakSpotOnly: false }))}
            onSelectGrade={(grade) => setSelection((p) => ({ ...p, grade, weakSpotOnly: false }))}
            onSelectCustomDeck={(customDeckId) =>
              setSelection((p) => ({ ...p, customDeckId, weakSpotOnly: false }))
            }
            onLaunchGame={handleLaunchGame}
            onOpenDecks={() => setView('decks')}
          />
        )}

        {view === 'tower-defense' && (
          <TowerDefenseView
            key={`td-${selection.subject}-${selection.grade}-${selection.customDeckId ?? 'std'}-${selection.weakSpotOnly}`}
            subject={selection.subject}
            grade={selection.grade}
            deckTitle={activeResolved.title}
            customDeckId={selection.customDeckId}
            weakSpotOnly={selection.weakSpotOnly}
            pool={activeResolved.pool}
            progress={progress}
            onAnswerRecorded={handleAnswerRecorded}
            onComplete={handleSessionComplete}
            onExit={() => setView('hub')}
          />
        )}

        {view === 'boss-rush' && (
          <BossRushView
            key={`br-${selection.subject}-${selection.grade}-${selection.customDeckId ?? 'std'}-${selection.weakSpotOnly}`}
            subject={selection.subject}
            grade={selection.grade}
            deckTitle={activeResolved.title}
            customDeckId={selection.customDeckId}
            weakSpotOnly={selection.weakSpotOnly}
            pool={activeResolved.pool}
            progress={progress}
            onAnswerRecorded={handleAnswerRecorded}
            onComplete={handleSessionComplete}
            onExit={() => setView('hub')}
          />
        )}

        {view === 'decks' && (
          <DeckBuilderView
            decks={progress.customDecks}
            onSaveDeck={(deck) => setProgress((prev) => addCustomDeck(prev, deck))}
            onDeleteDeck={(id) => {
              setProgress((prev) => removeCustomDeck(prev, id));
              setSelection((prev) =>
                prev.customDeckId === id ? { ...prev, customDeckId: null } : prev
              );
            }}
            onPlayDeck={handlePlayDeck}
          />
        )}

        {view === 'progress' && (
          <ProgressView
            progress={progress}
            onPracticeWeakSpots={(mode) => handleLaunchGame(mode, true)}
            onResetProgress={handleResetProgress}
          />
        )}

        {view === 'recap' && lastSession && (
          <StudyRecapView
            session={lastSession}
            onPlayAgain={(mode) =>
              setView(mode)
            }
            onRetryWeakSpots={() => handleLaunchGame('boss-rush', true)}
            onBackToHub={() => setView('hub')}
          />
        )}
      </main>

      <footer className="border-t border-slate-800/70 py-5 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <p>
            StudyFort · Built for <strong className="text-slate-300">Cosmo Hacks 2026</strong>{' '}
            (Middle &amp; High School Division)
          </p>
          <button
            type="button"
            onClick={() => setShowDisclosure(true)}
            className="inline-flex items-center gap-1 text-slate-400 transition hover:text-amber-300 cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" />
            AI &amp; Credits Disclosure
          </button>
        </div>
      </footer>

      {showDisclosure && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-pop-in w-full max-w-lg rounded-2xl border border-slate-700 bg-[#0F172A] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                AI Tools &amp; Credits Disclosure
              </h2>
              <button
                type="button"
                onClick={() => setShowDisclosure(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="Close disclosure"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-300">
              <p>
                <strong>Runtime AI:</strong> None. StudyFort runs 100% locally and offline in your
                browser with zero external API keys or servers.
              </p>
              <p>
                <strong>Development AI Disclosure:</strong> In accordance with Cosmo Hacks 2026
                official rules, AI coding assistance was used during development for project
                scaffolding, TypeScript UI/engine implementation, and drafting/reviewing question
                explanations. Architecture, gameplay balancing, subject selection (English, Math,
                Science, CS), testing, and rule compliance were directed and verified by the team.
              </p>
              <p>
                <strong>Open-Source Libraries:</strong> React, Vite, TypeScript, Tailwind CSS,
                Lucide Icons, and vite-plugin-pwa. Audio is synthesized via the browser Web Audio API.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDisclosure(false)}
              className="mt-5 w-full rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
