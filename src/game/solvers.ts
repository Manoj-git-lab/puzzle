import {
  DifficultyMetrics,
  GridCoord,
  GuardDef,
  PuzzleLevel,
  PuzzleSubmission,
  PuzzleType,
  ValidationResult,
} from './types';

function coordKey(row: number, col: number): string {
  return `${row},${col}`;
}

function parseCoordKey(key: string): GridCoord {
  const [r, c] = key.split(',').map(Number);
  return { row: r, col: c };
}

function makeEdgeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function getPuzzleType(level: PuzzleLevel): PuzzleType {
  return level.puzzleType ?? 'grid';
}

export function getGuardPositionAtStep(guard: GuardDef, step: number): string {
  if (guard.patrol.length === 0) return '-1,-1';
  if (guard.kind === 'sleeping' || guard.patrol.length === 1) {
    return coordKey(guard.patrol[0].row, guard.patrol[0].col);
  }
  const idx = ((step % guard.patrol.length) + guard.patrol.length) % guard.patrol.length;
  const pos = guard.patrol[idx];
  return coordKey(pos.row, pos.col);
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.max(1, (a / gcd(a, b)) * b);
}

export function getRingShiftAtStep(level: PuzzleLevel, ring: number, step: number): number {
  const rules = level.ringConfig?.rotations;
  const sectors = level.ringConfig?.sectors ?? 8;
  if (!rules || rules.length === 0 || sectors <= 0) return 0;
  const rule = rules.find((r) => r.ring === ring);
  if (!rule || rule.stepInterval <= 0) return 0;
  const ticks = Math.floor(Math.max(0, step) / rule.stepInterval);
  return ((ticks * rule.direction) % sectors + sectors) % sectors;
}

/**
 * Checks whether an edge on a ring maze is blocked by a wall at the given move step.
 * When a ring rotates, its internal arc walls and its inward doorway(s) rotate together.
 */
export function isRingEdgeBlockedAtStep(
  level: PuzzleLevel,
  a: string,
  b: string,
  step: number,
  blockedEdgesSet?: Set<string>
): boolean {
  const set =
    blockedEdgesSet ?? new Set((level.blockedEdges ?? []).map((e) => makeEdgeKey(e.from, e.to)));
  const rc = level.ringConfig;
  if (!rc || getPuzzleType(level) !== 'ring' || !rc.rotations || rc.rotations.length === 0) {
    return set.has(makeEdgeKey(a, b));
  }
  const { rings, sectors } = rc;
  const ca = parseCoordKey(a);
  const cb = parseCoordKey(b);
  const mod = (x: number) => ((x % sectors) + sectors) % sectors;

  // Same ring (arc wall inside ring ca.row)
  if (ca.row === cb.row && ca.row < rings) {
    const shift = getRingShiftAtStep(level, ca.row, step);
    const ba = coordKey(ca.row, mod(ca.col - shift));
    const bb = coordKey(cb.row, mod(cb.col - shift));
    return set.has(makeEdgeKey(ba, bb));
  }

  // Adjacent rings or innermost ring -> center sanctuary
  // The doorway belongs to the OUTER ring of the pair (smaller row index).
  const outer = ca.row < cb.row ? ca : cb;
  const inner = ca.row < cb.row ? cb : ca;
  const shift = getRingShiftAtStep(level, outer.row, step);
  const baseOuter = coordKey(outer.row, mod(outer.col - shift));
  const baseInner =
    inner.row === rings ? coordKey(rings, 0) : coordKey(inner.row, mod(outer.col - shift));
  return set.has(makeEdgeKey(baseOuter, baseInner));
}

/** Returns the paired portal destination coordinate key, if any. */
export function getPortalTarget(level: PuzzleLevel, key: string): string | null {
  for (const p of level.portals ?? []) {
    const a = coordKey(p.from.row, p.from.col);
    const b = coordKey(p.to.row, p.to.col);
    if (key === a) return b;
    if (key === b) return a;
  }
  return null;
}

export function isPortalEdge(level: PuzzleLevel, a: string, b: string): boolean {
  for (const p of level.portals ?? []) {
    const pk = makeEdgeKey(coordKey(p.from.row, p.from.col), coordKey(p.to.row, p.to.col));
    if (pk === makeEdgeKey(a, b)) return true;
  }
  return false;
}

export function getGuardCycleLength(level: PuzzleLevel): number {
  const guards = level.guards ?? [];
  let cycle = 1;
  for (const g of guards) {
    if (g.kind === 'patrol' && g.patrol.length > 1) {
      cycle = lcm(cycle, g.patrol.length);
    }
  }
  const rc = level.ringConfig;
  if (rc && rc.rotations && rc.rotations.length > 0) {
    for (const rule of rc.rotations) {
      if (rule.stepInterval > 0) {
        cycle = lcm(cycle, rule.stepInterval * rc.sectors);
      }
    }
  }
  return Math.min(64, cycle);
}

/** Checks whether key index `idx` can be collected given current `keyMask` (respecting `KeyDef.order`). */
export function canCollectKeyAtMask(level: PuzzleLevel, idx: number, keyMask: number): boolean {
  const keys = level.keys ?? [];
  const target = keys[idx];
  if (!target) return false;
  if (target.order === undefined) return true;
  for (let i = 0; i < keys.length; i++) {
    const other = keys[i];
    if (other.order !== undefined && other.order < target.order && (keyMask & (1 << i)) === 0) {
      return false;
    }
  }
  return true;
}

export function collectKeysAtNode(level: PuzzleLevel, node: string, keyMask: number): number {
  const keys = level.keys ?? [];
  let nextMask = keyMask;
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < keys.length; i++) {
      if ((nextMask & (1 << i)) !== 0) continue;
      if (coordKey(keys[i].row, keys[i].col) === node && canCollectKeyAtMask(level, i, nextMask)) {
        nextMask |= 1 << i;
        changed = true;
      }
    }
  }
  return nextMask;
}

/** Returns whether two coordinates are adjacent on the level's topology (grid, ring, or portal pair). */
export function areNeighborsOnLevel(level: PuzzleLevel, a: string, b: string): boolean {
  if (isPortalEdge(level, a, b)) return true;
  if (getPuzzleType(level) === 'ring' && level.ringConfig) {
    const { rings, sectors } = level.ringConfig;
    const ca = parseCoordKey(a);
    const cb = parseCoordKey(b);
    const aIsCenter = ca.row === rings && ca.col === 0;
    const bIsCenter = cb.row === rings && cb.col === 0;
    if (aIsCenter && bIsCenter) return false;
    if (aIsCenter) return cb.row === rings - 1 && cb.col >= 0 && cb.col < sectors;
    if (bIsCenter) return ca.row === rings - 1 && ca.col >= 0 && ca.col < sectors;
    if (ca.row < 0 || ca.row >= rings || cb.row < 0 || cb.row >= rings) return false;
    if (ca.col < 0 || ca.col >= sectors || cb.col < 0 || cb.col >= sectors) return false;
    // Same ring: adjacent sector (wraps around!)
    if (ca.row === cb.row) {
      const diff = Math.abs(ca.col - cb.col);
      return diff === 1 || diff === sectors - 1;
    }
    // Adjacent rings: same sector
    return Math.abs(ca.row - cb.row) === 1 && ca.col === cb.col;
  }
  const ca = parseCoordKey(a);
  const cb = parseCoordKey(b);
  return Math.abs(ca.row - cb.row) + Math.abs(ca.col - cb.col) === 1;
}

/** Returns all structurally adjacent open nodes at the given step (handles portals and rotating rings). */
export function getTopologyNeighbors(level: PuzzleLevel, key: string, step = 0): string[] {
  const blockedNodes = new Set(level.blocked.map((c) => coordKey(c.row, c.col)));
  const blockedEdges = new Set((level.blockedEdges ?? []).map((e) => makeEdgeKey(e.from, e.to)));
  const candidates: string[] = [];

  if (getPuzzleType(level) === 'ring' && level.ringConfig) {
    const { rings, sectors } = level.ringConfig;
    const { row, col } = parseCoordKey(key);
    if (row === rings && col === 0) {
      for (let s = 0; s < sectors; s++) {
        candidates.push(coordKey(rings - 1, s));
      }
    } else if (row >= 0 && row < rings && col >= 0 && col < sectors) {
      candidates.push(coordKey(row, (col + 1) % sectors));
      candidates.push(coordKey(row, (col - 1 + sectors) % sectors));
      if (row > 0) candidates.push(coordKey(row - 1, col));
      if (row < rings - 1) candidates.push(coordKey(row + 1, col));
      else candidates.push(coordKey(rings, 0));
    }
  } else {
    const { row, col } = parseCoordKey(key);
    const dirs = [
      { dr: -1, dc: 0 },
      { dr: 1, dc: 0 },
      { dr: 0, dc: -1 },
      { dr: 0, dc: 1 },
    ];
    for (const { dr, dc } of dirs) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < level.rows && nc >= 0 && nc < level.cols) {
        candidates.push(coordKey(nr, nc));
      }
    }
  }

  const portalDest = getPortalTarget(level, key);
  const openAdj = candidates.filter(
    (nk) => !blockedNodes.has(nk) && !isRingEdgeBlockedAtStep(level, key, nk, step, blockedEdges)
  );
  if (portalDest && !blockedNodes.has(portalDest) && !openAdj.includes(portalDest)) {
    openAdj.push(portalDest);
  }
  return openAdj;
}

function buildGateMap(level: PuzzleLevel): Map<string, { keyId: string; color: string; id: string }> {
  const map = new Map<string, { keyId: string; color: string; id: string }>();
  for (const g of level.gates ?? []) {
    map.set(makeEdgeKey(g.from, g.to), { keyId: g.keyId, color: g.color, id: g.id });
  }
  return map;
}

function buildFoodIndexMap(level: PuzzleLevel): Map<string, number> {
  const map = new Map<string, number>();
  (level.foods ?? []).forEach((f, idx) => {
    map.set(coordKey(f.row, f.col), idx);
  });
  return map;
}

function isCaughtByGuard(level: PuzzleLevel, prevKey: string, nextKey: string, nextStep: number): GuardDef | null {
  for (const g of level.guards ?? []) {
    const guardAtNext = getGuardPositionAtStep(g, nextStep);
    if (nextKey === guardAtNext) return g;
    if (g.kind === 'patrol' && g.patrol.length > 1) {
      const guardAtPrev = getGuardPositionAtStep(g, nextStep - 1);
      // Prevent head-on swap with patrolling guard
      if (prevKey === guardAtNext && nextKey === guardAtPrev) return g;
    }
  }
  return null;
}

/**
 * State-space BFS solver for grid, wall, ring, sneaky, and 3D mazes.
 * Handles thin walls, ordered keys & gates, portals, rotating rings,
 * collectible food, move limits, and sleeping/patrolling guards.
 */
export function solvePathPuzzle(level: PuzzleLevel): string[] | null {
  const startK = coordKey(level.start.row, level.start.col);
  const endK = coordKey(level.end.row, level.end.col);
  const blockedNodes = new Set(level.blocked.map((c) => coordKey(c.row, c.col)));
  if (blockedNodes.has(startK) || blockedNodes.has(endK)) return null;

  const keys = level.keys ?? [];
  const foods = level.foods ?? [];
  const guards = level.guards ?? [];
  const keyIndexById = new Map<string, number>();
  keys.forEach((k, idx) => keyIndexById.set(k.id, idx));

  const gateMap = buildGateMap(level);
  const foodMap = buildFoodIndexMap(level);
  const targetFoodMask = (1 << foods.length) - 1;
  const cycle = getGuardCycleLength(level);
  const hasTimeDynamics =
    guards.some((g) => g.kind === 'patrol' && g.patrol.length > 1) ||
    Boolean(level.ringConfig?.rotations && level.ringConfig.rotations.length > 0);
  const maxSteps = level.moveLimit ?? 400;

  const initKeyMask = collectKeysAtNode(level, startK, 0);
  let initFoodMask = 0;
  const startFood = foodMap.get(startK);
  if (startFood !== undefined) initFoodMask |= 1 << startFood;

  // Reject if player starts on a static sleeping guard
  if (guards.some((g) => getGuardPositionAtStep(g, 0) === startK)) return null;

  if (startK === endK && initFoodMask === targetFoodMask) return [startK];

  interface QueueItem {
    node: string;
    keyMask: number;
    foodMask: number;
    step: number;
    parent: number;
  }

  const stateId = (n: string, km: number, fm: number, t: number) =>
    `${n}|${km}|${fm}|${hasTimeDynamics ? t % cycle : 0}`;

  const items: QueueItem[] = [{ node: startK, keyMask: initKeyMask, foodMask: initFoodMask, step: 0, parent: -1 }];
  const visited = new Set<string>([stateId(startK, initKeyMask, initFoodMask, 0)]);

  let head = 0;
  while (head < items.length) {
    const curr = items[head];
    head += 1;
    if (curr.step >= maxSteps) continue;

    // Walls on rotating rings are evaluated at curr.step (the state before stepping)
    const neighbors = getTopologyNeighbors(level, curr.node, curr.step);
    for (const nk of neighbors) {
      const gate = gateMap.get(makeEdgeKey(curr.node, nk));
      if (gate) {
        const kIdx = keyIndexById.get(gate.keyId);
        if (kIdx === undefined || (curr.keyMask & (1 << kIdx)) === 0) continue;
      }

      const nextStep = curr.step + 1;
      if (isCaughtByGuard(level, curr.node, nk, nextStep)) continue;

      const nextKeyMask = collectKeysAtNode(level, nk, curr.keyMask);
      let nextFoodMask = curr.foodMask;
      const foodIdx = foodMap.get(nk);
      if (foodIdx !== undefined) nextFoodMask |= 1 << foodIdx;

      if (nk === endK && nextFoodMask === targetFoodMask) {
        const path: string[] = [nk];
        let pIdx = head - 1;
        while (pIdx !== -1) {
          path.push(items[pIdx].node);
          pIdx = items[pIdx].parent;
        }
        path.reverse();
        return path;
      }

      const sid = stateId(nk, nextKeyMask, nextFoodMask, nextStep);
      if (visited.has(sid)) continue;
      visited.add(sid);
      items.push({
        node: nk,
        keyMask: nextKeyMask,
        foodMask: nextFoodMask,
        step: nextStep,
        parent: head - 1,
      });
    }
  }

  return null;
}

/**
 * Validates any path-based puzzle submission (grid, wall, ring, sneaky, 3D).
 */
export function validatePathPuzzle(level: PuzzleLevel, path: string[]): ValidationResult {
  const startK = coordKey(level.start.row, level.start.col);
  const endK = coordKey(level.end.row, level.end.col);
  const blockedNodes = new Set(level.blocked.map((c) => coordKey(c.row, c.col)));
  const blockedEdges = new Set((level.blockedEdges ?? []).map((e) => makeEdgeKey(e.from, e.to)));
  const gateMap = buildGateMap(level);
  const keys = level.keys ?? [];
  const keyIndexById = new Map<string, number>();
  keys.forEach((k, idx) => keyIndexById.set(k.id, idx));
  const foods = level.foods ?? [];
  const foodMap = buildFoodIndexMap(level);

  const optimal = solvePathPuzzle(level);
  const optimalLength = optimal ? optimal.length - 1 : undefined;

  if (!Array.isArray(path) || path.length === 0) {
    return {
      valid: false,
      status: 'empty',
      message: 'Start drawing from the parent animal to trace your route.',
      optimalLength,
    };
  }

  if (path[0] !== startK) {
    return {
      valid: false,
      status: 'wrong_start',
      message: 'Your route must start on the parent animal tile.',
      invalidIndex: 0,
      optimalLength,
    };
  }

  let keyMask = collectKeysAtNode(level, startK, 0);
  let foodMask = 0;
  const sf = foodMap.get(startK);
  if (sf !== undefined) foodMask |= 1 << sf;

  if ((level.guards ?? []).some((g) => getGuardPositionAtStep(g, 0) === startK)) {
    return {
      valid: false,
      status: 'caught_guard',
      message: 'Watch out! A sleepy cat is blocking the start tile.',
      invalidIndex: 0,
      optimalLength,
    };
  }

  for (let i = 0; i < path.length; i++) {
    const curr = path[i];
    if (blockedNodes.has(curr)) {
      return {
        valid: false,
        status: 'blocked_node',
        message: 'That tile is blocked. Draw a safe path around it.',
        invalidIndex: i,
        optimalLength,
      };
    }

    if (i > 0) {
      const prev = path[i - 1];
      if (!areNeighborsOnLevel(level, prev, curr)) {
        return {
          valid: false,
          status: 'illegal_jump',
          message: 'Stay connected — move only one step at a time to a neighboring space.',
          invalidIndex: i,
          optimalLength,
        };
      }
      if (!isPortalEdge(level, prev, curr) && isRingEdgeBlockedAtStep(level, prev, curr, i - 1, blockedEdges)) {
        return {
          valid: false,
          status: 'blocked_edge',
          message: level.ringConfig?.rotations?.length
            ? 'A rotating fortress wall closed that passage on this step!'
            : 'There is a wall in the way. Go around through an open corridor.',
          invalidIndex: i,
          optimalLength,
        };
      }
      const gate = gateMap.get(makeEdgeKey(prev, curr));
      if (gate) {
        const kIdx = keyIndexById.get(gate.keyId);
        if (kIdx === undefined || (keyMask & (1 << kIdx)) === 0) {
          const reqOrder = kIdx !== undefined ? keys[kIdx]?.order : undefined;
          return {
            valid: false,
            status: 'locked_gate',
            message:
              reqOrder !== undefined && reqOrder > 1
                ? `That gate is locked! Collect keys in order (starting before Key ${reqOrder}).`
                : 'That gate is locked! Pick up the matching key first.',
            invalidIndex: i,
            optimalLength,
          };
        }
      }
      const guard = isCaughtByGuard(level, prev, curr, i);
      if (guard) {
        return {
          valid: false,
          status: 'caught_guard',
          message:
            guard.kind === 'sleeping'
              ? `Shh! You bumped into sleeping ${guard.name}! Sneak around.`
              : `Oh no! ${guard.name} spotted you! Time your route carefully.`,
          invalidIndex: i,
          optimalLength,
        };
      }
    }

    keyMask = collectKeysAtNode(level, curr, keyMask);
    const fIdx = foodMap.get(curr);
    if (fIdx !== undefined) foodMask |= 1 << fIdx;
  }

  const movesUsed = path.length - 1;
  if (level.moveLimit !== undefined && movesUsed > level.moveLimit) {
    return {
      valid: false,
      status: 'move_limit',
      message: `Too many moves (${movesUsed}/${level.moveLimit}). Find a shorter route!`,
      optimalLength,
    };
  }

  const targetFoodMask = (1 << foods.length) - 1;
  if (foods.length > 0 && foodMask !== targetFoodMask) {
    const collected = foods.filter((_, idx) => (foodMask & (1 << idx)) !== 0).length;
    return {
      valid: false,
      status: 'missing_food',
      message: `Collect all the food first! (${collected}/${foods.length} gathered.)`,
      optimalLength,
    };
  }

  if (path[path.length - 1] !== endK) {
    return {
      valid: false,
      status: 'incomplete',
      message: 'Almost there! Keep drawing to reach the destination.',
      optimalLength,
    };
  }

  return {
    valid: true,
    status: 'valid',
    message: 'Route verified! Family safely reunited.',
    optimalLength,
  };
}

/**
 * Validates a Colour Connect submission:
 * - every pair has a path starting at start (or end) and ending at the opposite endpoint
 * - paths are orthogonally connected
 * - no paths cross or share any tile
 * - every non-blocked tile on the board is filled
 */
export function validateColorConnect(
  level: PuzzleLevel,
  connectPaths: Record<string, string[]>
): ValidationResult {
  const pairs = level.connectPairs ?? [];
  const blocked = new Set(level.blocked.map((c) => coordKey(c.row, c.col)));
  const totalOpenTiles = level.rows * level.cols - blocked.size;
  const occupied = new Map<string, string>();

  if (!connectPaths || typeof connectPaths !== 'object') {
    return {
      valid: false,
      status: 'empty',
      message: 'Connect each matching pair of animals to fill the board.',
      optimalLength: totalOpenTiles - pairs.length,
    };
  }

  for (const pair of pairs) {
    const path = connectPaths[pair.id];
    const startK = coordKey(pair.start.row, pair.start.col);
    const endK = coordKey(pair.end.row, pair.end.col);
    if (!Array.isArray(path) || path.length < 2) {
      return {
        valid: false,
        status: 'incomplete',
        message: `Connect the ${pair.name} pair to finish the puzzle.`,
        pairId: pair.id,
        optimalLength: totalOpenTiles - pairs.length,
      };
    }

    const forward = path[0] === startK && path[path.length - 1] === endK;
    const backward = path[0] === endK && path[path.length - 1] === startK;
    if (!forward && !backward) {
      return {
        valid: false,
        status: 'incomplete',
        message: `Finish connecting the ${pair.name} pair between both matching tiles.`,
        pairId: pair.id,
        optimalLength: totalOpenTiles - pairs.length,
      };
    }

    const seenInPair = new Set<string>();
    for (let i = 0; i < path.length; i++) {
      const k = path[i];
      const { row, col } = parseCoordKey(k);
      if (row < 0 || row >= level.rows || col < 0 || col >= level.cols || blocked.has(k)) {
        return {
          valid: false,
          status: 'blocked_node',
          message: `The ${pair.name} path goes off the board.`,
          pairId: pair.id,
          invalidIndex: i,
        };
      }
      if (seenInPair.has(k)) {
        return {
          valid: false,
          status: 'crossing_path',
          message: `The ${pair.name} path loops over itself.`,
          pairId: pair.id,
          invalidIndex: i,
        };
      }
      seenInPair.add(k);
      const other = occupied.get(k);
      if (other && other !== pair.id) {
        return {
          valid: false,
          status: 'crossing_path',
          message: 'Paths cannot cross or share tiles! Reroute around the other trail.',
          pairId: pair.id,
          invalidIndex: i,
        };
      }
      if (i > 0) {
        const prev = path[i - 1];
        const cp = parseCoordKey(prev);
        if (Math.abs(cp.row - row) + Math.abs(cp.col - col) !== 1) {
          return {
            valid: false,
            status: 'illegal_jump',
            message: 'Draw a smooth line step by step with no diagonal jumps.',
            pairId: pair.id,
            invalidIndex: i,
          };
        }
      }
      occupied.set(k, pair.id);
    }
  }

  if (occupied.size < totalOpenTiles) {
    const remaining = totalOpenTiles - occupied.size;
    return {
      valid: false,
      status: 'empty_tiles',
      message: `Fill every tile! ${remaining} open tile${remaining === 1 ? '' : 's'} still empty.`,
      optimalLength: totalOpenTiles - pairs.length,
    };
  }

  return {
    valid: true,
    status: 'valid',
    message: 'Every pair connected and every tile filled!',
    optimalLength: totalOpenTiles - pairs.length,
  };
}

/**
 * Backtracking solver for Colour Connect puzzles with isolated-pocket pruning.
 * Finds a complete set of non-crossing orthogonal paths filling 100% of open tiles.
 */
export function solveColorConnect(level: PuzzleLevel, maxNodes = 250000): Record<string, string[]> | null {
  const pairs = level.connectPairs ?? [];
  if (pairs.length === 0) return null;

  const blocked = new Set(level.blocked.map((c) => coordKey(c.row, c.col)));
  const totalOpen = level.rows * level.cols - blocked.size;

  const dirs = [
    { dr: -1, dc: 0 },
    { dr: 1, dc: 0 },
    { dr: 0, dc: -1 },
    { dr: 0, dc: 1 },
  ];

  // Track grid occupancy (-1 = empty, >=0 = pair index)
  const owner: number[][] = Array.from({ length: level.rows }, () => Array(level.cols).fill(-1));
  const paths: string[][] = pairs.map((p) => [coordKey(p.start.row, p.start.col)]);
  pairs.forEach((p, idx) => {
    owner[p.start.row][p.start.col] = idx;
    owner[p.end.row][p.end.col] = idx;
  });

  // Fast isolated-dead-end check: no empty non-endpoint cell may have 0 usable neighbors.
  function hasDeadEmptyCell(activePairIdx: number): boolean {
    const activeEnd = pairs[activePairIdx].end;
    const activeTail = parseCoordKey(paths[activePairIdx][paths[activePairIdx].length - 1]);
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        if (owner[r][c] !== -1 || blocked.has(coordKey(r, c))) continue;
        let deg = 0;
        for (const { dr, dc } of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= level.rows || nc < 0 || nc >= level.cols) continue;
          if (blocked.has(coordKey(nr, nc))) continue;
          if (owner[nr][nc] === -1) {
            deg += 1;
          } else if (
            (nr === activeTail.row && nc === activeTail.col) ||
            (nr === activeEnd.row && nc === activeEnd.col)
          ) {
            deg += 1;
          } else {
            // Adjacent to an unfinished future pair's start or end counts as usable
            for (let pi = activePairIdx + 1; pi < pairs.length; pi++) {
              const p = pairs[pi];
              if (
                (nr === p.start.row && nc === p.start.col) ||
                (nr === p.end.row && nc === p.end.col)
              ) {
                deg += 1;
                break;
              }
            }
          }
          if (deg >= 2) break;
        }
        if (deg < 2) return true;
      }
    }
    return false;
  }

  let visitedNodes = 0;

  function dfs(pairIdx: number, filledCount: number): boolean {
    visitedNodes += 1;
    if (visitedNodes > maxNodes) return false;

    if (pairIdx === pairs.length) {
      return filledCount === totalOpen;
    }

    const pair = pairs[pairIdx];
    const endK = coordKey(pair.end.row, pair.end.col);
    const currPath = paths[pairIdx];
    const currKey = currPath[currPath.length - 1];
    const { row, col } = parseCoordKey(currKey);

    // Order candidates closer to the target endpoint first
    const candidates: Array<{ r: number; c: number; dist: number; isEnd: boolean }> = [];
    for (const { dr, dc } of dirs) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr < 0 || nr >= level.rows || nc < 0 || nc >= level.cols) continue;
      const nk = coordKey(nr, nc);
      if (blocked.has(nk)) continue;
      const isEnd = nk === endK;
      if (!isEnd && owner[nr][nc] !== -1) continue;
      const dist = Math.abs(nr - pair.end.row) + Math.abs(nc - pair.end.col);
      candidates.push({ r: nr, c: nc, dist, isEnd });
    }
    candidates.sort((a, b) => a.dist - b.dist);

    for (const cand of candidates) {
      const nk = coordKey(cand.r, cand.c);
      if (cand.isEnd) {
        currPath.push(nk);
        if (dfs(pairIdx + 1, filledCount)) return true;
        currPath.pop();
      } else {
        owner[cand.r][cand.c] = pairIdx;
        currPath.push(nk);
        if (!hasDeadEmptyCell(pairIdx) && dfs(pairIdx, filledCount + 1)) return true;
        currPath.pop();
        owner[cand.r][cand.c] = -1;
      }
    }
    return false;
  }

  const solved = dfs(0, pairs.length * 2);
  if (!solved) return null;

  const result: Record<string, string[]> = {};
  pairs.forEach((p, idx) => {
    result[p.id] = paths[idx];
  });
  return result;
}

/** Unified authoritative validator shared by client and server. */
export function validatePuzzleSubmission(
  level: PuzzleLevel,
  submission: PuzzleSubmission
): ValidationResult {
  if (getPuzzleType(level) === 'connect') {
    return validateColorConnect(level, submission.connectPaths ?? {});
  }
  return validatePathPuzzle(level, submission.path ?? []);
}

/** Measures graph dead ends, branching factor, optimal moves, and composite difficulty score. */
export function measureDifficulty(level: PuzzleLevel): DifficultyMetrics {
  const type = getPuzzleType(level);
  if (type === 'connect') {
    const pairs = level.connectPairs ?? [];
    const open = level.rows * level.cols - level.blocked.length;
    const optimalMoves = open - pairs.length;
    const score = Math.round(optimalMoves * 2 + pairs.length * 8);
    return {
      score,
      deadEnds: 0,
      branchingFactor: Number((pairs.length / Math.max(1, level.rows)).toFixed(2)),
      optimalMoves,
    };
  }

  const blocked = new Set(level.blocked.map((c) => coordKey(c.row, c.col)));
  const startK = coordKey(level.start.row, level.start.col);
  const endK = coordKey(level.end.row, level.end.col);
  const nodes: string[] = [];

  if (type === 'ring' && level.ringConfig) {
    const { rings, sectors } = level.ringConfig;
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < sectors; s++) {
        nodes.push(coordKey(r, s));
      }
    }
    nodes.push(coordKey(rings, 0));
  } else {
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const k = coordKey(r, c);
        if (!blocked.has(k)) nodes.push(k);
      }
    }
  }

  let deadEnds = 0;
  let totalDeg = 0;
  for (const k of nodes) {
    const deg = getTopologyNeighbors(level, k).length;
    totalDeg += deg;
    if (deg === 1 && k !== startK && k !== endK) deadEnds += 1;
  }

  const sol = solvePathPuzzle(level);
  const optimalMoves = sol ? sol.length - 1 : level.parMoves;
  const branchingFactor = Number((totalDeg / Math.max(1, nodes.length)).toFixed(2));
  const mechanicsWeight =
    (level.keys?.length ?? 0) * 14 +
    (level.foods?.length ?? 0) * 10 +
    (level.guards?.length ?? 0) * 16 +
    (level.moveLimit !== undefined ? 12 : 0);

  return {
    score: Math.round(optimalMoves * 2.5 + deadEnds * 6 + mechanicsWeight),
    deadEnds,
    branchingFactor,
    optimalMoves,
  };
}
