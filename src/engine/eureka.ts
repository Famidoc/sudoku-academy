import { cellCol, cellRow } from './board';
import type { CellDigit } from './types';

export interface EurekaNode {
  cells: number[];
  digit: number;
}

/**
 * Format one or more cells in standard Eureka notation.
 * - Single cell: `r1c2`
 * - Same row: `r1c78`
 * - Same col: `r123c7`
 * - Fallback: `r1c2,r2c3`
 */
export function formatEurekaCells(cells: number[]): string {
  const unique = Array.from(new Set(cells)).sort((a, b) => a - b);
  if (unique.length === 0) return '';
  if (unique.length === 1) {
    return `r${cellRow(unique[0]) + 1}c${cellCol(unique[0]) + 1}`;
  }
  const rows = Array.from(new Set(unique.map((c) => cellRow(c) + 1))).sort((a, b) => a - b);
  const cols = Array.from(new Set(unique.map((c) => cellCol(c) + 1))).sort((a, b) => a - b);
  if (rows.length === 1) {
    return `r${rows[0]}c${cols.join('')}`;
  }
  if (cols.length === 1) {
    return `r${rows.join('')}c${cols[0]}`;
  }
  return unique.map((c) => `r${cellRow(c) + 1}c${cellCol(c) + 1}`).join(',');
}

/**
 * Format eliminations grouped by digit in standard Eureka notation.
 * e.g. `r5c2,r5c3<>8` or `r1c2<>9, r6c8<>3`
 */
export function formatEurekaElims(elims: CellDigit[]): string {
  if (elims.length === 0) return '';
  const byDigit = new Map<number, number[]>();
  for (const el of elims) {
    const list = byDigit.get(el.digit) ?? [];
    if (!list.includes(el.cell)) list.push(el.cell);
    byDigit.set(el.digit, list);
  }
  const digits = Array.from(byDigit.keys()).sort((a, b) => a - b);
  return digits
    .map((d) => {
      const cells = byDigit.get(d)!.sort((a, b) => a - b);
      const cellStr = cells.map((c) => `r${cellRow(c) + 1}c${cellCol(c) + 1}`).join(',');
      return `${cellStr}<>${d}`;
    })
    .join(', ');
}

/**
 * Format a chain of candidate/grouped nodes into standard Eureka notation.
 * Consecutive single-cell nodes in the same cell are compressed:
 * e.g. `(3)r1c2 = (7)r1c2` -> `(3=7)r1c2`.
 */
export function formatEurekaChain(
  nodes: EurekaNode[],
  linkTypes: Array<'strong' | 'weak'>,
  elims: CellDigit[],
  options?: { isLoop?: boolean }
): string {
  if (nodes.length === 0) return '';

  // Group consecutive single-cell nodes that share the exact same cell
  interface CellCluster {
    cells: number[];
    digits: number[];
    internalLinks: Array<'strong' | 'weak'>;
  }

  const clusters: CellCluster[] = [];
  const betweenLinks: Array<'strong' | 'weak'> = [];

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const sortedCells = Array.from(new Set(n.cells)).sort((a, b) => a - b);
    const prev = clusters[clusters.length - 1];
    const sameSingleCell =
      prev &&
      prev.cells.length === 1 &&
      sortedCells.length === 1 &&
      prev.cells[0] === sortedCells[0];

    if (sameSingleCell && i > 0) {
      prev.internalLinks.push(linkTypes[i - 1]);
      prev.digits.push(n.digit);
    } else {
      if (i > 0) betweenLinks.push(linkTypes[i - 1]);
      clusters.push({
        cells: sortedCells,
        digits: [n.digit],
        internalLinks: [],
      });
    }
  }

  const parts: string[] = [];
  for (let i = 0; i < clusters.length; i++) {
    if (i > 0) {
      const sym = betweenLinks[i - 1] === 'strong' ? '=' : '-';
      parts.push(` ${sym} `);
    }
    const cl = clusters[i];
    let inner = `${cl.digits[0]}`;
    for (let k = 0; k < cl.internalLinks.length; k++) {
      const sym = cl.internalLinks[k] === 'strong' ? '=' : '-';
      inner += `${sym}${cl.digits[k + 1]}`;
    }
    parts.push(`(${inner})${formatEurekaCells(cl.cells)}`);
  }

  let chainStr = parts.join('');
  if (options?.isLoop) {
    chainStr = `-${chainStr}-`;
  }

  const elimStr = formatEurekaElims(elims);
  return elimStr ? `${chainStr} => ${elimStr}` : chainStr;
}
