import {
  COLS,
  HOUSES,
  PEERS,
  PEER_SETS,
  ROWS,
  bit,
  cellBox,
  cellCol,
  cellRow,
  combinations,
  commonPeers,
  dedupeEliminations,
  formatCell,
  formatCells,
  formatDigits,
  maskToDigits,
  popcount,
  sees,
} from '../board';
import { formatEurekaChain } from '../eureka';
import type { BoardState, CellDigit, ChainLink, FocusCell, SolveStep } from '../types';

function getStrongLinksForDigit(state: BoardState, digit: number): Array<{ a: number; b: number; houseId: number }> {
  const m = bit(digit);
  const edges: Array<{ a: number; b: number; houseId: number }> = [];
  const seen = new Set<number>();
  for (const h of HOUSES) {
    const spots = h.cells.filter((c) => state.board[c] === 0 && (state.candidates[c] & m));
    if (spots.length === 2) {
      const a = Math.min(spots[0], spots[1]);
      const b = Math.max(spots[0], spots[1]);
      const key = a * 81 + b;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push({ a, b, houseId: h.id });
      }
    }
  }
  return edges;
}

export function detectSkyscraper(state: BoardState): SolveStep | null {
  const tryOrientation = (isRow: boolean): SolveStep | null => {
    const lineLabel = isRow ? '行' : '列';
    const lines = isRow ? ROWS : COLS;
    const crossIdx = (c: number) => (isRow ? cellCol(c) : cellRow(c));

    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      const pairs: Array<{ idx: number; cells: [number, number] }> = [];
      for (let i = 0; i < 9; i++) {
        const spots = lines[i].filter((c) => state.board[c] === 0 && (state.candidates[c] & m));
        if (spots.length === 2) pairs.push({ idx: i, cells: [spots[0], spots[1]] });
      }
      for (let i = 0; i < pairs.length; i++) {
        for (let j = i + 1; j < pairs.length; j++) {
          const p1 = pairs[i];
          const p2 = pairs[j];
          for (const [b1, r1] of [
            [p1.cells[0], p1.cells[1]],
            [p1.cells[1], p1.cells[0]],
          ]) {
            for (const [b2, r2] of [
              [p2.cells[0], p2.cells[1]],
              [p2.cells[1], p2.cells[0]],
            ]) {
              // Bases align on same cross line; roofs do NOT align (else it's an X-Wing)
              if (crossIdx(b1) !== crossIdx(b2)) continue;
              if (crossIdx(r1) === crossIdx(r2)) continue;
              if (b1 === b2 || r1 === r2) continue;

              const elims = dedupeEliminations(
                commonPeers([r1, r2])
                  .filter((c) => state.board[c] === 0 && (state.candidates[c] & m))
                  .map((cell) => ({ cell, digit: d })),
                state.candidates
              );
              if (elims.length === 0) continue;

              const baseLineIdx = crossIdx(b1);
              const eureka = formatEurekaChain(
                [
                  { cells: [r1], digit: d },
                  { cells: [b1], digit: d },
                  { cells: [b2], digit: d },
                  { cells: [r2], digit: d },
                ],
                ['strong', 'weak', 'strong'],
                elims
              );
              return {
                techniqueId: 'skyscraper',
                summary: `數字 ${d} 在第 ${p1.idx + 1}、${p2.idx + 1} ${lineLabel}構成摩天樓，樓頂 ${formatCells([r1, r2])} 共見處刪除 ${d}`,
                board: state.board.slice(),
                candidates: state.candidates.slice(),
                placements: [],
                eliminations: elims,
                focusRegions: [
                  { type: isRow ? 'row' : 'col', index: p1.idx, role: 'base' },
                  { type: isRow ? 'row' : 'col', index: p2.idx, role: 'base' },
                  { type: isRow ? 'col' : 'row', index: baseLineIdx, role: 'secondary' },
                ],
                focusCells: [
                  { cell: b1, role: 'base', digits: [d] },
                  { cell: b2, role: 'base', digits: [d] },
                  { cell: r1, role: 'wing', digits: [d] },
                  { cell: r2, role: 'wing', digits: [d] },
                ],
                links: [
                  { fromCell: r1, fromDigit: d, toCell: b1, toDigit: d, type: 'strong' },
                  { fromCell: b1, fromDigit: d, toCell: b2, toDigit: d, type: 'weak' },
                  { fromCell: b2, fromDigit: d, toCell: r2, toDigit: d, type: 'strong' },
                ],
                eureka,
                phases: [
                  {
                    title: `尋找兩條只有兩個 ${d} 的${lineLabel}`,
                    description: `在第 ${p1.idx + 1} ${lineLabel}與第 ${p2.idx + 1} ${lineLabel}中，數字 ${d} 都各自只剩下兩個落點。`,
                    highlightLevel: 1,
                  },
                  {
                    title: '辨識對齊的樓基與錯開的樓頂',
                    description: `${formatCell(b1)} 與 ${formatCell(b2)} 對齊在第 ${baseLineIdx + 1} ${isRow ? '列' : '行'}作為地基（弱鏈），兩個樓頂 ${formatCells([r1, r2])} 錯開形成摩天樓。`,
                    highlightLevel: 2,
                  },
                  {
                    title: '兩座樓頂必有一座是真',
                    description: `因為地基 ${formatCells([b1, b2])} 不能同時是 ${d}，至少有一根柱子的 ${d} 會被推到樓頂！因此同時看到兩樓頂的 ${elims.map((e) => formatCell(e.cell)).join('、')} 必不能填 ${d}。`,
                    highlightLevel: 3,
                  },
                  {
                    title: '確認刪減結果',
                    description: `已刪除共見格的候選數 ${d}，共移除 ${elims.length} 個。`,
                    highlightLevel: 4,
                  },
                ],
              };
            }
          }
        }
      }
    }
    return null;
  };

  return tryOrientation(true) ?? tryOrientation(false);
}

export function detectTwoStringKite(state: BoardState): SolveStep | null {
  for (let d = 1; d <= 9; d++) {
    const m = bit(d);
    const rowPairs = ROWS.map((cells, idx) => ({
      idx,
      cells: cells.filter((c) => state.board[c] === 0 && (state.candidates[c] & m)),
    })).filter((p) => p.cells.length === 2);

    const colPairs = COLS.map((cells, idx) => ({
      idx,
      cells: cells.filter((c) => state.board[c] === 0 && (state.candidates[c] & m)),
    })).filter((p) => p.cells.length === 2);

    for (const rp of rowPairs) {
      for (const cp of colPairs) {
        for (const [rIn, rOut] of [
          [rp.cells[0], rp.cells[1]],
          [rp.cells[1], rp.cells[0]],
        ]) {
          for (const [cIn, cOut] of [
            [cp.cells[0], cp.cells[1]],
            [cp.cells[1], cp.cells[0]],
          ]) {
            if (rIn === cIn || rOut === cOut || rIn === cOut || rOut === cIn) continue;
            if (cellBox(rIn) !== cellBox(cIn)) continue;
            const bridgeBox = cellBox(rIn);

            const elims = dedupeEliminations(
              commonPeers([rOut, cOut])
                .filter((c) => state.board[c] === 0 && (state.candidates[c] & m))
                .map((cell) => ({ cell, digit: d })),
              state.candidates
            );
            if (elims.length === 0) continue;

            const eureka = formatEurekaChain(
              [
                { cells: [rOut], digit: d },
                { cells: [rIn], digit: d },
                { cells: [cIn], digit: d },
                { cells: [cOut], digit: d },
              ],
              ['strong', 'weak', 'strong'],
              elims
            );
            return {
              techniqueId: 'two-string-kite',
              summary: `數字 ${d} 以第 ${rp.idx + 1} 行與第 ${cp.idx + 1} 列於第 ${bridgeBox + 1} 宮結成雙線風箏，刪除 ${formatCells([rOut, cOut])} 共見處的 ${d}`,
              board: state.board.slice(),
              candidates: state.candidates.slice(),
              placements: [],
              eliminations: elims,
              focusRegions: [
                { type: 'row', index: rp.idx, role: 'base' },
                { type: 'col', index: cp.idx, role: 'base' },
                { type: 'box', index: bridgeBox, role: 'secondary' },
              ],
              focusCells: [
                { cell: rOut, role: 'wing', digits: [d] },
                { cell: rIn, role: 'base', digits: [d] },
                { cell: cIn, role: 'base', digits: [d] },
                { cell: cOut, role: 'wing', digits: [d] },
              ],
              links: [
                { fromCell: rOut, fromDigit: d, toCell: rIn, toDigit: d, type: 'strong' },
                { fromCell: rIn, fromDigit: d, toCell: cIn, toDigit: d, type: 'weak' },
                { fromCell: cIn, fromDigit: d, toCell: cOut, toDigit: d, type: 'strong' },
              ],
              eureka,
              phases: [
                {
                  title: `鎖定一組行強鏈與一組列強鏈（數字 ${d}）`,
                  description: `第 ${rp.idx + 1} 行與第 ${cp.idx + 1} 列各自的 ${d} 都只剩下兩個候選格。`,
                  highlightLevel: 1,
                },
                {
                  title: `以第 ${bridgeBox + 1} 宮為風箏交叉中心`,
                  description: `行端的 ${formatCell(rIn)} 與列端的 ${formatCell(cIn)} 同處第 ${bridgeBox + 1} 宮（弱鏈），不可能同時填入 ${d}。`,
                  highlightLevel: 2,
                },
                {
                  title: '兩條風箏尾端必有一端是真',
                  description: `若 ${formatCell(rIn)} 非 ${d}，則 ${formatCell(rOut)} 必為 ${d}；若 ${formatCell(cIn)} 非 ${d}，則 ${formatCell(cOut)} 必為 ${d}！因此兩端共見格不可填 ${d}。`,
                  highlightLevel: 3,
                },
                {
                  title: '確認刪減結果',
                  description: `成功刪除 ${elims.map((e) => formatCell(e.cell)).join('、')} 的候選數 ${d}。`,
                  highlightLevel: 4,
                },
              ],
            };
          }
        }
      }
    }
  }
  return null;
}

export function detectSimpleColoring(state: BoardState): SolveStep | null {
  for (let d = 1; d <= 9; d++) {
    const m = bit(d);
    const edges = getStrongLinksForDigit(state, d);
    if (edges.length < 2) continue;

    const adj = new Map<number, number[]>();
    for (const e of edges) {
      if (!adj.has(e.a)) adj.set(e.a, []);
      if (!adj.has(e.b)) adj.set(e.b, []);
      adj.get(e.a)!.push(e.b);
      adj.get(e.b)!.push(e.a);
    }

    const color = new Map<number, 0 | 1>();
    for (const start of adj.keys()) {
      if (color.has(start)) continue;
      const comp: number[] = [];
      const queue: number[] = [start];
      color.set(start, 0);
      while (queue.length > 0) {
        const u = queue.shift()!;
        comp.push(u);
        const nextCol: 0 | 1 = color.get(u) === 0 ? 1 : 0;
        for (const v of adj.get(u) ?? []) {
          if (!color.has(v)) {
            color.set(v, nextCol);
            queue.push(v);
          }
        }
      }
      if (comp.length < 4) continue;

      const group0 = comp.filter((c) => color.get(c) === 0);
      const group1 = comp.filter((c) => color.get(c) === 1);
      const compSet = new Set(comp);
      const compLinks: ChainLink[] = edges
        .filter((e) => compSet.has(e.a) && compSet.has(e.b))
        .map((e) => ({ fromCell: e.a, fromDigit: d, toCell: e.b, toDigit: d, type: 'strong' }));

      // Rule 2: Color Wrap (two cells of the same color see each other)
      for (const [badColor, goodLabel] of [
        [group0, 'B（琥珀色）'],
        [group1, 'A（墨青色）'],
      ] as const) {
        let clash: [number, number] | null = null;
        for (let i = 0; i < badColor.length && !clash; i++) {
          for (let j = i + 1; j < badColor.length; j++) {
            if (sees(badColor[i], badColor[j])) {
              clash = [badColor[i], badColor[j]];
              break;
            }
          }
        }
        if (clash) {
          const elims = dedupeEliminations(
            badColor.map((cell) => ({ cell, digit: d })),
            state.candidates
          );
          if (elims.length > 0) {
            return {
              techniqueId: 'simple-coloring',
              summary: `簡易著色（同色矛盾）：數字 ${d} 著色鏈中 ${formatCells(clash)} 同色互見，刪除該色全部 ${elims.length} 格的 ${d}`,
              board: state.board.slice(),
              candidates: state.candidates.slice(),
              placements: [],
              eliminations: elims,
              focusRegions: [],
              focusCells: [
                ...group0.map((cell) => ({ cell, role: 'colorA' as const, digits: [d] })),
                ...group1.map((cell) => ({ cell, role: 'colorB' as const, digits: [d] })),
              ],
              links: [
                ...compLinks,
                { fromCell: clash[0], fromDigit: d, toCell: clash[1], toDigit: d, type: 'weak' },
              ],
              phases: [
                {
                  title: `建立數字 ${d} 的強鏈連通分量`,
                  description: `把只出現 2 次 ${d} 的行／列／宮串連起來，交替塗上 A（墨青）與 B（琥珀）兩色。`,
                  highlightLevel: 1,
                },
                {
                  title: '發現同色互見矛盾（Color Wrap）',
                  description: `${formatCells(clash)} 塗著相同顏色，代表兩格必須「同真或同假」，但它們卻在同一行／列／宮內互見！`,
                  highlightLevel: 2,
                },
                {
                  title: '整組錯誤顏色全數剔除',
                  description: `因此該顏色不可能為真（必然是另一色 ${goodLabel} 為真），直接刪除該色所有 ${elims.length} 個格位的候選數 ${d}。`,
                  highlightLevel: 3,
                },
                {
                  title: '確認刪減結果',
                  description: `簡易著色一次清除大量候選數，常讓整題迎刃而解！`,
                  highlightLevel: 4,
                },
              ],
            };
          }
        }
      }

      // Rule 4: Color Trap (uncolored cell sees both color A and color B)
      const elims: CellDigit[] = [];
      for (let cell = 0; cell < 81; cell++) {
        if (state.board[cell] !== 0 || compSet.has(cell)) continue;
        if ((state.candidates[cell] & m) === 0) continue;
        const sees0 = group0.some((c) => sees(cell, c));
        const sees1 = group1.some((c) => sees(cell, c));
        if (sees0 && sees1) elims.push({ cell, digit: d });
      }
      const deduped = dedupeEliminations(elims, state.candidates);
      if (deduped.length > 0) {
        return {
          techniqueId: 'simple-coloring',
          summary: `簡易著色（異色陷阱）：數字 ${d} 著色鏈雙色皆可視及 ${deduped.map((e) => formatCell(e.cell)).join('、')}，刪除 ${d}`,
          board: state.board.slice(),
          candidates: state.candidates.slice(),
          placements: [],
          eliminations: deduped,
          focusRegions: [],
          focusCells: [
            ...group0.map((cell) => ({ cell, role: 'colorA' as const, digits: [d] })),
            ...group1.map((cell) => ({ cell, role: 'colorB' as const, digits: [d] })),
          ],
          links: compLinks,
          phases: [
            {
              title: `對數字 ${d} 進行雙色交替著色`,
              description: `沿著強鏈把 ${comp.length} 個候選格交替標記為 A 色（墨青）與 B 色（琥珀）：整題只可能是「全 A 為真」或「全 B 為真」。`,
              highlightLevel: 1,
            },
            {
              title: '掃描同時看到 A 與 B 的未著色格',
              description: `發現未著色的 ${deduped.map((e) => formatCell(e.cell)).join('、')} 同時位於某個 A 色格與某個 B 色格的可視範圍內。`,
              highlightLevel: 2,
            },
            {
              title: '異色陷阱判定（Color Trap）',
              description: `無論最終是 A 色還是 B 色為真，這些格子都會被其中一色排除，因此候選數 ${d} 必然無效！`,
              highlightLevel: 3,
            },
            {
              title: '確認刪減結果',
              description: `成功刪除 ${deduped.length} 個異色陷阱候選數 ${d}。`,
              highlightLevel: 4,
            },
          ],
        };
      }
    }
  }
  return null;
}

export function detectXChain(state: BoardState): SolveStep | null {
  for (let d = 1; d <= 9; d++) {
    const m = bit(d);
    const strongEdges = getStrongLinksForDigit(state, d);
    if (strongEdges.length < 2) continue;

    const strongAdj = new Map<number, number[]>();
    for (const e of strongEdges) {
      if (!strongAdj.has(e.a)) strongAdj.set(e.a, []);
      if (!strongAdj.has(e.b)) strongAdj.set(e.b, []);
      strongAdj.get(e.a)!.push(e.b);
      strongAdj.get(e.b)!.push(e.a);
    }

    const candidatesWithD: number[] = [];
    for (let c = 0; c < 81; c++) {
      if (state.board[c] === 0 && (state.candidates[c] & m)) candidatesWithD.push(c);
    }
    const weakAdj = new Map<number, number[]>();
    for (const c of candidatesWithD) {
      weakAdj.set(
        c,
        PEERS[c].filter((p) => state.board[p] === 0 && (state.candidates[p] & m))
      );
    }

    const MAX_DEPTH = 9; // max edges = 9 (10 nodes)
    let found: SolveStep | null = null;

    const starts = Array.from(strongAdj.keys());
    for (const start of starts) {
      if (found) break;
      const visited = new Set<number>([start]);
      const path: number[] = [start];

      const dfs = (curr: number, needStrong: boolean): void => {
        if (found) return;
        const edgesCount = path.length - 1;
        // Odd number of edges >= 3 starting & ending with strong link gives an AIC where start and end cannot both be false
        if (!needStrong && edgesCount >= 3 && edgesCount % 2 === 1) {
          const elims = dedupeEliminations(
            commonPeers([start, curr])
              .filter((c) => !visited.has(c) && state.board[c] === 0 && (state.candidates[c] & m))
              .map((cell) => ({ cell, digit: d })),
            state.candidates
          );
          if (elims.length > 0) {
            const links: ChainLink[] = [];
            for (let k = 0; k < path.length - 1; k++) {
              links.push({
                fromCell: path[k],
                fromDigit: d,
                toCell: path[k + 1],
                toDigit: d,
                type: k % 2 === 0 ? 'strong' : 'weak',
              });
            }
            const focusCells: FocusCell[] = path.map((cell, idx) => ({
              cell,
              role: idx === 0 || idx === path.length - 1 ? 'wing' : idx % 2 === 0 ? 'colorA' : 'colorB',
              digits: [d],
            }));
            const eureka = formatEurekaChain(
              path.map((cell) => ({ cells: [cell], digit: d })),
              links.map((lk) => (lk.type === 'strong' ? 'strong' : 'weak')),
              elims
            );
            found = {
              techniqueId: 'x-chain',
              summary: `單數鏈 (${d})：${path.map(formatCell).join(' — ')}，刪除首尾共見格的 ${d}`,
              board: state.board.slice(),
              candidates: state.candidates.slice(),
              placements: [],
              eliminations: elims,
              focusRegions: [],
              focusCells,
              links,
              eureka,
              phases: [
                {
                  title: `起點出發：假設 ${formatCell(start)} 不是 ${d}`,
                  description: `專注於單一數字 ${d}，建立「強鏈（實線）與弱鏈（虛線）」嚴格交替的推理鏈。`,
                  highlightLevel: 1,
                },
                {
                  title: `沿強弱交替鏈傳導至 ${formatCell(curr)}`,
                  description: `鏈路徑為：${path.map(formatCell).join(' → ')}（共 ${path.length} 個節點，首尾皆為強鏈）。`,
                  highlightLevel: 2,
                },
                {
                  title: '首尾兩端必有一端為真',
                  description: `如果起點 ${formatCell(start)} 不是 ${d}，沿鏈推導必使終點 ${formatCell(curr)} 成為 ${d}！因此同時看到首尾兩端的格位絕不可能是 ${d}。`,
                  highlightLevel: 3,
                },
                {
                  title: '確認刪減結果',
                  description: `刪除 ${elims.map((e) => formatCell(e.cell)).join('、')} 的候選數 ${d}。`,
                  highlightLevel: 4,
                },
              ],
            };
            return;
          }
        }

        if (edgesCount >= MAX_DEPTH) return;
        const nexts = needStrong ? strongAdj.get(curr) ?? [] : weakAdj.get(curr) ?? [];
        for (const nxt of nexts) {
          if (visited.has(nxt)) continue;
          visited.add(nxt);
          path.push(nxt);
          dfs(nxt, !needStrong);
          path.pop();
          visited.delete(nxt);
          if (found) return;
        }
      };

      dfs(start, true);
    }

    if (found) return found;
  }
  return null;
}

export function detectXYChain(state: BoardState): SolveStep | null {
  const bivalues: number[] = [];
  for (let c = 0; c < 81; c++) {
    if (state.board[c] === 0 && popcount(state.candidates[c]) === 2) bivalues.push(c);
  }
  if (bivalues.length < 4) return null;

  const bivalueSet = new Set(bivalues);
  const bPeers = new Map<number, number[]>();
  for (const c of bivalues) {
    bPeers.set(
      c,
      PEERS[c].filter((p) => bivalueSet.has(p))
    );
  }

  const MAX_LEN = 8; // cells
  let found: SolveStep | null = null;

  for (const start of bivalues) {
    if (found) break;
    const [d1, d2] = maskToDigits(state.candidates[start]);
    // Assume start !== targetDigit => start === carryDigit
    for (const [targetDigit, initialCarry] of [
      [d1, d2],
      [d2, d1],
    ]) {
      if (found) break;
      const visited = new Set<number>([start]);
      const pathCells: number[] = [start];
      const pathDigits: Array<[number, number]> = [[targetDigit, initialCarry]]; // [from, to]

      const dfs = (curr: number, carry: number): void => {
        if (found) return;
        if (pathCells.length >= 4 && carry === targetDigit) {
          const elims = dedupeEliminations(
            commonPeers([start, curr])
              .filter((c) => !visited.has(c) && state.board[c] === 0 && (state.candidates[c] & bit(targetDigit)))
              .map((cell) => ({ cell, digit: targetDigit })),
            state.candidates
          );
          if (elims.length > 0) {
            const links: ChainLink[] = [];
            for (let k = 0; k < pathCells.length - 1; k++) {
              const linkDigit = pathDigits[k][1];
              links.push({
                fromCell: pathCells[k],
                fromDigit: linkDigit,
                toCell: pathCells[k + 1],
                toDigit: linkDigit,
                type: 'weak',
              });
            }
            const focusCells: FocusCell[] = pathCells.map((cell, idx) => ({
              cell,
              role: idx === 0 || idx === pathCells.length - 1 ? 'wing' : 'base',
              digits: maskToDigits(state.candidates[cell]),
            }));
            const eurekaNodes: Array<{ cells: number[]; digit: number }> = [];
            const eurekaLinks: Array<'strong' | 'weak'> = [];
            for (let k = 0; k < pathCells.length; k++) {
              const [fromD, toD] = pathDigits[k];
              if (k > 0) eurekaLinks.push('weak');
              eurekaNodes.push({ cells: [pathCells[k]], digit: fromD });
              eurekaLinks.push('strong');
              eurekaNodes.push({ cells: [pathCells[k]], digit: toD });
            }
            const eureka = formatEurekaChain(eurekaNodes, eurekaLinks, elims);
            found = {
              techniqueId: 'xy-chain',
              summary: `雙值鏈（${pathCells.length} 格）：${pathCells.map(formatCell).join(' → ')}，刪除首尾共見格的 ${targetDigit}`,
              board: state.board.slice(),
              candidates: state.candidates.slice(),
              placements: [],
              eliminations: elims,
              focusRegions: [],
              focusCells,
              links,
              eureka,
              phases: [
                {
                  title: `從雙值格 ${formatCell(start)} 出發`,
                  description: `這是一條由 ${pathCells.length} 個雙值格串連而成的因果鏈（比 XY-Wing 更長），起點候選數為 {${d1},${d2}}，目標消除數字為 ${targetDigit}。`,
                  highlightLevel: 1,
                },
                {
                  title: `逐格傳遞強制推導`,
                  description: `假設起點 ${formatCell(start)} 不是 ${targetDigit}，它就必為 ${initialCarry}，接著沿 ${pathCells.map(formatCell).join(' → ')} 連鎖排除。`,
                  highlightLevel: 2,
                },
                {
                  title: `終點 ${formatCell(curr)} 被迫成為 ${targetDigit}`,
                  description: `無論起點填與不填 ${targetDigit}，起點 ${formatCell(start)} 與終點 ${formatCell(curr)} 至少有一格必為 ${targetDigit}！`,
                  highlightLevel: 3,
                },
                {
                  title: '刪除首尾共見格的目標數字',
                  description: `因此同時看到 ${formatCells([start, curr])} 的 ${elims.map((e) => formatCell(e.cell)).join('、')} 不可填 ${targetDigit}。`,
                  highlightLevel: 4,
                },
              ],
            };
            return;
          }
        }

        if (pathCells.length >= MAX_LEN) return;
        const carryMask = bit(carry);
        for (const nxt of bPeers.get(curr) ?? []) {
          if (visited.has(nxt)) continue;
          const nm = state.candidates[nxt];
          if ((nm & carryMask) === 0) continue;
          const nextOut = maskToDigits(nm & ~carryMask)[0];
          visited.add(nxt);
          pathCells.push(nxt);
          pathDigits.push([carry, nextOut]);
          dfs(nxt, nextOut);
          pathCells.pop();
          pathDigits.pop();
          visited.delete(nxt);
          if (found) return;
        }
      };

      dfs(start, initialCarry);
    }
  }
  return found;
}

interface ALS {
  cells: number[];
  cellSet: Set<number>;
  mask: number; // union of candidates
  houseId: number;
  houseLabel: string;
  digitCells: Map<number, number[]>;
}

function collectALS(state: BoardState, maxSize = 4): ALS[] {
  const result: ALS[] = [];
  const seenKeys = new Set<string>();

  for (const h of HOUSES) {
    const empty = h.cells.filter((c) => state.board[c] === 0 && popcount(state.candidates[c]) >= 2);
    for (let size = 1; size <= Math.min(maxSize, empty.length); size++) {
      for (const cells of combinations(empty, size)) {
        let mask = 0;
        for (const c of cells) mask |= state.candidates[c];
        if (popcount(mask) !== size + 1) continue;
        const sorted = cells.slice().sort((a, b) => a - b);
        const key = sorted.join(',');
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);

        const digitCells = new Map<number, number[]>();
        for (const d of maskToDigits(mask)) {
          digitCells.set(
            d,
            sorted.filter((c) => (state.candidates[c] & bit(d)) !== 0)
          );
        }
        result.push({
          cells: sorted,
          cellSet: new Set(sorted),
          mask,
          houseId: h.id,
          houseLabel: h.label,
          digitCells,
        });
      }
    }
  }
  // Prefer richer ALS (size >= 2) first for more educational examples, then size 1
  return result.sort((a, b) => {
    const aIsOne = a.cells.length === 1 ? 1 : 0;
    const bIsOne = b.cells.length === 1 ? 1 : 0;
    if (aIsOne !== bIsOne) return aIsOne - bIsOne;
    return a.cells.length - b.cells.length;
  });
}

function allSeeAll(cellsA: number[], cellsB: number[]): boolean {
  for (const a of cellsA) {
    for (const b of cellsB) {
      if (!PEER_SETS[a].has(b)) return false;
    }
  }
  return true;
}

export function detectALSXZ(state: BoardState): SolveStep | null {
  const alsList = collectALS(state, 4);
  if (alsList.length < 2) return null;

  for (let i = 0; i < alsList.length; i++) {
    const A = alsList[i];
    for (let j = i + 1; j < alsList.length; j++) {
      const B = alsList[j];
      // Must be disjoint
      if (A.cells.some((c) => B.cellSet.has(c))) continue;
      const commonMask = A.mask & B.mask;
      if (popcount(commonMask) < 2) continue;

      const commonDigits = maskToDigits(commonMask);
      // Find Restricted Common Candidates (RCC)
      const rccs = commonDigits.filter((d) => allSeeAll(A.digitCells.get(d)!, B.digitCells.get(d)!));
      if (rccs.length === 0) continue;

      for (const x of rccs) {
        for (const z of commonDigits) {
          if (z === x) continue;
          const zCellsA = A.digitCells.get(z)!;
          const zCellsB = B.digitCells.get(z)!;
          const allZ = [...zCellsA, ...zCellsB];
          const elims = dedupeEliminations(
            commonPeers(allZ)
              .filter(
                (c) =>
                  !A.cellSet.has(c) &&
                  !B.cellSet.has(c) &&
                  state.board[c] === 0 &&
                  (state.candidates[c] & bit(z))
              )
              .map((cell) => ({ cell, digit: z })),
            state.candidates
          );
          if (elims.length === 0) continue;

          const xA = A.digitCells.get(x)!;
          const xB = B.digitCells.get(x)!;
          const focusCells: FocusCell[] = [
            ...A.cells.map((cell) => ({ cell, role: 'alsA' as const, digits: maskToDigits(state.candidates[cell]) })),
            ...B.cells.map((cell) => ({ cell, role: 'alsB' as const, digits: maskToDigits(state.candidates[cell]) })),
          ];
          const links: ChainLink[] = [
            { fromCell: xA[0], fromDigit: x, toCell: xB[0], toDigit: x, type: 'als' },
          ];
          return {
            techniqueId: 'als-xz',
            summary: `ALS-XZ：集合 A${formatDigits(maskToDigits(A.mask))} 與 B${formatDigits(maskToDigits(B.mask))} 透過受限數 X=${x} 牽制，刪除 Z=${z} 共 ${elims.length} 格`,
            board: state.board.slice(),
            candidates: state.candidates.slice(),
            placements: [],
            eliminations: elims,
            focusRegions: [],
            focusCells,
            links,
            phases: [
              {
                title: '鎖定兩個互不重疊的近鎖定集合（ALS）',
                description: `集合 A（${formatCells(A.cells)}，${A.cells.length} 格 ${A.cells.length + 1} 數 ${formatDigits(maskToDigits(A.mask))}）與集合 B（${formatCells(B.cells)}，${B.cells.length} 格 ${B.cells.length + 1} 數 ${formatDigits(maskToDigits(B.mask))}）。`,
                highlightLevel: 1,
              },
              {
                title: `找到受限共同候選數 X = ${x}`,
                description: `集合 A 中所有含 ${x} 的格位都看得到集合 B 中所有含 ${x} 的格位，代表 X=${x} 不能同時出現在 A 與 B 之中！`,
                highlightLevel: 2,
              },
              {
                title: `另一共同數 Z = ${z} 必落於 A 或 B`,
                description: `既然 A、B 必有一方失去 ${x}，失去 ${x} 的那一方就會退化為「滿額鎖定集合」，強制包辦其餘所有數字（含 Z=${z}）！因此同時看到 A 與 B 所有 ${z} 的外部格必不可填 ${z}。`,
                highlightLevel: 3,
              },
              {
                title: '確認刪減結果',
                description: `刪除外部共見格 ${elims.map((e) => formatCell(e.cell)).join('、')} 的候選數 ${z}。`,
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
