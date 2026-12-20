import { useCallback, useEffect, useRef, useState } from 'react';
import { Info, X } from 'lucide-react';
import type {
  ActiveSelection,
  AppView,
  GameModeId,
  GameSessionResult,
  HeroSkinId,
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
  unlockOrEquipSkin,
} from './utils/storage';
import { sfx } from './utils/audio';
import { Navbar } from './components/Navbar';
import { HubView } from './components/HubView';
import { VaultView } from './components/VaultView';
import { ProgressView } from './components/ProgressView';
import { StudyRecapView } from './components/StudyRecapView';
import { Td3DView } from './games/td-3d/Td3DView';
import { Runner3DView } from './games/runner-3d/Runner3DView';
import { Arena3DView } from './games/arena-3d/Arena3DView';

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

  const handleUnlockOrEquipSkin = (skinId: HeroSkinId) => {
    const res = unlockOrEquipSkin(progressRef.current, skinId);
    if (!res.error) {
      progressRef.current = res.next;
      saveProgress(res.next);
      setProgress(res.next);
      if (res.unlockedNow) sfx.levelUp();
      else sfx.click();
    } else {
      sfx.wrong();
    }
    return { unlockedNow: res.unlockedNow, error: res.error };
  };

  const handleToggleMute = () => {
    setProgress((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const handleResetProgress = () => {
    const fresh: PlayerProgress = {
      ...createDefaultProgress(),
      muted: progressRef.current.muted,
    };
    progressRef.current = fresh;
    saveProgress(fresh);
    setProgress(fresh);
  };

  const activeResolved = resolveActivePool(
    selection.subject,
    selection.yearTier,
    selection.weakSpotOnly,
    progress
  );
  const weakSpotCount = getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress).length;

  return (
    <div className="flex min-h-screen flex-col bg-[#0C1418] text-[#F4F7F5]">
      <Navbar
        view={view}
        xp={progress.xp}
        coins={progress.coins}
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
            onOpenVault={() => {
              sfx.click();
              setView('vault');
            }}
          />
        )}

        {view === 'td-3d' && (
          <Td3DView
            key={`td-${runSeed}`}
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

        {view === 'runner-3d' && (
          <Runner3DView
            key={`run-${runSeed}`}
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

        {view === 'arena-3d' && (
          <Arena3DView
            key={`ar-${runSeed}`}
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

        {view === 'vault' && (
          <VaultView progress={progress} onUnlockOrEquip={handleUnlockOrEquipSkin} />
        )}

        {view === 'progress' && (
          <ProgressView
            progress={progress}
            onImportProgress={(imported) => {
              progressRef.current = imported;
              saveProgress(imported);
              setProgress(imported);
            }}
            onResetProgress={handleResetProgress}
            onPracticeWeakSpots={(mode) => handleLaunchGame(mode, true)}
          />
        )}

        {view === 'recap' && lastSession && (
          <StudyRecapView
            session={lastSession}
            onPlayAgain={() => handleLaunchGame(lastSession.game, lastSession.weakSpotOnly)}
            onOpenVault={() => {
              sfx.click();
              setView('vault');
            }}
            onBackHub={() => setView('hub')}
          />
        )}
      </main>

      <footer className="border-t border-white/10 bg-[#091014] px-4 py-4 text-xs text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="text-slate-200">StudyFort 3D</strong> · Cosmo Hacks 2026 (Middle &
            High School Division) · 100% Offline WebGL 3D · Zero Runtime AI APIs
          </div>
          <button
            type="button"
            onClick={() => setShowDisclosure(true)}
            className="inline-flex items-center gap-1 font-bold text-[#F5B731] hover:underline cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" />
            Cosmo Hacks AI & Credits Disclosure
          </button>
        </div>
      </footer>

      {showDisclosure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="animate-pop w-full max-w-lg rounded-3xl border-2 border-white/15 bg-[#0F1B22] p-6 text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                AI Tools & Curriculum Disclosure
              </h2>
              <button
                type="button"
                onClick={() => setShowDisclosure(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-300">
              <p>
                <strong className="text-white">Runtime AI:</strong> None. StudyFort 3D runs 100%
                offline in WebGL (Three.js) with zero external servers, logins, or API keys.
              </p>
              <p>
                <strong className="text-white">Development Assistance:</strong> AI coding tools
                (Google Antigravity / Gemini) assisted during the Cosmo Hacks 2026 build window with
                Three.js 3D scene engineering, React/TypeScript UI, and original Cambridge practice
                question drafting. Direction, architecture choices, and review were led by the
                student participant.
              </p>
              <p>
                <strong className="text-white">Curriculum Note:</strong> Independent practice items
                aligned to Cambridge Pathway syllabuses (Years 7–13); not affiliated with Cambridge
                Assessment International Education.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
