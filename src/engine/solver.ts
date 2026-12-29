import { ALL_DIGITS_MASK, bit, cellBox, cellCol, cellRow, popcount } from './board';

export interface UniqueSolveResult {
  status: 'unique' | 'none' | 'multiple';
  solution?: number[];
}

export function solveUnique(inputBoard: number[]): UniqueSolveResult {
  const board = inputBoard.slice();
  const rows = new Array<number>(9).fill(0);
  const cols = new Array<number>(9).fill(0);
  const boxes = new Array<number>(9).fill(0);

  for (let i = 0; i < 81; i++) {
    const v = board[i];
    if (v === 0) continue;
    const r = cellRow(i);
    const c = cellCol(i);
    const b = cellBox(i);
    const m = bit(v);
    if ((rows[r] & m) || (cols[c] & m) || (boxes[b] & m)) {
      return { status: 'none' };
    }
    rows[r] |= m;
    cols[c] |= m;
    boxes[b] |= m;
  }

  let solutions = 0;
  let firstSolution: number[] | undefined;

  function dfs(): void {
    if (solutions >= 2) return;

    let bestCell = -1;
    let bestMask = 0;
    let bestCount = 10;

    for (let i = 0; i < 81; i++) {
      if (board[i] !== 0) continue;
      const r = cellRow(i);
      const c = cellCol(i);
      const b = cellBox(i);
      const allowed = ALL_DIGITS_MASK & ~(rows[r] | cols[c] | boxes[b]);
      const count = popcount(allowed);
      if (count === 0) return;
      if (count < bestCount) {
        bestCount = count;
        bestCell = i;
        bestMask = allowed;
        if (count === 1) break;
      }
    }

    if (bestCell === -1) {
      solutions++;
      if (!firstSolution) firstSolution = board.slice();
      return;
    }

    const r = cellRow(bestCell);
    const c = cellCol(bestCell);
    const b = cellBox(bestCell);

    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      if ((bestMask & m) === 0) continue;
      board[bestCell] = d;
      rows[r] |= m;
      cols[c] |= m;
      boxes[b] |= m;

      dfs();

      board[bestCell] = 0;
      rows[r] &= ~m;
      cols[c] &= ~m;
      boxes[b] &= ~m;

      if (solutions >= 2) return;
    }
  }

  dfs();

  if (solutions === 0) return { status: 'none' };
  if (solutions === 1) return { status: 'unique', solution: firstSolution };
  return { status: 'multiple', solution: firstSolution };
}
