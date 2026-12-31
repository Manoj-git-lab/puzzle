import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { computePlayerStats, mergeLevelProgress } from '../game/engine';
import { computeContiguousUnlockedNumbers, PUZZLE_LEVELS } from '../game/levels';
import {
  GameHistoryEntry,
  LeaderboardEntry,
  LevelProgress,
  PersistedState,
} from '../game/types';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface RouteVerificationPayload {
  levelId: string;
  path: string[];
  connectPaths?: Record<string, string[]>;
  timeSeconds: number;
  hintsUsed: number;
  completedAt: string;
}

export interface VerifiedRunResponse {
  levelId: string;
  levelNumber: number;
  levelTitle: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert' | 'Master';
  valid: boolean;
  moves: number;
  parMoves: number;
  timeSeconds: number;
  hintsUsed: number;
  score: number;
  stars: 1 | 2 | 3;
  basePoints: number;
  efficiencyBonus: number;
  timeBonus: number;
  hintPenalty: number;
  completedAt: string;
}

export interface VerifyRoutesResult {
  uid: string;
  emailVerified: boolean;
  verifiedRuns: VerifiedRunResponse[];
  rejected: Array<{ levelId: string; reason: string }>;
  unlockedLevelNumbers: number[];
}

/** Calls the server endpoint to verify routes and calculate authoritative scores. */
export async function verifyRoutesOnServer(
  user: User,
  runs: RouteVerificationPayload[]
): Promise<VerifyRoutesResult> {
  const token = await user.getIdToken();
  const res = await fetch('/api/verify-routes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ runs }),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'Could not verify puzzle routes on the server.');
  }

  return (await res.json()) as VerifyRoutesResult;
}

/** Computes weekly and monthly scoped totals strictly from verified run history. */
export function computeScopedTotals(
  progress: Record<string, LevelProgress>,
  history: GameHistoryEntry[]
): {
  totalPoints: number;
  completedLevels: number;
  totalStars: number;
  weeklyPoints: number;
  weeklyCompletedLevels: number;
  monthlyPoints: number;
  monthlyCompletedLevels: number;
  lastRunAt: string;
} {
  const stats = computePlayerStats(progress, PUZZLE_LEVELS);
  const now = Date.now();
  const weekMs = 7 * 86400000;
  const monthMs = 30 * 86400000;

  const weekBest = new Map<string, number>();
  const monthBest = new Map<string, number>();
  const weekCampaign = new Set<string>();
  const monthCampaign = new Set<string>();
  let lastRunAt = '';

  for (const run of history) {
    const ts = Date.parse(run.completedAt);
    if (Number.isNaN(ts)) continue;
    if (!lastRunAt || run.completedAt > lastRunAt) lastRunAt = run.completedAt;
    const isCampaign = PUZZLE_LEVELS.some((l) => l.id === run.levelId);
    if (now - ts <= monthMs) {
      const prev = monthBest.get(run.levelId) ?? 0;
      if (run.score > prev) monthBest.set(run.levelId, run.score);
      if (isCampaign) monthCampaign.add(run.levelId);
    }
    if (now - ts <= weekMs) {
      const prev = weekBest.get(run.levelId) ?? 0;
      if (run.score > prev) weekBest.set(run.levelId, run.score);
      if (isCampaign) weekCampaign.add(run.levelId);
    }
  }

  const weeklyPoints = Array.from(weekBest.values()).reduce((s, v) => s + v, 0);
  const monthlyPoints = Array.from(monthBest.values()).reduce((s, v) => s + v, 0);

  return {
    totalPoints: Math.min(500000, stats.totalPoints),
    completedLevels: Math.min(100, stats.completedCount),
    totalStars: Math.min(300, stats.totalStars),
    weeklyPoints: Math.min(500000, weeklyPoints),
    weeklyCompletedLevels: Math.min(100, weekCampaign.size),
    monthlyPoints: Math.min(500000, monthlyPoints),
    monthlyCompletedLevels: Math.min(100, monthCampaign.size),
    lastRunAt: lastRunAt.slice(0, 40),
  };
}

function compactProgressMap(progress: Record<string, LevelProgress>): Record<string, LevelProgress> {
  const out: Record<string, LevelProgress> = {};
  for (const [key, val] of Object.entries(progress).slice(0, 105)) {
    out[key] = {
      completed: Boolean(val.completed),
      bestScore: Math.max(0, Math.round(val.bestScore)),
      bestMoves: Math.max(0, Math.round(val.bestMoves)),
      bestTime: Math.max(0, Math.round(val.bestTime)),
      stars: Math.min(3, Math.max(0, Math.round(val.stars))) as 0 | 1 | 2 | 3,
      attempts: Math.max(1, Math.round(val.attempts)),
    };
  }
  return out;
}

/** Saves an authenticated, verified user's progress & non-PII leaderboard doc to Firestore. */
export async function syncVerifiedAccountToFirestore(
  user: User,
  nextState: PersistedState,
  includeLeaderboard: boolean
): Promise<{ synced: boolean; needsVerification: boolean }> {
  if (!user.emailVerified) {
    return { synced: false, needsVerification: true };
  }

  const safeUsername = (nextState.profile.username || user.displayName || 'Pathfinder').trim().slice(0, 60) || 'Pathfinder';
  const safeAvatarId = /^[a-zA-Z0-9_\-]+$/.test(nextState.profile.avatarId)
    ? nextState.profile.avatarId.slice(0, 32)
    : 'explorer';
  const safeBio = (nextState.profile.bio || '').slice(0, 240);
  const safeEmail = (user.email || nextState.profile.email || '').slice(0, 160);
  const progressMap = compactProgressMap(nextState.progress);
  const unlocked = computeContiguousUnlockedNumbers(progressMap).slice(0, 105);
  const totals = computeScopedTotals(progressMap, nextState.history);

  const userRef = doc(db, 'users', user.uid);
  try {
    const existingSnap = await getDoc(userRef);
    const payload = {
      uid: user.uid,
      username: safeUsername,
      email: safeEmail,
      avatarId: safeAvatarId,
      bio: safeBio,
      streakDays: Math.max(1, Math.min(10000, Math.round(nextState.profile.streakDays || 1))),
      lastPlayedDate: nextState.profile.lastPlayedDate ? nextState.profile.lastPlayedDate.slice(0, 32) : null,
      completedLevels: totals.completedLevels,
      totalPoints: totals.totalPoints,
      weeklyPoints: totals.weeklyPoints,
      monthlyPoints: totals.monthlyPoints,
      unlockedLevelNumbers: unlocked,
      progressMap,
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(userRef, payload);
    } else {
      await setDoc(userRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }

  if (includeLeaderboard && totals.totalPoints > 0) {
    const lbRef = doc(db, 'leaderboard', user.uid);
    try {
      const lbPayload = {
        uid: user.uid,
        username: safeUsername,
        avatarId: safeAvatarId,
        totalPoints: totals.totalPoints,
        weeklyPoints: totals.weeklyPoints,
        monthlyPoints: totals.monthlyPoints,
        completedLevels: totals.completedLevels,
        weeklyCompletedLevels: totals.weeklyCompletedLevels,
        monthlyCompletedLevels: totals.monthlyCompletedLevels,
        totalStars: totals.totalStars,
        lastRunAt: totals.lastRunAt,
        updatedAt: serverTimestamp(),
      };
      const existingLb = await getDoc(lbRef);
      if (existingLb.exists()) {
        await updateDoc(lbRef, lbPayload);
      } else {
        await setDoc(lbRef, lbPayload);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `leaderboard/${user.uid}`);
    }
  }

  return { synced: true, needsVerification: false };
}

/** Loads saved cloud progress for a signed-in Firebase user (owner-only read). */
export async function loadCloudAccount(
  user: User,
  options?: { onError?: (err: unknown) => void }
): Promise<Partial<PersistedState> | null> {
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) return null;
    const data = snap.data() as {
      username?: string;
      avatarId?: string;
      bio?: string;
      streakDays?: number;
      lastPlayedDate?: string | null;
      unlockedLevelNumbers?: number[];
      progressMap?: Record<string, LevelProgress>;
    };
    const progressMap = data.progressMap && typeof data.progressMap === 'object' ? data.progressMap : {};
    return {
      progress: progressMap,
      unlockedLevelNumbers: computeContiguousUnlockedNumbers(progressMap),
      profile: {
        id: user.uid,
        username: data.username || user.displayName || user.email?.split('@')[0] || 'Pathfinder',
        email: user.email || '',
        avatarId: data.avatarId || 'explorer',
        bio: data.bio || 'Charting clean routes across every sector.',
        isGuest: false,
        isAuthenticated: true,
        joinedAt: new Date().toISOString().slice(0, 10),
        streakDays: typeof data.streakDays === 'number' ? data.streakDays : 1,
        lastPlayedDate: data.lastPlayedDate ?? null,
      },
    };
  } catch (err) {
    console.warn('Could not load saved cloud profile:', err);
    options?.onError?.(err);
    return null;
  }
}

/** Merges server-verified runs into progress & unlocked levels cleanly. */
export function applyVerifiedRuns(
  baseProgress: Record<string, LevelProgress>,
  baseUnlocked: number[],
  baseHistory: GameHistoryEntry[],
  verifiedRuns: VerifiedRunResponse[]
): {
  progress: Record<string, LevelProgress>;
  unlockedLevelNumbers: number[];
  history: GameHistoryEntry[];
} {
  const nextProgress: Record<string, LevelProgress> = { ...baseProgress };
  const nextHistory: GameHistoryEntry[] = [...baseHistory];

  for (const run of verifiedRuns) {
    const { updated } = mergeLevelProgress(
      nextProgress[run.levelId],
      run.score,
      run.moves,
      run.timeSeconds,
      run.stars
    );
    nextProgress[run.levelId] = updated;

    nextHistory.unshift({
      id: `verified-${run.levelId}-${run.completedAt}`,
      levelId: run.levelId,
      levelNumber: run.levelNumber,
      levelTitle: run.levelTitle,
      difficulty: run.difficulty,
      score: run.score,
      moves: run.moves,
      parMoves: run.parMoves,
      timeSeconds: run.timeSeconds,
      hintsUsed: run.hintsUsed,
      stars: run.stars,
      completedAt: run.completedAt,
    });
  }

  // Deduplicate history by id
  const seen = new Set<string>();
  const deduped = nextHistory.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  return {
    progress: nextProgress,
    unlockedLevelNumbers: computeContiguousUnlockedNumbers(nextProgress),
    history: deduped.slice(0, 60),
  };
}

/** Reads real public leaderboard entries from Firestore (zero fake players). */
export async function fetchGlobalLeaderboard(
  scope: 'global' | 'weekly' | 'monthly',
  currentUid?: string
): Promise<LeaderboardEntry[]> {
  const lbQuery = query(
    collection(db, 'leaderboard'),
    where('totalPoints', '>=', 0),
    orderBy('totalPoints', 'desc'),
    limit(50)
  );
  const snap = await getDocs(lbQuery);
  const now = Date.now();
  const cutoffMs = scope === 'weekly' ? 7 * 86400000 : scope === 'monthly' ? 30 * 86400000 : Infinity;

  const entries: LeaderboardEntry[] = [];
  snap.forEach((docSnap) => {
    const data = docSnap.data() as {
      uid: string;
      username: string;
      avatarId: string;
      totalPoints: number;
      weeklyPoints: number;
      monthlyPoints: number;
      completedLevels: number;
      weeklyCompletedLevels: number;
      monthlyCompletedLevels: number;
      lastRunAt?: string;
    };
    const points =
      scope === 'weekly'
        ? data.weeklyPoints
        : scope === 'monthly'
          ? data.monthlyPoints
          : data.totalPoints;
    const completedLevels =
      scope === 'weekly'
        ? data.weeklyCompletedLevels
        : scope === 'monthly'
          ? data.monthlyCompletedLevels
          : data.completedLevels;

    if (scope !== 'global' && data.lastRunAt) {
      const ts = Date.parse(data.lastRunAt);
      if (!Number.isNaN(ts) && now - ts > cutoffMs) return;
    }
    if (!points || points <= 0) return;

    entries.push({
      rank: entries.length + 1,
      id: data.uid,
      username: data.username,
      avatarId: data.avatarId || 'explorer',
      points,
      completedLevels: completedLevels ?? 0,
      change: 0,
      isCurrentPlayer: Boolean(currentUid && data.uid === currentUid),
      badge: completedLevels === PUZZLE_LEVELS.length ? 'Grandmaster' : undefined,
    });
  });

  if (scope !== 'global') {
    entries.sort((a, b) => b.points - a.points);
    entries.forEach((entry, idx) => {
      entry.rank = idx + 1;
    });
  }

  return entries;
}
