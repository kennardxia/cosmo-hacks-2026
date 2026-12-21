import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type {
  ActiveSelection,
  AppView,
  GameModeId,
  GameSessionResult,
  GradeId,
  HeroSkinId,
  PlayerProgress,
  Question,
  SubjectId,
  ThemeMode,
} from './types';
import { gradeToTier } from './config/subjects';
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
import { HomeView } from './components/HomeView';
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
    sfx.setVolume(loaded.volume);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = loaded.theme;
    }
    return loaded;
  });
  const [desktopSavePath, setDesktopSavePath] = useState<string | undefined>(undefined);
  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;

  // Start cleanly on the 3-step Play screen (Home tab is 1 click away!)
  const [view, setView] = useState<AppView>('hub');
  const [selection, setSelection] = useState<ActiveSelection>({
    subject: 'math',
    grade: 9,
    yearTier: 'y7-9',
    weakSpotOnly: false,
  });
  const [runSeed, setRunSeed] = useState(1);
  const [lastSession, setLastSession] = useState<GameSessionResult | null>(null);
  const [showDisclosure, setShowDisclosure] = useState(false);

  useEffect(() => {
    let active = true;
    void hydrateDesktopProgress(progressRef.current).then(({ progress: hydrated, savePath }) => {
      if (!active) return;
      progressRef.current = hydrated;
      setProgress(hydrated);
      sfx.setMuted(hydrated.muted);
      sfx.setVolume(hydrated.volume);
      document.documentElement.dataset.theme = hydrated.theme;
      if (savePath) setDesktopSavePath(savePath);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveProgress(progress);
    sfx.setMuted(progress.muted);
    sfx.setVolume(progress.volume);
    document.documentElement.dataset.theme = progress.theme;
  }, [progress]);

  const handleAnswerRecorded = useCallback(
    (
      questionId: string,
      isCorrect: boolean,
      sessionStreak: number,
      isProcedural = false,
      questionObj?: Question
    ) => {
      const res = recordAnswer(
        progressRef.current,
        questionId,
        isCorrect,
        sessionStreak,
        isProcedural,
        questionObj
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

  const handleLogDrillSession = useCallback((result: GameSessionResult) => {
    const next = recordSession(progressRef.current, result);
    progressRef.current = next;
    saveProgress(next);
    setProgress(next);
  }, []);

  const handleLaunchGame = (
    mode: GameModeId,
    weakSpotOnly = false,
    override?: { subject: SubjectId; grade: GradeId }
  ) => {
    sfx.click();
    const targetSubj = override?.subject ?? selection.subject;
    const targetGrade = override?.grade ?? selection.grade;
    setSelection({
      subject: targetSubj,
      grade: targetGrade,
      yearTier: gradeToTier(targetGrade),
      weakSpotOnly,
    });
    setProgress((prev) => ({
      ...prev,
      lastPlayed: { subject: targetSubj, grade: targetGrade, game: mode },
    }));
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

  const handleChangeVolume = (vol: number) => {
    setProgress((prev) => ({
      ...prev,
      volume: vol,
      muted: vol <= 0.005 ? true : false,
    }));
  };

  const handleChangeTheme = (theme: ThemeMode) => {
    sfx.click();
    setProgress((prev) => ({ ...prev, theme }));
  };

  const handleResetProgress = () => {
    const fresh: PlayerProgress = {
      ...createDefaultProgress(),
      muted: progressRef.current.muted,
      volume: progressRef.current.volume,
      theme: progressRef.current.theme,
    };
    progressRef.current = fresh;
    saveProgress(fresh);
    setProgress(fresh);
  };

  const activeResolved = resolveActivePool(
    selection.subject,
    selection.grade,
    selection.weakSpotOnly,
    progress
  );
  const weakSpotCount = getWeakSpotQuestions(BUILT_IN_QUESTIONS, progress).length;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--sf-bg)] text-[var(--sf-text)]">
      <Navbar
        view={view}
        coins={progress.coins}
        dailyStreak={progress.dailyStreak}
        muted={progress.muted}
        volume={progress.volume}
        theme={progress.theme}
        weakSpotCount={weakSpotCount}
        onNavigate={(next) => {
          sfx.click();
          setView(next);
        }}
        onToggleMute={handleToggleMute}
        onChangeVolume={handleChangeVolume}
        onChangeTheme={handleChangeTheme}
        onOpenDisclosure={() => {
          sfx.click();
          setShowDisclosure(true);
        }}
      />

      <main className="flex-1 overflow-hidden">
        {view === 'home' && (
          <HomeView
            progress={progress}
            onGoPlay={() => {
              sfx.click();
              setView('hub');
            }}
            onContinuePlaying={(subject, grade, game) =>
              handleLaunchGame(game, false, { subject, grade })
            }
            onOpenSkins={() => {
              sfx.click();
              setView('vault');
            }}
            onDrillWeakSpots={() => {
              sfx.click();
              setView('progress');
            }}
          />
        )}

        {view === 'hub' && (
          <HubView
            subject={selection.subject}
            grade={selection.grade}
            progress={progress}
            onSelectSubject={(subject) => {
              sfx.click();
              setSelection((p) => ({ ...p, subject, weakSpotOnly: false }));
            }}
            onSelectGrade={(grade: GradeId) => {
              sfx.click();
              setSelection((p) => ({
                ...p,
                grade,
                yearTier: gradeToTier(grade),
                weakSpotOnly: false,
              }));
            }}
            onLaunchGame={(mode, weakOnly) => handleLaunchGame(mode, weakOnly)}
            onOpenDisclosure={() => {
              sfx.click();
              setShowDisclosure(true);
            }}
          />
        )}

        {view === 'td-3d' && (
          <Td3DView
            key={`td-${runSeed}`}
            subject={selection.subject}
            grade={selection.grade}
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
            grade={selection.grade}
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
            grade={selection.grade}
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
            onAnswerRecorded={handleAnswerRecorded}
            onLogDrillSession={handleLogDrillSession}
          />
        )}

        {view === 'recap' && lastSession && (
          <StudyRecapView
            session={lastSession}
            onPlayAgain={() =>
              handleLaunchGame(
                lastSession.game === 'weak-drill' ? 'bossraid-3d' : lastSession.game,
                lastSession.weakSpotOnly
              )
            }
            onOpenVault={() => {
              sfx.click();
              setView('vault');
            }}
            onBackHub={() => setView('hub')}
          />
        )}
      </main>

      {showDisclosure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <div className="studio-card animate-pop w-full max-w-lg rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[var(--sf-text)]">
                Cosmo Hacks 2026 — AI Tools &amp; Credits Disclosure
              </h2>
              <button
                type="button"
                onClick={() => setShowDisclosure(false)}
                className="rounded-full p-1 text-[var(--sf-muted)] hover:bg-[var(--sf-surface-2)] hover:text-[var(--sf-text)] cursor-pointer"
                aria-label="Close disclosure"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-[var(--sf-muted)]">
              <p>
                <strong className="text-[var(--sf-text)]">Division &amp; Theme:</strong> Cosmo Hacks
                2026 — Middle &amp; High School Division · <em>Tech for Student &amp; Community Life</em>.
              </p>
              <p>
                <strong className="text-[var(--sf-text)]">Runtime AI:</strong> None. StudyFort 3D
                Desktop runs 100% offline inside Electron + Three.js WebGL with zero external
                servers, logins, or paid AI API keys.
              </p>
              <p>
                <strong className="text-[var(--sf-text)]">3D Asset Pipeline:</strong> All 24
                stylized 3D worlds, towers, props, heroes, and bosses were sculpted in{' '}
                <code>sculta</code> and multi-joint rigged &amp; animated in <code>bonedry</code>{' '}
                into local <code>.glb</code> bundles.
              </p>
              <p>
                <strong className="text-[var(--sf-text)]">Development Assistance:</strong> AI coding
                tools (Google Antigravity / Gemini) assisted during the official build period with
                Electron packaging, Three.js 3D engines, UI engineering, automated question
                verification, and drafting original Cambridge practice items. Direction, product
                design, reference art curation, testing, and final review were led by the student
                participant.
              </p>
              <p>
                <strong className="text-[var(--sf-text)]">Curriculum Disclaimer:</strong> Independent
                practice questions aligned with Cambridge Pathway syllabuses (Years 7–13); not
                affiliated with Cambridge Assessment International Education.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
