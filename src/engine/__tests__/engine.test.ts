import { describe, expect, it } from 'vitest';
import {
  boardToString,
  createState,
  parsePuzzle81,
  solveUnique,
  verifyForTechnique,
  TECHNIQUE_IDS,
} from '../index';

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

  it('exposes all 27 ordered techniques', () => {
    expect(TECHNIQUE_IDS.length).toBe(27);
    const state = createState(new Array<number>(81).fill(0));
    expect(state.candidates[0]).toBe(0x1ff);
  });
});
