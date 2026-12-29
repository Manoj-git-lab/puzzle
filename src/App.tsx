import { useCallback, useEffect, useState } from 'react';
import { AmbientGlassBackground, Footer, Navbar, ToastStack } from './components/UI';
import { audioEngine } from './game/audio';
import { mergeLevelProgress } from './game/engine';
import { DAILY_CHALLENGE, getLevelById, getNextCampaignLevel, PUZZLE_LEVELS } from './game/levels';
import {
  clearPersistedState,
  computeNextStreak,
  DEFAULT_PROFILE,
  loadPersistedState,
  savePersistedState,
} from './game/storage';
import {
  AppSettings,
  PageRoute,
  PersistedState,
  PuzzleLevel,
  ScoreBreakdown,
  ToastMessage,
  UserProfile,
  VictorySnapshot,
} from './game/types';
import { AboutPage } from './pages/AboutPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { GameplayPage } from './pages/GameplayPage';
import { InstructionsPage } from './pages/InstructionsPage';
import { LandingPage } from './pages/LandingPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LevelsPage } from './pages/LevelsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { VictoryPage } from './pages/VictoryPage';

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [route, setRoute] = useState<PageRoute>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'play';
    }
    return 'landing';
  });
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [activeLevelId, setActiveLevelId] = useState<string>('lvl-1');
  const [victorySnapshot, setVictorySnapshot] = useState<VictorySnapshot | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist every state change cleanly
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Sync Tailwind v4 `.dark` class, motion preference, and audio engine
  useEffect(() => {
    const html = document.documentElement;
    if (state.settings.theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    html.classList.remove('reduce-motion', 'force-motion');
    if (state.settings.motion === 'reduced') html.classList.add('reduce-motion');
    if (state.settings.motion === 'full') html.classList.add('force-motion');

    audioEngine.setSoundEnabled(state.settings.soundEnabled);
    audioEngine.setAmbientEnabled(state.settings.musicEnabled);
  }, [state.settings]);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback(
    (next: PageRoute, opts?: { authMode?: 'login' | 'signup'; levelId?: string }) => {
      if (opts?.authMode) setAuthMode(opts.authMode);
      if (opts?.levelId) setActiveLevelId(opts.levelId);
      setRoute(next);
      setState((prev) => ({
        ...prev,
        visitedPages: prev.visitedPages.includes(next)
          ? prev.visitedPages
          : [...prev.visitedPages, next],
      }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const playLevel = useCallback(
    (levelId: string) => {
      const target = getLevelById(levelId);
      if (!target) return;
      if (!target.isDaily && !target.isTutorial && !state.unlockedLevelNumbers.includes(target.number)) {
        notify('warning', `Complete Level ${target.number - 1} to unlock ${target.title}.`);
        return;
      }
      setActiveLevelId(target.id);
      setRoute('play');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [state.unlockedLevelNumbers, notify]
  );

  const handleCompleteLevel = useCallback(
    ({
      level,
      path,
      breakdown,
      movesUsed,
      timeTaken,
      hintsUsed,
    }: {
      level: PuzzleLevel;
      path: string[];
      breakdown: ScoreBreakdown;
      movesUsed: number;
      timeTaken: number;
      hintsUsed: number;
    }) => {
      const nextCampaign = level.isDaily ? null : getNextCampaignLevel(level.id);
      const { updated, isNewBest } = mergeLevelProgress(
        state.progress[level.id],
        breakdown.totalScore,
        movesUsed,
        timeTaken,
        breakdown.stars
      );
      const streak = computeNextStreak(state.profile.lastPlayedDate, state.profile.streakDays);

      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          streakDays: streak.streakDays,
          lastPlayedDate: streak.lastPlayedDate,
        },
        progress: {
          ...prev.progress,
          [level.id]: updated,
        },
        unlockedLevelNumbers:
          nextCampaign && !prev.unlockedLevelNumbers.includes(nextCampaign.number)
            ? [...prev.unlockedLevelNumbers, nextCampaign.number]
            : prev.unlockedLevelNumbers,
        history: [
          {
            id: `run-${Date.now()}`,
            levelId: level.id,
            levelNumber: level.number,
            levelTitle: level.title,
            difficulty: level.difficulty,
            score: breakdown.totalScore,
            moves: movesUsed,
            parMoves: level.parMoves,
            timeSeconds: timeTaken,
            hintsUsed,
            stars: breakdown.stars,
            completedAt: new Date().toISOString(),
          },
          ...prev.history,
        ].slice(0, 50),
      }));

      setVictorySnapshot({
        levelId: level.id,
        levelNumber: level.number,
        levelTitle: level.title,
        difficulty: level.difficulty,
        breakdown,
        movesUsed,
        parMoves: level.parMoves,
        timeTaken,
        hintsUsed,
        isNewBest,
        unlockedNextLevel: nextCampaign,
        path,
      });
      setRoute('victory');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [state.progress, state.profile.lastPlayedDate, state.profile.streakDays]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...patch,
      },
    }));
  }, []);

  const activeLevel = getLevelById(activeLevelId) ?? PUZZLE_LEVELS[0];
  const unlockedLevelIds = [
    ...PUZZLE_LEVELS.filter((l) => state.unlockedLevelNumbers.includes(l.number)).map((l) => l.id),
    DAILY_CHALLENGE.id,
  ];

  const showFooter = route !== 'play' && route !== 'auth';

  return (
    <div className="relative min-h-screen flex flex-col text-[#102447] dark:text-[#F5F7FF] transition-colors duration-300">
      <AmbientGlassBackground />
      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        profile={state.profile}
        language={state.settings.language}
      />

      <div key={route} className="flex-1 animate-rr-page-enter">
        {route === 'landing' && (
          <LandingPage
            onNavigate={navigate}
            onPlayLevel={playLevel}
            progress={state.progress}
            unlockedNumbers={state.unlockedLevelNumbers}
          />
        )}

        {route === 'auth' && (
          <AuthPage
            initialMode={authMode}
            registeredAccounts={state.registeredAccounts}
            onNavigate={navigate}
            onGuestMode={() => {
              updateProfile({ isGuest: true, isAuthenticated: false, username: 'Guest Pathfinder' });
              notify('info', 'Continuing in Guest Mode.');
              navigate('dashboard');
            }}
            onLoginSuccess={(profilePatch, registerNew) => {
              setState((prev) => ({
                ...prev,
                profile: { ...prev.profile, ...profilePatch },
                registeredAccounts: registerNew
                  ? [...prev.registeredAccounts, registerNew]
                  : prev.registeredAccounts,
              }));
              notify('success', `Welcome, ${profilePatch.username ?? 'Pathfinder'}!`);
              navigate('dashboard');
            }}
          />
        )}

        {route === 'dashboard' && (
          <DashboardPage state={state} onNavigate={navigate} onPlayLevel={playLevel} />
        )}

        {route === 'levels' && (
          <LevelsPage
            progress={state.progress}
            unlockedNumbers={state.unlockedLevelNumbers}
            onPlayLevel={playLevel}
          />
        )}

        {route === 'play' && (
          <GameplayPage
            level={activeLevel}
            levelProgress={state.progress[activeLevel.id]}
            settings={state.settings}
            onToggleSound={() => updateSettings({ soundEnabled: !state.settings.soundEnabled })}
            onComplete={handleCompleteLevel}
            onHintUsed={() =>
              setState((prev) => ({ ...prev, hintsTotalUsed: prev.hintsTotalUsed + 1 }))
            }
            onNavigate={navigate}
            onNotify={notify}
            unlockedLevelIds={unlockedLevelIds}
            allCampaignLevels={PUZZLE_LEVELS}
            onSwitchLevel={playLevel}
          />
        )}

        {route === 'instructions' && (
          <InstructionsPage
            onNavigate={navigate}
            tutorialCompleted={state.tutorialCompleted}
            onTutorialComplete={() => {
              setState((prev) => ({ ...prev, tutorialCompleted: true }));
              notify('success', 'Training Relay cleared! Ready for the campaign.');
            }}
          />
        )}

        {route === 'victory' && (
          <VictoryPage
            snapshot={victorySnapshot}
            onNavigate={navigate}
            onPlayLevel={playLevel}
          />
        )}

        {route === 'achievements' && <AchievementsPage state={state} />}

        {route === 'leaderboard' && <LeaderboardPage state={state} onNavigate={navigate} />}

        {route === 'profile' && (
          <ProfilePage state={state} onUpdateProfile={updateProfile} onNotify={notify} />
        )}

        {route === 'settings' && (
          <SettingsPage
            settings={state.settings}
            profile={state.profile}
            onUpdateSettings={updateSettings}
            onNavigate={navigate}
            onSignOut={() => {
              updateProfile({ ...DEFAULT_PROFILE });
              notify('info', 'Signed out to Guest Mode.');
              navigate('landing');
            }}
            onResetAllProgress={() => {
              const fresh = clearPersistedState();
              setState(fresh);
              setVictorySnapshot(null);
              notify('info', 'All local progress has been reset.');
              navigate('landing');
            }}
          />
        )}

        {route === 'about' && <AboutPage onNotify={notify} />}
      </div>

      {showFooter && <Footer onNavigate={navigate} />}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
