import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type {
  ActiveSelection,
  AppView,
  ChessSavedGame,
  DifficultyTierId,
  GameModeId,
  GameSessionResult,
  GradeId,
  HeroSkinId,
  PlayerProgress,
  Question,
  SessionActivityId,
  StandaloneGameId,
  SubjectId,
  ThemeMode,
} from './types';
import { gradeToTier } from './config/subjects';
import { BUILT_IN_QUESTIONS, resolveActivePool } from './data';
import {
  clearSessionHistory,
  createDefaultProgress,
  getWeakSpotQuestions,
  hydrateDesktopProgress,
  loadProgress,
  recordAnswer,
  recordSession,
  saveChessReviewRecord,
  saveProgress,
  unlockOrEquipSkin,
} from './utils/storage';
import { sfx } from './utils/audio';
import { Navbar, type MainTabId } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { HubView } from './components/HubView';
import { GamesView } from './components/GamesView';
import { ProgressView } from './components/ProgressView';
import { StudyRecapView } from './components/StudyRecapView';
import { QuickQuizView } from './components/QuickQuizView';
import { Td3DView } from './games/td-3d/Td3DView';
import { SkyTiles3DView } from './games/skytiles-3d/SkyTiles3DView';
import { BossRaid3DView } from './games/bossraid-3d/BossRaid3DView';
import { ChessView } from './games/chess/ChessView';
import { WordleView } from './games/wordle/WordleView';
import { VaultDefuse3DView } from './games/vault-defuse/VaultDefuse3DView';
import { LaserGolf3DView } from './games/laser-golf/LaserGolf3DView';
import { AlchemyLab3DView } from './games/alchemy/AlchemyLab3DView';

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

  // Open immediately on the studio-grade Live 3D Opening Showcase (`home`)
  const [view, setView] = useState<AppView>('home');
  const [quizSubTab, setQuizSubTab] = useState<'play' | 'skins'>('play');
  const [selection, setSelection] = useState<ActiveSelection>({
    subject: 'math',
    grade: 9,
    yearTier: 'y7-9',
    difficulty: 'medium',
    weakSpotOnly: false,
  });
  const [runSeed, setRunSeed] = useState(1);
  const [lastSession, setLastSession] = useState<GameSessionResult | null>(null);
  const [activeChessReview, setActiveChessReview] = useState<ChessSavedGame | null>(null);
  const [showDisclosure, setShowDisclosure] = useState(false);

  const hydrateFromDisk = useCallback(async () => {
    const { progress: hydrated, savePath } = await hydrateDesktopProgress(progressRef.current);
    progressRef.current = hydrated;
    setProgress(hydrated);
    sfx.setMuted(hydrated.muted);
    sfx.setVolume(hydrated.volume);
    document.documentElement.dataset.theme = hydrated.theme;
    if (savePath) setDesktopSavePath(savePath);
  }, []);

  useEffect(() => {
    void hydrateFromDisk();
  }, [hydrateFromDisk]);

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

  const handleLogPassiveSession = useCallback((result: GameSessionResult) => {
    const next = recordSession(progressRef.current, result);
    progressRef.current = next;
    saveProgress(next);
    setProgress(next);
  }, []);

  const handleSaveChessReview = useCallback((review: ChessSavedGame) => {
    const next = saveChessReviewRecord(progressRef.current, review);
    progressRef.current = next;
    saveProgress(next);
    setProgress(next);
  }, []);

  const handleWordleComplete = useCallback((won: boolean, session: GameSessionResult) => {
    const cur = progressRef.current;
    const prevW = cur.wordleStats;
    const nextStreak = won ? prevW.currentStreak + 1 : 0;
    const withWordle: PlayerProgress = {
      ...cur,
      wordleStats: {
        played: prevW.played + 1,
        won: prevW.won + (won ? 1 : 0),
        currentStreak: nextStreak,
        bestStreak: Math.max(prevW.bestStreak, nextStreak),
      },
    };
    const next = recordSession(withWordle, session);
    progressRef.current = next;
    saveProgress(next);
    setProgress(next);
  }, []);

  const handleUpdateAlchemy = useCallback(
    (discovered: string[], bonusXp = 0, bonusCoins = 0) => {
      const cur = progressRef.current;
      const next: PlayerProgress = {
        ...cur,
        alchemyDiscovered: discovered,
        xp: cur.xp + bonusXp,
        coins: cur.coins + bonusCoins,
        lastUpdated: Date.now(),
      };
      progressRef.current = next;
      saveProgress(next);
      setProgress(next);
    },
    []
  );

  const handleClearHistory = useCallback((modeFilter?: SessionActivityId | 'all') => {
    const next = clearSessionHistory(progressRef.current, modeFilter);
    progressRef.current = next;
    saveProgress(next);
    setProgress(next);
  }, []);

  const handleLaunchGame = (
    mode: GameModeId,
    weakSpotOnly = false,
    override?: { subject: SubjectId; grade: GradeId; difficulty?: DifficultyTierId }
  ) => {
    sfx.click();
    const targetSubj = override?.subject ?? selection.subject;
    const targetGrade = override?.grade ?? selection.grade;
    const targetDiff = override?.difficulty ?? selection.difficulty;
    setSelection({
      subject: targetSubj,
      grade: targetGrade,
      yearTier: gradeToTier(targetGrade),
      difficulty: targetDiff,
      weakSpotOnly,
    });
    setProgress((prev) => ({
      ...prev,
      lastPlayed: { subject: targetSubj, grade: targetGrade, game: mode, difficulty: targetDiff },
    }));
    setRunSeed((n) => n + 1);
    setView(mode);
  };

  const handleLaunchQuickQuiz = () => {
    sfx.click();
    setRunSeed((n) => n + 1);
    setView('quick-quiz');
  };

  const handleLaunchStandalone = (id: StandaloneGameId) => {
    sfx.click();
    if (id === 'chess') setActiveChessReview(null);
    setRunSeed((n) => n + 1);
    setView(id);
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

  const handleNavigateMain = (next: MainTabId) => {
    sfx.click();
    if (next === 'quiz') setQuizSubTab('play');
    setView(next);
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
        onNavigate={handleNavigateMain}
        onToggleMute={() => setProgress((prev) => ({ ...prev, muted: !prev.muted }))}
        onChangeVolume={(vol) =>
          setProgress((prev) => ({ ...prev, volume: vol, muted: vol <= 0.005 }))
        }
        onChangeTheme={(theme: ThemeMode) => {
          sfx.click();
          setProgress((prev) => ({ ...prev, theme }));
        }}
        onOpenDisclosure={() => {
          sfx.click();
          setShowDisclosure(true);
        }}
      />

      <main className="flex-1 overflow-hidden">
        {view === 'home' && (
          <HomeView
            progress={progress}
            onGoQuiz={(openSkins) => {
              sfx.click();
              setQuizSubTab(openSkins ? 'skins' : 'play');
              setView('quiz');
            }}
            onGoGames={() => {
              sfx.click();
              setView('games');
            }}
            onGoExperiment={() => {
              sfx.click();
              setView('experiment');
            }}
            onContinuePlaying={(subject, grade, game, difficulty) =>
              handleLaunchGame(game, false, { subject, grade, difficulty })
            }
            onDrillWeakSpots={() => {
              sfx.click();
              setView('progress');
            }}
            onOpenDisclosure={() => {
              sfx.click();
              setShowDisclosure(true);
            }}
          />
        )}

        {view === 'quiz' && (
          <HubView
            subject={selection.subject}
            grade={selection.grade}
            difficulty={selection.difficulty}
            subTab={quizSubTab}
            progress={progress}
            onChangeSubTab={(st) => {
              sfx.click();
              setQuizSubTab(st);
            }}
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
            onSelectDifficulty={(difficulty) => {
              sfx.click();
              setSelection((p) => ({ ...p, difficulty }));
            }}
            onLaunchQuickQuiz={handleLaunchQuickQuiz}
            onLaunchGame={(mode, weakOnly) => handleLaunchGame(mode, weakOnly)}
            onUnlockOrEquipSkin={handleUnlockOrEquipSkin}
            onOpenDisclosure={() => {
              sfx.click();
              setShowDisclosure(true);
            }}
          />
        )}

        {view === 'quick-quiz' && (
          <QuickQuizView
            key={`qq-${runSeed}`}
            subject={selection.subject}
            grade={selection.grade}
            difficulty={selection.difficulty}
            deckTitle={activeResolved.title}
            weakSpotOnly={selection.weakSpotOnly}
            pool={activeResolved.pool}
            progress={progress}
            onAnswerRecorded={handleAnswerRecorded}
            onComplete={handleSessionComplete}
            onCancel={() => setView('quiz')}
          />
        )}

        {view === 'td-3d' && (
          <Td3DView
            key={`td-${runSeed}`}
            subject={selection.subject}
            grade={selection.grade}
            difficulty={selection.difficulty}
            deckTitle={activeResolved.title}
            weakSpotOnly={selection.weakSpotOnly}
            pool={activeResolved.pool}
            progress={progress}
            onAnswerRecorded={handleAnswerRecorded}
            onComplete={handleSessionComplete}
            onExit={() => setView('quiz')}
          />
        )}

        {view === 'skytiles-3d' && (
          <SkyTiles3DView
            key={`sky-${runSeed}`}
            subject={selection.subject}
            grade={selection.grade}
            difficulty={selection.difficulty}
            deckTitle={activeResolved.title}
            weakSpotOnly={selection.weakSpotOnly}
            pool={activeResolved.pool}
            progress={progress}
            onAnswerRecorded={handleAnswerRecorded}
            onComplete={handleSessionComplete}
            onExit={() => setView('quiz')}
          />
        )}

        {view === 'bossraid-3d' && (
          <BossRaid3DView
            key={`raid-${runSeed}`}
            subject={selection.subject}
            grade={selection.grade}
            difficulty={selection.difficulty}
            deckTitle={activeResolved.title}
            weakSpotOnly={selection.weakSpotOnly}
            pool={activeResolved.pool}
            progress={progress}
            onAnswerRecorded={handleAnswerRecorded}
            onComplete={handleSessionComplete}
            onExit={() => setView('quiz')}
          />
        )}

        {view === 'games' && (
          <GamesView progress={progress} onLaunchGame={handleLaunchStandalone} />
        )}

        {view === 'chess' && (
          <ChessView
            key={`chess-${runSeed}`}
            progress={progress}
            initialReview={activeChessReview}
            onSaveReview={handleSaveChessReview}
            onLogSession={handleLogPassiveSession}
            onExit={() => {
              setActiveChessReview(null);
              setView('games');
            }}
          />
        )}

        {view === 'wordle' && (
          <WordleView
            key={`wordle-${runSeed}`}
            progress={progress}
            onWordleComplete={handleWordleComplete}
            onBack={() => setView('games')}
          />
        )}

        {view === 'vault-defuse' && (
          <VaultDefuse3DView
            key={`vault-${runSeed}`}
            onComplete={handleLogPassiveSession}
            onExit={() => setView('games')}
          />
        )}

        {view === 'laser-golf' && (
          <LaserGolf3DView
            key={`golf-${runSeed}`}
            onComplete={handleLogPassiveSession}
            onExit={() => setView('games')}
          />
        )}

        {view === 'experiment' && (
          <AlchemyLab3DView
            progress={progress}
            onUpdateDiscovered={handleUpdateAlchemy}
            onLogMilestone={handleLogPassiveSession}
          />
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
            onRefreshProgress={hydrateFromDisk}
            onClearHistory={handleClearHistory}
            onOpenChessReview={(rev) => {
              sfx.click();
              setActiveChessReview(rev);
              setRunSeed((n) => n + 1);
              setView('chess');
            }}
            onResetProgress={handleResetProgress}
            onPracticeWeakSpots={(mode) => handleLaunchGame(mode, true)}
            onAnswerRecorded={handleAnswerRecorded}
            onLogDrillSession={handleLogPassiveSession}
          />
        )}

        {view === 'recap' && lastSession && (
          <StudyRecapView
            session={lastSession}
            onPlayAgain={() => {
              if (lastSession.game === 'quick-quiz') {
                handleLaunchQuickQuiz();
              } else {
                const mode: GameModeId =
                  lastSession.game === 'td-3d' ||
                  lastSession.game === 'skytiles-3d' ||
                  lastSession.game === 'bossraid-3d'
                    ? lastSession.game
                    : 'bossraid-3d';
                handleLaunchGame(mode, lastSession.weakSpotOnly);
              }
            }}
            onOpenVault={() => {
              sfx.click();
              setQuizSubTab('skins');
              setView('quiz');
            }}
            onBackHub={() => setView('quiz')}
          />
        )}
      </main>

      {showDisclosure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="studio-card animate-pop w-full max-w-xl rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[var(--sf-text)]">
                Cosmo Hacks 2026 — AI Tools, Stockfish GPLv3 &amp; Credits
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
                2026 — Middle &amp; High School Division ·{' '}
                <em>Tech for Student &amp; Community Life</em>.
              </p>
              <p>
                <strong className="text-[var(--sf-text)]">100% Offline Runtime:</strong> Zero
                external servers, logins, or paid AI API keys. All Cambridge quizzes, 3D worlds,
                Wordle vocabulary, Science Alchemy combinations, and Stockfish chess analysis run
                locally on-device inside Electron + Three.js WebGL.
              </p>
              <p>
                <strong className="text-[var(--sf-text)]">Stockfish 19 Chess Engine (GPLv3):</strong>{' '}
                Unmodified <code>stockfish-19-lite-single.js</code> + <code>.wasm</code> Web Worker
                binaries are bundled separately under GNU GPLv3. Upstream source:{' '}
                <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
                  github.com/official-stockfish/Stockfish
                </span>{' '}
                &amp;{' '}
                <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
                  github.com/nmrugg/stockfish.js
                </span>
                .
              </p>
              <p>
                <strong className="text-[var(--sf-text)]">3D Asset Pipeline (27 Models):</strong> All
                stylized 3D maps, towers, cyber-briefcase, optics golf table &amp; brass cannon,
                alchemy workbench, heroes, enemies, and bosses were sculpted in <code>sculta</code>{' '}
                and multi-joint rigged &amp; animated in <code>bonedry</code> into local{' '}
                <code>.glb</code> bundles.
              </p>
              <p>
                <strong className="text-[var(--sf-text)]">Development Assistance:</strong> AI coding
                tools (Google Antigravity / Gemini) assisted during the official hackathon period
                with Electron packaging, Three.js engines, UI engineering, automated verification
                scripts, and drafting original practice content. Product vision, reference art
                direction, feature scope, testing, and final review were led by the student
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
