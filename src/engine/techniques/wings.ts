import {
  HOUSES,
  PEERS,
  PEER_SETS,
  bit,
  commonPeers,
  dedupeEliminations,
  formatCell,
  formatCells,
  maskToDigits,
  popcount,
} from '../board';
import { formatEurekaChain } from '../eureka';
import type { BoardState, SolveStep } from '../types';

export function detectAllXYWings(state: BoardState, limit = 4): SolveStep[] {
  const results: SolveStep[] = [];
  const seen = new Set<string>();
  const bivalues: number[] = [];
  for (let c = 0; c < 81; c++) {
    if (state.board[c] === 0 && popcount(state.candidates[c]) === 2) {
      bivalues.push(c);
    }
  }

  for (const pivot of bivalues) {
    if (results.length >= limit) break;
    const pm = state.candidates[pivot];
    const [x, y] = maskToDigits(pm);
    const wingPeers = bivalues.filter((c) => c !== pivot && PEER_SETS[pivot].has(c));

    for (let i = 0; i < wingPeers.length; i++) {
      if (results.length >= limit) break;
      const w1 = wingPeers[i];
      const m1 = state.candidates[w1];
      if ((m1 & pm) === 0 || popcount(m1 & pm) !== 1) continue;
      const shared1 = maskToDigits(m1 & pm)[0];
      const z = maskToDigits(m1 & ~pm)[0];
      const needForW2 = (shared1 === x ? bit(y) : bit(x)) | bit(z);

      for (let j = i + 1; j < wingPeers.length; j++) {
        if (results.length >= limit) break;
        const w2 = wingPeers[j];
        if (state.candidates[w2] !== needForW2) continue;

        const key = `${pivot}-${Math.min(w1, w2)}-${Math.max(w1, w2)}`;
        if (seen.has(key)) continue;

        const elims = dedupeEliminations(
          commonPeers([w1, w2])
            .filter((c) => c !== pivot && state.board[c] === 0 && (state.candidates[c] & bit(z)))
            .map((cell) => ({ cell, digit: z })),
          state.candidates
        );
        if (elims.length === 0) continue;

        seen.add(key);
        const d1 = maskToDigits(m1);
        const d2 = maskToDigits(needForW2);
        const other1 = shared1 === x ? y : x;
        const eureka = formatEurekaChain(
          [
            { cells: [w1], digit: z },
            { cells: [w1], digit: shared1 },
            { cells: [pivot], digit: shared1 },
            { cells: [pivot], digit: other1 },
            { cells: [w2], digit: other1 },
            { cells: [w2], digit: z },
          ],
          ['strong', 'weak', 'strong', 'weak', 'strong'],
          elims
        );
        results.push({
          techniqueId: 'xy-wing',
          summary: `樞紐 ${formatCell(pivot)}{${x},${y}} 連接翼格 ${formatCell(w1)}{${d1.join(',')}} 與 ${formatCell(w2)}{${d2.join(',')}}，刪除共見格的 ${z}`,
          board: state.board.slice(),
          candidates: state.candidates.slice(),
          placements: [],
          eliminations: elims,
          focusRegions: [],
          focusCells: [
            { cell: pivot, role: 'pivot', digits: [x, y] },
            { cell: w1, role: 'wing', digits: d1 },
            { cell: w2, role: 'wing', digits: d2 },
          ],
          links: [
            { fromCell: pivot, fromDigit: shared1, toCell: w1, toDigit: shared1, type: 'weak' },
            { fromCell: pivot, fromDigit: shared1 === x ? y : x, toCell: w2, toDigit: shared1 === x ? y : x, type: 'weak' },
          ],
          eureka,
          phases: [
            {
              title: `鎖定雙值樞紐格 ${formatCell(pivot)}`,
              description: `樞紐格 ${formatCell(pivot)} 只剩兩個候選數 {${x},${y}}，像一把打開兩側的鉗子。`,
              highlightLevel: 1,
            },
            {
              title: '連接兩個翼格（Wings）',
              description: `樞紐同時看到 ${formatCell(w1)}{${d1.join(',')}} 與 ${formatCell(w2)}{${d2.join(',')}}，兩翼共享關鍵數字 ${z}。`,
              highlightLevel: 2,
            },
            {
              title: `推演必有一個翼格是 ${z}`,
              description: `若 ${formatCell(pivot)} 填 ${shared1}，則 ${formatCell(w1)} 必為 ${z}；若填 ${shared1 === x ? y : x}，則 ${formatCell(w2)} 必為 ${z}！所以同時看到兩翼的 ${elims.map((e) => formatCell(e.cell)).join('、')} 絕不能是 ${z}。`,
              highlightLevel: 3,
            },
            {
              title: '確認刪減結果',
              description: `刪除共見格的候選數 ${z}，共移除 ${elims.length} 個。`,
              highlightLevel: 4,
            },
          ],
        });
      }
    }
  }
  return results;
}

export function detectXYWing(state: BoardState): SolveStep | null {
  return detectAllXYWings(state, 1)[0] ?? null;
}

export function detectXYZWing(state: BoardState): SolveStep | null {
  const bivalues: number[] = [];
  const trivalues: number[] = [];
  for (let c = 0; c < 81; c++) {
    if (state.board[c] !== 0) continue;
    const cnt = popcount(state.candidates[c]);
    if (cnt === 2) bivalues.push(c);
    else if (cnt === 3) trivalues.push(c);
  }

  for (const pivot of trivalues) {
    const pm = state.candidates[pivot];
    const pDigits = maskToDigits(pm);
    const wingPeers = bivalues.filter((c) => PEER_SETS[pivot].has(c) && (state.candidates[c] & ~pm) === 0);

    for (let i = 0; i < wingPeers.length; i++) {
      const w1 = wingPeers[i];
      const m1 = state.candidates[w1];
      for (let j = i + 1; j < wingPeers.length; j++) {
        const w2 = wingPeers[j];
        const m2 = state.candidates[w2];
        if (m1 === m2) continue;
        if ((m1 | m2) !== pm) continue;
        const commonMask = m1 & m2;
        if (popcount(commonMask) !== 1) continue;
        const z = maskToDigits(commonMask)[0];

        const elims = dedupeEliminations(
          commonPeers([pivot, w1, w2])
            .filter((c) => state.board[c] === 0 && (state.candidates[c] & bit(z)))
            .map((cell) => ({ cell, digit: z })),
          state.candidates
        );
        if (elims.length === 0) continue;

        const d1 = maskToDigits(m1);
        const d2 = maskToDigits(m2);
        return {
          techniqueId: 'xyz-wing',
          summary: `三值樞紐 ${formatCell(pivot)}{${pDigits.join(',')}} 搭配翼格 ${formatCell(w1)}{${d1.join(',')}}、${formatCell(w2)}{${d2.join(',')}}，刪除三格共見處的 ${z}`,
          board: state.board.slice(),
          candidates: state.candidates.slice(),
          placements: [],
          eliminations: elims,
          focusRegions: [],
          focusCells: [
            { cell: pivot, role: 'pivot', digits: pDigits },
            { cell: w1, role: 'wing', digits: d1 },
            { cell: w2, role: 'wing', digits: d2 },
          ],
          links: [
            { fromCell: pivot, fromDigit: z, toCell: w1, toDigit: z, type: 'weak' },
            { fromCell: pivot, fromDigit: z, toCell: w2, toDigit: z, type: 'weak' },
          ],
          phases: [
            {
              title: `鎖定三值樞紐格 ${formatCell(pivot)}`,
              description: `樞紐格有三個候選數 {${pDigits.join(',')}}，關鍵數字 ${z} 同時也存在於樞紐本身。`,
              highlightLevel: 1,
            },
            {
              title: '配對兩個雙值翼格',
              description: `翼格 ${formatCell(w1)}{${d1.join(',')}} 與 ${formatCell(w2)}{${d2.join(',')}} 的聯集恰好覆蓋樞紐三數，且交集為 ${z}。`,
              highlightLevel: 2,
            },
            {
              title: `三者必有一格是 ${z}`,
              description: `無論樞紐填入哪個數字，樞紐、${formatCell(w1)}、${formatCell(w2)} 三格之中必然至少有一格是 ${z}！因此三格共同見到的 ${elims.map((e) => formatCell(e.cell)).join('、')} 不可為 ${z}。`,
              highlightLevel: 3,
            },
            {
              title: '確認刪減結果',
              description: `刪除三格共見處的 ${z}，共移除 ${elims.length} 個候選數。`,
              highlightLevel: 4,
            },
          ],
        };
      }
    }
  }
  return null;
}

export function detectAllWWings(state: BoardState, limit = 4): SolveStep[] {
  const results: SolveStep[] = [];
  const seen = new Set<string>();
  const bivaluesByMask = new Map<number, number[]>();
  for (let c = 0; c < 81; c++) {
    if (state.board[c] !== 0) continue;
    const m = state.candidates[c];
    if (popcount(m) === 2) {
      const list = bivaluesByMask.get(m) ?? [];
      list.push(c);
      bivaluesByMask.set(m, list);
    }
  }

  for (const [mask, cells] of bivaluesByMask.entries()) {
    if (results.length >= limit) break;
    if (cells.length < 2) continue;
    const [a, b] = maskToDigits(mask);

    for (let i = 0; i < cells.length; i++) {
      if (results.length >= limit) break;
      const c1 = cells[i];
      for (let j = i + 1; j < cells.length; j++) {
        if (results.length >= limit) break;
        const c2 = cells[j];
        // Note: W-Wing cells usually don't see each other (if they did, it would already be a Naked Pair!)
        if (PEER_SETS[c1].has(c2)) continue;

        const targetPeers = commonPeers([c1, c2]);
        if (targetPeers.length === 0) continue;

        // Try strong link on digit `a` to eliminate `b`, or strong link on `b` to eliminate `a`
        for (const [linkDigit, elimDigit] of [
          [a, b],
          [b, a],
        ]) {
          if (results.length >= limit) break;
          const key = `${c1}-${c2}-${elimDigit}`;
          if (seen.has(key)) continue;

          const lm = bit(linkDigit);
          const em = bit(elimDigit);
          const elims = dedupeEliminations(
            targetPeers
              .filter((c) => state.board[c] === 0 && (state.candidates[c] & em))
              .map((cell) => ({ cell, digit: elimDigit })),
            state.candidates
          );
          if (elims.length === 0) continue;

          // Find a house with a strong link (conjugate pair) {s1, s2} on linkDigit such that c1 sees s1 and c2 sees s2
          for (const h of HOUSES) {
            const spots = h.cells.filter((c) => state.board[c] === 0 && (state.candidates[c] & lm));
            if (spots.length !== 2) continue;
            const [s1, s2] = spots;
            if (s1 === c1 || s1 === c2 || s2 === c1 || s2 === c2) continue;

            let pair1: [number, number] | null = null;
            if (PEER_SETS[c1].has(s1) && PEER_SETS[c2].has(s2)) pair1 = [s1, s2];
            else if (PEER_SETS[c1].has(s2) && PEER_SETS[c2].has(s1)) pair1 = [s2, s1];
            if (!pair1) continue;

            seen.add(key);
            const [linkA, linkB] = pair1;
            const eureka = formatEurekaChain(
              [
                { cells: [c1], digit: elimDigit },
                { cells: [c1], digit: linkDigit },
                { cells: [linkA], digit: linkDigit },
                { cells: [linkB], digit: linkDigit },
                { cells: [c2], digit: linkDigit },
                { cells: [c2], digit: elimDigit },
              ],
              ['strong', 'weak', 'strong', 'weak', 'strong'],
              elims
            );
            results.push({
              techniqueId: 'w-wing',
              summary: `雙值格 ${formatCell(c1)}、${formatCell(c2)}{${a},${b}} 透過 ${h.label} 的 ${linkDigit} 強鏈相連，刪除共見格的 ${elimDigit}`,
              board: state.board.slice(),
              candidates: state.candidates.slice(),
              placements: [],
              eliminations: elims,
              focusRegions: [{ type: h.type, index: h.index, role: 'secondary' }],
              focusCells: [
                { cell: c1, role: 'wing', digits: [a, b] },
                { cell: c2, role: 'wing', digits: [a, b] },
                { cell: linkA, role: 'base', digits: [linkDigit] },
                { cell: linkB, role: 'base', digits: [linkDigit] },
              ],
              links: [
                { fromCell: c1, fromDigit: linkDigit, toCell: linkA, toDigit: linkDigit, type: 'weak' },
                { fromCell: linkA, fromDigit: linkDigit, toCell: linkB, toDigit: linkDigit, type: 'strong' },
                { fromCell: linkB, fromDigit: linkDigit, toCell: c2, toDigit: linkDigit, type: 'weak' },
              ],
              eureka,
              phases: [
                {
                  title: `尋找相同的雙值格 {${a},${b}}`,
                  description: `${formatCell(c1)} 與 ${formatCell(c2)} 擁有完全相同的兩個候選數 {${a},${b}}。`,
                  highlightLevel: 1,
                },
                {
                  title: `找到橋接的 ${linkDigit} 強鏈`,
                  description: `在${h.label}中，數字 ${linkDigit} 只剩 ${formatCell(linkA)} 與 ${formatCell(linkB)} 兩格（強鏈），且分別被兩端雙值格看到！`,
                  highlightLevel: 2,
                },
                {
                  title: `推演兩端必有一格是 ${elimDigit}`,
                  description: `因為強鏈中必有一格是 ${linkDigit}，該格所連接的雙值格就被迫不能填 ${linkDigit}，只能填 ${elimDigit}！所以同時看到 ${formatCells([c1, c2])} 的格位皆不可填 ${elimDigit}。`,
                  highlightLevel: 3,
                },
                {
                  title: '確認刪減結果',
                  description: `刪除共見格 ${elims.map((e) => formatCell(e.cell)).join('、')} 的候選數 ${elimDigit}。`,
                  highlightLevel: 4,
                },
              ],
            });
            break;
          }
        }
      }
    }
  }

  // Silence unused import warning check
  void PEERS;
  return results;
}

export function detectWWing(state: BoardState): SolveStep | null {
  return detectAllWWings(state, 1)[0] ?? null;
}
