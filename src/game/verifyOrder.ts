import { calculateScore } from './engine';
import { getLevelById, PUZZLE_LEVELS } from './levels';
import { getPuzzleType, validatePuzzleSubmission } from './solvers';

export interface ServerRouteSubmission {
  levelId?: unknown;
  path?: unknown;
  connectPaths?: unknown;
  timeSeconds?: unknown;
  hintsUsed?: unknown;
  completedAt?: unknown;
}

export interface ServerVerifiedRun {
  levelId: string;
  levelNumber: number;
  levelTitle: string;
  difficulty: string;
  valid: boolean;
  reason?: string;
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

const NODE_KEY_RE = /^\d{1,2},\d{1,2}$/;

export function isValidPathArray(value: unknown): value is string[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 400) return false;
  return value.every((item) => typeof item === 'string' && NODE_KEY_RE.test(item));
}

export function isValidConnectPaths(value: unknown): value is Record<string, string[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0 || entries.length > 12) return false;
  return entries.every(([k, v]) => /^[a-z0-9_-]{1,24}$/i.test(k) && isValidPathArray(v));
}

function clampSafeInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function sanitizeCompletedAt(value: unknown): string {
  if (typeof value === 'string') {
    const ts = Date.parse(value);
    if (!Number.isNaN(ts)) {
      const now = Date.now();
      return new Date(Math.min(ts, now + 5 * 60 * 1000)).toISOString();
    }
  }
  return new Date().toISOString();
}

/**
 * Validates submitted puzzle routes AND enforces strict sequential level order
 * starting at Level 1. Any out-of-order run (where Level N-1 has no valid proof)
 * is rejected so players cannot skip levels or forge leaderboard progress.
 */
export function verifyRunChain(rawRuns: ServerRouteSubmission[]): {
  verifiedRuns: ServerVerifiedRun[];
  rejected: Array<{ levelId: string; reason: string }>;
  unlockedLevelNumbers: number[];
} {
  const verifiedRuns: ServerVerifiedRun[] = [];
  const rejected: Array<{ levelId: string; reason: string }> = [];

  // Pre-attach campaign level metadata and sort ascending so valid chains verify from Level 1 upward.
  const prepared = rawRuns.map((item) => {
    const levelId = typeof item?.levelId === 'string' ? item.levelId : '';
    const level = getLevelById(levelId);
    return { item, levelId, level };
  });

  prepared.sort((a, b) => {
    const an = a.level?.number ?? 99999;
    const bn = b.level?.number ?? 99999;
    return an - bn;
  });

  const verifiedLevelNumbers = new Set<number>();

  for (const { item, levelId, level } of prepared) {
    if (!level || level.isTutorial || level.isDaily) {
      rejected.push({
        levelId: levelId || 'unknown',
        reason: 'Unknown or non-scored level.',
      });
      continue;
    }

    const pType = getPuzzleType(level);
    let movesUsed = 0;

    if (pType === 'connect') {
      if (!isValidConnectPaths(item?.connectPaths)) {
        rejected.push({ levelId, reason: 'Missing or invalid colour connect paths.' });
        continue;
      }
      const check = validatePuzzleSubmission(level, { connectPaths: item.connectPaths });
      if (!check.valid) {
        rejected.push({ levelId, reason: check.message });
        continue;
      }
      movesUsed = Object.values(item.connectPaths).reduce(
        (sum, arr) => sum + Math.max(0, arr.length - 1),
        0
      );
    } else {
      if (!isValidPathArray(item?.path)) {
        rejected.push({ levelId, reason: 'Missing or invalid route path.' });
        continue;
      }
      const check = validatePuzzleSubmission(level, { path: item.path });
      if (!check.valid) {
        rejected.push({ levelId, reason: check.message });
        continue;
      }
      movesUsed = Math.max(0, item.path.length - 1);
    }

    // Strict sequential level order check: Level N requires a verified proof for Level N - 1.
    if (level.number > 1 && !verifiedLevelNumbers.has(level.number - 1)) {
      rejected.push({
        levelId,
        reason: `Complete Level ${level.number - 1} to unlock Level ${level.number}.`,
      });
      continue;
    }

    verifiedLevelNumbers.add(level.number);

    const timeSeconds = clampSafeInt(item.timeSeconds, 0, 36000, 60);
    const hintsUsed = clampSafeInt(item.hintsUsed, 0, 100, 0);
    const breakdown = calculateScore(level, movesUsed, timeSeconds, hintsUsed);

    verifiedRuns.push({
      levelId: level.id,
      levelNumber: level.number,
      levelTitle: level.title,
      difficulty: level.difficulty,
      valid: true,
      moves: movesUsed,
      parMoves: level.parMoves,
      timeSeconds,
      hintsUsed,
      score: breakdown.totalScore,
      stars: breakdown.stars,
      basePoints: breakdown.basePoints,
      efficiencyBonus: breakdown.efficiencyBonus,
      timeBonus: breakdown.timeBonus,
      hintPenalty: breakdown.hintPenalty,
      completedAt: sanitizeCompletedAt(item.completedAt),
    });
  }

  // Build strictly contiguous unlocked level numbers from the verified chain.
  const unlockedLevelNumbers: number[] = [1];
  const sortedNumbers = PUZZLE_LEVELS.map((l) => l.number).sort((a, b) => a - b);
  for (const num of sortedNumbers) {
    if (verifiedLevelNumbers.has(num)) {
      const next = num + 1;
      if (sortedNumbers.includes(next) && !unlockedLevelNumbers.includes(next)) {
        unlockedLevelNumbers.push(next);
      }
    } else {
      break;
    }
  }

  return { verifiedRuns, rejected, unlockedLevelNumbers };
}
