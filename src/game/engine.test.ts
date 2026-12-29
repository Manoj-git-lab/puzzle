import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_CHALLENGE, PUZZLE_LEVELS, TUTORIAL_LEVEL } from './levels';
import {
  calculateScore,
  findShortestPathBFS,
  getNextHint,
  mergeLevelProgress,
  nodeKey,
  validatePath,
} from './engine';

test('campaign contains all 20 rescue levels and every puzzle has a valid BFS shortest path', () => {
  assert.equal(PUZZLE_LEVELS.length, 20, 'Campaign must contain exactly 20 rescue levels');
  const all = [TUTORIAL_LEVEL, ...PUZZLE_LEVELS, DAILY_CHALLENGE];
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
    if (level.checkpoints) {
      for (const cp of level.checkpoints) {
        assert.ok(
          cp.row >= 0 && cp.row < level.rows && cp.col >= 0 && cp.col < level.cols,
          `Checkpoint (${cp.row},${cp.col}) out of bounds on ${level.id}`
        );
        const isBlocked = level.blocked.some((b) => b.row === cp.row && b.col === cp.col);
        assert.equal(isBlocked, false, `Checkpoint (${cp.row},${cp.col}) is blocked on ${level.id}`);
      }
    }
  }
});

test('validatePath rejects empty, wrong start, blocked node, blocked edge, illegal jump, and incomplete paths', () => {
  const level = PUZZLE_LEVELS[2]; // Harbor Switch has blockedEdge 2,2|1,2
  const start = nodeKey(level.start.row, level.start.col);

  assert.equal(validatePath(level, []).status, 'empty');
  assert.equal(validatePath(level, ['0,0']).status, 'wrong_start');
  assert.equal(validatePath(level, [start, '3,0', '2,0']).status, 'incomplete');
  assert.equal(validatePath(level, [start, '4,1', '3,1', '2,1']).status, 'blocked_node');
  assert.equal(validatePath(level, [start, '2,0']).status, 'illegal_jump');
  assert.equal(validatePath(level, [start, '4,1', '4,2', '3,2', '2,2', '1,2']).status, 'blocked_edge');
});

test('calculateScore rewards par/no-hint with 3 stars and penalizes hints', () => {
  const level = PUZZLE_LEVELS[0];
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
  const level = PUZZLE_LEVELS[0];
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
