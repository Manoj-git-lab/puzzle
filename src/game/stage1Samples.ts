import {
  buildSneakyMaze,
  generateColorConnect,
  generateRingMaze,
  generateWallOr3DMaze,
} from './generators';
import { PuzzleLevel } from './types';

/**
 * Stage 1 sample levels (one Easy intro puzzle per new puzzle type: Levels 21–25).
 * Generated deterministically with seeded generators and solver-verified at load time.
 * Once approved, batches 21–40, 41–60, 61–80, and 81–100 will replace this preview set.
 */
export const STAGE1_SAMPLE_LEVELS: PuzzleLevel[] = [
  // 21 — WALL MAZE (Bee -> Hive)
  generateWallOr3DMaze({
    id: 'lvl-21',
    number: 21,
    title: 'Honeycomb Trail',
    subtitle: 'Wall Maze · Sample',
    description: 'Guide Mama Bee through delicate garden walls to bring sweet nectar back to her baby bee at the hive.',
    difficulty: 'Beginner',
    puzzleType: 'wall',
    seed: 21001,
    rows: 5,
    cols: 5,
    extraOpenings: 5,
    targetTime: 55,
    basePoints: 450,
    hintNote: 'Follow the open gaps between thin walls — Mama Bee cannot fly over the waxed garden panels.',
    isStageSample: true,
  }),

  // 22 — RING MAZE (Hedgehog -> Center Burrow)
  generateRingMaze({
    id: 'lvl-22',
    number: 22,
    title: 'Dewdrop Rings',
    subtitle: 'Ring Maze · Sample',
    description: 'Wind inward from the outer meadow ring to reunite Mother Hedgehog with her little hoglet at the center nest.',
    difficulty: 'Beginner',
    seed: 22001,
    rings: 3,
    sectors: 8,
    extraOpenings: 4,
    centerDoors: 2,
    targetTime: 65,
    basePoints: 500,
    hintNote: 'Circle around the outer ring to find the open archways leading inward toward the cozy center nest.',
    isStageSample: true,
  }),

  // 23 — SNEAKY MAZE (Mouse -> Burrow, collect cheese, avoid sleeping & patrolling cat)
  buildSneakyMaze({
    id: 'lvl-23',
    number: 23,
    title: 'Whispering Pantry',
    subtitle: 'Sneaky Maze · Sample',
    description: 'Collect both wedges of cheese and slip into the cozy burrow while avoiding the sleeping and patrolling cats!',
    difficulty: 'Beginner',
    seed: 23001,
    rows: 5,
    cols: 5,
    start: { row: 0, col: 0 },
    end: { row: 4, col: 4 },
    blocked: [
      { row: 1, col: 1 },
      { row: 3, col: 3 },
    ],
    foods: [
      { row: 0, col: 3 },
      { row: 3, col: 1 },
    ],
    guards: [
      {
        id: 'cat-nap',
        name: 'Napping Cat',
        kind: 'sleeping',
        patrol: [{ row: 2, col: 2 }],
      },
      {
        id: 'cat-scout',
        name: 'Scout Cat',
        kind: 'patrol',
        patrol: [
          { row: 2, col: 4 },
          { row: 1, col: 4 },
          { row: 2, col: 4 },
          { row: 3, col: 4 },
        ],
      },
    ],
    targetTime: 70,
    basePoints: 550,
    hintNote: 'Gather both cheese wedges first, stay clear of the napping cat in the middle, and watch the arrow showing where Scout Cat steps next!',
    isStageSample: true,
  }),

  // 24 — COLOUR CONNECT (3 matching meadow pairs, fill every tile)
  generateColorConnect({
    id: 'lvl-24',
    number: 24,
    title: 'Meadow Trails',
    subtitle: 'Colour Connect · Sample',
    description: 'Join every matching animal pair with non-crossing glowing trails and fill every single tile on the board.',
    difficulty: 'Beginner',
    seed: 24001,
    rows: 4,
    cols: 4,
    pairCount: 3,
    targetTime: 65,
    basePoints: 520,
    hintNote: 'Press on any animal endpoint and draw to its match. Paths cannot cross, and every tile must be filled!',
    isStageSample: true,
  }),

  // 25 — 3D MAZE (Bear -> Cubs Den)
  generateWallOr3DMaze({
    id: 'lvl-25',
    number: 25,
    title: 'Pine Canyon 3D',
    subtitle: '3D Maze · Sample',
    description: 'Explore a tilted 3D canyon with raised stone walls and guide Mama Bear safely down to her cubs.',
    difficulty: 'Beginner',
    puzzleType: 'maze3d',
    seed: 25001,
    rows: 5,
    cols: 5,
    extraOpenings: 5,
    targetTime: 65,
    basePoints: 560,
    hintNote: 'Use the exact same draw, tap, or arrow-key controls! Switch to Top view anytime if you prefer a flat look.',
    isStageSample: true,
  }),
];
