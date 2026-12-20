import { useCallback, useEffect, useRef, useState } from 'react';
import { Info, X } from 'lucide-react';
import type {
  ActiveSelection,
  AppView,
  GameModeId,
  GameSessionResult,
  PlayerProgress,
} from './types';
import { BUILT_IN_QUESTIONS, resolveActivePool } from './data';
import {
  createDefaultProgress,
  getWeakSpotQuestions,
  loadProgress,
  recordAnswer,
  recordSession,
  saveProgress,
} from './utils/storage';
import { sfx } from './utils/audio';
import { Navbar } from './components/Navbar';
import { HubView } from './components/HubView';
import { ProgressView } from './components/ProgressView';
import { StudyRecapView } from './components/StudyRecapView';
import { TowerDefenseView } from './games/tower-defense/TowerDefenseView';
import { BossDuelView } from './games/boss-duel/BossDuelView';
import { DungeonEscapeView } from './games/dungeon-escape/DungeonEscapeView';
import { MeteorDefenderView } from './games/meteor-defender/MeteorDefenderView';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const loaded = loadProgress();
    sfx.setMuted(loaded.muted);
    return loaded;
  });
  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;
  const [view, setView] = useState<AppView>('hub');
  const [selection, setSelection] = useState<ActiveSelection>({
    subject: 'math',
    yearTier: 'y10-11',
    weakSpotOnly: false,
  });
  const [runSeed, setRunSeed] = useState(1);
  const [lastSession, setLastSession] = useState<GameSessionResult | null>(null);
  const [showDisclosure, setShowDisclosure] = useState(false);

  // Auto-save every state update to localStorage
  useEffect(() => {
    saveProgress(progress);
    sfx.setMuted(progress.muted);
  }, [progress]);

  const handleAnswerRecorded = useCallback(
    (questionId: string, isCorrect: boolean, sessionStreak: number, isProcedural = false) => {
      const res = recordAnswer(
        progressRef.current,
        questionId,
        isCorrect,
        sessionStreak,
        isProcedural
      );
      progressRef.current = res.next;
      saveProgress(res.next);
      setProgress(res.next);
      return { newlyMastered: res.newlyMastered };
    },
    []
  );

  const handleSessionComplete = useCallback((result: GameSessionResult) => {
    const next = recordSession(progressRef.current, result);
    progressRef.current = next;
    saveProgress(next);
    setProgress(next);
    setLastSession(result);
    setView('recap');
  }, []);

  const handleLaunchGame = (mode: GameModeId, weakSpotOnly = false) => {
    sfx.click();
    setSelection((prev) => ({ ...prev, weakSpotOnly }));
    setRunSeed((n) => n + 1);
    setView(mode);
  };

  const handleToggleMute = () => {
    setProgress((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const handleResetProgress = () => {
    setProgress((prev) => ({
      ...createDefaultProgress(),
      muted: prev.muted,
    }));
  };

  const activeResolved = resolveActivePool(
    selection.subject,
    selection.yearTier,
    selection.weakSpotOnly,
    progress
  );

  const weakSpotCount = getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress).length;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        view={view}
        xp={progress.xp}
        dailyStreak={progress.dailyStreak}
        muted={progress.muted}
        weakSpotCount={weakSpotCount}
        onNavigate={(next) => {
          sfx.click();
          setView(next);
        }}
        onToggleMute={handleToggleMute}
      />

      <main className="flex-1">
        {view === 'hub' && (
          <HubView
            subject={selection.subject}
            yearTier={selection.yearTier}
            progress={progress}
            onSelectSubject={(subject) =>
              setSelection((p) => ({ ...p, subject, weakSpotOnly: false }))
            }
            onSelectYearTier={(yearTier) =>
              setSelection((p) => ({ ...p, yearTier, weakSpotOnly: false }))
            }
            onLaunchGame={handleLaunchGame}
          />
        )}

        {view === 'tower-defense' && (
          <TowerDefenseView
            key={`td-${runSeed}-${selection.subject}-${selection.yearTier}-${selection.weakSpotOnly}`}
            subject={selection.subject}
            yearTier={selection.yearTier}
            deckTitle={activeResolved.title}
            weakSpotOnly={selection.weakSpotOnly}
            pool={activeResolved.pool}
            progress={progress}
            onAnswerRecorded={handleAnswerRecorded}
            onComplete={handleSessionComplete}
            onExit={() => setView('hub')}
          />
        )}

        {view === 'boss-duel' && (
          <BossDuelView
            key={`duel-${runSeed}-${selection.subject}-${selection.yearTier}-${selection.weakSpotOnly}`}
            subject={selection.subject}
            yearTier={selection.yearTier}
            deckTitle={activeResolved.title}
            weakSpotOnly={selection.weakSpotOnly}
            pool={activeResolved.pool}
            progress={progress}
            onAnswerRecorded={handleAnswerRecorded}
            onComplete={handleSessionComplete}
            onExit={() => setView('hub')}
          />
        )}

        {view === 'dungeon-escape' && (
          <DungeonEscapeView
            key={`dng-${runSeed}-${selection.subject}-${selection.yearTier}-${selection.weakSpotOnly}`}
            subject={selection.subject}
            yearTier={selection.yearTier}
            deckTitle={activeResolved.title}
            weakSpotOnly={selection.weakSpotOnly}
            pool={activeResolved.pool}
            progress={progress}
            onAnswerRecorded={handleAnswerRecorded}
            onComplete={handleSessionComplete}
            onExit={() => setView('hub')}
          />
        )}

        {view === 'meteor-defender' && (
          <MeteorDefenderView
            key={`met-${runSeed}-${selection.subject}-${selection.yearTier}-${selection.weakSpotOnly}`}
            subject={selection.subject}
            yearTier={selection.yearTier}
            deckTitle={activeResolved.title}
            weakSpotOnly={selection.weakSpotOnly}
            pool={activeResolved.pool}
            progress={progress}
            onAnswerRecorded={handleAnswerRecorded}
            onComplete={handleSessionComplete}
            onExit={() => setView('hub')}
          />
        )}

        {view === 'progress' && (
          <ProgressView
            progress={progress}
            onPracticeWeakSpots={(mode) => handleLaunchGame(mode, true)}
            onRestoreBackup={(restored) => setProgress(restored)}
            onResetProgress={handleResetProgress}
          />
        )}

        {view === 'recap' && lastSession && (
          <StudyRecapView
            session={lastSession}
            onPlayAgain={(mode) => handleLaunchGame(mode, selection.weakSpotOnly)}
            onRetryWeakSpots={() => handleLaunchGame('boss-duel', true)}
            onBackToHub={() => setView('hub')}
          />
        )}
      </main>

      <footer className="border-t-2 border-[#DFD3BC] bg-[#FAF5EA] py-5 text-xs text-[#6A5F4D]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <p className="font-medium">
            StudyFort · Cambridge-Aligned Offline Study Kingdom · Built for{' '}
            <strong className="text-[#1C241E]">Cosmo Hacks 2026</strong> (Middle &amp; High School
            Division)
          </p>
          <button
            type="button"
            onClick={() => setShowDisclosure(true)}
            className="inline-flex items-center gap-1 font-bold text-[#4E4638] transition hover:text-[#1F7A4C] cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" />
            AI &amp; Curriculum Disclosure
          </button>
        </div>
      </footer>

      {showDisclosure && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C241E]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-pop-in w-full max-w-lg rounded-3xl border-[3px] border-[#8C6A43] bg-[#FFFDF8] p-6 shadow-[0_10px_0_#5C4428]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#1C241E]">
                AI, Curriculum &amp; Credits Disclosure
              </h2>
              <button
                type="button"
                onClick={() => setShowDisclosure(false)}
                className="rounded-lg p-1 text-[#6A5F4D] hover:bg-[#EDE4D2] cursor-pointer"
                aria-label="Close disclosure"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#4E4638]">
              <p>
                <strong>Runtime AI:</strong> None. StudyFort runs 100% locally and offline in your
                browser with zero external API keys or servers.
              </p>
              <p>
                <strong>Cambridge Curriculum Alignment:</strong> All 300 original curated questions
                (plus procedural Math &amp; CS generators) align with official Cambridge Lower
                Secondary (0861/0862/0893/0860), IGCSE (0500/0580/0654/0478), and AS &amp; A Level
                (9093/9709/9700-02/9618) syllabuses and CUP coursebooks. Independent student
                project—not affiliated with Cambridge Assessment International Education.
              </p>
              <p>
                <strong>Development AI Disclosure:</strong> Per Cosmo Hacks 2026 official rules, AI
                coding assistance was used during development for scaffolding, Canvas sprite
                rendering, and question verification. Product vision, warm non-slop design
                direction, 4-game lineup, Cambridge Year tiers, and testing were directed and
                reviewed by the participant.
              </p>
              <p>
                <strong>Open-Source Libraries:</strong> React, Vite, TypeScript, Tailwind CSS,
                Lucide Icons, and vite-plugin-pwa. Audio is synthesized locally via the browser Web
                Audio API.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDisclosure(false)}
              className="btn-chunky mt-5 w-full rounded-xl bg-[#1F7A4C] py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#135032] hover:bg-[#19673F] cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
