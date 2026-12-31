import {
  AchievementDef,
  GridCoord,
  LanguageCode,
  LevelProgress,
  PersistedState,
  PuzzleLevel,
  ScoreBreakdown,
  ValidationResult,
} from './types';
import { getPuzzleType, solvePathPuzzle, validatePathPuzzle } from './solvers';

export function nodeKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function parseNodeKey(key: string): GridCoord {
  const [r, c] = key.split(',').map(Number);
  return { row: r, col: c };
}

export function edgeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function buildBlockedSets(level: PuzzleLevel): {
  blockedNodes: Set<string>;
  blockedEdges: Set<string>;
} {
  const blockedNodes = new Set<string>(level.blocked.map((c) => nodeKey(c.row, c.col)));
  const blockedEdges = new Set<string>(
    (level.blockedEdges ?? []).map((e) => edgeKey(e.from, e.to))
  );
  return { blockedNodes, blockedEdges };
}

export function isInBounds(level: PuzzleLevel, row: number, col: number): boolean {
  return row >= 0 && row < level.rows && col >= 0 && col < level.cols;
}

export function areOrthogonallyAdjacent(a: string, b: string): boolean {
  const ca = parseNodeKey(a);
  const cb = parseNodeKey(b);
  return Math.abs(ca.row - cb.row) + Math.abs(ca.col - cb.col) === 1;
}

export function isEdgeBlocked(level: PuzzleLevel, a: string, b: string): boolean {
  const { blockedEdges } = buildBlockedSets(level);
  return blockedEdges.has(edgeKey(a, b));
}

export function isNodeBlocked(level: PuzzleLevel, key: string): boolean {
  const { blockedNodes } = buildBlockedSets(level);
  return blockedNodes.has(key);
}

/** Returns all traversable orthogonal neighbor node keys for a given node. */
export function getValidNeighbors(level: PuzzleLevel, key: string): string[] {
  const { row, col } = parseNodeKey(key);
  const { blockedNodes, blockedEdges } = buildBlockedSets(level);
  const dirs = [
    { dr: -1, dc: 0 },
    { dr: 1, dc: 0 },
    { dr: 0, dc: -1 },
    { dr: 0, dc: 1 },
  ];
  const result: string[] = [];
  for (const { dr, dc } of dirs) {
    const nr = row + dr;
    const nc = col + dc;
    if (!isInBounds(level, nr, nc)) continue;
    const nk = nodeKey(nr, nc);
    if (blockedNodes.has(nk)) continue;
    if (blockedEdges.has(edgeKey(key, nk))) continue;
    result.push(nk);
  }
  return result;
}

/**
 * Breadth-First Search shortest path solver.
 * Finds the shortest legal path from `fromKey` (defaults to level start)
 * to `toKey` (defaults to level end), avoiding blocked nodes, blocked edges,
 * and optionally excluding nodes already in `avoidKeys`.
 */
export function findShortestPathBFS(
  level: PuzzleLevel,
  fromKey: string = nodeKey(level.start.row, level.start.col),
  toKey: string = nodeKey(level.end.row, level.end.col),
  avoidKeys: Set<string> = new Set()
): string[] | null {
  const isDefaultEndpoints =
    fromKey === nodeKey(level.start.row, level.start.col) &&
    toKey === nodeKey(level.end.row, level.end.col) &&
    avoidKeys.size === 0;
  if (
    isDefaultEndpoints &&
    (getPuzzleType(level) !== 'grid' ||
      (level.keys?.length ?? 0) > 0 ||
      (level.portals?.length ?? 0) > 0 ||
      (level.foods?.length ?? 0) > 0 ||
      (level.guards?.length ?? 0) > 0 ||
      Boolean(level.ringConfig?.rotations?.length) ||
      level.moveLimit !== undefined)
  ) {
    return solvePathPuzzle(level);
  }
  if (fromKey === toKey) return [fromKey];
  const { blockedNodes } = buildBlockedSets(level);
  if (blockedNodes.has(fromKey) || blockedNodes.has(toKey)) return null;

  const queue: string[] = [fromKey];
  const visited = new Set<string>([fromKey]);
  const parent = new Map<string, string>();

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const next of getValidNeighbors(level, current)) {
      if (visited.has(next)) continue;
      if (next !== toKey && avoidKeys.has(next)) continue;
      visited.add(next);
      parent.set(next, current);
      if (next === toKey) {
        const path: string[] = [toKey];
        let step = current;
        while (step !== fromKey) {
          path.push(step);
          step = parent.get(step)!;
        }
        path.push(fromKey);
        path.reverse();
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

/**
 * Validates a player's selected route against all graph constraints:
 * - starts at level.start
 * - avoids blocked nodes and blocked edges
 * - makes only orthogonal single-step adjacent moves
 * - reaches level.end
 */
export function validatePath(level: PuzzleLevel, path: string[]): ValidationResult {
  if (
    getPuzzleType(level) !== 'grid' ||
    (level.keys?.length ?? 0) > 0 ||
    (level.portals?.length ?? 0) > 0 ||
    (level.foods?.length ?? 0) > 0 ||
    (level.guards?.length ?? 0) > 0 ||
    Boolean(level.ringConfig?.rotations?.length) ||
    level.moveLimit !== undefined
  ) {
    return validatePathPuzzle(level, path);
  }
  const startK = nodeKey(level.start.row, level.start.col);
  const endK = nodeKey(level.end.row, level.end.col);
  const optimal = findShortestPathBFS(level);
  const optimalLength = optimal ? optimal.length - 1 : undefined;

  if (path.length === 0) {
    return {
      valid: false,
      status: 'empty',
      message: 'Select the green Start node to begin tracing your route.',
      optimalLength,
    };
  }

  if (path[0] !== startK) {
    return {
      valid: false,
      status: 'wrong_start',
      message: 'Your route must begin at the green Start node.',
      invalidIndex: 0,
      optimalLength,
    };
  }

  const { blockedNodes, blockedEdges } = buildBlockedSets(level);

  for (let i = 0; i < path.length; i++) {
    const curr = path[i];
    if (blockedNodes.has(curr)) {
      return {
        valid: false,
        status: 'blocked_node',
        message: `Node (${curr}) is blocked. Choose an open route around it.`,
        invalidIndex: i,
        optimalLength,
      };
    }
    if (i > 0) {
      const prev = path[i - 1];
      if (!areOrthogonallyAdjacent(prev, curr)) {
        return {
          valid: false,
          status: 'illegal_jump',
          message: `Cannot jump from (${prev}) to (${curr}). Move only to connected adjacent nodes.`,
          invalidIndex: i,
          optimalLength,
        };
      }
      if (blockedEdges.has(edgeKey(prev, curr))) {
        return {
          valid: false,
          status: 'blocked_edge',
          message: `The bridge between (${prev}) and (${curr}) is sealed. Route around it.`,
          invalidIndex: i,
          optimalLength,
        };
      }
    }
  }

  if (path[path.length - 1] !== endK) {
    return {
      valid: false,
      status: 'incomplete',
      message: 'Good route so far, but you have not reached the Finish beacon yet.',
      optimalLength,
    };
  }

  return {
    valid: true,
    status: 'valid',
    message: 'Route verified. Path connected from Start to Finish with zero violations.',
    optimalLength,
  };
}

/**
 * Computes the next best hint node using BFS from the player's current tail
 * (or backtracks to the optimal prefix if the player wandered into a dead end).
 */
export function getNextHint(
  level: PuzzleLevel,
  currentPath: string[]
): { nextNode: string | null; backtrackTo?: number; message: string; remainingSteps: number } {
  const startK = nodeKey(level.start.row, level.start.col);
  const endK = nodeKey(level.end.row, level.end.col);

  const hasAdvancedRules =
    getPuzzleType(level) !== 'grid' ||
    (level.keys?.length ?? 0) > 0 ||
    (level.portals?.length ?? 0) > 0 ||
    (level.foods?.length ?? 0) > 0 ||
    (level.guards?.length ?? 0) > 0 ||
    Boolean(level.ringConfig?.rotations?.length);

  if (hasAdvancedRules) {
    const full = solvePathPuzzle(level);
    if (!full) {
      return { nextNode: null, message: 'No legal route found for this board.', remainingSteps: 0 };
    }
    if (currentPath.length === 0) {
      return {
        nextNode: full[0],
        message: 'Start at the parent animal tile highlighted on the board.',
        remainingSteps: Math.max(0, full.length - 1),
      };
    }
    const matchesPrefix =
      currentPath.length <= full.length &&
      currentPath.every((n, i) => n === full[i]);
    if (matchesPrefix) {
      if (currentPath.length === full.length) {
        return {
          nextNode: null,
          message: 'Route complete! Press Check Path to reunite the family.',
          remainingSteps: 0,
        };
      }
      const nextNode = full[currentPath.length];
      const rem = full.length - currentPath.length;
      return {
        nextNode,
        message: `Follow the highlighted tile (${nextNode}) — ${rem} step${rem === 1 ? '' : 's'} remain along the optimal route.`,
        remainingSteps: rem,
      };
    }
    // Diverged: suggest backtracking to longest matching prefix
    let common = 0;
    while (common < currentPath.length && common < full.length && currentPath[common] === full[common]) {
      common += 1;
    }
    const nextNode = full[common] ?? full[1] ?? null;
    const stepsBack = Math.max(1, currentPath.length - common);
    return {
      nextNode,
      backtrackTo: Math.max(0, common - 1),
      message: `${level.hintNote} (Undo ${stepsBack} step${stepsBack === 1 ? '' : 's'} and step toward ${nextNode}.)`,
      remainingSteps: Math.max(0, full.length - common),
    };
  }

  if (currentPath.length === 0) {
    return {
      nextNode: startK,
      message: 'Begin at the green Start node highlighted on the grid.',
      remainingSteps: (findShortestPathBFS(level)?.length ?? 1) - 1,
    };
  }

  const tail = currentPath[currentPath.length - 1];
  if (tail === endK) {
    return {
      nextNode: null,
      message: 'You are already at the Finish beacon. Click Check Path to verify.',
      remainingSteps: 0,
    };
  }

  const visitedSet = new Set(currentPath.slice(0, -1));
  const fromTail = findShortestPathBFS(level, tail, endK, visitedSet);
  if (fromTail && fromTail.length > 1) {
    const nextNode = fromTail[1];
    const { row, col } = parseNodeKey(nextNode);
    return {
      nextNode,
      message: `Move to node (${row}, ${col}). ${fromTail.length - 1} step${fromTail.length - 1 === 1 ? '' : 's'} remain from here.`,
      remainingSteps: fromTail.length - 1,
    };
  }

  // Player is boxed in or in a dead end — find the furthest index along current path with a valid exit
  const fullOptimal = findShortestPathBFS(level, startK, endK);
  if (!fullOptimal) {
    return { nextNode: null, message: 'No route exists for this board.', remainingSteps: 0 };
  }

  for (let i = currentPath.length - 2; i >= 0; i--) {
    const prefixSet = new Set(currentPath.slice(0, i));
    const recovery = findShortestPathBFS(level, currentPath[i], endK, prefixSet);
    if (recovery && recovery.length > 1) {
      const nextNode = recovery[1];
      const stepsBack = currentPath.length - 1 - i;
      return {
        nextNode,
        backtrackTo: i,
        message: `Dead end detected. Undo ${stepsBack} move${stepsBack === 1 ? '' : 's'} and step toward (${nextNode}).`,
        remainingSteps: recovery.length - 1,
      };
    }
  }

  return {
    nextNode: fullOptimal[1] ?? null,
    backtrackTo: 0,
    message: 'Reset the route and follow the highlighted beacon from Start.',
    remainingSteps: fullOptimal.length - 1,
  };
}

/**
 * Calculates final score breakdown and 1–3 star rating.
 */
export function calculateScore(
  level: PuzzleLevel,
  movesUsed: number,
  timeSeconds: number,
  hintsUsed: number
): ScoreBreakdown {
  const optimalMoves = findShortestPathBFS(level)?.length
    ? findShortestPathBFS(level)!.length - 1
    : level.parMoves;
  const par = Math.max(optimalMoves, level.parMoves);

  const extraMoves = Math.max(0, movesUsed - par);
  const efficiencyBonus = Math.max(0, Math.round(level.basePoints * 0.5 - extraMoves * 25));
  const timeRatio = Math.max(0, 1 - timeSeconds / Math.max(1, level.targetTime * 1.5));
  const timeBonus = Math.round(level.basePoints * 0.35 * timeRatio);
  const hintPenalty = hintsUsed * 45;

  const raw = level.basePoints + efficiencyBonus + timeBonus - hintPenalty;
  const totalScore = Math.max(Math.round(level.basePoints * 0.35), raw);

  let stars: 1 | 2 | 3 = 1;
  if (extraMoves === 0 && hintsUsed === 0) {
    stars = 3;
  } else if (extraMoves <= 2 && hintsUsed <= 1) {
    stars = 2;
  } else {
    stars = 1;
  }

  return {
    basePoints: level.basePoints,
    efficiencyBonus,
    timeBonus,
    hintPenalty,
    totalScore,
    stars,
  };
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computePlayerStats(
  progress: Record<string, LevelProgress>,
  campaignLevels: PuzzleLevel[]
): {
  totalPoints: number;
  completedCount: number;
  totalStars: number;
  maxStars: number;
  bestScore: number;
  playerLevel: number;
  xpIntoLevel: number;
  xpPerLevel: number;
} {
  let totalPoints = 0;
  let completedCount = 0;
  let totalStars = 0;
  let bestScore = 0;

  for (const [id, entry] of Object.entries(progress)) {
    if (entry.completed) {
      totalPoints += entry.bestScore;
      bestScore = Math.max(bestScore, entry.bestScore);
      if (campaignLevels.some((l) => l.id === id)) {
        completedCount += 1;
        totalStars += entry.stars;
      }
    }
  }

  const xpPerLevel = 650;
  const playerLevel = Math.floor(totalPoints / xpPerLevel) + 1;
  const xpIntoLevel = totalPoints % xpPerLevel;

  return {
    totalPoints,
    completedCount,
    totalStars,
    maxStars: campaignLevels.length * 3,
    bestScore,
    playerLevel,
    xpIntoLevel,
    xpPerLevel,
  };
}

export function evaluateAchievements(
  state: PersistedState,
  campaignLevels: PuzzleLevel[],
  defs: AchievementDef[]
): Array<AchievementDef & { earned: boolean; progress: number }> {
  const stats = computePlayerStats(state.progress, campaignLevels);
  const threeStarCount = campaignLevels.filter((l) => (state.progress[l.id]?.stars ?? 0) === 3).length;
  const beginnerDone = campaignLevels
    .filter((l) => l.difficulty === 'Beginner')
    .filter((l) => state.progress[l.id]?.completed).length;
  const intermediateDone = campaignLevels
    .filter((l) => l.difficulty === 'Intermediate')
    .filter((l) => state.progress[l.id]?.completed).length;
  const advancedDone = campaignLevels
    .filter((l) => l.difficulty === 'Advanced')
    .filter((l) => state.progress[l.id]?.completed).length;
  const expertDone = campaignLevels
    .filter((l) => l.difficulty === 'Expert')
    .filter((l) => state.progress[l.id]?.completed).length;
  const noHintWins = state.history.filter((h) => h.hintsUsed === 0).length;
  const fastWin = state.history.some((h) => h.timeSeconds <= 20);
  const dailyDone = state.progress['daily-1']?.completed ? 1 : 0;

  return defs.map((def) => {
    let progress = 0;
    switch (def.id) {
      case 'first-route':
        progress = Math.min(def.target, stats.completedCount);
        break;
      case 'beginner-clear':
        progress = Math.min(def.target, beginnerDone);
        break;
      case 'intermediate-clear':
        progress = Math.min(def.target, intermediateDone);
        break;
      case 'advanced-clear':
        progress = Math.min(def.target, advancedDone);
        break;
      case 'expert-clear':
        progress = Math.min(def.target, expertDone);
        break;
      case 'perfect-three':
        progress = Math.min(def.target, threeStarCount);
        break;
      case 'pure-instinct':
        progress = Math.min(def.target, noHintWins);
        break;
      case 'speed-runner':
        progress = fastWin ? 1 : 0;
        break;
      case 'daily-spark':
        progress = Math.min(def.target, dailyDone);
        break;
      case 'streak-keeper':
        progress = Math.min(def.target, state.profile.streakDays);
        break;
      default:
        progress = 0;
    }
    return {
      ...def,
      progress,
      earned: progress >= def.target,
    };
  });
}

export function mergeLevelProgress(
  existing: LevelProgress | undefined,
  score: number,
  moves: number,
  timeSeconds: number,
  stars: 1 | 2 | 3
): { updated: LevelProgress; isNewBest: boolean } {
  if (!existing || !existing.completed) {
    return {
      updated: {
        completed: true,
        bestScore: score,
        bestMoves: moves,
        bestTime: timeSeconds,
        stars,
        attempts: (existing?.attempts ?? 0) + 1,
      },
      isNewBest: true,
    };
  }
  const isNewBest = score > existing.bestScore;
  return {
    updated: {
      completed: true,
      bestScore: Math.max(existing.bestScore, score),
      bestMoves: Math.min(existing.bestMoves, moves),
      bestTime: Math.min(existing.bestTime, timeSeconds),
      stars: Math.max(existing.stars, stars) as 0 | 1 | 2 | 3,
      attempts: existing.attempts + 1,
    },
    isNewBest,
  };
}

export const I18N: Record<
  LanguageCode,
  {
    navHome: string;
    navExplore: string;
    navHowToPlay: string;
    navLeaderboard: string;
    navAbout: string;
    login: string;
    signUp: string;
    dashboard: string;
    checkPath: string;
    undo: string;
    reset: string;
    hint: string;
    pause: string;
    resume: string;
    moves: string;
    time: string;
    score: string;
    level: string;
    par: string;
  }
> = {
  en: {
    navHome: 'Home',
    navExplore: 'Explore',
    navHowToPlay: 'How to Play',
    navLeaderboard: 'Leaderboard',
    navAbout: 'About',
    login: 'Login',
    signUp: 'Sign Up',
    dashboard: 'Dashboard',
    checkPath: 'Check Path',
    undo: 'Undo',
    reset: 'Reset',
    hint: 'Hint',
    pause: 'Pause',
    resume: 'Resume',
    moves: 'Moves',
    time: 'Time',
    score: 'Score',
    level: 'Level',
    par: 'Par',
  },
  es: {
    navHome: 'Inicio',
    navExplore: 'Explorar',
    navHowToPlay: 'Cómo jugar',
    navLeaderboard: 'Clasificación',
    navAbout: 'Acerca de',
    login: 'Entrar',
    signUp: 'Registrarse',
    dashboard: 'Panel',
    checkPath: 'Verificar ruta',
    undo: 'Deshacer',
    reset: 'Reiniciar',
    hint: 'Pista',
    pause: 'Pausar',
    resume: 'Reanudar',
    moves: 'Pasos',
    time: 'Tiempo',
    score: 'Puntos',
    level: 'Nivel',
    par: 'Meta',
  },
  fr: {
    navHome: 'Accueil',
    navExplore: 'Explorer',
    navHowToPlay: 'Règles',
    navLeaderboard: 'Classement',
    navAbout: 'À propos',
    login: 'Connexion',
    signUp: 'Inscription',
    dashboard: 'Tableau',
    checkPath: 'Valider',
    undo: 'Annuler',
    reset: 'Réinitialiser',
    hint: 'Indice',
    pause: 'Pause',
    resume: 'Reprendre',
    moves: 'Coups',
    time: 'Temps',
    score: 'Score',
    level: 'Niveau',
    par: 'Par',
  },
};
