import { createRng } from './generators';
import { measureDifficulty, solveColorConnect, solvePathPuzzle } from './solvers';
import { BlockedEdge, GridCoord, PuzzleLevel } from './types';

function k(r: number, c: number): string {
  return `${r},${c}`;
}

function ek(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Builds a dense seeded thin-wall maze respecting optional blocked/carved cells. */
function buildDenseWalls(
  rows: number,
  cols: number,
  seed: number,
  blocked: GridCoord[],
  extraOpenings: number,
  start: GridCoord
): BlockedEdge[] {
  const rng = createRng(seed);
  const blockedSet = new Set(blocked.map((b) => k(b.row, b.col)));
  const visited = new Set<string>([k(start.row, start.col)]);
  const open = new Set<string>();
  const dirs = [
    { dr: -1, dc: 0 },
    { dr: 1, dc: 0 },
    { dr: 0, dc: -1 },
    { dr: 0, dc: 1 },
  ];

  const stack: GridCoord[] = [start];
  while (stack.length > 0) {
    const curr = stack[stack.length - 1];
    const nexts = shuffle(dirs, rng)
      .map(({ dr, dc }) => ({ row: curr.row + dr, col: curr.col + dc }))
      .filter(
        (n) =>
          n.row >= 0 &&
          n.row < rows &&
          n.col >= 0 &&
          n.col < cols &&
          !blockedSet.has(k(n.row, n.col)) &&
          !visited.has(k(n.row, n.col))
      );
    if (nexts.length === 0) {
      stack.pop();
      continue;
    }
    const next = nexts[0];
    visited.add(k(next.row, next.col));
    open.add(ek(k(curr.row, curr.col), k(next.row, next.col)));
    stack.push(next);
  }

  const closed: BlockedEdge[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (blockedSet.has(k(r, c))) continue;
      if (r + 1 < rows && !blockedSet.has(k(r + 1, c))) {
        const edge = ek(k(r, c), k(r + 1, c));
        if (!open.has(edge)) closed.push({ from: k(r, c), to: k(r + 1, c) });
      }
      if (c + 1 < cols && !blockedSet.has(k(r, c + 1))) {
        const edge = ek(k(r, c), k(r, c + 1));
        if (!open.has(edge)) closed.push({ from: k(r, c), to: k(r, c + 1) });
      }
    }
  }

  const opened = new Set(
    shuffle(closed, rng)
      .slice(0, Math.min(extraOpenings, closed.length))
      .map((e) => ek(e.from, e.to))
  );
  return closed.filter((e) => !opened.has(ek(e.from, e.to)));
}

function finalizePathLevel(draft: PuzzleLevel, moveSlack: number): PuzzleLevel {
  const sol = solvePathPuzzle(draft);
  if (!sol) {
    throw new Error(`Master sample ${draft.id} (${draft.title}) failed solver verification!`);
  }
  const opt = sol.length - 1;
  draft.parMoves = opt;
  draft.moveLimit = opt + moveSlack;
  draft.difficultyMetrics = measureDifficulty(draft);
  return draft;
}

/** 26 — HONEY TRAIL (Sample): Dense wall maze on cream graph paper with ordered honey keys & gates. */
function buildHoneyTrailSample(): PuzzleLevel {
  const start = { row: 0, col: 0 };
  const end = { row: 6, col: 6 };
  const edges = buildDenseWalls(7, 7, 26001, [], 5, start);
  // Ensure BOTH entry edges to the hive (6,6) are controlled: seal (6,5)|(6,6), gate (5,6)|(6,6) with Key 2!
  const controlSet = new Set([ek('5,6', '6,6'), ek('6,5', '6,6'), ek('0,4', '0,5'), ek('5,1', '6,1')]);
  const filteredEdges = edges.filter((e) => !controlSet.has(ek(e.from, e.to)));
  filteredEdges.push({ from: '6,5', to: '6,6' });

  return finalizePathLevel(
    {
      id: 'lvl-26',
      number: 26,
      title: 'Honey Trail I',
      subtitle: 'Master Sample · Honey Trail',
      description:
        'Navigate a dense cream graph-paper honeycomb maze. Collect Amber Key 1 before Royal Key 2 to unlock the hive gate and guide Mama Bee home.',
      difficulty: 'Master',
      puzzleType: 'wall',
      masterTheme: 'honey',
      isMasterSample: true,
      seed: 26001,
      rows: 7,
      cols: 7,
      start,
      end,
      blocked: [],
      blockedEdges: filteredEdges,
      keys: [
        { id: 'honey-k1', row: 0, col: 5, color: '#D97706', label: '1', order: 1 },
        { id: 'honey-k2', row: 6, col: 1, color: '#7C2D12', label: '2', order: 2 },
      ],
      gates: [
        { id: 'honey-g1', keyId: 'honey-k1', from: '5,1', to: '6,1', color: '#D97706' },
        { id: 'honey-g2', keyId: 'honey-k2', from: '5,6', to: '6,6', color: '#7C2D12' },
      ],
      maxHints: 3,
      parMoves: 20,
      targetTime: 160,
      basePoints: 2500,
      hintNote: 'Collect Honey Key 1 in the upper-right wing first, then pick up Key 2 in the lower-left wing to open the final hive gate.',
      artwork: 'advanced',
    },
    14
  );
}

/** 27 — FROZEN KINGDOM (Sample): Irregular carved ice island maze, bear to cub & igloo. */
function buildFrozenKingdomSample(): PuzzleLevel {
  const blocked: GridCoord[] = [
    // Carved outer corners create an irregular glacial island silhouette
    { row: 0, col: 0 },
    { row: 0, col: 1 },
    { row: 0, col: 5 },
    { row: 0, col: 6 },
    { row: 1, col: 6 },
    { row: 5, col: 0 },
    { row: 6, col: 0 },
    { row: 6, col: 1 },
    { row: 6, col: 5 },
    { row: 6, col: 6 },
  ];
  const start = { row: 1, col: 0 };
  const end = { row: 5, col: 6 };
  const edges = buildDenseWalls(7, 7, 27001, blocked, 1, start);
  const controlSet = new Set([ek('4,6', '5,6'), ek('5,5', '5,6')]);
  const filteredEdges = edges.filter((e) => !controlSet.has(ek(e.from, e.to)));
  filteredEdges.push({ from: '5,5', to: '5,6' });

  return finalizePathLevel(
    {
      id: 'lvl-27',
      number: 27,
      title: 'Frozen Kingdom I',
      subtitle: 'Master Sample · Frozen Kingdom',
      description:
        'Cross a carved irregular glacier maze where dead ends double back through freezing walls. Fetch the Frost Key before reaching the igloo sanctuary.',
      difficulty: 'Master',
      puzzleType: 'wall',
      masterTheme: 'frozen',
      irregularShape: true,
      isMasterSample: true,
      seed: 27001,
      rows: 7,
      cols: 7,
      start,
      end,
      blocked,
      blockedEdges: filteredEdges,
      keys: [{ id: 'frost-k1', row: 0, col: 3, color: '#0284C7', label: '1', order: 1 }],
      gates: [{ id: 'frost-g1', keyId: 'frost-k1', from: '4,6', to: '5,6', color: '#0284C7' }],
      maxHints: 3,
      parMoves: 22,
      targetTime: 170,
      basePoints: 2650,
      hintNote: 'Climb up to the northern ice peak for the Frost Key, then trace back toward the carved southern igloo pass.',
      artwork: 'advanced',
    },
    12
  );
}

/** 28 — RING FORTRESS (Sample): Layered square fortress maze with deterministic rotating rings. */
function buildRingFortressSample(): PuzzleLevel {
  const rings = 3;
  const sectors = 8;
  const blockedEdges: BlockedEdge[] = [
    // Outer ring (ring 0) doorways into ring 1: sector 2 and sector 6 open; others walled
    { from: '0,0', to: '1,0' },
    { from: '0,1', to: '1,1' },
    { from: '0,3', to: '1,3' },
    { from: '0,4', to: '1,4' },
    { from: '0,5', to: '1,5' },
    { from: '0,7', to: '1,7' },
    // Middle ring (ring 1) doorways into ring 2: sector 4 and sector 0 open; others walled
    { from: '1,1', to: '2,1' },
    { from: '1,2', to: '2,2' },
    { from: '1,3', to: '2,3' },
    { from: '1,5', to: '2,5' },
    { from: '1,6', to: '2,6' },
    { from: '1,7', to: '2,7' },
    // Innermost ring (ring 2) to center keep: sector 1 open (1 royal gate!)
    { from: '2,0', to: '3,0' },
    { from: '2,2', to: '3,0' },
    { from: '2,3', to: '3,0' },
    { from: '2,4', to: '3,0' },
    { from: '2,5', to: '3,0' },
    { from: '2,6', to: '3,0' },
    { from: '2,7', to: '3,0' },
    // Strategic fortress barrier walls inside rings
    { from: '0,1', to: '0,2' },
    { from: '1,4', to: '1,5' },
    { from: '2,3', to: '2,4' },
    { from: '2,6', to: '2,7' },
  ];

  return finalizePathLevel(
    {
      id: 'lvl-28',
      number: 28,
      title: 'Ring Fortress I',
      subtitle: 'Master Sample · Ring Fortress',
      description:
        'A layered square stone fortress where the outer battlements rotate clockwise and the middle rampart rotates counter-clockwise every 3 moves. Time your breach to the keep!',
      difficulty: 'Master',
      puzzleType: 'ring',
      masterTheme: 'ring_fortress',
      isMasterSample: true,
      seed: 28001,
      rows: rings + 1,
      cols: sectors,
      start: { row: 0, col: 0 },
      end: { row: rings, col: 0 },
      blocked: [],
      blockedEdges,
      ringConfig: {
        rings,
        sectors,
        shape: 'square',
        centerDoors: 1,
        rotations: [
          { ring: 0, stepInterval: 3, direction: 1 },
          { ring: 1, stepInterval: 3, direction: -1 },
        ],
      },
      maxHints: 3,
      parMoves: 10,
      targetTime: 185,
      basePoints: 2800,
      hintNote: 'Every 3 moves the outer ring shifts clockwise and the middle ring shifts counter-clockwise. Step through the open emerald doorway!',
      artwork: 'advanced',
    },
    10
  );
}

/** 29 — CAT AND CHEESE (Sample): Red-walled pantry maze with 3 cheese wedges & patrolling cats. */
function buildCatAndCheeseSample(): PuzzleLevel {
  return finalizePathLevel(
    {
      id: 'lvl-29',
      number: 29,
      title: 'Cat and Cheese I',
      subtitle: 'Master Sample · Cat and Cheese',
      description:
        'Slip past crimson pantry walls, gather all 3 golden cheese wedges, and dodge both the sleeping cat and two patrolling sentries before reaching the burrow.',
      difficulty: 'Master',
      puzzleType: 'sneaky',
      masterTheme: 'cat_cheese',
      isMasterSample: true,
      seed: 29001,
      rows: 7,
      cols: 7,
      start: { row: 0, col: 0 },
      end: { row: 6, col: 6 },
      blocked: [
        { row: 1, col: 1 },
        { row: 1, col: 5 },
        { row: 3, col: 3 },
        { row: 5, col: 1 },
        { row: 5, col: 5 },
      ],
      blockedEdges: [
        { from: '0,2', to: '1,2' },
        { from: '2,0', to: '2,1' },
        { from: '2,4', to: '2,5' },
        { from: '3,1', to: '4,1' },
        { from: '4,3', to: '4,4' },
        { from: '5,3', to: '6,3' },
        { from: '6,2', to: '6,3' },
      ],
      foods: [
        { row: 0, col: 5 },
        { row: 3, col: 0 },
        { row: 6, col: 1 },
      ],
      guards: [
        {
          id: 'cc-nap',
          name: 'Whiskers',
          kind: 'sleeping',
          patrol: [{ row: 2, col: 3 }],
        },
        {
          id: 'cc-patrol-a',
          name: 'Mittens',
          kind: 'patrol',
          patrol: [
            { row: 2, col: 5 },
            { row: 3, col: 5 },
            { row: 4, col: 5 },
            { row: 3, col: 5 },
          ],
        },
        {
          id: 'cc-patrol-b',
          name: 'Shadow',
          kind: 'patrol',
          patrol: [
            { row: 4, col: 2 },
            { row: 4, col: 3 },
            { row: 4, col: 2 },
            { row: 3, col: 2 },
          ],
        },
      ],
      maxHints: 3,
      parMoves: 20,
      targetTime: 190,
      basePoints: 2950,
      hintNote: 'Watch the dashed red patrol arrows to predict every cat’s next tile. Collect all 3 cheeses before heading to (7,7).',
      artwork: 'advanced',
    },
    10
  );
}

/** 30 — COLOUR CHAOS (Sample): 6 interlocking non-crossing colour pairs filling 100% of a 6x6 prism board. */
function buildColorChaosSample(): PuzzleLevel {
  const connectPairs = [
    { id: 'coral', name: 'Coral Fox', color: '#F05265', icon: 'fox' as const, start: { row: 0, col: 0 }, end: { row: 2, col: 0 } },
    { id: 'mint', name: 'Mint Turtle', color: '#14B384', icon: 'turtle' as const, start: { row: 3, col: 0 }, end: { row: 3, col: 1 } },
    { id: 'blue', name: 'Ocean Bird', color: '#1769FF', icon: 'bird' as const, start: { row: 2, col: 1 }, end: { row: 5, col: 2 } },
    { id: 'amber', name: 'Honey Bee', color: '#F59E0B', icon: 'bee' as const, start: { row: 5, col: 3 }, end: { row: 0, col: 4 } },
    { id: 'violet', name: 'Berry Bunny', color: '#7C3AED', icon: 'bunny' as const, start: { row: 0, col: 5 }, end: { row: 2, col: 5 } },
    { id: 'cyan', name: 'Wave Fish', color: '#0891B2', icon: 'fish' as const, start: { row: 3, col: 5 }, end: { row: 5, col: 4 } },
  ];
  const level: PuzzleLevel = {
    id: 'lvl-30',
    number: 30,
    title: 'Colour Chaos I',
    subtitle: 'Master Sample · Colour Chaos',
    description:
      'Link all 6 interlocking animal pairs across a 6×6 prism board without crossing a single trail. Every single tile must be filled to complete the rescue.',
    difficulty: 'Master',
    puzzleType: 'connect',
    masterTheme: 'color_chaos',
    isMasterSample: true,
    seed: 30001,
    rows: 6,
    cols: 6,
    start: connectPairs[0].start,
    end: connectPairs[0].end,
    blocked: [],
    connectPairs,
    parMoves: 30,
    maxHints: 2,
    targetTime: 200,
    basePoints: 3100,
    hintNote: 'Trace the wrapping hooks on the left and right edges first — they force the Honey Bee trail diagonally across the center to fill 36/36 tiles.',
    artwork: 'advanced',
  };
  const check = solveColorConnect(level);
  if (!check) {
    throw new Error('Master sample lvl-30 Colour Chaos failed solver verification!');
  }
  level.difficultyMetrics = measureDifficulty(level);
  return level;
}

/** 31 — CRYSTAL LABYRINTH (Sample): Tilted 3D turquoise maze with raised walls, ordered keys & paired portals. */
function buildCrystalLabyrinthSample(): PuzzleLevel {
  const start = { row: 0, col: 0 };
  const end = { row: 6, col: 6 };
  const edges = buildDenseWalls(7, 7, 31001, [], 2, start);
  // Make the final crystal sanctuary strictly gated by Key 2 (which requires Key 1 first)
  const controlSet = new Set([ek('5,6', '6,6'), ek('6,5', '6,6')]);
  const filteredEdges = edges.filter((e) => !controlSet.has(ek(e.from, e.to)));
  filteredEdges.push({ from: '6,5', to: '6,6' });

  return finalizePathLevel(
    {
      id: 'lvl-31',
      number: 31,
      title: 'Crystal Labyrinth I',
      subtitle: 'Master Sample · Crystal Labyrinth',
      description:
        'Traverse a tilted 3D turquoise crystal maze with raised walls, paired shimmering portals, and ordered crystal keys unlocking the final vault gate.',
      difficulty: 'Master',
      puzzleType: 'maze3d',
      masterTheme: 'crystal_labyrinth',
      isMasterSample: true,
      seed: 31001,
      rows: 7,
      cols: 7,
      start,
      end,
      blocked: [],
      blockedEdges: filteredEdges,
      keys: [
        { id: 'crys-k1', row: 2, col: 6, color: '#06B6D4', label: '1', order: 1 },
        { id: 'crys-k2', row: 6, col: 0, color: '#7C3AED', label: '2', order: 2 },
      ],
      gates: [
        { id: 'crys-g1', keyId: 'crys-k1', from: '3,2', to: '3,3', color: '#06B6D4' },
        { id: 'crys-g2', keyId: 'crys-k2', from: '5,6', to: '6,6', color: '#7C3AED' },
      ],
      portals: [
        {
          id: 'p-aqua',
          from: { row: 1, col: 1 },
          to: { row: 4, col: 5 },
          color: '#14B8A6',
          label: 'A',
        },
        {
          id: 'p-prism',
          from: { row: 5, col: 2 },
          to: { row: 0, col: 4 },
          color: '#8B5CF6',
          label: 'B',
        },
      ],
      maxHints: 3,
      parMoves: 18,
      targetTime: 220,
      basePoints: 3400,
      hintNote: 'Step onto a glowing Portal ring (A or B) to teleport instantly to its matching crystal twin. Collect Key 1 before Key 2 to open the vault!',
      artwork: 'advanced',
    },
    14
  );
}

/**
 * Six Master sample levels (one from each of the six Master styles: Levels 26–31).
 * Awaiting player approval before generating the remaining 18 style levels + Grand Finale.
 */
export const MASTER_SAMPLE_LEVELS: PuzzleLevel[] = [
  buildHoneyTrailSample(),
  buildFrozenKingdomSample(),
  buildRingFortressSample(),
  buildCatAndCheeseSample(),
  buildColorChaosSample(),
  buildCrystalLabyrinthSample(),
];
