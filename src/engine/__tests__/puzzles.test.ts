import { describe, expect, it } from 'vitest';
import { BUILT_IN_PUZZLES } from '../../data/verifiedPuzzles';
import { TECHNIQUE_IDS, checkStepSoundness, parsePuzzle81, solveUnique, verifyForTechnique } from '../index';

describe('All 27 built-in puzzles pass strict necessity verification', () => {
  for (const id of TECHNIQUE_IDS) {
    it(`strictly verifies built-in example for [${id}]`, () => {
      const list = BUILT_IN_PUZZLES[id];
      expect(list && list.length).toBeGreaterThanOrEqual(1);
      const entry = list[0];
      const result = verifyForTechnique(entry.puzzle81, id);
      expect(result.ok, `${id} failed: ${result.message}`).toBe(true);
      expect(result.data).toBeDefined();
      const board = parsePuzzle81(entry.puzzle81)!;
      const solved = solveUnique(board);
      expect(solved.status).toBe('unique');
      expect(checkStepSoundness(result.data!.triggerStep, solved.solution!)).toBe(true);
    });
  }
});
