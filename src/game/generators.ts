import { measureDifficulty, solveColorConnect, solvePathPuzzle } from './solvers';
import {
  BlockedEdge,
  ConnectIcon,
  ConnectPairDef,
  Difficulty,
  GridCoord,
  GuardDef,
  PuzzleLevel,
} from './types';

function k(r: number, c: number): string {
  return `${r},${c}`;
}

function ek(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

/** Deterministic Mulberry32 PRNG so every seeded puzzle is identical for every player and server check. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Generates a perfect thin-wall maze via seeded DFS, optionally removing extra walls for gentler difficulty. */
function buildThinWallEdges(
  rows: number,
  cols: number,
  seed: number,
  extraOpenings: number
): BlockedEdge[] {
  const rng = createRng(seed);
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const open = new Set<string>();
  const dirs = [
    { dr: -1, dc: 0 },
    { dr: 1, dc: 0 },
    { dr: 0, dc: -1 },
    { dr: 0, dc: 1 },
  ];

  const stack: GridCoord[] = [{ row: 0, col: 0 }];
  visited[0][0] = true;

  while (stack.length > 0) {
    const curr = stack[stack.length - 1];
    const neighbors = shuffle(dirs, rng)
      .map(({ dr, dc }) => ({ row: curr.row + dr, col: curr.col + dc }))
      .filter((n) => n.row >= 0 && n.row < rows && n.col >= 0 && n.col < cols && !visited[n.row][n.col]);

    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }

    const next = neighbors[0];
    visited[next.row][next.col] = true;
    open.add(ek(k(curr.row, curr.col), k(next.row, next.col)));
    stack.push(next);
  }

  // Collect all closed interior edges
  const closed: Array<{ from: string; to: string }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r + 1 < rows) {
        const edge = ek(k(r, c), k(r + 1, c));
        if (!open.has(edge)) closed.push({ from: k(r, c), to: k(r + 1, c) });
      }
      if (c + 1 < cols) {
        const edge = ek(k(r, c), k(r, c + 1));
        if (!open.has(edge)) closed.push({ from: k(r, c), to: k(r, c + 1) });
      }
    }
  }

  // Open a few extra walls on easier difficulties to reduce dead ends
  const toOpen = new Set(
    shuffle(closed, rng)
      .slice(0, Math.min(extraOpenings, closed.length))
      .map((e) => ek(e.from, e.to))
  );

  return closed.filter((e) => !toOpen.has(ek(e.from, e.to)));
}

/** Generates a seeded Wall Maze level (or 3D raised-wall maze level). */
export function generateWallOr3DMaze(opts: {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  description: string;
  difficulty: Difficulty;
  puzzleType: 'wall' | 'maze3d';
  seed: number;
  rows: number;
  cols: number;
  extraOpenings: number;
  targetTime: number;
  basePoints: number;
  hintNote: string;
  isStageSample?: boolean;
}): PuzzleLevel {
  const blockedEdges = buildThinWallEdges(opts.rows, opts.cols, opts.seed, opts.extraOpenings);
  const draft: PuzzleLevel = {
    id: opts.id,
    number: opts.number,
    title: opts.title,
    subtitle: opts.subtitle,
    description: opts.description,
    difficulty: opts.difficulty,
    puzzleType: opts.puzzleType,
    seed: opts.seed,
    isStageSample: opts.isStageSample,
    rows: opts.rows,
    cols: opts.cols,
    start: { row: 0, col: 0 },
    end: { row: opts.rows - 1, col: opts.cols - 1 },
    blocked: [],
    blockedEdges,
    parMoves: 10,
    targetTime: opts.targetTime,
    basePoints: opts.basePoints,
    hintNote: opts.hintNote,
    artwork: opts.puzzleType === 'maze3d' ? 'advanced' : 'beginner',
  };

  const sol = solvePathPuzzle(draft);
  if (!sol) throw new Error(`Generated ${opts.puzzleType} maze ${opts.id} is unsolvable!`);
  draft.parMoves = sol.length - 1;
  draft.difficultyMetrics = measureDifficulty(draft);
  return draft;
}

/** Generates a seeded concentric Ring Maze: start on the outer ring, travel inward to center (row === rings, col === 0). */
export function generateRingMaze(opts: {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  description: string;
  difficulty: Difficulty;
  seed: number;
  rings: number;
  sectors: number;
  extraOpenings: number;
  centerDoors: number;
  targetTime: number;
  basePoints: number;
  hintNote: string;
  isStageSample?: boolean;
}): PuzzleLevel {
  const rng = createRng(opts.seed);
  const { rings, sectors } = opts;
  const visited = new Set<string>();
  const open = new Set<string>();

  const neighborsOf = (node: GridCoord): GridCoord[] => {
    const res: GridCoord[] = [
      { row: node.row, col: (node.col + 1) % sectors },
      { row: node.row, col: (node.col - 1 + sectors) % sectors },
    ];
    if (node.row > 0) res.push({ row: node.row - 1, col: node.col });
    if (node.row < rings - 1) res.push({ row: node.row + 1, col: node.col });
    return res;
  };

  // Carve spanning tree across the ring bands (center node doors are added explicitly afterwards)
  const stack: GridCoord[] = [{ row: 0, col: 0 }];
  visited.add(k(0, 0));

  while (stack.length > 0) {
    const curr = stack[stack.length - 1];
    const nexts = shuffle(neighborsOf(curr), rng).filter((n) => !visited.has(k(n.row, n.col)));
    if (nexts.length === 0) {
      stack.pop();
      continue;
    }
    const next = nexts[0];
    visited.add(k(next.row, next.col));
    open.add(ek(k(curr.row, curr.col), k(next.row, next.col)));
    stack.push(next);
  }

  // Pick doorway(s) into the center sanctuary opposite the start sector
  const preferredDoorSectors = shuffle(
    Array.from({ length: sectors }, (_, i) => i).filter((s) => s !== 0),
    rng
  );
  // Put at least one door roughly opposite start for a satisfying journey around the rings
  const opposite = Math.floor(sectors / 2);
  const openDoors = new Set<number>([opposite]);
  for (const s of preferredDoorSectors) {
    if (openDoors.size >= opts.centerDoors) break;
    openDoors.add(s);
  }
  for (const s of openDoors) {
    open.add(ek(k(rings - 1, s), k(rings, 0)));
  }

  // Gather all blocked ring edges (arc walls + radial walls + sealed center doors)
  const closedRing: BlockedEdge[] = [];
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < sectors; s++) {
      // Arc neighbor (same ring, next sector)
      const sNext = (s + 1) % sectors;
      const arc = ek(k(r, s), k(r, sNext));
      if (!open.has(arc)) closedRing.push({ from: k(r, s), to: k(r, sNext) });
      // Radial neighbor (next inner ring)
      if (r + 1 < rings) {
        const rad = ek(k(r, s), k(r + 1, s));
        if (!open.has(rad)) closedRing.push({ from: k(r, s), to: k(r + 1, s) });
      }
    }
  }

  const extraOpened = new Set(
    shuffle(closedRing, rng)
      .slice(0, Math.min(opts.extraOpenings, closedRing.length))
      .map((e) => ek(e.from, e.to))
  );

  const blockedEdges: BlockedEdge[] = closedRing.filter((e) => !extraOpened.has(ek(e.from, e.to)));
  // Add sealed doors into the center
  for (let s = 0; s < sectors; s++) {
    if (!openDoors.has(s)) {
      blockedEdges.push({ from: k(rings - 1, s), to: k(rings, 0) });
    }
  }

  const draft: PuzzleLevel = {
    id: opts.id,
    number: opts.number,
    title: opts.title,
    subtitle: opts.subtitle,
    description: opts.description,
    difficulty: opts.difficulty,
    puzzleType: 'ring',
    seed: opts.seed,
    isStageSample: opts.isStageSample,
    rows: rings + 1,
    cols: sectors,
    start: { row: 0, col: 0 },
    end: { row: rings, col: 0 },
    blocked: [],
    blockedEdges,
    ringConfig: { rings, sectors, centerDoors: opts.centerDoors },
    parMoves: 8,
    targetTime: opts.targetTime,
    basePoints: opts.basePoints,
    hintNote: opts.hintNote,
    artwork: 'beginner',
  };

  const sol = solvePathPuzzle(draft);
  if (!sol) throw new Error(`Generated ring maze ${opts.id} is unsolvable!`);
  draft.parMoves = sol.length - 1;
  draft.difficultyMetrics = measureDifficulty(draft);
  return draft;
}

/** Builds a Sneaky Maze level with collectible food and sleeping/patrolling cats, solver-verified. */
export function buildSneakyMaze(opts: {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  description: string;
  difficulty: Difficulty;
  seed: number;
  rows: number;
  cols: number;
  start: GridCoord;
  end: GridCoord;
  blocked: GridCoord[];
  blockedEdges?: BlockedEdge[];
  foods: GridCoord[];
  guards: GuardDef[];
  moveLimit?: number;
  targetTime: number;
  basePoints: number;
  hintNote: string;
  isStageSample?: boolean;
}): PuzzleLevel {
  const draft: PuzzleLevel = {
    id: opts.id,
    number: opts.number,
    title: opts.title,
    subtitle: opts.subtitle,
    description: opts.description,
    difficulty: opts.difficulty,
    puzzleType: 'sneaky',
    seed: opts.seed,
    isStageSample: opts.isStageSample,
    rows: opts.rows,
    cols: opts.cols,
    start: opts.start,
    end: opts.end,
    blocked: opts.blocked,
    blockedEdges: opts.blockedEdges,
    foods: opts.foods,
    guards: opts.guards,
    moveLimit: opts.moveLimit,
    parMoves: 10,
    targetTime: opts.targetTime,
    basePoints: opts.basePoints,
    hintNote: opts.hintNote,
    artwork: 'beginner',
  };

  const sol = solvePathPuzzle(draft);
  if (!sol) throw new Error(`Sneaky maze ${opts.id} is unsolvable!`);
  draft.parMoves = sol.length - 1;
  draft.difficultyMetrics = measureDifficulty(draft);
  return draft;
}

const PAIR_PALETTE: Array<{ id: string; name: string; color: string; icon: ConnectIcon }> = [
  { id: 'coral', name: 'Coral Fox', color: '#F05265', icon: 'fox' },
  { id: 'mint', name: 'Mint Turtle', color: '#14B384', icon: 'turtle' },
  { id: 'blue', name: 'Ocean Bird', color: '#1769FF', icon: 'bird' },
  { id: 'amber', name: 'Honey Bee', color: '#F59E0B', icon: 'bee' },
  { id: 'violet', name: 'Berry Bunny', color: '#7C3AED', icon: 'bunny' },
  { id: 'cyan', name: 'Wave Fish', color: '#0891B2', icon: 'fish' },
  { id: 'copper', name: 'Amber Bear', color: '#B45309', icon: 'bear' },
  { id: 'indigo', name: 'Night Owl', color: '#4338CA', icon: 'owl' },
  { id: 'rose', name: 'Blossom Panda', color: '#DB2777', icon: 'panda' },
  { id: 'teal', name: 'Deep Whale', color: '#0F766E', icon: 'whale' },
];

/** Builds a guaranteed-solvable Colour Connect puzzle by splitting a serpentine Hamiltonian path into contiguous pairs. */
export function generateColorConnect(opts: {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  description: string;
  difficulty: Difficulty;
  seed: number;
  rows: number;
  cols: number;
  pairCount: number;
  targetTime: number;
  basePoints: number;
  hintNote: string;
  isStageSample?: boolean;
}): PuzzleLevel {
  const rng = createRng(opts.seed);
  // Construct serpentine Hamiltonian covering 100% of grid cells
  const tour: GridCoord[] = [];
  for (let r = 0; r < opts.rows; r++) {
    if (r % 2 === 0) {
      for (let c = 0; c < opts.cols; c++) tour.push({ row: r, col: c });
    } else {
      for (let c = opts.cols - 1; c >= 0; c--) tour.push({ row: r, col: c });
    }
  }

  // Optionally transpose or flip deterministically for visual variety
  const flipH = rng() > 0.5;
  const flipV = rng() > 0.5;
  const transformed = tour.map((pt) => ({
    row: flipV ? opts.rows - 1 - pt.row : pt.row,
    col: flipH ? opts.cols - 1 - pt.col : pt.col,
  }));

  const total = transformed.length;
  const baseLen = Math.floor(total / opts.pairCount);
  let remainder = total % opts.pairCount;

  const connectPairs: ConnectPairDef[] = [];
  let cursor = 0;
  for (let i = 0; i < opts.pairCount; i++) {
    const segLen = baseLen + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    const start = transformed[cursor];
    const end = transformed[cursor + segLen - 1];
    cursor += segLen;
    const style = PAIR_PALETTE[i % PAIR_PALETTE.length];
    connectPairs.push({
      id: style.id,
      name: style.name,
      color: style.color,
      icon: style.icon,
      start,
      end,
    });
  }

  const draft: PuzzleLevel = {
    id: opts.id,
    number: opts.number,
    title: opts.title,
    subtitle: opts.subtitle,
    description: opts.description,
    difficulty: opts.difficulty,
    puzzleType: 'connect',
    seed: opts.seed,
    isStageSample: opts.isStageSample,
    rows: opts.rows,
    cols: opts.cols,
    start: connectPairs[0].start,
    end: connectPairs[0].end,
    blocked: [],
    connectPairs,
    parMoves: total - connectPairs.length,
    targetTime: opts.targetTime,
    basePoints: opts.basePoints,
    hintNote: opts.hintNote,
    artwork: 'beginner',
  };

  // Verify solvability with the real backtracking solver!
  const verified = solveColorConnect(draft);
  if (!verified) throw new Error(`Colour Connect ${opts.id} failed backtracking solver!`);
  draft.difficultyMetrics = measureDifficulty(draft);
  return draft;
}
