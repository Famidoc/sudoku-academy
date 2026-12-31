import {
  HOUSES,
  PEERS,
  PEER_SETS,
  bit,
  cellBox,
  cellCol,
  cellRow,
  commonPeers,
  dedupeEliminations,
  formatCell,
  formatCells,
  maskToDigits,
  popcount,
  sees,
} from '../board';
import { formatEurekaCells, formatEurekaChain } from '../eureka';
import type {
  BoardState,
  CellDigit,
  ChainLink,
  FocusCell,
  GroupedNodeOverlay,
  SolveStep,
} from '../types';

const nodeCell = (id: number): number => Math.floor(id / 9);
const nodeDigit = (id: number): number => (id % 9) + 1;
const makeNodeId = (cell: number, digit: number): number => cell * 9 + (digit - 1);

interface CandidateGraph {
  activeNodes: number[];
  strongAdj: Map<number, number[]>;
  weakAdj: Map<number, number[]>;
  weakSet: Map<number, Set<number>>;
}

function addUndirected(map: Map<number, number[]>, setMap: Map<number, Set<number>> | null, a: number, b: number) {
  if (a === b) return;
  let la = map.get(a);
  if (!la) {
    la = [];
    map.set(a, la);
  }
  if (!la.includes(b)) la.push(b);
  let lb = map.get(b);
  if (!lb) {
    lb = [];
    map.set(b, lb);
  }
  if (!lb.includes(a)) lb.push(a);

  if (setMap) {
    let sa = setMap.get(a);
    if (!sa) {
      sa = new Set();
      setMap.set(a, sa);
    }
    sa.add(b);
    let sb = setMap.get(b);
    if (!sb) {
      sb = new Set();
      setMap.set(b, sb);
    }
    sb.add(a);
  }
}

function buildCandidateGraph(state: BoardState): CandidateGraph {
  const activeNodes: number[] = [];
  const strongAdj = new Map<number, number[]>();
  const weakAdj = new Map<number, number[]>();
  const weakSet = new Map<number, Set<number>>();

  // 1. Collect active candidate nodes & intra-cell links
  for (let c = 0; c < 81; c++) {
    if (state.board[c] !== 0) continue;
    const digits = maskToDigits(state.candidates[c]);
    if (digits.length < 2) continue;
    for (const d of digits) {
      activeNodes.push(makeNodeId(c, d));
    }
    if (digits.length === 2) {
      const a = makeNodeId(c, digits[0]);
      const b = makeNodeId(c, digits[1]);
      addUndirected(strongAdj, null, a, b);
      addUndirected(weakAdj, weakSet, a, b);
    } else {
      for (let i = 0; i < digits.length; i++) {
        for (let j = i + 1; j < digits.length; j++) {
          addUndirected(weakAdj, weakSet, makeNodeId(c, digits[i]), makeNodeId(c, digits[j]));
        }
      }
    }
  }

  // 2. Conjugate pairs (strong links in houses)
  for (const h of HOUSES) {
    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      const spots = h.cells.filter((c) => state.board[c] === 0 && (state.candidates[c] & m));
      if (spots.length === 2) {
        const a = makeNodeId(spots[0], d);
        const b = makeNodeId(spots[1], d);
        addUndirected(strongAdj, null, a, b);
        addUndirected(weakAdj, weakSet, a, b);
      }
    }
  }

  // 3. Peer weak links on the same digit
  for (let c = 0; c < 81; c++) {
    if (state.board[c] !== 0) continue;
    const digits = maskToDigits(state.candidates[c]);
    for (const d of digits) {
      const m = bit(d);
      const u = makeNodeId(c, d);
      for (const p of PEERS[c]) {
        if (p <= c) continue;
        if (state.board[p] === 0 && (state.candidates[p] & m)) {
          addUndirected(weakAdj, weakSet, u, makeNodeId(p, d));
        }
      }
    }
  }

  return { activeNodes, strongAdj, weakAdj, weakSet };
}

function buildFocusCellsFromNodes(path: number[], isLoop = false): FocusCell[] {
  const byCell = new Map<number, { role: FocusCell['role']; digits: number[] }>();
  for (let i = 0; i < path.length; i++) {
    const c = nodeCell(path[i]);
    const d = nodeDigit(path[i]);
    const isEnd = !isLoop && (i === 0 || i === path.length - 1);
    const role: FocusCell['role'] = isEnd ? 'wing' : i % 2 === 0 ? 'colorA' : 'colorB';
    const existing = byCell.get(c);
    if (!existing) {
      byCell.set(c, { role, digits: [d] });
    } else {
      if (!existing.digits.includes(d)) existing.digits.push(d);
      if (role === 'wing') existing.role = 'wing';
    }
  }
  return Array.from(byCell.entries()).map(([cell, info]) => ({
    cell,
    role: info.role,
    digits: info.digits.sort((a, b) => a - b),
  }));
}

function formatNodeLabel(nodeId: number): string {
  return `${formatCell(nodeCell(nodeId))}(${nodeDigit(nodeId)})`;
}

function computeAICOpenElims(
  state: BoardState,
  startNode: number,
  endNode: number
): { kind: 'type1' | 'type2a' | 'type2b'; elims: CellDigit[] } | null {
  const c0 = nodeCell(startNode);
  const d0 = nodeDigit(startNode);
  const c1 = nodeCell(endNode);
  const d1 = nodeDigit(endNode);

  if (d0 === d1 && c0 !== c1) {
    const m = bit(d0);
    const elims = dedupeEliminations(
      commonPeers([c0, c1])
        .filter((c) => state.board[c] === 0 && (state.candidates[c] & m))
        .map((cell) => ({ cell, digit: d0 })),
      state.candidates
    );
    if (elims.length > 0) return { kind: 'type1', elims };
    return null;
  }

  if (d0 !== d1 && c0 !== c1 && sees(c0, c1)) {
    const raw: CellDigit[] = [];
    if (state.candidates[c0] & bit(d1)) raw.push({ cell: c0, digit: d1 });
    if (state.candidates[c1] & bit(d0)) raw.push({ cell: c1, digit: d0 });
    const elims = dedupeEliminations(raw, state.candidates);
    if (elims.length > 0) return { kind: 'type2a', elims };
    return null;
  }

  if (d0 !== d1 && c0 === c1) {
    const raw: CellDigit[] = [];
    for (const d of maskToDigits(state.candidates[c0])) {
      if (d !== d0 && d !== d1) raw.push({ cell: c0, digit: d });
    }
    const elims = dedupeEliminations(raw, state.candidates);
    if (elims.length > 0) return { kind: 'type2b', elims };
    return null;
  }

  return null;
}

/**
 * #27 Alternating Inference Chain (AIC Type 1 & Type 2)
 * Uses iterative deepening so the shortest human-readable chain is returned first.
 */
export function detectAIC(state: BoardState): SolveStep | null {
  const { strongAdj, weakAdj } = buildCandidateGraph(state);
  const starts = Array.from(strongAdj.keys()).sort((a, b) => a - b);
  if (starts.length === 0) return null;

  const NODE_LIMIT = 60000;

  for (const targetEdges of [3, 5, 7, 9]) {
    let expanded = 0;
    let found: SolveStep | null = null;

    for (const start of starts) {
      if (found || expanded >= NODE_LIMIT) break;
      const visited = new Set<number>([start]);
      const path: number[] = [start];

      const dfs = (curr: number, depth: number, needStrong: boolean): void => {
        if (found) return;
        if (depth === targetEdges) {
          // Enforce symmetry pruning to avoid testing reversed identical chain
          if (curr <= start) return;
          const res = computeAICOpenElims(state, start, curr);
          if (!res) return;

          const { kind, elims } = res;
          const links: ChainLink[] = [];
          const linkTypes: Array<'strong' | 'weak'> = [];
          for (let k = 0; k < path.length - 1; k++) {
            const type: 'strong' | 'weak' = k % 2 === 0 ? 'strong' : 'weak';
            linkTypes.push(type);
            links.push({
              fromCell: nodeCell(path[k]),
              fromDigit: nodeDigit(path[k]),
              toCell: nodeCell(path[k + 1]),
              toDigit: nodeDigit(path[k + 1]),
              type,
            });
          }

          const eurekaNodes = path.map((id) => ({ cells: [nodeCell(id)], digit: nodeDigit(id) }));
          const eureka = formatEurekaChain(eurekaNodes, linkTypes, elims);
          const focusCells = buildFocusCellsFromNodes(path, false);

          const c0 = nodeCell(start);
          const d0 = nodeDigit(start);
          const c1 = nodeCell(curr);
          const d1 = nodeDigit(curr);
          const typeLabel = kind === 'type1' ? 'Type 1（首尾同數）' : 'Type 2（首尾異數互見）';
          const elimSummary = elims
            .map((e) => `${formatCell(e.cell)}≠${e.digit}`)
            .join('、');

          const step3Desc =
            kind === 'type1'
              ? `鏈頭 ${formatNodeLabel(start)} 與鏈尾 ${formatNodeLabel(curr)} 至少有一端為真！因此同時看得到 ${formatCells([c0, c1])} 的外部格必不能填 ${d0}。`
              : kind === 'type2a'
                ? `鏈頭 ${formatNodeLabel(start)} 與鏈尾 ${formatNodeLabel(curr)} 互見且至少有一端為真！若 ${formatCell(c0)}=${d0} 則 ${formatCell(c1)}≠${d0}；若 ${formatCell(c1)}=${d1} 則 ${formatCell(c0)}≠${d1}。因此可直接刪除端點對方的數字：${elimSummary}。`
                : `鏈頭與鏈尾皆位於同一格 ${formatCell(c0)}，且 ${d0} 與 ${d1} 至少有一者為真！因此該格其餘多餘候選數（${elimSummary}）全數出局。`;

          found = {
            techniqueId: 'aic',
            summary: `AIC ${typeLabel}：${path.length} 節點強弱交替鏈（${formatNodeLabel(start)} … ${formatNodeLabel(curr)}），刪除 ${elimSummary}`,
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
                title: `從起點候選數 ${formatNodeLabel(start)} 出發`,
                description: `這是一條「格內雙值強鏈」與「區域共軛強鏈」自由混搭的標準 AIC 交替推理鏈（${typeLabel}）。先假設起點 ${formatNodeLabel(start)} 為假。`,
                highlightLevel: 1,
              },
              {
                title: `沿強（=）弱（-）交替傳導至 ${formatNodeLabel(curr)}`,
                description: `依序經過 ${path.map(formatNodeLabel).join(' → ')}（共 ${targetEdges} 條邊，首尾皆為強鏈）。`,
                highlightLevel: 2,
              },
              {
                title: kind === 'type1' ? '首尾必有一真：刪減共見格' : '首尾異數牽制：反刪端點多餘數',
                description: step3Desc,
                highlightLevel: 3,
              },
              {
                title: '確認刪減結果',
                description: `已依 AIC ${typeLabel} 刪除 ${elims.length} 個候選數（${elimSummary}）。`,
                highlightLevel: 4,
              },
            ],
          };
          return;
        }

        if (++expanded >= NODE_LIMIT) return;
        const nexts = needStrong ? strongAdj.get(curr) ?? [] : weakAdj.get(curr) ?? [];
        for (const nxt of nexts) {
          if (visited.has(nxt)) continue;
          visited.add(nxt);
          path.push(nxt);
          dfs(nxt, depth + 1, !needStrong);
          path.pop();
          visited.delete(nxt);
          if (found || expanded >= NODE_LIMIT) return;
        }
      };

      dfs(start, 0, true);
    }

    if (found) return found;
  }

  return null;
}

function collectWeakLinkElims(
  state: BoardState,
  u: number,
  v: number,
  out: CellDigit[]
): void {
  const c1 = nodeCell(u);
  const d1 = nodeDigit(u);
  const c2 = nodeCell(v);
  const d2 = nodeDigit(v);

  if (c1 === c2 && d1 !== d2) {
    // Intra-cell weak link upgraded to strong link: eliminate all other digits in this cell
    for (const d of maskToDigits(state.candidates[c1])) {
      if (d !== d1 && d !== d2) out.push({ cell: c1, digit: d });
    }
  } else if (d1 === d2 && c1 !== c2 && sees(c1, c2)) {
    const m = bit(d1);
    for (const p of commonPeers([c1, c2])) {
      if (state.board[p] === 0 && (state.candidates[p] & m)) {
        out.push({ cell: p, digit: d1 });
      }
    }
  }
}

/**
 * #28 AIC Continuous Loop (Nice Loop / Closed AIC)
 * Path: u0 = u1 - u2 = ... = u(2k+1) - u0.
 * Every weak link in the closed loop becomes a strong link!
 */
export function detectAICLoop(state: BoardState): SolveStep | null {
  const { strongAdj, weakAdj, weakSet } = buildCandidateGraph(state);
  const starts = Array.from(strongAdj.keys()).sort((a, b) => a - b);
  if (starts.length === 0) return null;

  const NODE_LIMIT = 60000;

  for (const targetEdges of [3, 5, 7]) {
    let expanded = 0;
    let bestStep: SolveStep | null = null;
    let bestElimCount = 0;

    for (const start of starts) {
      if (expanded >= NODE_LIMIT) break;
      const startWeak = weakSet.get(start);
      if (!startWeak || startWeak.size === 0) continue;

      const visited = new Set<number>([start]);
      const path: number[] = [start];

      const dfs = (curr: number, depth: number, needStrong: boolean): void => {
        if (depth === targetEdges) {
          if (!startWeak.has(curr)) return;
          // Exclude pure same-digit 4-node boxless X-Wing loops? No, keep only loops that eliminate!
          // Note: X-Wing is already caught at rank 12, so anything reaching rank 28 is genuinely non-trivial.
          const rawElims: CellDigit[] = [];
          for (let k = 1; k < path.length; k += 2) {
            const nxt = path[(k + 1) % path.length];
            collectWeakLinkElims(state, path[k], nxt, rawElims);
          }
          const elims = dedupeEliminations(rawElims, state.candidates);
          if (elims.length === 0 || elims.length <= bestElimCount) return;

          const links: ChainLink[] = [];
          const linkTypes: Array<'strong' | 'weak'> = [];
          for (let k = 0; k < path.length; k++) {
            const nextIdx = (k + 1) % path.length;
            const type: 'strong' | 'weak' = k % 2 === 0 ? 'strong' : 'weak';
            if (k < path.length - 1) linkTypes.push(type);
            links.push({
              fromCell: nodeCell(path[k]),
              fromDigit: nodeDigit(path[k]),
              toCell: nodeCell(path[nextIdx]),
              toDigit: nodeDigit(path[nextIdx]),
              type,
            });
          }

          const eurekaNodes = path.map((id) => ({ cells: [nodeCell(id)], digit: nodeDigit(id) }));
          const eureka = formatEurekaChain(eurekaNodes, linkTypes, elims, { isLoop: true });
          const focusCells = buildFocusCellsFromNodes(path, true);
          const elimSummary = elims
            .slice(0, 6)
            .map((e) => `${formatCell(e.cell)}≠${e.digit}`)
            .join('、') + (elims.length > 6 ? `…等共 ${elims.length} 個` : '');

          bestElimCount = elims.length;
          bestStep = {
            techniqueId: 'aic-loop',
            summary: `AIC 連續環（${path.length} 節點閉合環）：所有弱鏈升格為強鏈，一口氣刪除 ${elims.length} 個候選數（${elimSummary}）`,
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
                title: `從環上節點 ${formatNodeLabel(start)} 出發`,
                description: `尋找一條首尾相接的奇偶強弱交替封閉環（共 ${path.length} 個節點，每條強鏈與弱鏈首尾閉合）。`,
                highlightLevel: 1,
              },
              {
                title: '以弱鏈閉合形成 AIC 連續環',
                description: `路徑 ${path.map(formatNodeLabel).join(' → ')} → ${formatNodeLabel(start)} 形成閉合環。`,
                highlightLevel: 2,
              },
              {
                title: '所有弱鏈全面升格為強鏈！',
                description: `因為封閉環在兩種真假配色之間必須非此即彼，環上的每一條「弱鏈」都同時具有「強鏈」效力——無論哪種顏色為真，每條弱鏈兩端必有一真，所有受影響的候選數（${elimSummary}）全數刪除！`,
                highlightLevel: 3,
              },
              {
                title: '確認批次刪減成果',
                description: `一個連續環一次掃除 ${elims.length} 個候選數，常直接瓦解極難盤面！`,
                highlightLevel: 4,
              },
            ],
          };
          return;
        }

        if (++expanded >= NODE_LIMIT) return;
        const nexts = needStrong ? strongAdj.get(curr) ?? [] : weakAdj.get(curr) ?? [];
        for (const nxt of nexts) {
          // Canonical pruning: keep start as smallest nodeId in the loop
          if (nxt <= start || visited.has(nxt)) continue;
          visited.add(nxt);
          path.push(nxt);
          dfs(nxt, depth + 1, !needStrong);
          path.pop();
          visited.delete(nxt);
          if (expanded >= NODE_LIMIT) return;
        }
      };

      dfs(start, 0, true);
    }

    if (bestStep) return bestStep;
  }

  return null;
}

// =========================================================================
// #29 Grouped AIC
// =========================================================================

interface GroupedNode {
  id: number;
  cells: number[]; // length 1 (single) or 2..3 (grouped in same box & same row/col)
  cellMaskLow: number; // unused, keep Set/array fast helpers
  digit: number;
  isGroup: boolean;
  box: number;
  row: number; // -1 if mixed rows
  col: number; // -1 if mixed cols
}

function allCellsSeeAll(a: number[], b: number[]): boolean {
  for (const x of a) {
    for (const y of b) {
      if (x === y || !PEER_SETS[x].has(y)) return false;
    }
  }
  return true;
}

function cellsOverlap(a: number[], b: number[]): boolean {
  for (const x of a) {
    for (const y of b) {
      if (x === y) return true;
    }
  }
  return false;
}

function buildGroupedGraph(state: BoardState): {
  nodes: GroupedNode[];
  strongAdj: Map<number, number[]>;
  weakAdj: Map<number, number[]>;
} {
  const nodes: GroupedNode[] = [];
  const singleNodeId = new Map<number, number>(); // cell*9+(d-1) -> node.id
  const byDigit = Array.from({ length: 10 }, () => [] as GroupedNode[]);
  const byBoxDigit = new Map<string, GroupedNode[]>();

  // 1. Single-cell nodes
  for (let c = 0; c < 81; c++) {
    if (state.board[c] !== 0) continue;
    const digits = maskToDigits(state.candidates[c]);
    if (digits.length < 2) continue;
    for (const d of digits) {
      const id = nodes.length;
      const gn: GroupedNode = {
        id,
        cells: [c],
        cellMaskLow: 0,
        digit: d,
        isGroup: false,
        box: cellBox(c),
        row: cellRow(c),
        col: cellCol(c),
      };
      nodes.push(gn);
      singleNodeId.set(makeNodeId(c, d), id);
      byDigit[d].push(gn);
      const bk = `${gn.box}:${d}`;
      let bl = byBoxDigit.get(bk);
      if (!bl) {
        bl = [];
        byBoxDigit.set(bk, bl);
      }
      bl.push(gn);
    }
  }

  // 2. Grouped nodes: 2..3 cells in same box AND same row or col
  for (let b = 0; b < 9; b++) {
    const sr = Math.floor(b / 3) * 3;
    const sc = (b % 3) * 3;
    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      // Horizontal mini-lines (rows inside box)
      for (let dr = 0; dr < 3; dr++) {
        const r = sr + dr;
        const cells: number[] = [];
        for (let dc = 0; dc < 3; dc++) {
          const c = r * 9 + sc + dc;
          if (state.board[c] === 0 && (state.candidates[c] & m)) cells.push(c);
        }
        if (cells.length >= 2) {
          const id = nodes.length;
          const gn: GroupedNode = {
            id,
            cells,
            cellMaskLow: 0,
            digit: d,
            isGroup: true,
            box: b,
            row: r,
            col: -1,
          };
          nodes.push(gn);
          byDigit[d].push(gn);
          const bk = `${b}:${d}`;
          let bl = byBoxDigit.get(bk);
          if (!bl) {
            bl = [];
            byBoxDigit.set(bk, bl);
          }
          bl.push(gn);
        }
      }
      // Vertical mini-lines (cols inside box)
      for (let dc = 0; dc < 3; dc++) {
        const cIdx = sc + dc;
        const cells: number[] = [];
        for (let dr = 0; dr < 3; dr++) {
          const c = (sr + dr) * 9 + cIdx;
          if (state.board[c] === 0 && (state.candidates[c] & m)) cells.push(c);
        }
        if (cells.length >= 2) {
          const id = nodes.length;
          const gn: GroupedNode = {
            id,
            cells,
            cellMaskLow: 0,
            digit: d,
            isGroup: true,
            box: b,
            row: -1,
            col: cIdx,
          };
          nodes.push(gn);
          byDigit[d].push(gn);
          const bk = `${b}:${d}`;
          let bl = byBoxDigit.get(bk);
          if (!bl) {
            bl = [];
            byBoxDigit.set(bk, bl);
          }
          bl.push(gn);
        }
      }
    }
  }

  const strongAdj = new Map<number, number[]>();
  const weakAdj = new Map<number, number[]>();

  // 3. Single-cell internal links
  for (let c = 0; c < 81; c++) {
    if (state.board[c] !== 0) continue;
    const digits = maskToDigits(state.candidates[c]);
    if (digits.length === 2) {
      const a = singleNodeId.get(makeNodeId(c, digits[0]));
      const b = singleNodeId.get(makeNodeId(c, digits[1]));
      if (a !== undefined && b !== undefined) {
        addUndirected(strongAdj, null, a, b);
        addUndirected(weakAdj, null, a, b);
      }
    } else if (digits.length > 2) {
      for (let i = 0; i < digits.length; i++) {
        for (let j = i + 1; j < digits.length; j++) {
          const a = singleNodeId.get(makeNodeId(c, digits[i]));
          const b = singleNodeId.get(makeNodeId(c, digits[j]));
          if (a !== undefined && b !== undefined) {
            addUndirected(weakAdj, null, a, b);
          }
        }
      }
    }
  }

  // 4. House-based strong links (single & grouped)
  for (const h of HOUSES) {
    for (let d = 1; d <= 9; d++) {
      const m = bit(d);
      const spots = h.cells.filter((c) => state.board[c] === 0 && (state.candidates[c] & m));
      if (spots.length < 2) continue;
      const spotSet = new Set(spots);
      // Only nodes fully contained inside this house
      const inHouse = byDigit[d].filter((gn) => gn.cells.every((c) => spotSet.has(c)));
      if (inHouse.length < 2) continue;

      for (let i = 0; i < inHouse.length; i++) {
        const A = inHouse[i];
        for (let j = i + 1; j < inHouse.length; j++) {
          const B = inHouse[j];
          if (A.cells.length + B.cells.length !== spots.length) continue;
          if (cellsOverlap(A.cells, B.cells)) continue;
          // Exact partition of all spots for digit d in house H => strong link!
          addUndirected(strongAdj, null, A.id, B.id);
          addUndirected(weakAdj, null, A.id, B.id);
        }
      }
    }
  }

  // 5. Same-digit weak links: all cells in A see all cells in B
  for (let d = 1; d <= 9; d++) {
    const list = byDigit[d];
    for (let i = 0; i < list.length; i++) {
      const A = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const B = list[j];
        if (cellsOverlap(A.cells, B.cells)) continue;
        if (allCellsSeeAll(A.cells, B.cells)) {
          addUndirected(weakAdj, null, A.id, B.id);
        }
      }
    }
  }

  return { nodes, strongAdj, weakAdj };
}

function computeGroupedAICElims(
  state: BoardState,
  A: GroupedNode,
  B: GroupedNode
): { kind: 'type1' | 'type2'; elims: CellDigit[] } | null {
  if (A.digit === B.digit) {
    if (cellsOverlap(A.cells, B.cells)) return null;
    const allCells = [...A.cells, ...B.cells];
    const excluded = new Set(allCells);
    const m = bit(A.digit);
    const elims = dedupeEliminations(
      commonPeers(allCells)
        .filter((c) => !excluded.has(c) && state.board[c] === 0 && (state.candidates[c] & m))
        .map((cell) => ({ cell, digit: A.digit })),
      state.candidates
    );
    if (elims.length > 0) return { kind: 'type1', elims };
    return null;
  }

  // Type 2: only safe when at least one endpoint is a single cell seeing all cells of the other endpoint
  const raw: CellDigit[] = [];
  if (!A.isGroup && allCellsSeeAll(A.cells, B.cells)) {
    const c = A.cells[0];
    if (state.candidates[c] & bit(B.digit)) raw.push({ cell: c, digit: B.digit });
  }
  if (!B.isGroup && allCellsSeeAll(B.cells, A.cells)) {
    const c = B.cells[0];
    if (state.candidates[c] & bit(A.digit)) raw.push({ cell: c, digit: A.digit });
  }
  const elims = dedupeEliminations(raw, state.candidates);
  if (elims.length > 0) return { kind: 'type2', elims };
  return null;
}

/**
 * #29 Grouped AIC
 * Allows 2..3-cell box/line grouped nodes connected via strong & weak alternating links.
 */
export function detectGroupedAIC(state: BoardState): SolveStep | null {
  const { nodes, strongAdj, weakAdj } = buildGroupedGraph(state);
  const starts = Array.from(strongAdj.keys()).sort((a, b) => a - b);
  if (starts.length === 0) return null;

  const NODE_LIMIT = 45000;

  // Prefer shortest chains that actually use at least 1 grouped node
  for (const targetEdges of [3, 5, 7]) {
    let expanded = 0;
    let found: SolveStep | null = null;

    for (const start of starts) {
      if (found || expanded >= NODE_LIMIT) break;
      const startNode = nodes[start];
      const usedCellDigits = new Set<number>();
      for (const c of startNode.cells) usedCellDigits.add(makeNodeId(c, startNode.digit));
      const path: number[] = [start];

      const hasOverlapWithUsed = (gn: GroupedNode): boolean => {
        for (const c of gn.cells) {
          if (usedCellDigits.has(makeNodeId(c, gn.digit))) return true;
        }
        return false;
      };

      const dfs = (currId: number, depth: number, needStrong: boolean, usedGroup: boolean): void => {
        if (found) return;
        if (depth === targetEdges) {
          if (!usedGroup) return;
          if (currId <= start) return;
          const endNode = nodes[currId];
          const res = computeGroupedAICElims(state, startNode, endNode);
          if (!res) return;

          const { kind, elims } = res;
          const links: ChainLink[] = [];
          const linkTypes: Array<'strong' | 'weak'> = [];
          const groupedNodes: GroupedNodeOverlay[] = [];
          const focusByCell = new Map<number, { role: FocusCell['role']; digits: number[] }>();

          for (let k = 0; k < path.length; k++) {
            const gn = nodes[path[k]];
            const isEnd = k === 0 || k === path.length - 1;
            const role: 'colorA' | 'colorB' | 'wing' = isEnd
              ? 'wing'
              : k % 2 === 0
                ? 'colorA'
                : 'colorB';
            if (gn.isGroup) {
              groupedNodes.push({
                cells: gn.cells.slice(),
                digit: gn.digit,
                role,
              });
            }
            for (const c of gn.cells) {
              const ex = focusByCell.get(c);
              if (!ex) {
                focusByCell.set(c, { role, digits: [gn.digit] });
              } else {
                if (!ex.digits.includes(gn.digit)) ex.digits.push(gn.digit);
                if (role === 'wing') ex.role = 'wing';
              }
            }
            if (k < path.length - 1) {
              const nxt = nodes[path[k + 1]];
              const type: 'strong' | 'weak' = k % 2 === 0 ? 'strong' : 'weak';
              linkTypes.push(type);
              links.push({
                fromCell: gn.cells[0],
                fromDigit: gn.digit,
                toCell: nxt.cells[0],
                toDigit: nxt.digit,
                fromCells: gn.isGroup ? gn.cells.slice() : undefined,
                toCells: nxt.isGroup ? nxt.cells.slice() : undefined,
                type,
              });
            }
          }

          const eurekaNodes = path.map((id) => ({
            cells: nodes[id].cells.slice(),
            digit: nodes[id].digit,
          }));
          const eureka = formatEurekaChain(eurekaNodes, linkTypes, elims);
          const focusCells: FocusCell[] = Array.from(focusByCell.entries()).map(([cell, info]) => ({
            cell,
            role: info.role,
            digits: info.digits.sort((a, b) => a - b),
          }));

          const groupLabels = groupedNodes
            .map((g) => `(${g.digit})${formatEurekaCells(g.cells)}`)
            .join('、');
          const elimSummary = elims
            .map((e) => `${formatCell(e.cell)}≠${e.digit}`)
            .join('、');
          const typeLabel = kind === 'type1' ? 'Type 1' : 'Type 2';

          found = {
            techniqueId: 'grouped-aic',
            summary: `群組 AIC（含群組 ${groupLabels}）：${path.length} 節點強弱交替鏈，刪除 ${elimSummary}`,
            board: state.board.slice(),
            candidates: state.candidates.slice(),
            placements: [],
            eliminations: elims,
            focusRegions: [],
            focusCells,
            links,
            groupedNodes,
            eureka,
            phases: [
              {
                title: `辨識群組節點（${groupLabels}）與起點`,
                description: `將同宮且同行／同列的 2～3 格候選數打包為「群組節點」，視為同一個「整體非此即彼」的邏輯開關。`,
                highlightLevel: 1,
              },
              {
                title: '沿群組強（=）弱（-）交替傳導',
                description: `鏈路徑依序串聯 ${path.map((id) => `(${nodes[id].digit})${formatEurekaCells(nodes[id].cells)}`).join(' → ')}（共 ${targetEdges} 條邊）。`,
                highlightLevel: 2,
              },
              {
                title: `群組 AIC ${typeLabel} 結論成立`,
                description:
                  kind === 'type1'
                    ? `首尾兩端（${formatCells(startNode.cells)} 與 ${formatCells(endNode.cells)}）至少有一方含有 ${startNode.digit}，因此同時看得到首尾全部格位的外部格必不能填 ${startNode.digit}。`
                    : `首尾兩端異數互見且至少一端為真，可直接剔除端點上彼此衝突的候選數（${elimSummary}）。`,
                highlightLevel: 3,
              },
              {
                title: '確認刪減結果',
                description: `成功刪除 ${elims.length} 個候選數（${elimSummary}）。`,
                highlightLevel: 4,
              },
            ],
          };
          return;
        }

        if (++expanded >= NODE_LIMIT) return;
        const nexts = needStrong ? strongAdj.get(currId) ?? [] : weakAdj.get(currId) ?? [];
        for (const nxtId of nexts) {
          const nxt = nodes[nxtId];
          if (hasOverlapWithUsed(nxt)) continue;
          // Mild pruning: disallow immediate backtrack inside the same cell/box on weak links when depth is already deep
          for (const c of nxt.cells) usedCellDigits.add(makeNodeId(c, nxt.digit));
          path.push(nxtId);
          dfs(nxtId, depth + 1, !needStrong, usedGroup || nxt.isGroup);
          path.pop();
          for (const c of nxt.cells) usedCellDigits.delete(makeNodeId(c, nxt.digit));
          if (found || expanded >= NODE_LIMIT) return;
        }
      };

      dfs(start, 0, true, startNode.isGroup);
    }

    if (found) return found;
  }

  return null;
}

// Keep unused popcount check clean
void popcount;
