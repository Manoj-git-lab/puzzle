import { computeContiguousUnlockedNumbers } from './levels';
import { AppSettings, GameHistoryEntry, LevelProgress, PersistedState, UserProfile } from './types';

const STORAGE_KEY = 'routeriddle_state_v1';
const GUEST_ACTIVE_KEY = 'routeriddle_guest_active_v1';
const GUEST_PROGRESS_KEY = 'routeriddle_guest_progress_v1';
const ACCOUNT_CACHE_PREFIX = 'routeriddle_verified_acct_v1_';
const THEME_MIGRATION_KEY = 'routeriddle_light_default_v1';

export interface GuestProgressSnapshot {
  progress: Record<string, LevelProgress>;
  unlockedLevelNumbers: number[];
  history: GameHistoryEntry[];
  hintsTotalUsed: number;
  tutorialCompleted: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  musicEnabled: false,
  theme: 'light',
  motion: 'full',
  language: 'en',
  highContrastNodes: false,
  showGridCoords: false,
};

export const DEFAULT_PROFILE: UserProfile = {
  id: 'visitor',
  username: 'Guest Pathfinder',
  email: '',
  avatarId: 'explorer',
  isGuest: true,
  isAuthenticated: false,
  bio: 'Charting clean routes across every sector.',
  joinedAt: new Date().toISOString().slice(0, 10),
  streakDays: 1,
  lastPlayedDate: null,
};

export function createInitialState(): PersistedState {
  return {
    profile: { ...DEFAULT_PROFILE },
    progress: {},
    unlockedLevelNumbers: [1],
    history: [],
    settings: { ...DEFAULT_SETTINGS },
    visitedPages: ['landing'],
    hintsTotalUsed: 0,
    tutorialCompleted: false,
  };
}

export function loadGuestActive(): boolean {
  try {
    return window.localStorage.getItem(GUEST_ACTIVE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveGuestActive(active: boolean): void {
  try {
    if (active) window.localStorage.setItem(GUEST_ACTIVE_KEY, '1');
    else window.localStorage.removeItem(GUEST_ACTIVE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadGuestProgressSnapshot(): GuestProgressSnapshot | null {
  try {
    const raw = window.localStorage.getItem(GUEST_PROGRESS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuestProgressSnapshot>;
    const progress = parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {};
    return {
      progress,
      unlockedLevelNumbers: computeContiguousUnlockedNumbers(progress),
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 60) : [],
      hintsTotalUsed: typeof parsed.hintsTotalUsed === 'number' ? parsed.hintsTotalUsed : 0,
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
    };
  } catch {
    return null;
  }
}

export function saveGuestProgressSnapshot(snapshot: GuestProgressSnapshot): void {
  try {
    window.localStorage.setItem(GUEST_PROGRESS_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearGuestProgressSnapshot(): void {
  try {
    window.localStorage.removeItem(GUEST_PROGRESS_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function saveVerifiedAccountSnapshot(uid: string, snapshot: GuestProgressSnapshot): void {
  try {
    window.localStorage.setItem(`${ACCOUNT_CACHE_PREFIX}${uid}`, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadVerifiedAccountSnapshot(uid: string): GuestProgressSnapshot | null {
  try {
    const raw = window.localStorage.getItem(`${ACCOUNT_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuestProgressSnapshot>;
    const progress = parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {};
    return {
      progress,
      unlockedLevelNumbers: computeContiguousUnlockedNumbers(progress),
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 60) : [],
      hintsTotalUsed: typeof parsed.hintsTotalUsed === 'number' ? parsed.hintsTotalUsed : 0,
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
    };
  } catch {
    return null;
  }
}

export function clearVerifiedAccountSnapshot(uid: string): void {
  try {
    window.localStorage.removeItem(`${ACCOUNT_CACHE_PREFIX}${uid}`);
  } catch {
    // Ignore storage errors
  }
}

export function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(THEME_MIGRATION_KEY, '1');
      return createInitialState();
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const base = createInitialState();
    const migrated = window.localStorage.getItem(THEME_MIGRATION_KEY) === '1';
    const nextSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
    };
    if (!migrated) {
      nextSettings.theme = 'light';
      window.localStorage.setItem(THEME_MIGRATION_KEY, '1');
    }
    nextSettings.motion = nextSettings.motion === 'reduced' ? 'reduced' : 'full';
    return {
      profile: {
        ...base.profile,
        ...(parsed.profile ?? {}),
        // Never restore fake auth state from localStorage; Firebase Auth is the sole source of truth.
        isAuthenticated: false,
      },
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      unlockedLevelNumbers: computeContiguousUnlockedNumbers(
        parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {}
      ),
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 60) : [],
      settings: nextSettings,
      visitedPages: Array.isArray(parsed.visitedPages) ? parsed.visitedPages : ['landing'],
      hintsTotalUsed: typeof parsed.hintsTotalUsed === 'number' ? parsed.hintsTotalUsed : 0,
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
    };
  } catch {
    return createInitialState();
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.localStorage.setItem(THEME_MIGRATION_KEY, '1');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearPersistedState(): PersistedState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(GUEST_PROGRESS_KEY);
  } catch {
    // Ignore storage errors
  }
  return createInitialState();
}

export function computeNextStreak(lastPlayedDate: string | null, currentStreak: number): {
  streakDays: number;
  lastPlayedDate: string;
} {
  const today = new Date().toISOString().slice(0, 10);
  if (lastPlayedDate === today) {
    return { streakDays: Math.max(1, currentStreak), lastPlayedDate: today };
  }
  if (!lastPlayedDate) {
    return { streakDays: 1, lastPlayedDate: today };
  }
  const prev = new Date(`${lastPlayedDate}T00:00:00Z`).getTime();
  const now = new Date(`${today}T00:00:00Z`).getTime();
  const diffDays = Math.round((now - prev) / 86400000);
  if (diffDays === 1) {
    return { streakDays: Math.max(1, currentStreak) + 1, lastPlayedDate: today };
  }
  return { streakDays: 1, lastPlayedDate: today };
}
