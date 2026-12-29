import {
  COLS,
  ROWS,
  bit,
  cellBox,
  cellCol,
  cellIndex,
  cellRow,
  combinations,
  dedupeEliminations,
  formatCells,
} from '../board';
import type { BoardState, CellDigit, FocusRegion, SolveStep, TechniqueId } from '../types';

function detectBasicFish(
  state: BoardState,
  size: 2 | 3 | 4,
  techniqueId: TechniqueId
): SolveStep | null {
  const fishName = size === 2 ? 'X-Wing' : size === 3 ? '劍魚 (Swordfish)' : '水母 (Jellyfish)';

  const tryOrientation = (isRowBase: boolean): SolveStep | null => {
    const baseLabel = isRowBase ? '行' : '列';
    const coverLabel = isRowBase ? '列' : '行';
    const lines = isRowBase ? ROWS : COLS;

    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      const lineInfos: Array<{ idx: number; coverIndices: number[]; cells: number[] }> = [];
      for (let i = 0; i < 9; i++) {
        const cells = lines[i].filter((c) => state.board[c] === 0 && (state.candidates[c] & m));
        if (cells.length >= 2 && cells.length <= size) {
          const coverIndices = cells.map((c) => (isRowBase ? cellCol(c) : cellRow(c)));
          lineInfos.push({ idx: i, coverIndices, cells });
        }
      }
      if (lineInfos.length < size) continue;

      for (const combo of combinations(lineInfos, size)) {
        const coverSet = new Set<number>();
        const baseIdxSet = new Set<number>();
        const baseCells: number[] = [];
        for (const info of combo) {
          baseIdxSet.add(info.idx);
          for (const ci of info.coverIndices) coverSet.add(ci);
          baseCells.push(...info.cells);
        }
        if (coverSet.size !== size) continue;
        const coverIndices = Array.from(coverSet).sort((a, b) => a - b);
        const baseIndices = Array.from(baseIdxSet).sort((a, b) => a - b);

        const rawElims: CellDigit[] = [];
        for (const ci of coverIndices) {
          const coverLine = isRowBase ? COLS[ci] : ROWS[ci];
          for (const c of coverLine) {
            const bi = isRowBase ? cellRow(c) : cellCol(c);
            if (baseIdxSet.has(bi)) continue;
            if (state.board[c] === 0 && (state.candidates[c] & m)) {
              rawElims.push({ cell: c, digit: d });
            }
          }
        }
        const elims = dedupeEliminations(rawElims, state.candidates);
        if (elims.length === 0) continue;

        const focusRegions: FocusRegion[] = [
          ...baseIndices.map((index) => ({
            type: isRowBase ? ('row' as const) : ('col' as const),
            index,
            role: 'base' as const,
          })),
          ...coverIndices.map((index) => ({
            type: isRowBase ? ('col' as const) : ('row' as const),
            index,
            role: 'cover' as const,
          })),
        ];

        const baseStr = baseIndices.map((i) => i + 1).join(', ');
        const coverStr = coverIndices.map((i) => i + 1).join(', ');
        return {
          techniqueId,
          summary: `數字 ${d} 在第 ${baseStr} ${baseLabel}構成 ${fishName}，刪除覆蓋${coverLabel}其餘 ${elims.length} 個 ${d}`,
          board: state.board.slice(),
          candidates: state.candidates.slice(),
          placements: [],
          eliminations: elims,
          focusRegions,
          focusCells: baseCells.map((cell) => ({ cell, role: 'base' as const, digits: [d] })),
          links: [],
          phases: [
            {
              title: `追蹤單一數字 ${d} 的分佈`,
              description: `隱藏其他數字干擾，只看候選數 ${d} 在各${baseLabel}的落點數量。`,
              highlightLevel: 1,
            },
            {
              title: `鎖定 ${size} 組基底${baseLabel}與覆蓋${coverLabel}`,
              description: `在第 ${baseStr} ${baseLabel}中，${d} 全部落在相同的 ${size} 條${coverLabel}（第 ${coverStr} ${coverLabel}）交點上，形成 ${fishName}。`,
              highlightLevel: 2,
            },
            {
              title: `刪除覆蓋${coverLabel}上的其餘候選數`,
              description: `由於這 ${size} 個 ${d} 必須佔滿這 ${size} 條覆蓋${coverLabel}，覆蓋${coverLabel}上其餘位置的 ${d}（共 ${elims.length} 個）必須刪除。`,
              highlightLevel: 3,
            },
            {
              title: '確認刪減結果',
              description: `魚形結構成功消除 ${elims.map((e) => formatCells([e.cell])).join('、')} 的候選數 ${d}。`,
              highlightLevel: 4,
            },
          ],
        };
      }
    }
    return null;
  };

  return tryOrientation(true) ?? tryOrientation(false);
}

export const detectXWing = (state: BoardState) => detectBasicFish(state, 2, 'x-wing');
export const detectSwordfish = (state: BoardState) => detectBasicFish(state, 3, 'swordfish');
export const detectJellyfish = (state: BoardState) => detectBasicFish(state, 4, 'jellyfish');

export function detectFinnedXWing(state: BoardState): SolveStep | null {
  const tryOrientation = (isRowBase: boolean): SolveStep | null => {
    const baseLabel = isRowBase ? '行' : '列';
    const coverLabel = isRowBase ? '列' : '行';
    const lines = isRowBase ? ROWS : COLS;

    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      const lineCells: number[][] = lines.map((line) =>
        line.filter((c) => state.board[c] === 0 && (state.candidates[c] & m))
      );

      for (let b1 = 0; b1 < 9; b1++) {
        // Clean base line with exactly 2 candidates
        if (lineCells[b1].length !== 2) continue;
        const c1 = isRowBase ? cellCol(lineCells[b1][0]) : cellRow(lineCells[b1][0]);
        const c2 = isRowBase ? cellCol(lineCells[b1][1]) : cellRow(lineCells[b1][1]);
        const coverSet = new Set([c1, c2]);

        for (let b2 = b1 === 0 ? 1 : 0; b2 < 9; b2++) {
          if (b2 === b1) continue;
          const cells2 = lineCells[b2];
          if (cells2.length < 3 || cells2.length > 4) continue;

          const inCover: number[] = [];
          const fins: number[] = [];
          for (const cell of cells2) {
            const ci = isRowBase ? cellCol(cell) : cellRow(cell);
            if (coverSet.has(ci)) inCover.push(cell);
            else fins.push(cell);
          }
          // Classical finned X-Wing: >=1 in cover, 1..2 fins all in same box
          if (inCover.length < 1 || fins.length < 1 || fins.length > 2) continue;
          const finBox = cellBox(fins[0]);
          if (!fins.every((f) => cellBox(f) === finBox)) continue;

          // Eliminations must be in cover lines (outside b1, b2) AND inside finBox
          const rawElims: CellDigit[] = [];
          for (const ci of [c1, c2]) {
            const coverCells = isRowBase ? COLS[ci] : ROWS[ci];
            for (const cell of coverCells) {
              const bi = isRowBase ? cellRow(cell) : cellCol(cell);
              if (bi === b1 || bi === b2) continue;
              if (cellBox(cell) !== finBox) continue;
              if (state.board[cell] === 0 && (state.candidates[cell] & m)) {
                rawElims.push({ cell, digit: d });
              }
            }
          }
          const elims = dedupeEliminations(rawElims, state.candidates);
          if (elims.length === 0) continue;

          const focusRegions: FocusRegion[] = [
            { type: isRowBase ? 'row' : 'col', index: b1, role: 'base' },
            { type: isRowBase ? 'row' : 'col', index: b2, role: 'base' },
            { type: isRowBase ? 'col' : 'row', index: c1, role: 'cover' },
            { type: isRowBase ? 'col' : 'row', index: c2, role: 'cover' },
            { type: 'box', index: finBox, role: 'secondary' },
          ];

          const bodyCells = [
            ...lineCells[b1],
            ...inCover,
          ];
          const [minB, maxB] = b1 < b2 ? [b1, b2] : [b2, b1];
          const corner1 = isRowBase ? cellIndex(minB, c1) : cellIndex(c1, minB);
          const corner2 = isRowBase ? cellIndex(maxB, c2) : cellIndex(c2, maxB);
          void corner1;
          void corner2;

          return {
            techniqueId: 'finned-x-wing',
            summary: `數字 ${d} 在第 ${b1 + 1}、${b2 + 1} ${baseLabel}構成鰭狀 X-Wing（鰭格：${formatCells(fins)}），刪除 ${elims.length} 個 ${d}`,
            board: state.board.slice(),
            candidates: state.candidates.slice(),
            placements: [],
            eliminations: elims,
            focusRegions,
            focusCells: [
              ...bodyCells.map((cell) => ({ cell, role: 'base' as const, digits: [d] })),
              ...fins.map((cell) => ({ cell, role: 'fin' as const, digits: [d] })),
            ],
            links: [],
            phases: [
              {
                title: `發現「差一點就成形」的 X-Wing`,
                description: `在第 ${b1 + 1} ${baseLabel}，${d} 只有 2 格（第 ${c1 + 1}、${c2 + 1} ${coverLabel}）；但在第 ${b2 + 1} ${baseLabel}，除了這兩條${coverLabel}外還多出了鰭格。`,
                highlightLevel: 1,
              },
              {
                title: '確認所有鰭格位於同一宮',
                description: `多出的鰭格 ${formatCells(fins)}（琥珀框）全數落在第 ${finBox + 1} 宮內，滿足鰭狀 X-Wing 條件。`,
                highlightLevel: 2,
              },
              {
                title: '二選一邏輯：交集必不為目標數',
                description: `若鰭格為真，第 ${finBox + 1} 宮內其餘格不能為 ${d}；若鰭格為假，則退化成標準 X-Wing，第 ${c1 + 1}、${c2 + 1} ${coverLabel}外格不能為 ${d}。因此兩者共同見到的 ${elims.map((e) => formatCells([e.cell])).join('、')} 必不能填 ${d}！`,
                highlightLevel: 3,
              },
              {
                title: '確認刪減結果',
                description: `成功消除 ${elims.length} 個交集候選數 ${d}。`,
                highlightLevel: 4,
              },
            ],
          };
        }
      }
    }
    return null;
  };

  return tryOrientation(true) ?? tryOrientation(false);
}
