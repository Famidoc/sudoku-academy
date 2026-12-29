import {
  BOXES,
  COLS,
  HOUSES,
  ROWS,
  bit,
  cellBox,
  cellCol,
  cellIndex,
  cellRow,
  commonPeers,
  dedupeEliminations,
  formatCell,
  formatCells,
  maskToDigits,
  popcount,
} from '../board';
import type { BoardState, SolveStep } from '../types';

function forEachRectangle(cb: (cells: [number, number, number, number]) => SolveStep | null): SolveStep | null {
  for (let r1 = 0; r1 < 9; r1++) {
    for (let r2 = r1 + 1; r2 < 9; r2++) {
      for (let c1 = 0; c1 < 9; c1++) {
        for (let c2 = c1 + 1; c2 < 9; c2++) {
          const cells: [number, number, number, number] = [
            cellIndex(r1, c1),
            cellIndex(r1, c2),
            cellIndex(r2, c1),
            cellIndex(r2, c2),
          ];
          const boxes = new Set(cells.map(cellBox));
          if (boxes.size !== 2) continue;
          const res = cb(cells);
          if (res) return res;
        }
      }
    }
  }
  return null;
}

export function detectURType1(state: BoardState): SolveStep | null {
  return forEachRectangle((cells) => {
    if (!cells.every((c) => state.board[c] === 0)) return null;
    const bivalues = cells.filter((c) => popcount(state.candidates[c]) === 2);
    if (bivalues.length !== 3) return null;
    const baseMask = state.candidates[bivalues[0]];
    if (!bivalues.every((c) => state.candidates[c] === baseMask)) return null;
    const target = cells.find((c) => !bivalues.includes(c))!;
    if ((state.candidates[target] & baseMask) !== baseMask) return null;
    if (popcount(state.candidates[target]) <= 2) return null;

    const [a, b] = maskToDigits(baseMask);
    const elims = dedupeEliminations(
      [
        { cell: target, digit: a },
        { cell: target, digit: b },
      ],
      state.candidates
    );
    if (elims.length === 0) return null;

    return {
      techniqueId: 'ur-type-1',
      summary: `矩形 ${formatCells(cells)} 三角皆為 {${a},${b}}，刪除屋頂格 ${formatCell(target)} 的 {${a},${b}} 以避免多解`,
      board: state.board.slice(),
      candidates: state.candidates.slice(),
      placements: [],
      eliminations: elims,
      focusRegions: [],
      focusCells: [
        ...bivalues.map((cell) => ({ cell, role: 'ur' as const, digits: [a, b] })),
        { cell: target, role: 'pivot' as const, digits: maskToDigits(state.candidates[target]) },
      ],
      links: [
        { fromCell: cells[0], fromDigit: a, toCell: cells[1], toDigit: a, type: 'als' },
        { fromCell: cells[1], fromDigit: a, toCell: cells[3], toDigit: a, type: 'als' },
        { fromCell: cells[3], fromDigit: a, toCell: cells[2], toDigit: a, type: 'als' },
        { fromCell: cells[2], fromDigit: a, toCell: cells[0], toDigit: a, type: 'als' },
      ],
      phases: [
        {
          title: '辨識橫跨兩宮的四角矩形',
          description: `${formatCells(cells)} 四個空格恰好組成橫跨 2 行、2 列、2 宮的矩形，這是唯一性檢驗的基礎形狀。`,
          highlightLevel: 1,
        },
        {
          title: `確認三個地板格皆為 {${a},${b}}`,
          description: `其中三格 ${formatCells(bivalues)} 都只剩候選數 {${a},${b}}，僅剩 ${formatCell(target)} 還有額外候選數。`,
          highlightLevel: 2,
        },
        {
          title: '避免致命互換圖形（Deadly Pattern）',
          description: `如果 ${formatCell(target)} 填入 ${a} 或 ${b}，這四格就能互相對調出兩種合法解答，違反數獨唯一解原則！`,
          highlightLevel: 3,
        },
        {
          title: `刪除 ${formatCell(target)} 中的 {${a},${b}}`,
          description: `因此可安全刪除 ${formatCell(target)} 的候選數 ${a} 與 ${b}，通常能直接逼出答案。`,
          highlightLevel: 4,
        },
      ],
    };
  });
}

export function detectURType2And4(state: BoardState): SolveStep | null {
  // Type 2 first
  const type2 = forEachRectangle((cells) => {
    if (!cells.every((c) => state.board[c] === 0)) return null;
    const floors = cells.filter((c) => popcount(state.candidates[c]) === 2);
    const roofs = cells.filter((c) => popcount(state.candidates[c]) === 3);
    if (floors.length !== 2 || roofs.length !== 2) return null;
    const baseMask = state.candidates[floors[0]];
    if (state.candidates[floors[1]] !== baseMask) return null;
    if (state.candidates[roofs[0]] !== state.candidates[roofs[1]]) return null;
    const roofMask = state.candidates[roofs[0]];
    if ((roofMask & baseMask) !== baseMask) return null;
    const extraDigits = maskToDigits(roofMask & ~baseMask);
    if (extraDigits.length !== 1) return null;
    const x = extraDigits[0];

    // Roofs must share a row or column (same line guarantees common peers outside rectangle)
    const shareHouse =
      cellRow(roofs[0]) === cellRow(roofs[1]) ||
      cellCol(roofs[0]) === cellCol(roofs[1]) ||
      cellBox(roofs[0]) === cellBox(roofs[1]);
    if (!shareHouse) return null;

    const elims = dedupeEliminations(
      commonPeers(roofs)
        .filter((c) => !cells.includes(c) && state.board[c] === 0 && (state.candidates[c] & bit(x)))
        .map((cell) => ({ cell, digit: x })),
      state.candidates
    );
    if (elims.length === 0) return null;

    const [a, b] = maskToDigits(baseMask);
    return {
      techniqueId: 'ur-type-2-4',
      summary: `唯一矩形 Type 2：屋頂格 ${formatCells(roofs)} 共有額外候選數 ${x}，刪除共見格的 ${x}`,
      board: state.board.slice(),
      candidates: state.candidates.slice(),
      placements: [],
      eliminations: elims,
      focusRegions: [],
      focusCells: [
        ...floors.map((cell) => ({ cell, role: 'ur' as const, digits: [a, b] })),
        ...roofs.map((cell) => ({ cell, role: 'pivot' as const, digits: [a, b, x] })),
      ],
      links: [
        { fromCell: cells[0], fromDigit: a, toCell: cells[1], toDigit: a, type: 'als' },
        { fromCell: cells[1], fromDigit: a, toCell: cells[3], toDigit: a, type: 'als' },
        { fromCell: cells[3], fromDigit: a, toCell: cells[2], toDigit: a, type: 'als' },
        { fromCell: cells[2], fromDigit: a, toCell: cells[0], toDigit: a, type: 'als' },
      ],
      phases: [
        {
          title: '辨識橫跨兩宮的唯一矩形',
          description: `${formatCells(cells)} 四格形成横跨 2 宮的矩形，地板格 ${formatCells(floors)} 只含 {${a},${b}}。`,
          highlightLevel: 1,
        },
        {
          title: `鎖定兩格屋頂格的共同多餘數 ${x}`,
          description: `兩個同排／同列的屋頂格 ${formatCells(roofs)} 皆為 {${a},${b},${x}}，只多出同一個候選數 ${x}。`,
          highlightLevel: 2,
        },
        {
          title: `屋頂格必有一格填入 ${x}`,
          description: `若兩格屋頂都不填 ${x}，就會落入 {${a},${b}} 的致命雙解陷阱！因此兩格必有一格是 ${x}，它們共同見到的格位不可填 ${x}。`,
          highlightLevel: 3,
        },
        {
          title: '確認刪減結果',
          description: `已從共見格 ${elims.map((e) => formatCell(e.cell)).join('、')} 移除候選數 ${x}。`,
          highlightLevel: 4,
        },
      ],
    };
  });
  if (type2) return type2;

  // Type 4
  return forEachRectangle((cells) => {
    if (!cells.every((c) => state.board[c] === 0)) return null;
    const floors = cells.filter((c) => popcount(state.candidates[c]) === 2);
    if (floors.length !== 2) return null;
    const baseMask = state.candidates[floors[0]];
    if (state.candidates[floors[1]] !== baseMask) return null;
    const roofs = cells.filter((c) => !floors.includes(c));
    if (!roofs.every((c) => (state.candidates[c] & baseMask) === baseMask)) return null;
    const [a, b] = maskToDigits(baseMask);

    // Check any house shared by the two roofs
    const sharedHouses = HOUSES.filter((h) => h.cells.includes(roofs[0]) && h.cells.includes(roofs[1]));
    for (const h of sharedHouses) {
      for (const [lockedDigit, elimDigit] of [
        [a, b],
        [b, a],
      ]) {
        const lm = bit(lockedDigit);
        const spots = h.cells.filter((c) => state.board[c] === 0 && (state.candidates[c] & lm));
        if (spots.length === 2 && spots.includes(roofs[0]) && spots.includes(roofs[1])) {
          const elims = dedupeEliminations(
            roofs.map((cell) => ({ cell, digit: elimDigit })),
            state.candidates
          );
          if (elims.length === 0) continue;

          return {
            techniqueId: 'ur-type-2-4',
            summary: `唯一矩形 Type 4：${h.label} 的 ${lockedDigit} 被鎖定在屋頂格 ${formatCells(roofs)}，刪除兩格的 ${elimDigit}`,
            board: state.board.slice(),
            candidates: state.candidates.slice(),
            placements: [],
            eliminations: elims,
            focusRegions: [{ type: h.type, index: h.index, role: 'secondary' }],
            focusCells: [
              ...floors.map((cell) => ({ cell, role: 'ur' as const, digits: [a, b] })),
              ...roofs.map((cell) => ({ cell, role: 'pivot' as const, digits: maskToDigits(state.candidates[cell]) })),
            ],
            links: [
              { fromCell: roofs[0], fromDigit: lockedDigit, toCell: roofs[1], toDigit: lockedDigit, type: 'strong' },
              { fromCell: cells[0], fromDigit: a, toCell: cells[1], toDigit: a, type: 'als' },
              { fromCell: cells[1], fromDigit: a, toCell: cells[3], toDigit: a, type: 'als' },
              { fromCell: cells[3], fromDigit: a, toCell: cells[2], toDigit: a, type: 'als' },
              { fromCell: cells[2], fromDigit: a, toCell: cells[0], toDigit: a, type: 'als' },
            ],
            phases: [
              {
                title: '辨識橫跨兩宮的唯一矩形',
                description: `${formatCells(cells)} 兩格地板皆為 {${a},${b}}，兩格屋頂 ${formatCells(roofs)} 含 {${a},${b}} 及額外候選數。`,
                highlightLevel: 1,
              },
              {
                title: `發現屋頂強鏈：${lockedDigit}`,
                description: `在${h.label}中，數字 ${lockedDigit} 只能填入這兩格屋頂 ${formatCells(roofs)}，代表兩格中必有一格是 ${lockedDigit}！`,
                highlightLevel: 2,
              },
              {
                title: `刪除兩格屋頂的 ${elimDigit}`,
                description: `若其中一格填 ${elimDigit}，另一格就必須填 ${lockedDigit}，立刻觸發 {${a},${b}} 致命雙解圖形。因此兩格屋頂都不可填 ${elimDigit}！`,
                highlightLevel: 3,
              },
              {
                title: '確認刪減結果',
                description: `已從屋頂格 ${formatCells(roofs)} 移除候選數 ${elimDigit}。`,
                highlightLevel: 4,
              },
            ],
          };
        }
      }
    }
    return null;
  });
}

export function detectBUGPlus1(state: BoardState): SolveStep | null {
  let bugCell = -1;
  for (let c = 0; c < 81; c++) {
    if (state.board[c] !== 0) continue;
    const cnt = popcount(state.candidates[c]);
    if (cnt === 2) continue;
    if (cnt === 3 && bugCell === -1) {
      bugCell = c;
    } else {
      return null;
    }
  }
  if (bugCell === -1) return null;

  // Verify every digit in every house appears exactly twice, except one digit appearing 3 times in bugCell's row, col, and box
  let solutionDigit = 0;
  for (const h of [ROWS[cellRow(bugCell)], COLS[cellCol(bugCell)], BOXES[cellBox(bugCell)]]) {
    let oddDigit = 0;
    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      let cnt = 0;
      for (const c of h) {
        if (state.board[c] === 0 && (state.candidates[c] & m)) cnt++;
      }
      if (cnt === 0 || cnt === 2) continue;
      if (cnt === 3 && oddDigit === 0 && (state.candidates[bugCell] & m)) {
        oddDigit = d;
      } else {
        return null;
      }
    }
    if (oddDigit === 0) return null;
    if (solutionDigit === 0) solutionDigit = oddDigit;
    else if (solutionDigit !== oddDigit) return null;
  }

  // Also check all other houses have even (0 or 2) count for every digit
  for (const h of HOUSES) {
    if (h.cells.includes(bugCell)) continue;
    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      let cnt = 0;
      for (const c of h.cells) {
        if (state.board[c] === 0 && (state.candidates[c] & m)) cnt++;
      }
      if (cnt !== 0 && cnt !== 2) return null;
    }
  }

  const bugDigits = maskToDigits(state.candidates[bugCell]);
  return {
    techniqueId: 'bug-plus-1',
    summary: `全盤僅剩 ${formatCell(bugCell)}{${bugDigits.join(',')}} 為三值格，其餘皆為雙值格，依唯一解原則必填 ${solutionDigit}`,
    board: state.board.slice(),
    candidates: state.candidates.slice(),
    placements: [{ cell: bugCell, digit: solutionDigit }],
    eliminations: [],
    focusRegions: [
      { type: 'row', index: cellRow(bugCell), role: 'secondary' },
      { type: 'col', index: cellCol(bugCell), role: 'secondary' },
      { type: 'box', index: cellBox(bugCell), role: 'secondary' },
    ],
    focusCells: [{ cell: bugCell, role: 'target', digits: [solutionDigit] }],
    links: [],
    phases: [
      {
        title: '觀察全盤只剩一格不是雙值格',
        description: `除 ${formatCell(bugCell)} 有 3 個候選數 {${bugDigits.join(',')}} 外，全盤其餘所有空格都恰好只剩 2 個候選數。`,
        highlightLevel: 1,
      },
      {
        title: '統計同行／列／宮的候選次數',
        description: `在任何正常 BUG 致死結構中，每個候選數在每行、每列、每宮都必須出現剛好 2 次（否則必有多解）。`,
        highlightLevel: 2,
      },
      {
        title: `找出出現 3 次的「解圍數字」${solutionDigit}`,
        description: `統計後發現只有數字 ${solutionDigit} 在 ${formatCell(bugCell)} 所在的行、列、宮各出現 3 次！`,
        highlightLevel: 3,
      },
      {
        title: `直接填入 ${solutionDigit} 打破致死結構`,
        description: `將 ${solutionDigit} 填入 ${formatCell(bugCell)}，即可讓其餘盤面順暢收束為唯一解！`,
        highlightLevel: 4,
      },
    ],
  };
}
