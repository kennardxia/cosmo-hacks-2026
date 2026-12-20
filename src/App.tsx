import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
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
  hydrateDesktopProgress,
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
import { SkyTiles3DView } from './games/skytiles-3d/SkyTiles3DView';
import { BossRaid3DView } from './games/bossraid-3d/BossRaid3DView';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const loaded = loadProgress();
    sfx.setMuted(loaded.muted);
    return loaded;
  });
  const [desktopSavePath, setDesktopSavePath] = useState<string | undefined>(undefined);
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

  // Hydrate native Electron userData/studyfort-save.json on launch (migrates studyfort_save_v4 seamlessly)
  useEffect(() => {
    let active = true;
    void hydrateDesktopProgress(progressRef.current).then(({ progress: hydrated, savePath }) => {
      if (!active) return;
      progressRef.current = hydrated;
      setProgress(hydrated);
      sfx.setMuted(hydrated.muted);
      if (savePath) setDesktopSavePath(savePath);
    });
    return () => {
      active = false;
    };
  }, []);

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
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0C1418] text-[#F4F7F5]">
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
        onOpenDisclosure={() => {
          sfx.click();
          setShowDisclosure(true);
        }}
      />

      <main className="flex-1 overflow-hidden">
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

        {view === 'skytiles-3d' && (
          <SkyTiles3DView
            key={`sky-${runSeed}`}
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

        {view === 'bossraid-3d' && (
          <BossRaid3DView
            key={`raid-${runSeed}`}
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
            desktopSavePath={desktopSavePath}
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

      {showDisclosure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="animate-pop w-full max-w-lg rounded-3xl border-2 border-white/15 bg-[#0F1B22] p-6 text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                Cosmo Hacks 2026 — AI Tools & Credits Disclosure
              </h2>
              <button
                type="button"
                onClick={() => setShowDisclosure(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 cursor-pointer"
                aria-label="Close disclosure"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-300">
              <p>
                <strong className="text-white">Division & Theme:</strong> Cosmo Hacks 2026 — Middle
                &amp; High School Division · <em>Tech for Student &amp; Community Life</em>.
              </p>
              <p>
                <strong className="text-white">Runtime AI:</strong> None. StudyFort 3D Desktop runs
                100% offline inside Electron + Three.js WebGL with zero external servers, logins, or
                runtime AI API keys.
              </p>
              <p>
                <strong className="text-white">3D Asset Pipeline:</strong> Stylized low-poly
                architecture and props were crafted with <code>sculta</code>, and rigged/animated
                characters (Hero, TD enemies, Winged Dragon Boss, Subject Bosses) were built with{' '}
                <code>bonedry</code> into local <code>.glb</code> bundles.
              </p>
              <p>
                <strong className="text-white">Development Assistance:</strong> AI coding tools
                (Google Antigravity / Gemini) assisted during the official build period with
                Electron packaging, Three.js 3D engines, UI engineering, and drafting original
                Cambridge practice items. Direction, architecture, testing, and final review were
                led by the student participant.
              </p>
              <p>
                <strong className="text-white">Curriculum Disclaimer:</strong> Independent practice
                questions aligned with Cambridge Pathway syllabuses (Years 7–13); not affiliated
                with Cambridge Assessment International Education.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
