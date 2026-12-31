import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_PUZZLE_LEVELS,
  computeContiguousUnlockedNumbers,
  DAILY_CHALLENGE,
  getDailyBonusLevel,
  getNextUnfinishedLevel,
  isLevelUnlocked,
  PUZZLE_LEVELS,
  TUTORIAL_LEVEL,
} from '../levels';
import { verifyRunChain } from '../verifyOrder';
import { STAGE1_SAMPLE_LEVELS } from '../stage1Samples';
import { MASTER_SAMPLE_LEVELS } from '../masterSamples';
import {
  generateColorConnect,
  generateRingMaze,
  generateWallOr3DMaze,
} from '../generators';
import {
  getPuzzleType,
  isPortalEdge,
  isRingEdgeBlockedAtStep,
  measureDifficulty,
  solveColorConnect,
  solvePathPuzzle,
  validatePuzzleSubmission,
} from '../solvers';
import {
  calculateScore,
  findShortestPathBFS,
  getNextHint,
  mergeLevelProgress,
  nodeKey,
  validatePath,
} from '../engine';
import { PuzzleLevel } from '../types';

test('legacy 20 rescue levels remain intact and solvable with exact parMoves', () => {
  assert.equal(BASE_PUZZLE_LEVELS.length, 20, 'Levels 1–20 must remain untouched');
  const all = [TUTORIAL_LEVEL, ...BASE_PUZZLE_LEVELS, DAILY_CHALLENGE];
  for (const level of all) {
    const solution = findShortestPathBFS(level);
    assert.ok(solution, `Level ${level.id} (${level.title}) must be solvable`);
    assert.ok(solution.length >= 2, `Level ${level.id} path must have at least 2 nodes`);
    const validation = validatePath(level, solution);
    assert.equal(validation.valid, true, `Level ${level.id} BFS solution failed validation: ${validation.message}`);
    assert.equal(validation.status, 'valid');
    assert.equal(
      level.parMoves,
      solution.length - 1,
      `Level ${level.id} parMoves (${level.parMoves}) must match BFS shortest path (${solution.length - 1})`
    );
  }
});

test('Stage 1 contains 1 solvable sample level of each new puzzle type (levels 21–25)', () => {
  assert.equal(STAGE1_SAMPLE_LEVELS.length, 5, 'Stage 1 must have 5 sample levels');
  const types = new Set(STAGE1_SAMPLE_LEVELS.map((l) => getPuzzleType(l)));
  assert.deepEqual(
    Array.from(types).sort(),
    ['connect', 'maze3d', 'ring', 'sneaky', 'wall'],
    'Stage 1 must cover all 5 new puzzle types'
  );
  assert.equal(PUZZLE_LEVELS.length, 31, 'Campaign should include levels 1–20, 5 Stage 1 samples, and 6 Master samples');

  for (const level of STAGE1_SAMPLE_LEVELS) {
    const pType = getPuzzleType(level);
    if (pType === 'connect') {
      const sol = solveColorConnect(level);
      assert.ok(sol, `Colour Connect ${level.id} must be solvable`);
      const res = validatePuzzleSubmission(level, { connectPaths: sol });
      assert.equal(res.valid, true, `${level.id} failed connect validation: ${res.message}`);
    } else {
      const sol = solvePathPuzzle(level);
      assert.ok(sol, `Level ${level.id} (${pType}) must be solvable`);
      const res = validatePuzzleSubmission(level, { path: sol });
      assert.equal(res.valid, true, `${level.id} failed validation: ${res.message}`);
      assert.equal(level.parMoves, sol.length - 1, `${level.id} parMoves must match solver`);
    }
    const metrics = measureDifficulty(level);
    assert.ok(metrics.score > 0, `${level.id} difficulty score must be positive`);
  }
});

test('seeded generators are deterministic across repeated runs', () => {
  const w1 = generateWallOr3DMaze({
    id: 't-w', number: 21, title: 'W', subtitle: '', description: '', difficulty: 'Beginner',
    puzzleType: 'wall', seed: 21001, rows: 5, cols: 5, extraOpenings: 5, targetTime: 55, basePoints: 450, hintNote: '',
  });
  const w2 = generateWallOr3DMaze({
    id: 't-w', number: 21, title: 'W', subtitle: '', description: '', difficulty: 'Beginner',
    puzzleType: 'wall', seed: 21001, rows: 5, cols: 5, extraOpenings: 5, targetTime: 55, basePoints: 450, hintNote: '',
  });
  assert.deepEqual(w1.blockedEdges, w2.blockedEdges);

  const r1 = generateRingMaze({
    id: 't-r', number: 22, title: 'R', subtitle: '', description: '', difficulty: 'Beginner',
    seed: 22001, rings: 3, sectors: 8, extraOpenings: 4, centerDoors: 2, targetTime: 65, basePoints: 500, hintNote: '',
  });
  const r2 = generateRingMaze({
    id: 't-r', number: 22, title: 'R', subtitle: '', description: '', difficulty: 'Beginner',
    seed: 22001, rings: 3, sectors: 8, extraOpenings: 4, centerDoors: 2, targetTime: 65, basePoints: 500, hintNote: '',
  });
  assert.deepEqual(r1.blockedEdges, r2.blockedEdges);

  const c1 = generateColorConnect({
    id: 't-c', number: 24, title: 'C', subtitle: '', description: '', difficulty: 'Beginner',
    seed: 24001, rows: 4, cols: 4, pairCount: 3, targetTime: 65, basePoints: 520, hintNote: '',
  });
  const c2 = generateColorConnect({
    id: 't-c', number: 24, title: 'C', subtitle: '', description: '', difficulty: 'Beginner',
    seed: 24001, rows: 4, cols: 4, pairCount: 3, targetTime: 65, basePoints: 520, hintNote: '',
  });
  assert.deepEqual(c1.connectPairs, c2.connectPairs);
});

test('solver and validator enforce keys, gates, move limits, food, and sleeping/patrolling cats', () => {
  // Key + Gate + Move limit puzzle
  const gated: PuzzleLevel = {
    id: 'test-gated',
    number: 50,
    title: 'Key Test',
    subtitle: '',
    description: '',
    difficulty: 'Intermediate',
    puzzleType: 'wall',
    rows: 2,
    cols: 3,
    start: { row: 0, col: 0 },
    end: { row: 0, col: 2 },
    blocked: [],
    blockedEdges: [{ from: '1,1', to: '1,2' }],
    keys: [{ id: 'gold', row: 1, col: 0, color: '#F59E0B' }],
    gates: [{ id: 'g1', keyId: 'gold', from: '0,1', to: '0,2', color: '#F59E0B' }],
    moveLimit: 5,
    parMoves: 4,
    targetTime: 40,
    basePoints: 400,
    hintNote: '',
  };

  // Trying to pass locked gate directly must fail
  const blockedRes = validatePuzzleSubmission(gated, { path: ['0,0', '0,1', '0,2'] });
  assert.equal(blockedRes.valid, false);
  assert.equal(blockedRes.status, 'locked_gate');

  // Solver picks up key first then walks through the opened gate!
  const keySol = solvePathPuzzle(gated);
  assert.ok(keySol);
  assert.equal(validatePuzzleSubmission(gated, { path: keySol }).valid, true);
  assert.ok(keySol.includes('1,0'));

  // Exceeding move limit must fail
  const tooLong = validatePuzzleSubmission(gated, {
    path: ['0,0', '1,0', '0,0', '1,0', '0,0', '0,1', '0,2'],
  });
  assert.equal(tooLong.valid, false);
  assert.equal(tooLong.status, 'move_limit');

  // Sneaky sample checks missing food & sleeping cat
  const sneaky = STAGE1_SAMPLE_LEVELS.find((l) => getPuzzleType(l) === 'sneaky')!;
  const skipFood = validatePuzzleSubmission(sneaky, { path: ['0,0', '0,1', '0,2', '1,2', '2,2'] });
  assert.equal(skipFood.valid, false);
  assert.equal(skipFood.status, 'caught_guard');

  const noFoodPath = validatePuzzleSubmission(sneaky, {
    path: ['0,0', '1,0', '2,0', '3,0', '4,0', '4,1', '4,2', '4,3', '4,4'],
  });
  assert.equal(noFoodPath.valid, false);
  assert.equal(noFoodPath.status, 'missing_food');

  // Colour Connect rejects empty tiles and crossing paths
  const connect = STAGE1_SAMPLE_LEVELS.find((l) => getPuzzleType(l) === 'connect')!;
  const validConnect = solveColorConnect(connect)!;
  const partialConnect = { ...validConnect };
  const firstPair = connect.connectPairs![0];
  partialConnect[firstPair.id] = [nodeKey(firstPair.start.row, firstPair.start.col)];
  assert.equal(validatePuzzleSubmission(connect, { connectPaths: partialConnect }).valid, false);
});

test('validatePath rejects empty, wrong start, blocked node, blocked edge, illegal jump, and incomplete paths', () => {
  const level = BASE_PUZZLE_LEVELS[2]; // Harbor Switch has blockedEdge 2,2|1,2
  const start = nodeKey(level.start.row, level.start.col);

  assert.equal(validatePath(level, []).status, 'empty');
  assert.equal(validatePath(level, ['0,0']).status, 'wrong_start');
  assert.equal(validatePath(level, [start, '3,0', '2,0']).status, 'incomplete');
  assert.equal(validatePath(level, [start, '4,1', '3,1', '2,1']).status, 'blocked_node');
  assert.equal(validatePath(level, [start, '2,0']).status, 'illegal_jump');
  assert.equal(validatePath(level, [start, '4,1', '4,2', '3,2', '2,2', '1,2']).status, 'blocked_edge');
});

test('calculateScore rewards par/no-hint with 3 stars and penalizes hints', () => {
  const level = BASE_PUZZLE_LEVELS[0];
  const perfect = calculateScore(level, level.parMoves, 10, 0);
  assert.equal(perfect.stars, 3);
  assert.equal(perfect.hintPenalty, 0);
  assert.ok(perfect.totalScore > level.basePoints);

  const assisted = calculateScore(level, level.parMoves + 1, 20, 1);
  assert.equal(assisted.stars, 2);
  assert.equal(assisted.hintPenalty, 45);
  assert.ok(assisted.totalScore < perfect.totalScore);

  const slow = calculateScore(level, level.parMoves + 6, 300, 3);
  assert.equal(slow.stars, 1);
  assert.ok(slow.totalScore >= Math.round(level.basePoints * 0.35));
});

test('getNextHint guides from empty path, active path, and recovers from dead ends', () => {
  const level = BASE_PUZZLE_LEVELS[0];
  const startHint = getNextHint(level, []);
  assert.equal(startHint.nextNode, nodeKey(level.start.row, level.start.col));

  const stepHint = getNextHint(level, ['0,0']);
  assert.ok(stepHint.nextNode === '1,0' || stepHint.nextNode === '0,1');

  const endHint = getNextHint(level, ['0,0', '1,0', '2,0', '3,0', '3,1', '3,2', '3,3']);
  assert.equal(endHint.nextNode, null);
  assert.equal(endHint.remainingSteps, 0);
});

test('mergeLevelProgress tracks best score, fewest moves, fastest time, and max stars', () => {
  const first = mergeLevelProgress(undefined, 420, 8, 30, 2);
  assert.equal(first.isNewBest, true);
  assert.equal(first.updated.stars, 2);
  assert.equal(first.updated.attempts, 1);

  const better = mergeLevelProgress(first.updated, 510, 6, 22, 3);
  assert.equal(better.isNewBest, true);
  assert.equal(better.updated.bestScore, 510);
  assert.equal(better.updated.bestMoves, 6);
  assert.equal(better.updated.bestTime, 22);
  assert.equal(better.updated.stars, 3);
  assert.equal(better.updated.attempts, 2);

  const worse = mergeLevelProgress(better.updated, 300, 10, 50, 1);
  assert.equal(worse.isNewBest, false);
  assert.equal(worse.updated.bestScore, 510);
  assert.equal(worse.updated.bestMoves, 6);
  assert.equal(worse.updated.stars, 3);
});

test('strict sequential progression unlocks only Level 1 initially and blocks skipping', () => {
  // Brand new player: only Level 1 unlocked
  const initialUnlocked = computeContiguousUnlockedNumbers({});
  assert.deepEqual(initialUnlocked, [1]);
  assert.equal(isLevelUnlocked(BASE_PUZZLE_LEVELS[0], initialUnlocked), true);
  assert.equal(isLevelUnlocked(BASE_PUZZLE_LEVELS[1], initialUnlocked), false);
  assert.equal(isLevelUnlocked(STAGE1_SAMPLE_LEVELS[0], initialUnlocked), false);

  // Completing Level 5 without Levels 1-4 does NOT unlock Level 2 or 6
  const skipped = computeContiguousUnlockedNumbers({ 'lvl-5': { completed: true } });
  assert.deepEqual(skipped, [1]);

  // Completing Level 1 unlocks Level 2, and completing Level 2 unlocks Level 3
  const after1 = computeContiguousUnlockedNumbers({ 'lvl-1': { completed: true } });
  assert.deepEqual(after1, [1, 2]);
  const after2 = computeContiguousUnlockedNumbers({
    'lvl-1': { completed: true },
    'lvl-2': { completed: true },
  });
  assert.deepEqual(after2, [1, 2, 3]);

  // Next unfinished level tracks progression accurately
  assert.equal(getNextUnfinishedLevel({}, initialUnlocked).id, 'lvl-1');
  assert.equal(getNextUnfinishedLevel({ 'lvl-1': { completed: true } }, after1).id, 'lvl-2');
  assert.equal(
    getNextUnfinishedLevel({ 'lvl-1': { completed: true }, 'lvl-2': { completed: true } }, after2).id,
    'lvl-3'
  );

  // Daily Bonus only ever picks from unlocked levels
  assert.equal(getDailyBonusLevel([1], '2026-12-29').number, 1);
  for (let day = 1; day <= 31; day++) {
    const pick = getDailyBonusLevel([1, 2, 3], `2026-12-${String(day).padStart(2, '0')}`);
    assert.ok([1, 2, 3].includes(pick.number), `Daily Bonus picked locked level ${pick.number}`);
  }
});

test('server verifyRunChain validates contiguous routes and rejects skipped levels', () => {
  const sol1 = findShortestPathBFS(BASE_PUZZLE_LEVELS[0])!;
  const sol2 = findShortestPathBFS(BASE_PUZZLE_LEVELS[1])!;
  const sol3 = findShortestPathBFS(BASE_PUZZLE_LEVELS[2])!;

  // Submitting Level 3 alone (without 1 and 2) must be rejected
  const skipOnly = verifyRunChain([{ levelId: 'lvl-3', path: sol3, timeSeconds: 20, hintsUsed: 0 }]);
  assert.equal(skipOnly.verifiedRuns.length, 0);
  assert.equal(skipOnly.rejected.length, 1);
  assert.match(skipOnly.rejected[0].reason, /Complete Level 2/i);
  assert.deepEqual(skipOnly.unlockedLevelNumbers, [1]);

  // Submitting Level 1 and Level 3 (gap at Level 2): accepts 1, rejects 3
  const gapped = verifyRunChain([
    { levelId: 'lvl-3', path: sol3, timeSeconds: 20, hintsUsed: 0 },
    { levelId: 'lvl-1', path: sol1, timeSeconds: 15, hintsUsed: 0 },
  ]);
  assert.deepEqual(
    gapped.verifiedRuns.map((r) => r.levelId),
    ['lvl-1']
  );
  assert.equal(gapped.rejected.length, 1);
  assert.equal(gapped.rejected[0].levelId, 'lvl-3');
  assert.deepEqual(gapped.unlockedLevelNumbers, [1, 2]);

  // Out-of-order array containing full valid chain 1 -> 2 -> 3 succeeds completely
  const fullChain = verifyRunChain([
    { levelId: 'lvl-3', path: sol3, timeSeconds: 25, hintsUsed: 0 },
    { levelId: 'lvl-1', path: sol1, timeSeconds: 12, hintsUsed: 0 },
    { levelId: 'lvl-2', path: sol2, timeSeconds: 20, hintsUsed: 0 },
  ]);
  assert.deepEqual(
    fullChain.verifiedRuns.map((r) => r.levelId),
    ['lvl-1', 'lvl-2', 'lvl-3']
  );
  assert.equal(fullChain.rejected.length, 0);
  assert.deepEqual(fullChain.unlockedLevelNumbers, [1, 2, 3, 4]);
});

test('Master samples (levels 26–31) cover all 6 styles, are solvable, and match parMoves', () => {
  assert.equal(MASTER_SAMPLE_LEVELS.length, 6, 'Must have exactly 6 Master sample levels');
  const themes = new Set(MASTER_SAMPLE_LEVELS.map((l) => l.masterTheme));
  assert.deepEqual(
    Array.from(themes).sort(),
    ['cat_cheese', 'color_chaos', 'crystal_labyrinth', 'frozen', 'honey', 'ring_fortress'],
    'Master samples must cover all 6 styles'
  );

  for (const level of MASTER_SAMPLE_LEVELS) {
    assert.equal(level.difficulty, 'Master', `${level.id} must be Master difficulty`);
    assert.equal(level.isMasterSample, true, `${level.id} must be marked as a Master sample`);
    assert.ok((level.maxHints ?? 0) > 0, `${level.id} must define a positive maxHints cap`);

    const pType = getPuzzleType(level);
    if (pType === 'connect') {
      const sol = solveColorConnect(level);
      assert.ok(sol, `Master Colour Chaos ${level.id} must be solvable`);
      const res = validatePuzzleSubmission(level, { connectPaths: sol });
      assert.equal(res.valid, true, `${level.id} failed connect validation: ${res.message}`);
      assert.equal(level.connectPairs?.length, 6, 'Colour Chaos I must have 6 pairs');
      const covered = new Set<string>();
      for (const path of Object.values(sol)) {
        for (const n of path) covered.add(n);
      }
      assert.equal(covered.size, level.rows * level.cols, 'Colour Chaos I must fill 100% of tiles');
    } else {
      const sol = solvePathPuzzle(level);
      assert.ok(sol, `Master level ${level.id} (${pType}) must be solvable`);
      const res = validatePuzzleSubmission(level, { path: sol });
      assert.equal(res.valid, true, `${level.id} failed validation: ${res.message}`);
      assert.equal(level.parMoves, sol.length - 1, `${level.id} parMoves must match solver`);
      assert.ok(level.moveLimit && level.moveLimit >= level.parMoves, `${level.id} must have valid moveLimit`);
    }
    const metrics = measureDifficulty(level);
    assert.ok(metrics.score > 0, `${level.id} difficulty score must be positive`);
  }
});

test('Master mechanics enforce ordered keys, rotating rings, portals, and hints', () => {
  const honey = MASTER_SAMPLE_LEVELS.find((l) => l.masterTheme === 'honey')!;
  const ring = MASTER_SAMPLE_LEVELS.find((l) => l.masterTheme === 'ring_fortress')!;
  const crystal = MASTER_SAMPLE_LEVELS.find((l) => l.masterTheme === 'crystal_labyrinth')!;
  const colorChaos = MASTER_SAMPLE_LEVELS.find((l) => l.masterTheme === 'color_chaos')!;

  // Ordered keys: honey key 2 cannot be collected before key 1
  const outOfOrder = validatePuzzleSubmission(honey, {
    path: ['0,0', '1,0', '2,0', '3,0', '4,0', '5,0', '6,0', '6,1', '5,1'],
  });
  assert.equal(outOfOrder.valid, false);
  // Attempting hive gate directly fails
  assert.equal(
    validatePuzzleSubmission(honey, { path: ['0,0', '0,1', '0,2'] }).valid,
    false
  );

  // Ordered keys strictly verified in synthetic mini-level
  const orderedLevel: PuzzleLevel = {
    id: 'test-ordered',
    number: 99,
    title: 'Ordered',
    subtitle: '',
    description: '',
    difficulty: 'Master',
    puzzleType: 'wall',
    rows: 1,
    cols: 4,
    start: { row: 0, col: 0 },
    end: { row: 0, col: 3 },
    blocked: [],
    blockedEdges: [],
    keys: [
      { id: 'k1', row: 0, col: 2, color: '#D97706', label: '1', order: 1 },
      { id: 'k2', row: 0, col: 1, color: '#7C2D12', label: '2', order: 2 },
    ],
    gates: [{ id: 'g2', keyId: 'k2', from: '0,2', to: '0,3', color: '#7C2D12' }],
    parMoves: 5,
    targetTime: 30,
    basePoints: 500,
    hintNote: '',
  };
  // Walking straight over k2 (0,1) -> k1 (0,2) -> goal (0,3) fails because k2 was locked when stepped on
  assert.equal(
    validatePuzzleSubmission(orderedLevel, { path: ['0,0', '0,1', '0,2', '0,3'] }).status,
    'locked_gate'
  );
  // Solver correctly doubles back: 0,0 -> 0,1 -> 0,2 (gets k1) -> 0,1 (gets k2) -> 0,2 -> 0,3
  const orderedSol = solvePathPuzzle(orderedLevel);
  assert.ok(orderedSol);
  assert.equal(validatePuzzleSubmission(orderedLevel, { path: orderedSol }).valid, true);
  assert.equal(orderedSol.length - 1, 5);

  // Rotating rings: outer ring (ring 0) shifts every 3 steps on Ring Fortress I
  const baseEdgeBlocked0 = isRingEdgeBlockedAtStep(ring, '0,0', '1,0', 0);
  const shiftedEdgeBlocked3 = isRingEdgeBlockedAtStep(ring, '0,0', '1,0', 3);
  assert.equal(baseEdgeBlocked0, true, 'At step 0 edge 0,0|1,0 is walled');
  // Check at least one outer radial edge changes state after rotation at step 3
  let anyChanged = false;
  for (let s = 0; s < 8; s++) {
    if (
      isRingEdgeBlockedAtStep(ring, `0,${s}`, `1,${s}`, 0) !==
      isRingEdgeBlockedAtStep(ring, `0,${s}`, `1,${s}`, 3)
    ) {
      anyChanged = true;
      break;
    }
  }
  assert.equal(anyChanged, true, 'Rotating ring walls must change between step 0 and step 3');
  assert.equal(typeof shiftedEdgeBlocked3, 'boolean');

  // Portals on Crystal Labyrinth I: paired portals allowed, non-portal jumps rejected
  assert.equal(isPortalEdge(crystal, '1,1', '4,5'), true);
  assert.equal(isPortalEdge(crystal, '4,5', '1,1'), true);
  assert.equal(isPortalEdge(crystal, '0,0', '6,6'), false);
  const badJump = validatePuzzleSubmission(crystal, { path: ['0,0', '4,5'] });
  assert.equal(badJump.valid, false);
  assert.equal(badJump.status, 'illegal_jump');

  // Partial Colour Chaos solution rejected
  const fullCC = solveColorConnect(colorChaos)!;
  const firstPair = colorChaos.connectPairs![0];
  const partialCC = { ...fullCC, [firstPair.id]: [nodeKey(firstPair.start.row, firstPair.start.col)] };
  assert.equal(validatePuzzleSubmission(colorChaos, { connectPaths: partialCC }).valid, false);

  // Hints work for Master path levels
  for (const lvl of [honey, ring, crystal]) {
    const hint = getNextHint(lvl, [nodeKey(lvl.start.row, lvl.start.col)]);
    assert.ok(hint.nextNode, `Expected valid next hint node for ${lvl.id}`);
  }
});

test('verifyRunChain accepts verified Master samples only after levels 1–25', () => {
  const honey = MASTER_SAMPLE_LEVELS[0];
  const honeySol = solvePathPuzzle(honey)!;

  // Reject skipping directly to Level 26
  const skipToMaster = verifyRunChain([
    { levelId: honey.id, path: honeySol, timeSeconds: 45, hintsUsed: 0 },
  ]);
  assert.equal(skipToMaster.verifiedRuns.length, 0);
  assert.equal(skipToMaster.rejected.length, 1);
  assert.match(skipToMaster.rejected[0].reason, /Complete Level 25/i);

  // Build valid chain through all 31 levels
  const submissions = PUZZLE_LEVELS.map((lvl) => {
    const pType = getPuzzleType(lvl);
    if (pType === 'connect') {
      return {
        levelId: lvl.id,
        connectPaths: solveColorConnect(lvl)!,
        timeSeconds: 40,
        hintsUsed: 0,
      };
    }
    return {
      levelId: lvl.id,
      path: solvePathPuzzle(lvl)!,
      timeSeconds: 30,
      hintsUsed: 0,
    };
  });

  const fullChain = verifyRunChain(submissions);
  assert.equal(fullChain.rejected.length, 0, `Unexpected rejections: ${JSON.stringify(fullChain.rejected)}`);
  assert.equal(fullChain.verifiedRuns.length, 31);
  assert.equal(fullChain.verifiedRuns[25].difficulty, 'Master');
});


