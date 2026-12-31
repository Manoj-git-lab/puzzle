import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateColorConnect,
  generateRingMaze,
  generateWallOr3DMaze,
} from '../generators';
import {
  solveColorConnect,
  solvePathPuzzle,
  validateColorConnect,
  validatePathPuzzle,
} from '../solvers';
import { isValidConnectPaths, isValidPathArray, verifyRunChain } from '../verifyOrder';
import { getLevelById } from '../levels';

test('generateWallOr3DMaze produces solvable wall and 3D mazes across multiple seeds', () => {
  const seeds = [101, 202, 303, 404, 505, 606, 707, 808];
  for (let i = 0; i < seeds.length; i++) {
    const puzzleType = i % 2 === 0 ? 'wall' : 'maze3d';
    const size = 5 + (i % 4);
    const level = generateWallOr3DMaze({
      id: `test-${puzzleType}-${seeds[i]}`,
      number: 99,
      title: `Seed Test ${seeds[i]}`,
      subtitle: 'Test',
      description: 'Test generated maze',
      difficulty: 'Intermediate',
      puzzleType,
      seed: seeds[i],
      rows: size,
      cols: size,
      extraOpenings: i % 3,
      targetTime: 90,
      basePoints: 200,
      hintNote: 'Test hint',
    });

    const sol = solvePathPuzzle(level);
    assert.ok(sol && sol.length >= 2, `Expected solvable ${puzzleType} maze for seed ${seeds[i]}`);
    assert.equal(level.parMoves, sol.length - 1);
    const check = validatePathPuzzle(level, sol);
    assert.equal(check.valid, true, check.message);
  }
});

test('generateRingMaze produces solvable concentric mazes across multiple seeds and sizes', () => {
  const configs = [
    { seed: 11, rings: 2, sectors: 8, extraOpenings: 1, centerDoors: 1 },
    { seed: 29, rings: 2, sectors: 10, extraOpenings: 2, centerDoors: 2 },
    { seed: 47, rings: 3, sectors: 8, extraOpenings: 1, centerDoors: 1 },
    { seed: 83, rings: 3, sectors: 12, extraOpenings: 2, centerDoors: 2 },
  ];

  for (const cfg of configs) {
    const level = generateRingMaze({
      id: `test-ring-${cfg.seed}`,
      number: 99,
      title: `Ring ${cfg.seed}`,
      subtitle: 'Test',
      description: 'Test generated ring maze',
      difficulty: 'Advanced',
      ...cfg,
      targetTime: 120,
      basePoints: 300,
      hintNote: 'Reach the center',
    });

    const sol = solvePathPuzzle(level);
    assert.ok(sol && sol.length >= 2, `Expected solvable ring maze for seed ${cfg.seed}`);
    assert.equal(level.parMoves, sol.length - 1);
    assert.equal(sol[sol.length - 1], `${cfg.rings},0`, 'Solution should end at center chamber');
    const check = validatePathPuzzle(level, sol);
    assert.equal(check.valid, true, check.message);
  }
});

test('generateColorConnect creates solvable full-board puzzles and rejects partial fills', () => {
  const configs = [
    { seed: 5, rows: 4, cols: 4, pairCount: 3 },
    { seed: 17, rows: 5, cols: 5, pairCount: 4 },
    { seed: 31, rows: 5, cols: 5, pairCount: 5 },
  ];

  for (const cfg of configs) {
    const level = generateColorConnect({
      id: `test-cc-${cfg.seed}`,
      number: 99,
      title: `Connect ${cfg.seed}`,
      subtitle: 'Test',
      description: 'Test generated color connect',
      difficulty: 'Intermediate',
      ...cfg,
      targetTime: 90,
      basePoints: 250,
      hintNote: 'Connect all pairs',
    });

    assert.equal(level.connectPairs?.length, cfg.pairCount);
    const solved = solveColorConnect(level);
    assert.ok(solved, `Expected solvable color connect for seed ${cfg.seed}`);

    const validResult = validateColorConnect(level, solved);
    assert.equal(validResult.valid, true, validResult.message);

    // Dropping a cell from the first pair must fail the full-coverage check
    const firstKey = Object.keys(solved)[0];
    const broken = {
      ...solved,
      [firstKey]: solved[firstKey].slice(0, -1),
    };
    const invalidResult = validateColorConnect(level, broken);
    assert.equal(invalidResult.valid, false);
  }
});

test('validatePathPuzzle rejects out-of-bounds, diagonal jumps, and non-adjacent steps', () => {
  const lvl1 = getLevelById('lvl-1');
  assert.ok(lvl1);

  assert.equal(validatePathPuzzle(lvl1, ['0,0', '9,9', '3,3']).valid, false);
  assert.equal(validatePathPuzzle(lvl1, ['0,0', '1,1', '3,3']).valid, false);
  assert.equal(validatePathPuzzle(lvl1, ['0,0', '0,0', '3,3']).valid, false);
  assert.equal(validatePathPuzzle(lvl1, ['0,0', 'not-a-coord', '3,3']).valid, false);
});

test('isValidPathArray and isValidConnectPaths reject malformed server inputs', () => {
  assert.equal(isValidPathArray([]), false);
  assert.equal(isValidPathArray(['0,0', 'abc']), false);
  assert.equal(isValidPathArray(['999,0']), false);
  assert.equal(isValidPathArray(Array.from({ length: 401 }, () => '0,0')), false);
  assert.equal(isValidPathArray(['0,0', '0,1']), true);

  assert.equal(isValidConnectPaths(null), false);
  assert.equal(isValidConnectPaths([]), false);
  assert.equal(isValidConnectPaths({}), false);
  assert.equal(isValidConnectPaths({ red: ['0,0', 'bad'] }), false);
  assert.equal(isValidConnectPaths({ red: ['0,0', '0,1'] }), true);
});

test('verifyRunChain safely rejects unknown, non-scored, and malformed submissions', () => {
  const res = verifyRunChain([
    { levelId: 'does-not-exist', path: ['0,0', '0,1'], timeSeconds: 5, hintsUsed: 0 },
    { levelId: 'lvl-1', path: ['bad'], timeSeconds: 5, hintsUsed: 0 },
    { levelId: 'lvl-5', path: ['0,0', '0,1'], timeSeconds: 5, hintsUsed: 0 },
  ]);

  assert.equal(res.verifiedRuns.length, 0);
  assert.equal(res.rejected.length, 3);
  assert.deepEqual(res.unlockedLevelNumbers, [1]);
});
