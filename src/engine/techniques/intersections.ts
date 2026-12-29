import {
  BOXES,
  COLS,
  ROWS,
  bit,
  cellCol,
  cellRow,
  dedupeEliminations,
  formatCells,
} from '../board';
import type { BoardState, SolveStep } from '../types';

export function detectPointing(state: BoardState): SolveStep | null {
  for (let b = 0; b < 9; b++) {
    const boxCells = BOXES[b];
    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      const spots = boxCells.filter((c) => state.board[c] === 0 && (state.candidates[c] & m));
      if (spots.length < 2 || spots.length > 3) continue;

      const r0 = cellRow(spots[0]);
      if (spots.every((c) => cellRow(c) === r0)) {
        const elims = dedupeEliminations(
          ROWS[r0]
            .filter((c) => !boxCells.includes(c) && state.board[c] === 0 && (state.candidates[c] & m))
            .map((cell) => ({ cell, digit: d })),
          state.candidates
        );
        if (elims.length > 0) {
          return {
            techniqueId: 'pointing',
            summary: `第 ${b + 1} 宮的 ${d} 集中在第 ${r0 + 1} 行，刪除宮外 ${elims.length} 個候選數`,
            board: state.board.slice(),
            candidates: state.candidates.slice(),
            placements: [],
            eliminations: elims,
            focusRegions: [
              { type: 'box', index: b, role: 'base' },
              { type: 'row', index: r0, role: 'cover' },
            ],
            focusCells: spots.map((cell) => ({ cell, role: 'base', digits: [d] })),
            links: [],
            phases: [
              {
                title: `觀察第 ${b + 1} 宮中的數字 ${d}`,
                description: `在第 ${b + 1} 宮內搜尋所有可能填入 ${d} 的候選格。`,
                highlightLevel: 1,
              },
              {
                title: `發現全數對齊第 ${r0 + 1} 行`,
                description: `第 ${b + 1} 宮內所有的 ${d} 都落在同一條線上（${formatCells(spots)}），形成區塊指向。`,
                highlightLevel: 2,
              },
              {
                title: `向外刪除第 ${r0 + 1} 行宮外候選數`,
                description: `既然第 ${r0 + 1} 行的 ${d} 必然在這些格之中，即可刪除第 ${b + 1} 宮外的 ${elims.map((e) => `${formatCells([e.cell])}(${d})`).join('、')}。`,
                highlightLevel: 3,
              },
              {
                title: '確認刪減結果',
                description: `完成刪減，盤面結構更緊湊，方便後續推理。`,
                highlightLevel: 4,
              },
            ],
          };
        }
      }

      const c0 = cellCol(spots[0]);
      if (spots.every((c) => cellCol(c) === c0)) {
        const elims = dedupeEliminations(
          COLS[c0]
            .filter((c) => !boxCells.includes(c) && state.board[c] === 0 && (state.candidates[c] & m))
            .map((cell) => ({ cell, digit: d })),
          state.candidates
        );
        if (elims.length > 0) {
          return {
            techniqueId: 'pointing',
            summary: `第 ${b + 1} 宮的 ${d} 集中在第 ${c0 + 1} 列，刪除宮外 ${elims.length} 個候選數`,
            board: state.board.slice(),
            candidates: state.candidates.slice(),
            placements: [],
            eliminations: elims,
            focusRegions: [
              { type: 'box', index: b, role: 'base' },
              { type: 'col', index: c0, role: 'cover' },
            ],
            focusCells: spots.map((cell) => ({ cell, role: 'base', digits: [d] })),
            links: [],
            phases: [
              {
                title: `觀察第 ${b + 1} 宮中的數字 ${d}`,
                description: `在第 ${b + 1} 宮內搜尋所有可能填入 ${d} 的候選格。`,
                highlightLevel: 1,
              },
              {
                title: `發現全數對齊第 ${c0 + 1} 列`,
                description: `第 ${b + 1} 宮內所有的 ${d} 都落在第 ${c0 + 1} 列上（${formatCells(spots)}），形成區塊指向。`,
                highlightLevel: 2,
              },
              {
                title: `向外刪除第 ${c0 + 1} 列宮外候選數`,
                description: `第 ${c0 + 1} 列的 ${d} 必落於上述格位中，因此刪除宮外的 ${elims.map((e) => `${formatCells([e.cell])}(${d})`).join('、')}。`,
                highlightLevel: 3,
              },
              {
                title: '確認刪減結果',
                description: `已完成候選數刪減，接著檢視是否出現新唯餘數或數組。`,
                highlightLevel: 4,
              },
            ],
          };
        }
      }
    }
  }
  return null;
}

export function detectBoxLineReduction(state: BoardState): SolveStep | null {
  const checkLine = (type: 'row' | 'col', index: number, cells: number[]): SolveStep | null => {
    const label = type === 'row' ? `第 ${index + 1} 行` : `第 ${index + 1} 列`;
    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      const spots = cells.filter((c) => state.board[c] === 0 && (state.candidates[c] & m));
      if (spots.length < 2 || spots.length > 3) continue;
      const b0 = Math.floor(spots[0] / 27) * 3 + Math.floor((spots[0] % 9) / 3);
      if (!spots.every((c) => Math.floor(c / 27) * 3 + Math.floor((c % 9) / 3) === b0)) continue;

      const elims = dedupeEliminations(
        BOXES[b0]
          .filter((c) => !cells.includes(c) && state.board[c] === 0 && (state.candidates[c] & m))
          .map((cell) => ({ cell, digit: d })),
        state.candidates
      );
      if (elims.length === 0) continue;
      return {
        techniqueId: 'box-line-reduction',
        summary: `${label}的 ${d} 全落在第 ${b0 + 1} 宮，刪除該宮其餘格的 ${d}`,
        board: state.board.slice(),
        candidates: state.candidates.slice(),
        placements: [],
        eliminations: elims,
        focusRegions: [
          { type, index, role: 'base' },
          { type: 'box', index: b0, role: 'cover' },
        ],
        focusCells: spots.map((cell) => ({ cell, role: 'base', digits: [d] })),
        links: [],
        phases: [
          {
            title: `觀察${label}中的數字 ${d}`,
            description: `掃描${label}，找出所有包含候選數 ${d} 的空格。`,
            highlightLevel: 1,
          },
          {
            title: `鎖定於第 ${b0 + 1} 宮交集區`,
            description: `${label}的 ${d} 只出現在第 ${b0 + 1} 宮內的 ${formatCells(spots)}，代表該宮的 ${d} 必在此處。`,
            highlightLevel: 2,
          },
          {
            title: `刪除第 ${b0 + 1} 宮內其餘的 ${d}`,
            description: `既然第 ${b0 + 1} 宮的 ${d} 已被${label}預定，就可安全刪去宮內其他格的候選數 ${d}：${elims.map((e) => formatCells([e.cell])).join('、')}。`,
            highlightLevel: 3,
          },
          {
            title: '確認刪減結果',
            description: `完成行列區塊排除，留意是否因此暴露出新的指向對或唯一數。`,
            highlightLevel: 4,
          },
        ],
      };
    }
    return null;
  };

  for (let r = 0; r < 9; r++) {
    const res = checkLine('row', r, ROWS[r]);
    if (res) return res;
  }
  for (let c = 0; c < 9; c++) {
    const res = checkLine('col', c, COLS[c]);
    if (res) return res;
  }
  return null;
}
