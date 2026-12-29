import type { BoardState, CellDigit, SolveStep } from './types';

export const ALL_DIGITS_MASK = 0x1ff; // bits 0..8 represent digits 1..9

export const bit = (d: number): number => 1 << (d - 1);

export function popcount(mask: number): number {
  let x = mask & ALL_DIGITS_MASK;
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

export function maskToDigits(mask: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= 9; d++) {
    if (mask & (1 << (d - 1))) out.push(d);
  }
  return out;
}

export function firstDigit(mask: number): number {
  for (let d = 1; d <= 9; d++) {
    if (mask & (1 << (d - 1))) return d;
  }
  return 0;
}

export const cellRow = (c: number): number => Math.floor(c / 9);
export const cellCol = (c: number): number => c % 9;
export const cellBox = (c: number): number => Math.floor(c / 27) * 3 + Math.floor((c % 9) / 3);
export const cellIndex = (r: number, c: number): number => r * 9 + c;

export const ROWS: number[][] = Array.from({ length: 9 }, (_, r) =>
  Array.from({ length: 9 }, (_, c) => r * 9 + c)
);

export const COLS: number[][] = Array.from({ length: 9 }, (_, c) =>
  Array.from({ length: 9 }, (_, r) => r * 9 + c)
);

export const BOXES: number[][] = Array.from({ length: 9 }, (_, b) => {
  const sr = Math.floor(b / 3) * 3;
  const sc = (b % 3) * 3;
  const cells: number[] = [];
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      cells.push((sr + dr) * 9 + (sc + dc));
    }
  }
  return cells;
});

export interface HouseInfo {
  id: number; // 0..26 (0..8 rows, 9..17 cols, 18..26 boxes)
  type: 'row' | 'col' | 'box';
  index: number; // 0..8
  cells: number[];
  label: string;
}

export const HOUSES: HouseInfo[] = [
  ...ROWS.map((cells, index) => ({
    id: index,
    type: 'row' as const,
    index,
    cells,
    label: `第 ${index + 1} 行 (R${index + 1})`,
  })),
  ...COLS.map((cells, index) => ({
    id: 9 + index,
    type: 'col' as const,
    index,
    cells,
    label: `第 ${index + 1} 列 (C${index + 1})`,
  })),
  ...BOXES.map((cells, index) => ({
    id: 18 + index,
    type: 'box' as const,
    index,
    cells,
    label: `第 ${index + 1} 宮 (B${index + 1})`,
  })),
];

export const PEERS: number[][] = Array.from({ length: 81 }, (_, cell) => {
  const set = new Set<number>();
  const r = cellRow(cell);
  const c = cellCol(cell);
  const b = cellBox(cell);
  for (const x of ROWS[r]) if (x !== cell) set.add(x);
  for (const x of COLS[c]) if (x !== cell) set.add(x);
  for (const x of BOXES[b]) if (x !== cell) set.add(x);
  return Array.from(set).sort((a, b2) => a - b2);
});

export const PEER_SETS: Set<number>[] = PEERS.map((p) => new Set(p));

export function sees(a: number, b: number): boolean {
  return a !== b && PEER_SETS[a].has(b);
}

export function commonPeers(cells: number[]): number[] {
  if (cells.length === 0) return [];
  const first = PEERS[cells[0]];
  const out: number[] = [];
  for (const p of first) {
    let ok = true;
    for (let i = 1; i < cells.length; i++) {
      if (!PEER_SETS[cells[i]].has(p)) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(p);
  }
  return out;
}

export function formatCell(cell: number): string {
  return `R${cellRow(cell) + 1}C${cellCol(cell) + 1}`;
}

export function formatCells(cells: number[]): string {
  return cells.map(formatCell).join('、');
}

export function formatDigits(digits: number[]): string {
  return `{${digits.join(',')}}`;
}

export function parsePuzzle81(raw: string): number[] | null {
  const cleaned = raw.replace(/[\s|_+,-]/g, '').replace(/\./g, '0');
  if (cleaned.length !== 81) return null;
  if (!/^[0-9]{81}$/.test(cleaned)) return null;
  const board = Array.from(cleaned, (ch) => ch.charCodeAt(0) - 48);
  // Check for immediate duplicates in any house
  for (const h of HOUSES) {
    let seenMask = 0;
    for (const c of h.cells) {
      const v = board[c];
      if (v === 0) continue;
      const m = bit(v);
      if (seenMask & m) return null;
      seenMask |= m;
    }
  }
  return board;
}

export function boardToString(board: number[]): string {
  return board.map((v) => (v >= 1 && v <= 9 ? String(v) : '0')).join('');
}

export function initCandidates(board: number[]): number[] {
  const cands = new Array<number>(81).fill(0);
  for (let cell = 0; cell < 81; cell++) {
    if (board[cell] !== 0) {
      cands[cell] = 0;
      continue;
    }
    let used = 0;
    for (const p of PEERS[cell]) {
      const v = board[p];
      if (v !== 0) used |= bit(v);
    }
    cands[cell] = ALL_DIGITS_MASK & ~used;
  }
  return cands;
}

export function createState(board: number[]): BoardState {
  return {
    board: board.slice(),
    candidates: initCandidates(board),
  };
}

export function cloneState(state: BoardState): BoardState {
  return {
    board: state.board.slice(),
    candidates: state.candidates.slice(),
  };
}

export function isSolved(board: number[]): boolean {
  for (let i = 0; i < 81; i++) {
    if (board[i] === 0) return false;
  }
  return true;
}

export function isValidState(state: BoardState): boolean {
  for (let i = 0; i < 81; i++) {
    if (state.board[i] === 0 && state.candidates[i] === 0) return false;
  }
  return true;
}

export function applyStepInPlace(state: BoardState, step: SolveStep): void {
  for (const el of step.eliminations) {
    if (state.board[el.cell] === 0) {
      state.candidates[el.cell] &= ~bit(el.digit);
    }
  }
  for (const pl of step.placements) {
    state.board[pl.cell] = pl.digit;
    state.candidates[pl.cell] = 0;
    const m = ~bit(pl.digit);
    for (const p of PEERS[pl.cell]) {
      state.candidates[p] &= m;
    }
  }
}

export function dedupeEliminations(elims: CellDigit[], candidates: number[]): CellDigit[] {
  const seen = new Set<number>();
  const out: CellDigit[] = [];
  for (const el of elims) {
    if ((candidates[el.cell] & bit(el.digit)) === 0) continue;
    const key = el.cell * 10 + el.digit;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(el);
  }
  return out;
}

export function combinations<T>(arr: T[], k: number): T[][] {
  const res: T[][] = [];
  const cur: T[] = [];
  const dfs = (start: number) => {
    if (cur.length === k) {
      res.push(cur.slice());
      return;
    }
    const need = k - cur.length;
    for (let i = start; i <= arr.length - need; i++) {
      cur.push(arr[i]);
      dfs(i + 1);
      cur.pop();
    }
  };
  dfs(0);
  return res;
}
