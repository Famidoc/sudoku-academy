import { describe, expect, it } from 'vitest';
import { BUILT_IN_PUZZLES } from '../../data/verifiedPuzzles';
import { TECHNIQUE_IDS, checkStepSoundness, verifyForTechnique } from '../index';

describe('All built-in puzzles pass strict necessity verification', () => {
  for (const id of TECHNIQUE_IDS) {
    it(`strictly verifies all built-in examples for [${id}]`, () => {
      const list = BUILT_IN_PUZZLES[id];
      expect(list && list.length).toBeGreaterThanOrEqual(1);
      for (const entry of list) {
        const result = verifyForTechnique(entry.puzzle81, id);
        expect(result.ok, `${id}/${entry.id} failed: ${result.message}`).toBe(true);
        expect(result.data).toBeDefined();
        const solution = Array.from(result.data!.solution81, (ch) => ch.charCodeAt(0) - 48);
        expect(solution.length).toBe(81);
        expect(checkStepSoundness(result.data!.triggerStep, solution)).toBe(true);
        expect(result.data!.keyMilestones.length).toBeGreaterThanOrEqual(1);
        for (const m of result.data!.keyMilestones) {
          expect(
            checkStepSoundness(m.step, solution),
            `${id}/${entry.id} milestone #${m.stepNumber} (${m.step.techniqueId}) unsound`
          ).toBe(true);
        }
      }
    });
  }
});
