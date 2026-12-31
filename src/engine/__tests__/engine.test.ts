import { describe, expect, it } from 'vitest';
import {
  boardToString,
  checkStepSoundness,
  createState,
  findAlternativeSteps,
  formatCell,
  formatEurekaCells,
  formatEurekaChain,
  parsePuzzle81,
  solveUnique,
  verifyForTechnique,
  TECHNIQUE_IDS,
} from '../index';
import { BUILT_IN_PUZZLES } from '../../data/verifiedPuzzles';

describe('Sudoku Core Engine', () => {
  it('parses valid 81-char puzzles and rejects invalid input', () => {
    const valid =
      '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
    const board = parsePuzzle81(valid);
    expect(board).not.toBeNull();
    expect(boardToString(board!)).toBe(valid);

    // Reject duplicate in row
    const dup = '55' + valid.slice(2);
    expect(parsePuzzle81(dup)).toBeNull();

    // Reject wrong length
    expect(parsePuzzle81('1234')).toBeNull();

    // Supports dot format
    expect(parsePuzzle81(valid.replace(/0/g, '.'))).not.toBeNull();
  });

  it('detects unique, multiple, and unsolvable boards', () => {
    const uniquePuzzle =
      '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
    const res = solveUnique(parsePuzzle81(uniquePuzzle)!);
    expect(res.status).toBe('unique');
    expect(res.solution?.length).toBe(81);

    const empty = new Array<number>(81).fill(0);
    expect(solveUnique(empty).status).toBe('multiple');

    // Unsolvable board: row 0 lacks only 9 at R1C9, col 8 already has 9 at R2C9
    const badBoard = res.solution!.slice();
    badBoard[8] = 0; // was 2
    badBoard[17] = 2; // put 2 in col 8
    expect(solveUnique(badBoard).status).toBe('none');
  });

  it('rejects overly easy puzzle for advanced technique', () => {
    const easy =
      '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
    const v = verifyForTechnique(easy, 'x-wing');
    expect(v.ok).toBe(false);
    expect(v.reason).toBe('solvable-without-target');
  });

  it('exposes all 30 ordered techniques', () => {
    expect(TECHNIQUE_IDS.length).toBe(30);
    const state = createState(new Array<number>(81).fill(0));
    expect(state.candidates[0]).toBe(0x1ff);
  });

  it('formats Eureka notation cleanly for single cells, groups, loops, and elims', () => {
    expect(formatEurekaCells([1])).toBe('r1c2');
    expect(formatEurekaCells([6, 7])).toBe('r1c78');
    expect(formatEurekaCells([6, 15, 24])).toBe('r123c7');

    const chain = formatEurekaChain(
      [
        { cells: [1], digit: 3 },
        { cells: [1], digit: 7 },
        { cells: [6, 7], digit: 7 },
        { cells: [42], digit: 7 },
        { cells: [42], digit: 3 },
      ],
      ['strong', 'weak', 'strong', 'weak'],
      [{ cell: 37, digit: 3 }]
    );
    expect(chain).toBe('(3=7)r1c2 - (7)r1c78 = (7-3)r5c7 => r5c2<>3');

    const loop = formatEurekaChain(
      [
        { cells: [0], digit: 1 },
        { cells: [1], digit: 1 },
        { cells: [10], digit: 1 },
        { cells: [9], digit: 1 },
      ],
      ['strong', 'weak', 'strong'],
      [
        { cell: 2, digit: 1 },
        { cell: 11, digit: 1 },
      ],
      { isLoop: true }
    );
    expect(loop).toBe('-(1)r1c1 = (1)r1c2 - (1)r2c2 = (1)r2c1- => r1c3,r2c3<>1');
  });

  it('verifies master-tier AIC Type 1, Type 2, Continuous Loop, Grouped AIC, and ALS-XZ', () => {
    const aicPuzzles = BUILT_IN_PUZZLES['aic'];
    expect(aicPuzzles.length).toBeGreaterThanOrEqual(2);
    const aic1 = verifyForTechnique(aicPuzzles[0].puzzle81, 'aic');
    const aic2 = verifyForTechnique(aicPuzzles[1].puzzle81, 'aic');
    expect(aic1.ok && aic1.data?.triggerStep.summary.includes('Type 1')).toBe(true);
    expect(aic2.ok && aic2.data?.triggerStep.summary.includes('Type 2')).toBe(true);
    expect(aic1.data?.triggerStep.eureka).toContain('=>');
    expect(aic2.data?.triggerStep.eureka).toContain('=>');

    const loopRes = verifyForTechnique(BUILT_IN_PUZZLES['aic-loop'][0].puzzle81, 'aic-loop');
    expect(loopRes.ok).toBe(true);
    expect(loopRes.data?.triggerStep.eureka?.startsWith('-')).toBe(true);
    expect(loopRes.data?.triggerStep.eureka).toContain('- =>');
    expect(loopRes.data?.triggerStep.eliminations.length).toBeGreaterThanOrEqual(2);

    const grpRes = verifyForTechnique(BUILT_IN_PUZZLES['grouped-aic'][0].puzzle81, 'grouped-aic');
    expect(grpRes.ok).toBe(true);
    expect(grpRes.data?.triggerStep.groupedNodes?.length).toBeGreaterThanOrEqual(1);
    expect(grpRes.data?.triggerStep.eureka).toMatch(/r\d+c\d{2,}|r\d{2,}c\d+/);

    const alsRes = verifyForTechnique(BUILT_IN_PUZZLES['als-xz'][0].puzzle81, 'als-xz');
    expect(alsRes.ok).toBe(true);
  });

  it('captures multi-milestone path and alternative breakthroughs for puzzle #0565', () => {
    const p81 =
      '000070000040513090500090004600040009083657410000020000000165000050080030100932007';
    const res = verifyForTechnique(p81, 'xy-wing');
    expect(res.ok).toBe(true);
    expect(res.data).toBeDefined();

    const data = res.data!;
    const solution = solveUnique(parsePuzzle81(p81)!).solution!;
    expect(data.solvedCompletely).toBe(true);
    expect(data.keyMilestones.length).toBe(2);
    expect(data.keyMilestones[0].step.techniqueId).toBe('xy-wing');
    expect(data.keyMilestones[1].step.techniqueId).toBe('xy-wing');
    expect(data.keyMilestones[0].stepNumber).toBeLessThan(data.keyMilestones[1].stepNumber);

    // Milestone 0 alternatives should include the dual XY-Wing pivoted at R6C9
    const m0 = data.keyMilestones[0].step;
    const alts0 = findAlternativeSteps(m0.board, m0.candidates, m0, solution);
    expect(alts0.length).toBeGreaterThanOrEqual(1);
    for (const alt of alts0) {
      expect(checkStepSoundness(alt, solution)).toBe(true);
    }
    const dualXY = alts0.find(
      (a) =>
        a.techniqueId === 'xy-wing' &&
        a.focusCells.some((f) => f.role === 'pivot' && formatCell(f.cell) === 'R6C9')
    );
    expect(dualXY).toBeDefined();
    const dualElims = dualXY!.eliminations
      .map((e) => `${formatCell(e.cell)}!=${e.digit}`)
      .sort();
    expect(dualElims).toEqual(['R4C4!=8', 'R6C7!=8']);

    // Milestone 1 alternatives should include W-Wing eliminating 7 from R6C2 (never R6C3)
    const m1 = data.keyMilestones[1].step;
    const alts1 = findAlternativeSteps(m1.board, m1.candidates, m1, solution);
    expect(alts1.length).toBeGreaterThanOrEqual(1);
    for (const alt of alts1) {
      expect(checkStepSoundness(alt, solution)).toBe(true);
    }
    const wWingR6C2 = alts1.find(
      (a) =>
        a.techniqueId === 'w-wing' &&
        a.eliminations.some((e) => formatCell(e.cell) === 'R6C2' && e.digit === 7)
    );
    expect(wWingR6C2).toBeDefined();
    const hasWrongR6C3Elim = alts1.some((a) =>
      a.eliminations.some((e) => formatCell(e.cell) === 'R6C3' && e.digit === 7)
    );
    expect(hasWrongR6C3Elim).toBe(false);
  });
});
