import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { User as FirebaseUser, onAuthStateChanged, signOut } from 'firebase/auth';
import { PathDrawingLoader, useGlobalButtonRipple, usePageVisibilityPause } from './components/effects/Motion';
import { PlayGateModal } from './components/modals/PlayGateModal';
import { AmbientGlassBackground, Footer, Navbar, ToastStack } from './components/UI';
import { auth, formatFirebaseErrorMessage, testConnection } from './lib/firebase';
import { useOnlineStatus } from './lib/useOnlineStatus';
import { RefreshCw, WifiOff, X } from 'lucide-react';
import {
  applyVerifiedRuns,
  loadCloudAccount,
  RouteVerificationPayload,
  syncVerifiedAccountToFirestore,
  verifyRoutesOnServer,
} from './lib/cloudSync';
import { getAnimalStory } from './game/animalStories';
import { audioEngine } from './game/audio';
import { mergeLevelProgress } from './game/engine';
import {
  computeContiguousUnlockedNumbers,
  DAILY_CHALLENGE,
  getDailyBonusLevel,
  getLevelById,
  getNextCampaignLevel,
  getNextUnfinishedLevel,
  isLevelUnlocked,
  PUZZLE_LEVELS,
} from './game/levels';
import {
  clearGuestProgressSnapshot,
  clearPersistedState,
  computeNextStreak,
  createInitialState,
  DEFAULT_PROFILE,
  loadGuestActive,
  loadGuestProgressSnapshot,
  loadPersistedState,
  loadVerifiedAccountSnapshot,
  saveGuestActive,
  saveGuestProgressSnapshot,
  savePersistedState,
  saveVerifiedAccountSnapshot,
} from './game/storage';
import {
  AppSettings,
  PageRoute,
  PendingPlayTarget,
  PersistedState,
  PuzzleLevel,
  ScoreBreakdown,
  ToastMessage,
  UserProfile,
  VictorySnapshot,
} from './game/types';
import { lazyWithRetry } from './lib/lazyWithRetry';
import { LandingPage } from './pages/LandingPage';

// Lazy-load secondary pages and the story intro with retry/reload recovery for stale chunks
const CinematicIntro = lazyWithRetry(() =>
  import('./components/modals/CinematicIntro').then((m) => ({ default: m.CinematicIntro }))
);
const AboutPage = lazyWithRetry(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const AchievementsPage = lazyWithRetry(() =>
  import('./pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage }))
);
const AuthPage = lazyWithRetry(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const DashboardPage = lazyWithRetry(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const GameplayPage = lazyWithRetry(() =>
  import('./pages/GameplayPage').then((m) => ({ default: m.GameplayPage }))
);
const InstructionsPage = lazyWithRetry(() =>
  import('./pages/InstructionsPage').then((m) => ({ default: m.InstructionsPage }))
);
const LeaderboardPage = lazyWithRetry(() =>
  import('./pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage }))
);
const LevelsPage = lazyWithRetry(() =>
  import('./pages/LevelsPage').then((m) => ({ default: m.LevelsPage }))
);
const ProfilePage = lazyWithRetry(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SettingsPage = lazyWithRetry(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const VictoryPage = lazyWithRetry(() =>
  import('./pages/VictoryPage').then((m) => ({ default: m.VictoryPage }))
);

const INTRO_SEEN_KEY = 'routeriddle_intro_seen_v1';

function parseDirectGameTarget(): PendingPlayTarget | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash.toLowerCase();
  const pathname = window.location.pathname.toLowerCase();

  const levelParam = params.get('level');
  if (levelParam) {
    if (levelParam === 'daily-1' || levelParam === 'daily-bonus' || levelParam === 'daily') {
      return { kind: 'daily' };
    }
    if (getLevelById(levelParam)) {
      return { kind: 'level', levelId: levelParam };
    }
    return { kind: 'next' };
  }

  if (pathname.startsWith('/play/')) {
    const slug = pathname.replace('/play/', '').split('/')[0];
    if (slug === 'daily-1' || slug === 'daily-bonus' || slug === 'daily') {
      return { kind: 'daily' };
    }
    if (slug && getLevelById(slug)) {
      return { kind: 'level', levelId: slug };
    }
    return { kind: 'next' };
  }

  if (
    params.get('autostart') === '1' ||
    params.get('page') === 'play' ||
    pathname === '/play' ||
    hash === '#play' ||
    hash.startsWith('#/play')
  ) {
    return { kind: 'next' };
  }

  if (hash.startsWith('#level=')) {
    const slug = hash.slice('#level='.length);
    if (slug === 'daily-1' || slug === 'daily-bonus' || slug === 'daily') {
      return { kind: 'daily' };
    }
    if (getLevelById(slug)) return { kind: 'level', levelId: slug };
  }

  return null;
}

function describeTarget(target: PendingPlayTarget | null): string | undefined {
  if (!target) return undefined;
  if (target.kind === 'practice') return 'the practice board';
  if (target.kind === 'next') return 'your next unfinished level';
  if (target.kind === 'daily') return 'Daily Bonus';
  const lvl = getLevelById(target.levelId);
  if (!lvl) return 'the level';
  if (lvl.isDaily) return 'Daily Bonus';
  const story = getAnimalStory(lvl);
  return `Level ${lvl.number}: ${story?.introTitle || lvl.title}`;
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [guestActive, setGuestActive] = useState<boolean>(() => loadGuestActive());
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [route, setRoute] = useState<PageRoute>('landing');
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const direct = parseDirectGameTarget();
    if (direct) return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('intro') === '0') return false;
    if (params.get('intro') === '1') return true;
    try {
      return window.localStorage.getItem(INTRO_SEEN_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [activeLevelId, setActiveLevelId] = useState<string>('lvl-1');
  const [victorySnapshot, setVictorySnapshot] = useState<VictorySnapshot | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Play Gate & connectivity state
  const isOnline = useOnlineStatus();
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [retryingSync, setRetryingSync] = useState(false);
  const [playGateOpen, setPlayGateOpen] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<PendingPlayTarget | null>(null);
  const directTargetHandledRef = useRef(false);
  const stateRef = useRef(state);
  const guestActiveRef = useRef(guestActive);
  const migratingUidRef = useRef<string | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    guestActiveRef.current = guestActive;
  }, [guestActive]);

  const hasPlayAccess = state.profile.isAuthenticated || guestActive;

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleRetryCloudSync = useCallback(async () => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser || !isOnline) return;
    setRetryingSync(true);
    try {
      const cloud = await loadCloudAccount(firebaseUser, {
        onError: (err) => {
          throw err;
        },
      });
      if (cloud?.progress) {
        setState((prev) => ({
          ...prev,
          progress: { ...cloud.progress, ...prev.progress },
          unlockedLevelNumbers: computeContiguousUnlockedNumbers({
            ...cloud.progress,
            ...prev.progress,
          }),
        }));
      }
      if (firebaseUser.emailVerified) {
        await syncVerifiedAccountToFirestore(firebaseUser, stateRef.current, true);
      }
      setCloudSyncError(null);
      notify('success', 'Cloud progress synced.');
    } catch (err) {
      setCloudSyncError(formatFirebaseErrorMessage(err, isOnline));
    } finally {
      setRetryingSync(false);
    }
  }, [isOnline, notify]);

  useEffect(() => {
    if (isOnline && cloudSyncError && auth.currentUser) {
      setCloudSyncError(null);
    }
  }, [isOnline]);

  const dismissIntro = useCallback((destination?: PageRoute) => {
    audioEngine.stopIntroSoundscape();
    try {
      window.localStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore localStorage errors
    }
    setShowIntro(false);
    if (destination) {
      setRoute(destination);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  // Lock background scroll cleanly while the full-viewport opening plays
  useEffect(() => {
    if (!showIntro) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [showIntro]);

  // Execute a pending play target immediately after login, sign-up, or Play as Guest.
  const goToTarget = useCallback(
    (
      target: PendingPlayTarget,
      unlockedList: number[],
      progressMap: PersistedState['progress']
    ) => {
      const safeUnlocked = computeContiguousUnlockedNumbers(progressMap);
      const effectiveUnlocked =
        unlockedList.length > 0 && unlockedList.every((n) => safeUnlocked.includes(n))
          ? safeUnlocked
          : safeUnlocked;

      if (target.kind === 'practice') {
        setRoute('instructions');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (target.kind === 'next') {
        const nextLvl = getNextUnfinishedLevel(progressMap, effectiveUnlocked);
        setActiveLevelId(nextLvl.id);
        setRoute('play');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (target.kind === 'daily') {
        const dailyLvl = getDailyBonusLevel(effectiveUnlocked);
        setActiveLevelId(dailyLvl.id);
        setRoute('play');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const lvl = getLevelById(target.levelId);
      if (!lvl) {
        const nextLvl = getNextUnfinishedLevel(progressMap, effectiveUnlocked);
        setActiveLevelId(nextLvl.id);
        setRoute('play');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (lvl.isDaily) {
        const dailyLvl = getDailyBonusLevel(effectiveUnlocked);
        setActiveLevelId(dailyLvl.id);
        setRoute('play');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (!isLevelUnlocked(lvl, effectiveUnlocked)) {
        const fallback = getNextUnfinishedLevel(progressMap, effectiveUnlocked);
        notify(
          'warning',
          `Complete Level ${lvl.number - 1} to unlock Level ${lvl.number}. Taking you to Level ${fallback.number}.`
        );
        setActiveLevelId(fallback.id);
        setRoute('play');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setActiveLevelId(lvl.id);
      setRoute('play');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [notify]
  );

  // Move any guest runs to the signed-in account after re-checking routes and level order on the server.
  const migrateGuestProgressIfNeeded = useCallback(
    async (firebaseUser: FirebaseUser, baseState: PersistedState): Promise<PersistedState> => {
      const snapshot = loadGuestProgressSnapshot();
      const guestRunsSource = snapshot?.history ?? [];
      const verifiableRuns: RouteVerificationPayload[] = [...guestRunsSource]
        .filter((h) => ((Array.isArray(h.path) && h.path.length > 0) || Boolean(h.connectPaths)) && !h.verified)
        .sort((a, b) => a.levelNumber - b.levelNumber)
        .map((h) => ({
          levelId: h.levelId,
          path: h.path ?? [],
          connectPaths: h.connectPaths,
          timeSeconds: h.timeSeconds,
          hintsUsed: h.hintsUsed,
          completedAt: h.completedAt,
        }));

      let mergedState = baseState;

      if (verifiableRuns.length > 0) {
        try {
          const verified = await verifyRoutesOnServer(firebaseUser, verifiableRuns);
          if (verified.verifiedRuns.length > 0) {
            const applied = applyVerifiedRuns(
              mergedState.progress,
              mergedState.unlockedLevelNumbers,
              mergedState.history,
              verified.verifiedRuns
            );
            mergedState = {
              ...mergedState,
              progress: applied.progress,
              unlockedLevelNumbers: applied.unlockedLevelNumbers,
              history: applied.history.map((h) => ({ ...h, verified: true })),
              hintsTotalUsed: mergedState.hintsTotalUsed + (snapshot?.hintsTotalUsed ?? 0),
              tutorialCompleted: mergedState.tutorialCompleted || Boolean(snapshot?.tutorialCompleted),
            };
          }
          saveVerifiedAccountSnapshot(firebaseUser.uid, {
            progress: mergedState.progress,
            unlockedLevelNumbers: mergedState.unlockedLevelNumbers,
            history: mergedState.history,
            hintsTotalUsed: mergedState.hintsTotalUsed,
            tutorialCompleted: mergedState.tutorialCompleted,
          });
          const syncRes = await syncVerifiedAccountToFirestore(firebaseUser, mergedState, true);
          const skippedCount = verified.rejected.length;
          if (syncRes.needsVerification) {
            notify(
              'info',
              `Guest progress verified and moved! Verify your email to appear on the global leaderboard.${skippedCount > 0 ? ` (${skippedCount} skipped run${skippedCount === 1 ? '' : 's'} not imported.)` : ''}`
            );
          } else {
            notify(
              'success',
              `Moved ${verified.verifiedRuns.length} verified guest run${verified.verifiedRuns.length === 1 ? '' : 's'} to your account!${skippedCount > 0 ? ` (${skippedCount} invalid or out-of-order run${skippedCount === 1 ? '' : 's'} skipped.)` : ''}`
            );
          }
        } catch (err) {
          console.error('Guest migration failed:', err);
          notify('warning', 'Signed in, but could not re-check guest runs right now.');
        } finally {
          clearGuestProgressSnapshot();
        }
      } else if (snapshot) {
        clearGuestProgressSnapshot();
      }

      return mergedState;
    },
    [notify]
  );

  // Startup Firestore connectivity check & live Firebase Auth state sync (keeps users signed in after refresh).
  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        if (migratingUidRef.current === firebaseUser.uid) {
          setAuthReady(true);
          return;
        }
        migratingUidRef.current = firebaseUser.uid;
        try {
          const cloud = await loadCloudAccount(firebaseUser, {
            onError: (err) => {
              setCloudSyncError(formatFirebaseErrorMessage(err, navigator.onLine));
            },
          });
          const current = stateRef.current;
          const profile: UserProfile = {
            ...current.profile,
            ...(cloud?.profile ?? {}),
            id: firebaseUser.uid,
            username:
              cloud?.profile?.username ||
              firebaseUser.displayName ||
              firebaseUser.email?.split('@')[0] ||
              'Pathfinder',
            email: firebaseUser.email || '',
            isGuest: false,
            isAuthenticated: true,
          };

          const cachedVerified = loadVerifiedAccountSnapshot(firebaseUser.uid);
          const mergedProgress = cloud?.progress ?? cachedVerified?.progress ?? {};
          let nextState: PersistedState = {
            ...current,
            profile,
            progress: mergedProgress,
            unlockedLevelNumbers: computeContiguousUnlockedNumbers(mergedProgress),
            history: cloud ? current.history : (cachedVerified?.history ?? current.history),
          };

          if (loadGuestProgressSnapshot()?.history?.length) {
            nextState = await migrateGuestProgressIfNeeded(firebaseUser, nextState);
          } else if (!cloud && firebaseUser.emailVerified) {
            void syncVerifiedAccountToFirestore(firebaseUser, nextState, false)
              .then(() => setCloudSyncError(null))
              .catch((err) => {
                setCloudSyncError(formatFirebaseErrorMessage(err, navigator.onLine));
              });
          }

          saveGuestActive(false);
          setGuestActive(false);
          setState(nextState);
        } finally {
          migratingUidRef.current = null;
          setAuthReady(true);
        }
      } else {
        setState((prev) =>
          prev.profile.isAuthenticated ? { ...prev, profile: { ...DEFAULT_PROFILE } } : prev
        );
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [migrateGuestProgressIfNeeded]);

  // Handle direct game links (e.g., ?autostart=1, ?level=lvl-3, #play, /play) once auth state is known.
  useEffect(() => {
    if (!authReady || directTargetHandledRef.current) return;
    directTargetHandledRef.current = true;
    const direct = parseDirectGameTarget();
    if (!direct) return;

    if (state.profile.isAuthenticated || guestActive) {
      goToTarget(direct, state.unlockedLevelNumbers, state.progress);
    } else {
      setPendingTarget(direct);
      setPlayGateOpen(true);
      setRoute('landing');
    }
  }, [authReady, state.profile.isAuthenticated, guestActive, state.unlockedLevelNumbers, state.progress, goToTarget]);

  // Persist every state change cleanly (never stores passwords).
  useEffect(() => {
    savePersistedState(state);
    if (guestActive && !state.profile.isAuthenticated) {
      saveGuestProgressSnapshot({
        progress: state.progress,
        unlockedLevelNumbers: state.unlockedLevelNumbers,
        history: state.history,
        hintsTotalUsed: state.hintsTotalUsed,
        tutorialCompleted: state.tutorialCompleted,
      });
    }
  }, [state, guestActive]);

  // Sync Tailwind v4 `.dark` class, motion preference, and audio engine
  useEffect(() => {
    const html = document.documentElement;
    if (state.settings.theme === 'dark') {
      html.classList.add('dark');
      html.style.colorScheme = 'dark';
    } else {
      html.classList.remove('dark');
      html.style.colorScheme = 'light';
    }
    html.classList.remove('reduce-motion', 'force-motion');
    if (state.settings.motion === 'reduced') html.classList.add('reduce-motion');
    else html.classList.add('force-motion');

    audioEngine.setSoundEnabled(state.settings.soundEnabled);
    audioEngine.setAmbientEnabled(state.settings.musicEnabled);
  }, [state.settings]);

  // Central play gate for all level entries.
  const requestPlayLevel = useCallback(
    (levelId: string) => {
      if (levelId === DAILY_CHALLENGE.id || levelId === 'daily-bonus') {
        if (!hasPlayAccess) {
          setPendingTarget({ kind: 'daily' });
          setPlayGateOpen(true);
          return;
        }
        const dailyLvl = getDailyBonusLevel(state.unlockedLevelNumbers);
        setActiveLevelId(dailyLvl.id);
        setRoute('play');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const target = getLevelById(levelId);
      if (!target) return;

      if (!hasPlayAccess) {
        setPendingTarget({ kind: 'level', levelId: target.id });
        setPlayGateOpen(true);
        return;
      }

      if (!isLevelUnlocked(target, state.unlockedLevelNumbers)) {
        notify('warning', `Complete Level ${target.number - 1} to unlock Level ${target.number}.`);
        return;
      }

      setActiveLevelId(target.id);
      setRoute('play');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [hasPlayAccess, state.unlockedLevelNumbers, notify]
  );

  const requestStartPlaying = useCallback(() => {
    if (!hasPlayAccess) {
      setPendingTarget({ kind: 'next' });
      setPlayGateOpen(true);
      return;
    }
    const nextLvl = getNextUnfinishedLevel(state.progress, state.unlockedLevelNumbers);
    setActiveLevelId(nextLvl.id);
    setRoute('play');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [hasPlayAccess, state.progress, state.unlockedLevelNumbers]);

  const requestDailyBonus = useCallback(() => {
    if (!hasPlayAccess) {
      setPendingTarget({ kind: 'daily' });
      setPlayGateOpen(true);
      return;
    }
    const dailyLvl = getDailyBonusLevel(state.unlockedLevelNumbers);
    setActiveLevelId(dailyLvl.id);
    setRoute('play');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [hasPlayAccess, state.unlockedLevelNumbers]);

  const requestPracticePlay = useCallback(() => {
    if (!hasPlayAccess) {
      setPendingTarget({ kind: 'practice' });
      setPlayGateOpen(true);
    }
  }, [hasPlayAccess]);

  const navigate = useCallback(
    (next: PageRoute, opts?: { authMode?: 'login' | 'signup'; levelId?: string }) => {
      if (next === 'play') {
        requestPlayLevel(opts?.levelId ?? activeLevelId);
        return;
      }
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
    [requestPlayLevel, activeLevelId]
  );

  const handleClosePlayGate = useCallback(() => {
    setPlayGateOpen(false);
    setPendingTarget(null);
  }, []);

  const handleChooseGuest = useCallback(() => {
    const target = pendingTarget;
    setPlayGateOpen(false);
    saveGuestActive(true);
    setGuestActive(true);
    const snapshot = loadGuestProgressSnapshot();
    const nextProgress = snapshot?.progress ?? {};
    const nextUnlocked = computeContiguousUnlockedNumbers(nextProgress);

    setState((prev) => ({
      ...prev,
      profile: {
        ...DEFAULT_PROFILE,
        id: 'guest-local',
        username: 'Guest Pathfinder',
        isGuest: true,
        isAuthenticated: false,
      },
      progress: nextProgress,
      unlockedLevelNumbers: nextUnlocked,
      history: snapshot?.history ?? [],
      hintsTotalUsed: snapshot?.hintsTotalUsed ?? 0,
      tutorialCompleted: snapshot?.tutorialCompleted ?? false,
    }));

    notify('info', 'Guest progress is saved only in this browser and does not appear on the global leaderboard.');

    if (target) {
      setPendingTarget(null);
      goToTarget(target, nextUnlocked, nextProgress);
    } else {
      navigate('dashboard');
    }
  }, [pendingTarget, goToTarget, navigate, notify]);

  const handleAuthSuccess = useCallback(
    async (firebaseUser: FirebaseUser, profilePatch: Partial<UserProfile>, _isNewSignUp: boolean) => {
      migratingUidRef.current = firebaseUser.uid;
      try {
        const target = pendingTarget;
        const cloud = await loadCloudAccount(firebaseUser, {
          onError: (err) => {
            setCloudSyncError(formatFirebaseErrorMessage(err, navigator.onLine));
          },
        });
        const current = stateRef.current;

        const cachedVerified = loadVerifiedAccountSnapshot(firebaseUser.uid);
        const mergedProgress = cloud?.progress ?? cachedVerified?.progress ?? {};
        let nextState: PersistedState = {
          ...current,
          profile: {
            ...current.profile,
            ...(cloud?.profile ?? {}),
            ...profilePatch,
            id: firebaseUser.uid,
            email: firebaseUser.email || profilePatch.email || '',
            isGuest: false,
            isAuthenticated: true,
          },
          progress: mergedProgress,
          unlockedLevelNumbers: computeContiguousUnlockedNumbers(mergedProgress),
          history: cloud ? current.history : (cachedVerified?.history ?? current.history),
        };

        const hadGuestSnapshot = Boolean(loadGuestProgressSnapshot()?.history?.length);
        if (hadGuestSnapshot) {
          nextState = await migrateGuestProgressIfNeeded(firebaseUser, nextState);
        } else if (firebaseUser.emailVerified) {
          void syncVerifiedAccountToFirestore(firebaseUser, nextState, false)
            .then(() => setCloudSyncError(null))
            .catch((err) => {
              setCloudSyncError(formatFirebaseErrorMessage(err, navigator.onLine));
            });
        }

        saveGuestActive(false);
        setGuestActive(false);
        setState(nextState);

        if (!hadGuestSnapshot) {
          notify('success', `Welcome, ${nextState.profile.username}!`);
        }

        if (target) {
          setPendingTarget(null);
          goToTarget(target, nextState.unlockedLevelNumbers, nextState.progress);
        } else {
          setRoute('dashboard');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } finally {
        migratingUidRef.current = null;
      }
    },
    [pendingTarget, migrateGuestProgressIfNeeded, goToTarget, notify]
  );

  const handleLogOut = useCallback(() => {
    const keepSettings = stateRef.current.settings;
    void signOut(auth)
      .catch(() => {})
      .finally(() => {
        saveGuestActive(false);
        setGuestActive(false);
        setPendingTarget(null);
        setPlayGateOpen(false);
        setVictorySnapshot(null);
        const fresh = createInitialState();
        setState({ ...fresh, settings: keepSettings });
        notify('info', 'You have been logged out.');
        setRoute('landing');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
  }, [notify]);

  const handleCompleteLevel = useCallback(
    ({
      level,
      path,
      connectPaths,
      breakdown,
      movesUsed,
      timeTaken,
      hintsUsed,
    }: {
      level: PuzzleLevel;
      path: string[];
      connectPaths?: Record<string, string[]>;
      breakdown: ScoreBreakdown;
      movesUsed: number;
      timeTaken: number;
      hintsUsed: number;
    }) => {
      const completedAt = new Date().toISOString();
      const nextCampaign = level.isDaily ? null : getNextCampaignLevel(level.id);
      const current = stateRef.current;
      const { updated, isNewBest } = mergeLevelProgress(
        current.progress[level.id],
        breakdown.totalScore,
        movesUsed,
        timeTaken,
        breakdown.stars
      );
      const streak = computeNextStreak(current.profile.lastPlayedDate, current.profile.streakDays);

      const newHistoryEntry = {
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
        completedAt,
        path: [...path],
        ...(connectPaths ? { connectPaths } : {}),
        verified: false,
      };

      const optimisticNextState: PersistedState = {
        ...current,
        profile: {
          ...current.profile,
          streakDays: streak.streakDays,
          lastPlayedDate: streak.lastPlayedDate,
        },
        progress: {
          ...current.progress,
          [level.id]: updated,
        },
        unlockedLevelNumbers:
          nextCampaign && !current.unlockedLevelNumbers.includes(nextCampaign.number)
            ? [...current.unlockedLevelNumbers, nextCampaign.number]
            : current.unlockedLevelNumbers,
        history: [newHistoryEntry, ...current.history].slice(0, 60),
      };

      const updatedUnlocked = computeContiguousUnlockedNumbers(optimisticNextState.progress);
      optimisticNextState.unlockedLevelNumbers = updatedUnlocked;

      setState(optimisticNextState);

      // For signed-in players, verify the route and sequential level chain on the server before updating the global leaderboard.
      const firebaseUser = auth.currentUser;
      if (firebaseUser && current.profile.isAuthenticated) {
        const bestProofByLevel = new Map<string, RouteVerificationPayload>();
        for (const h of current.history) {
          if (h.levelNumber >= level.number) continue;
          if (!bestProofByLevel.has(h.levelId) && ((Array.isArray(h.path) && h.path.length > 0) || h.connectPaths)) {
            bestProofByLevel.set(h.levelId, {
              levelId: h.levelId,
              path: h.path ?? [],
              ...(h.connectPaths ? { connectPaths: h.connectPaths } : {}),
              timeSeconds: h.timeSeconds,
              hintsUsed: h.hintsUsed,
              completedAt: h.completedAt,
            });
          }
        }
        const proofChain: RouteVerificationPayload[] = [
          ...Array.from(bestProofByLevel.values()),
          {
            levelId: level.id,
            path,
            ...(connectPaths ? { connectPaths } : {}),
            timeSeconds: timeTaken,
            hintsUsed,
            completedAt,
          },
        ];

        void verifyRoutesOnServer(firebaseUser, proofChain)
          .then(async (res) => {
            if (res.verifiedRuns.length === 0) return;
            const applied = applyVerifiedRuns(
              current.progress,
              res.unlockedLevelNumbers,
              current.history,
              res.verifiedRuns
            );
            const verifiedState: PersistedState = {
              ...optimisticNextState,
              progress: applied.progress,
              unlockedLevelNumbers: applied.unlockedLevelNumbers,
              history: applied.history.map((h) => ({ ...h, verified: true })),
            };
            setState(verifiedState);
            saveVerifiedAccountSnapshot(firebaseUser.uid, {
              progress: verifiedState.progress,
              unlockedLevelNumbers: verifiedState.unlockedLevelNumbers,
              history: verifiedState.history,
              hintsTotalUsed: verifiedState.hintsTotalUsed,
              tutorialCompleted: verifiedState.tutorialCompleted,
            });
            const syncRes = await syncVerifiedAccountToFirestore(firebaseUser, verifiedState, true);
            if (syncRes.needsVerification) {
              notify('info', 'Verify your email to post scores on the global leaderboard.');
            }
          })
          .catch((err) => {
            console.warn('Route verification skipped:', err);
            setCloudSyncError(formatFirebaseErrorMessage(err, navigator.onLine));
          });
      }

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
        ...(connectPaths ? { connectPaths } : {}),
      });
      setRoute('victory');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [notify]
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
    setState((prev) => {
      const next = {
        ...prev,
        profile: {
          ...prev.profile,
          ...patch,
        },
      };
      const user = auth.currentUser;
      if (user && next.profile.isAuthenticated && user.emailVerified) {
        void syncVerifiedAccountToFirestore(user, next, true)
          .then(() => setCloudSyncError(null))
          .catch((err) => {
            setCloudSyncError(formatFirebaseErrorMessage(err, navigator.onLine));
          });
      }
      return next;
    });
  }, []);

  const activeLevel = getLevelById(activeLevelId) ?? PUZZLE_LEVELS[0];
  const unlockedLevelIds = PUZZLE_LEVELS.filter((l) =>
    isLevelUnlocked(l, state.unlockedLevelNumbers)
  ).map((l) => l.id);

  const showFooter = route !== 'play' && route !== 'auth';
  const prefersReducedMotion = state.settings.motion === 'reduced';
  const motionConfigMode = prefersReducedMotion ? 'always' : 'never';

  useGlobalButtonRipple(!prefersReducedMotion);
  usePageVisibilityPause();

  const hasGuestProgressToMove = Boolean(loadGuestProgressSnapshot()?.history?.length);

  return (
    <MotionConfig reducedMotion={motionConfigMode}>
    <div className="relative min-h-screen flex flex-col text-[#0F172A] dark:text-[#F1F5F9] transition-colors duration-300 overflow-x-clip">
      {showIntro && (
        <Suspense fallback={null}>
          <CinematicIntro
            reducedMotion={Boolean(prefersReducedMotion)}
            onPlayAdventure={() => dismissIntro('levels')}
            onHowToPlay={() => dismissIntro('instructions')}
            onSkip={() => dismissIntro()}
          />
        </Suspense>
      )}
      <AmbientGlassBackground />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-xl focus:bg-[#1769FF] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-white"
      >
        Skip to main content
      </a>
      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        profile={state.profile}
        guestActive={guestActive}
        onLogOut={handleLogOut}
        language={state.settings.language}
        theme={state.settings.theme}
        onToggleTheme={() =>
          updateSettings({
            theme: state.settings.theme === 'dark' ? 'light' : 'dark',
          })
        }
      />

      {(!isOnline || cloudSyncError) && (
        <div
          role="alert"
          data-testid="connectivity-banner"
          className="px-3 sm:px-6 pt-3"
        >
          <div className="max-w-7xl mx-auto rounded-2xl border border-[#F05265]/35 bg-[#FFF5F6]/95 dark:bg-[#2A1520]/95 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#8F1D2E] dark:text-[#FFC2CA] shadow-sm">
            <span className="inline-flex items-center gap-2 font-medium">
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {!isOnline
                  ? 'You are offline. Puzzles still work locally; reconnect to sync scores and rankings.'
                  : cloudSyncError}
              </span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {isOnline && auth.currentUser && (
                <button
                  type="button"
                  disabled={retryingSync}
                  onClick={() => void handleRetryCloudSync()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#7C5CFF] to-[#0891B2] px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${retryingSync ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{retryingSync ? 'Retrying...' : 'Retry'}</span>
                </button>
              )}
              {isOnline && cloudSyncError && (
                <button
                  type="button"
                  onClick={() => setCloudSyncError(null)}
                  aria-label="Dismiss sync warning"
                  className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
      <motion.div
        id="main-content"
        tabIndex={-1}
        key={route}
        className="flex-1 outline-none"
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <Suspense fallback={<PathDrawingLoader label="Loading..." />}>
        {route === 'landing' && (
          <LandingPage
            onNavigate={navigate}
            onStartPlaying={requestStartPlaying}
            onPlayLevel={requestPlayLevel}
            onPlayDaily={requestDailyBonus}
            progress={state.progress}
            unlockedNumbers={state.unlockedLevelNumbers}
            introOpen={showIntro}
          />
        )}

        {route === 'auth' && (
          <AuthPage
            initialMode={authMode}
            pendingTargetLabel={describeTarget(pendingTarget)}
            hasGuestProgressToMove={hasGuestProgressToMove}
            onNavigate={navigate}
            onCancelPending={() => setPendingTarget(null)}
            onGuestMode={handleChooseGuest}
            onLoginSuccess={handleAuthSuccess}
          />
        )}

        {route === 'dashboard' && (
          <DashboardPage
            state={state}
            onNavigate={navigate}
            onPlayLevel={requestPlayLevel}
            onPlayDaily={requestDailyBonus}
          />
        )}

        {route === 'levels' && (
          <LevelsPage
            progress={state.progress}
            unlockedNumbers={state.unlockedLevelNumbers}
            onPlayLevel={requestPlayLevel}
            onPlayDaily={requestDailyBonus}
          />
        )}

        {route === 'play' && (
          <GameplayPage
            level={activeLevel}
            levelProgress={state.progress[activeLevel.id]}
            settings={state.settings}
            guestMode={guestActive && !state.profile.isAuthenticated}
            onToggleSound={() => updateSettings({ soundEnabled: !state.settings.soundEnabled })}
            onComplete={handleCompleteLevel}
            onHintUsed={() =>
              setState((prev) => ({ ...prev, hintsTotalUsed: prev.hintsTotalUsed + 1 }))
            }
            onNavigate={navigate}
            onNotify={notify}
            unlockedLevelIds={unlockedLevelIds}
            allCampaignLevels={PUZZLE_LEVELS}
            onSwitchLevel={requestPlayLevel}
          />
        )}

        {route === 'instructions' && (
          <InstructionsPage
            onNavigate={navigate}
            onPlayLevel={requestPlayLevel}
            canPlay={hasPlayAccess}
            onRequirePlayAccess={requestPracticePlay}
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
            onPlayLevel={requestPlayLevel}
          />
        )}

        {route === 'achievements' && <AchievementsPage state={state} />}

        {route === 'leaderboard' && (
          <LeaderboardPage
            state={state}
            guestActive={guestActive}
            onNavigate={navigate}
            onStartPlaying={requestStartPlaying}
            onPlayLevel={requestPlayLevel}
          />
        )}

        {route === 'profile' && (
          <ProfilePage state={state} onUpdateProfile={updateProfile} onNotify={notify} />
        )}

        {route === 'settings' && (
          <SettingsPage
            settings={state.settings}
            profile={state.profile}
            guestActive={guestActive}
            onUpdateSettings={updateSettings}
            onNavigate={navigate}
            onReplayIntro={() => setShowIntro(true)}
            onSignOut={handleLogOut}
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
        </Suspense>
      </motion.div>
      </AnimatePresence>

      {showFooter && <Footer onNavigate={navigate} />}

      <PlayGateModal
        open={playGateOpen}
        targetLabel={describeTarget(pendingTarget)}
        onLogin={() => {
          setPlayGateOpen(false);
          setAuthMode('login');
          setRoute('auth');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSignUp={() => {
          setPlayGateOpen(false);
          setAuthMode('signup');
          setRoute('auth');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onPlayAsGuest={handleChooseGuest}
        onClose={handleClosePlayGate}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
    </MotionConfig>
  );
}
