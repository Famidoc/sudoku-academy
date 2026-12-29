import {
  HOUSES,
  bit,
  firstDigit,
  formatCell,
  maskToDigits,
  popcount,
} from '../board';
import type { BoardState, SolveStep } from '../types';

export function detectFullHouse(state: BoardState): SolveStep | null {
  for (const h of HOUSES) {
    let emptyCell = -1;
    let emptyCount = 0;
    let usedMask = 0;
    for (const c of h.cells) {
      if (state.board[c] === 0) {
        emptyCount++;
        emptyCell = c;
      } else {
        usedMask |= bit(state.board[c]);
      }
    }
    if (emptyCount === 1 && emptyCell !== -1) {
      const missingMask = 0x1ff & ~usedMask;
      const digit = firstDigit(missingMask);
      if (digit === 0 || (state.candidates[emptyCell] & bit(digit)) === 0) continue;
      return {
        techniqueId: 'full-house',
        summary: `${h.label} 只剩最後一格 ${formatCell(emptyCell)}，可直接填入 ${digit}`,
        board: state.board.slice(),
        candidates: state.candidates.slice(),
        placements: [{ cell: emptyCell, digit }],
        eliminations: [],
        focusRegions: [{ type: h.type, index: h.index, role: 'primary' }],
        focusCells: [{ cell: emptyCell, role: 'target', digits: [digit] }],
        links: [],
        phases: [
          {
            title: '觀察即將完成的區域',
            description: `掃描全盤，發現${h.label}已經填滿了 8 個數字，只留下唯一一個空格。`,
            highlightLevel: 1,
          },
          {
            title: '鎖定最後空格',
            description: `鎖定這唯一的空格 ${formatCell(emptyCell)}。`,
            highlightLevel: 2,
          },
          {
            title: '核對缺少的數字',
            description: `比對 1～9，該區域目前唯獨缺少數字 ${digit}。`,
            highlightLevel: 3,
          },
          {
            title: '填入確定答案',
            description: `將 ${digit} 直接填入 ${formatCell(emptyCell)}。`,
            highlightLevel: 4,
          },
        ],
      };
    }
  }
  return null;
}

export function detectHiddenSingle(state: BoardState): SolveStep | null {
  // Check boxes first (most intuitive for humans), then rows and cols
  const orderedHouses = [...HOUSES.slice(18), ...HOUSES.slice(0, 18)];
  for (const h of orderedHouses) {
    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      let alreadyPlaced = false;
      const spots: number[] = [];
      for (const c of h.cells) {
        if (state.board[c] === d) {
          alreadyPlaced = true;
          break;
        }
        if (state.board[c] === 0 && (state.candidates[c] & m)) {
          spots.push(c);
        }
      }
      if (alreadyPlaced || spots.length !== 1) continue;
      const target = spots[0];
      const peersWithD: number[] = [];
      for (const c of h.cells) {
        if (c === target || state.board[c] !== 0) continue;
        // Find a visible cell holding d that rules out c
        for (const p of HOUSES) {
          if (p.type === h.type && p.index === h.index) continue;
          if (!p.cells.includes(c)) continue;
          const blocker = p.cells.find((x) => state.board[x] === d);
          if (blocker !== undefined && !peersWithD.includes(blocker)) {
            peersWithD.push(blocker);
            break;
          }
        }
      }
      return {
        techniqueId: 'hidden-single',
        summary: `${h.label} 中數字 ${d} 只能放在 ${formatCell(target)}`,
        board: state.board.slice(),
        candidates: state.candidates.slice(),
        placements: [{ cell: target, digit: d }],
        eliminations: [],
        focusRegions: [{ type: h.type, index: h.index, role: 'primary' }],
        focusCells: [
          ...peersWithD.slice(0, 6).map((cell) => ({ cell, role: 'base' as const, digits: [d] })),
          { cell: target, role: 'target' as const, digits: [d] },
        ],
        links: peersWithD.slice(0, 6).map((cell) => ({
          fromCell: cell,
          fromDigit: d,
          toCell: target,
          toDigit: d,
          type: 'weak' as const,
        })),
        phases: [
          {
            title: `鎖定區域與目標數字 ${d}`,
            description: `把視線集中在${h.label}，檢查數字 ${d} 還能填入哪些空格。`,
            highlightLevel: 1,
          },
          {
            title: '交叉排除其他空格',
            description: `利用其他行／列／宮已出現的 ${d}（藍框），把不符合規則的空格一一排除。`,
            highlightLevel: 2,
          },
          {
            title: `只剩唯一落點`,
            description: `在${h.label}內，唯一能容納數字 ${d} 的位置只剩下 ${formatCell(target)}。`,
            highlightLevel: 3,
          },
          {
            title: '填入確定答案',
            description: `雖然 ${formatCell(target)} 可能還有其他候選數，但為了滿足${h.label}的規則，此格必為 ${d}！`,
            highlightLevel: 4,
          },
        ],
      };
    }
  }
  return null;
}

export function detectNakedSingle(state: BoardState): SolveStep | null {
  for (let cell = 0; cell < 81; cell++) {
    if (state.board[cell] !== 0) continue;
    const mask = state.candidates[cell];
    if (popcount(mask) === 1) {
      const digit = firstDigit(mask);
      return {
        techniqueId: 'naked-single',
        summary: `${formatCell(cell)} 的候選數只剩下 ${digit}`,
        board: state.board.slice(),
        candidates: state.candidates.slice(),
        placements: [{ cell, digit }],
        eliminations: [],
        focusRegions: [
          { type: 'row', index: Math.floor(cell / 9), role: 'secondary' },
          { type: 'col', index: cell % 9, role: 'secondary' },
          { type: 'box', index: Math.floor(cell / 27) * 3 + Math.floor((cell % 9) / 3), role: 'secondary' },
        ],
        focusCells: [{ cell, role: 'target', digits: [digit] }],
        links: [],
        phases: [
          {
            title: '鎖定高密度交叉空格',
            description: `觀察 ${formatCell(cell)} 所在的行、列、宮，周圍已經填入了大量不同數字。`,
            highlightLevel: 1,
          },
          {
            title: '盤點已出現的數字',
            description: `同行、同列、同宮的已知數合計已經排除掉 8 個數字（只剩候選數 ${maskToDigits(mask).join(',')}）。`,
            highlightLevel: 2,
          },
          {
            title: '得出唯一餘數',
            description: `${formatCell(cell)} 別無選擇，唯一的候選數就是 ${digit}。`,
            highlightLevel: 3,
          },
          {
            title: '填入確定答案',
            description: `將 ${digit} 填入 ${formatCell(cell)}，並同步刪除同行、列、宮內的候選數 ${digit}。`,
            highlightLevel: 4,
          },
        ],
      };
    }
  }
  return null;
}
