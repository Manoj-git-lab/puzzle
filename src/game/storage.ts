import { AppSettings, PersistedState, UserProfile } from './types';

const STORAGE_KEY = 'routeriddle_state_v1';
const THEME_MIGRATION_KEY = 'routeriddle_glass_light_v2';

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  musicEnabled: false,
  theme: 'light',
  motion: 'system',
  language: 'en',
  highContrastNodes: false,
  showGridCoords: false,
};

export const DEFAULT_PROFILE: UserProfile = {
  id: 'local-player',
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
    unlockedLevelNumbers: [1, 2],
    history: [],
    settings: { ...DEFAULT_SETTINGS },
    visitedPages: ['landing'],
    hintsTotalUsed: 0,
    tutorialCompleted: false,
    registeredAccounts: [],
  };
}

export function hashPassword(raw: string): string {
  // Deterministic local hash for browser-stored account records
  let h = 5381;
  for (let i = 0; i < raw.length; i++) {
    h = (h * 33) ^ raw.charCodeAt(i);
  }
  return `rr_${(h >>> 0).toString(16)}`;
}

export function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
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
    return {
      profile: {
        ...base.profile,
        ...(parsed.profile ?? {}),
      },
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      unlockedLevelNumbers: Array.isArray(parsed.unlockedLevelNumbers) && parsed.unlockedLevelNumbers.length > 0
        ? Array.from(new Set([1, 2, ...parsed.unlockedLevelNumbers]))
        : [1, 2],
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 60) : [],
      settings: nextSettings,
      visitedPages: Array.isArray(parsed.visitedPages) ? parsed.visitedPages : ['landing'],
      hintsTotalUsed: typeof parsed.hintsTotalUsed === 'number' ? parsed.hintsTotalUsed : 0,
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
      registeredAccounts: Array.isArray(parsed.registeredAccounts) ? parsed.registeredAccounts : [],
    };
  } catch {
    return createInitialState();
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearPersistedState(): PersistedState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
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
