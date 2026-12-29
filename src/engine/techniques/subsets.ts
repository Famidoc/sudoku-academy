import {
  HOUSES,
  bit,
  combinations,
  dedupeEliminations,
  formatCells,
  formatDigits,
  maskToDigits,
  popcount,
} from '../board';
import type { BoardState, CellDigit, SolveStep, TechniqueId } from '../types';

function detectNakedSubset(state: BoardState, size: 2 | 3 | 4, techniqueId: TechniqueId): SolveStep | null {
  const labelZh = size === 2 ? '顯性數對' : size === 3 ? '顯性三元數組' : '顯性四元數組';
  for (const h of HOUSES) {
    const eligible = h.cells.filter((c) => {
      if (state.board[c] !== 0) return false;
      const cnt = popcount(state.candidates[c]);
      return cnt >= 2 && cnt <= size;
    });
    if (eligible.length < size) continue;
    const combos = combinations(eligible, size);
    for (const group of combos) {
      let unionMask = 0;
      for (const c of group) unionMask |= state.candidates[c];
      if (popcount(unionMask) !== size) continue;

      const digits = maskToDigits(unionMask);
      const rawElims: CellDigit[] = [];
      for (const c of h.cells) {
        if (state.board[c] !== 0 || group.includes(c)) continue;
        const overlap = state.candidates[c] & unionMask;
        if (overlap !== 0) {
          for (const d of maskToDigits(overlap)) {
            rawElims.push({ cell: c, digit: d });
          }
        }
      }
      const elims = dedupeEliminations(rawElims, state.candidates);
      if (elims.length === 0) continue;

      return {
        techniqueId,
        summary: `${h.label} 中 ${formatCells(group)} 鎖定${labelZh} ${formatDigits(digits)}，刪除 ${elims.length} 個候選數`,
        board: state.board.slice(),
        candidates: state.candidates.slice(),
        placements: [],
        eliminations: elims,
        focusRegions: [{ type: h.type, index: h.index, role: 'primary' }],
        focusCells: group.map((cell) => ({
          cell,
          role: 'base' as const,
          digits: maskToDigits(state.candidates[cell]),
        })),
        links: [],
        phases: [
          {
            title: `觀察${h.label}`,
            description: `統計${h.label}內各空格的候選數集合，特別留意候選數少於或等於 ${size} 個的格子。`,
            highlightLevel: 1,
          },
          {
            title: `鎖定${labelZh} ${formatDigits(digits)}`,
            description: `${formatCells(group)} 這 ${size} 個格子合計只包含 ${size} 個候選數 ${formatDigits(digits)}，必然獨佔這組數字。`,
            highlightLevel: 2,
          },
          {
            title: '刪除同區其餘格的重複候選數',
            description: `因此可從${h.label}其他空格安全刪去 ${formatDigits(digits)}，共移除 ${elims.length} 個候選數。`,
            highlightLevel: 3,
          },
          {
            title: '確認刪減結果',
            description: `區域內候補名單大幅精簡，常能直接催生唯餘數或區塊排除。`,
            highlightLevel: 4,
          },
        ],
      };
    }
  }
  return null;
}

function detectHiddenSubset(state: BoardState, size: 2 | 3 | 4, techniqueId: TechniqueId): SolveStep | null {
  const labelZh = size === 2 ? '隱性數對' : size === 3 ? '隱性三元數組' : '隱性四元數組';
  for (const h of HOUSES) {
    const emptyCells = h.cells.filter((c) => state.board[c] === 0);
    if (emptyCells.length <= size) continue;

    // Candidate digits that appear in 2..size empty cells in this house
    const digitSpots = new Map<number, number[]>();
    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      const spots = emptyCells.filter((c) => (state.candidates[c] & m) !== 0);
      if (spots.length >= 2 && spots.length <= size) {
        digitSpots.set(d, spots);
      }
    }
    const candidateDigits = Array.from(digitSpots.keys());
    if (candidateDigits.length < size) continue;

    const digitCombos = combinations(candidateDigits, size);
    for (const digits of digitCombos) {
      const cellSet = new Set<number>();
      let digitsMask = 0;
      for (const d of digits) {
        digitsMask |= bit(d);
        for (const c of digitSpots.get(d)!) cellSet.add(c);
      }
      if (cellSet.size !== size) continue;
      const group = Array.from(cellSet).sort((a, b) => a - b);

      const rawElims: CellDigit[] = [];
      for (const c of group) {
        const extra = state.candidates[c] & ~digitsMask;
        if (extra !== 0) {
          for (const d of maskToDigits(extra)) {
            rawElims.push({ cell: c, digit: d });
          }
        }
      }
      const elims = dedupeEliminations(rawElims, state.candidates);
      if (elims.length === 0) continue;

      return {
        techniqueId,
        summary: `${h.label} 中數字 ${formatDigits(digits)} 只出現在 ${formatCells(group)}，清除其餘雜質候選數`,
        board: state.board.slice(),
        candidates: state.candidates.slice(),
        placements: [],
        eliminations: elims,
        focusRegions: [{ type: h.type, index: h.index, role: 'primary' }],
        focusCells: group.map((cell) => ({
          cell,
          role: 'base' as const,
          digits: digits.filter((d) => (state.candidates[cell] & bit(d)) !== 0),
        })),
        links: [],
        phases: [
          {
            title: `清點${h.label}內各數字的落點`,
            description: `反過來從「數字」角度出發，尋找只剩下 2～${size} 個落點的候選數。`,
            highlightLevel: 1,
          },
          {
            title: `鎖定${labelZh} ${formatDigits(digits)}`,
            description: `數字 ${formatDigits(digits)} 在${h.label}中恰好只出現在 ${formatCells(group)} 這 ${size} 格內。`,
            highlightLevel: 2,
          },
          {
            title: '剔除這幾格的多餘候選數',
            description: `由於 ${formatDigits(digits)} 必須全數填入這 ${size} 格，格內其他非 ${formatDigits(digits)} 的候選數（共 ${elims.length} 個）全數失效。`,
            highlightLevel: 3,
          },
          {
            title: '確認刪減結果',
            description: `隱藏在雜訊中的數組被徹底現形，該數組本身也成為清晰的鎖定區塊。`,
            highlightLevel: 4,
          },
        ],
      };
    }
  }
  return null;
}

export const detectNakedPair = (state: BoardState) => detectNakedSubset(state, 2, 'naked-pair');
export const detectHiddenPair = (state: BoardState) => detectHiddenSubset(state, 2, 'hidden-pair');
export const detectNakedTriple = (state: BoardState) => detectNakedSubset(state, 3, 'naked-triple');
export const detectHiddenTriple = (state: BoardState) => detectHiddenSubset(state, 3, 'hidden-triple');
export const detectNakedQuad = (state: BoardState) => detectNakedSubset(state, 4, 'naked-quad');
export const detectHiddenQuad = (state: BoardState) => detectHiddenSubset(state, 4, 'hidden-quad');
