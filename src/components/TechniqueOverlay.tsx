import { bit, cellBox, cellCol, cellRow } from '../engine/board';
import type { ChainLink, FocusCell, FocusRegion, SolveStep } from '../engine/types';

function cellCenter(cell: number): [number, number] {
  const r = cellRow(cell);
  const c = cellCol(cell);
  return [c * 100 + 50, r * 100 + 50];
}

function candCenter(cell: number, digit: number): [number, number] {
  const r = cellRow(cell);
  const c = cellCol(cell);
  const dr = Math.floor((digit - 1) / 3);
  const dc = (digit - 1) % 3;
  // Exact mapping inside 100x100 cell with 2% padding
  return [c * 100 + 18 + dc * 32, r * 100 + 18 + dr * 32];
}

function groupCenter(cells: number[], digit: number): [number, number] {
  let sx = 0;
  let sy = 0;
  for (const c of cells) {
    const [x, y] = candCenter(c, digit);
    sx += x;
    sy += y;
  }
  return [sx / cells.length, sy / cells.length];
}

function getVisibleRegions(step: SolveStep, phaseLevel: 1 | 2 | 3 | 4): FocusRegion[] {
  if (phaseLevel >= 2) return step.focusRegions;
  const primaryOnly = step.focusRegions.filter((r) => r.role === 'base' || r.role === 'primary');
  return primaryOnly.length > 0 ? primaryOnly : step.focusRegions;
}

function getVisibleFocusCells(step: SolveStep, phaseLevel: 1 | 2 | 3 | 4): FocusCell[] {
  if (phaseLevel >= 2) {
    return step.focusCells.filter((fc) => !(fc.role === 'target' && phaseLevel < 3 && step.techniqueId !== 'bug-plus-1'));
  }

  // Phase 1: highlight starting focal structure that matches each technique's step-1 copy
  switch (step.techniqueId) {
    case 'xy-wing':
    case 'xyz-wing':
      return step.focusCells.filter((fc) => fc.role === 'pivot');
    case 'w-wing':
      return step.focusCells.filter((fc) => fc.role === 'wing');
    case 'ur-type-1':
    case 'ur-type-2-4':
      return step.focusCells.filter((fc) => fc.role === 'ur' || fc.role === 'pivot');
    case 'bug-plus-1':
      return step.focusCells.filter((fc) => fc.role === 'target');
    case 'als-xz':
      return step.focusCells.filter((fc) => fc.role === 'alsA' || fc.role === 'alsB');
    case 'simple-coloring':
      return step.focusCells.filter((fc) => fc.role === 'colorA' || fc.role === 'colorB');
    case 'x-chain':
    case 'xy-chain':
    case 'aic':
    case 'aic-loop':
      return step.focusCells.length > 0 ? [step.focusCells[0]] : [];
    case 'grouped-aic': {
      if (step.groupedNodes && step.groupedNodes.length > 0) {
        const g0 = new Set(step.groupedNodes[0].cells);
        const matching = step.focusCells.filter((fc) => g0.has(fc.cell));
        if (matching.length > 0) return matching;
      }
      return step.focusCells.length > 0 ? [step.focusCells[0]] : [];
    }
    case 'x-wing':
    case 'swordfish':
    case 'jellyfish':
    case 'finned-x-wing':
    case 'skyscraper':
    case 'two-string-kite':
      return step.focusCells.filter((fc) => fc.role === 'base' || fc.role === 'wing');
    default:
      return [];
  }
}

function getVisibleLinks(step: SolveStep, phaseLevel: 1 | 2 | 3 | 4): ChainLink[] {
  if (phaseLevel >= 2) return step.links;
  if (step.techniqueId === 'ur-type-1' || step.techniqueId === 'ur-type-2-4') {
    return step.links.filter((lk) => lk.type === 'als');
  }
  if (step.techniqueId === 'simple-coloring') {
    return step.links.filter((lk) => lk.type === 'strong');
  }
  return [];
}

interface OverlayProps {
  step: SolveStep;
  phaseLevel: 1 | 2 | 3 | 4;
}

export function TechniqueOverlay({ step, phaseLevel }: OverlayProps) {
  const visibleRegions = getVisibleRegions(step, phaseLevel);
  const visibleCells = getVisibleFocusCells(step, phaseLevel);
  const visibleLinks = getVisibleLinks(step, phaseLevel);
  const visibleGroupedNodes =
    phaseLevel >= 2
      ? step.groupedNodes ?? []
      : step.techniqueId === 'grouped-aic' && step.groupedNodes && step.groupedNodes.length > 0
        ? [step.groupedNodes[0]]
        : [];
  const showElims = phaseLevel >= 3;
  const showPlacements = phaseLevel >= 3;

  return (
    <svg
      className="board-overlay-svg"
      viewBox="0 0 900 900"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <defs>
        <marker
          id="arrow-strong"
          markerWidth="8"
          markerHeight="8"
          refX="6"
          refY="4"
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill="var(--accent-primary)" />
        </marker>
        <marker
          id="arrow-weak"
          markerWidth="8"
          markerHeight="8"
          refX="6"
          refY="4"
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill="var(--accent-amber)" />
        </marker>
      </defs>

      {/* 1. Focus Regions */}
      {visibleRegions.map((reg, idx) => {
        let x = 0;
        let y = 0;
        let w = 900;
        let h = 900;
        if (reg.type === 'row') {
          y = reg.index * 100;
          h = 100;
        } else if (reg.type === 'col') {
          x = reg.index * 100;
          w = 100;
        } else {
          x = (reg.index % 3) * 300;
          y = Math.floor(reg.index / 3) * 300;
          w = 300;
          h = 300;
        }

        const isBase = reg.role === 'base' || reg.role === 'primary';
        const color = isBase ? 'var(--accent-primary)' : 'var(--accent-amber)';
        const opacity = phaseLevel === 1 ? 0.14 : 0.09;
        return (
          <g key={`reg-${idx}`}>
            <rect
              x={x + 2}
              y={y + 2}
              width={w - 4}
              height={h - 4}
              rx={6}
              fill={color}
              fillOpacity={opacity}
              stroke={color}
              strokeWidth={isBase ? 3 : 2}
              strokeOpacity={0.55}
              strokeDasharray={isBase ? undefined : '10 6'}
            />
          </g>
        );
      })}

      {/* 2. Focus Cells */}
      {visibleCells.map((fc, idx) => {
        const r = cellRow(fc.cell);
        const c = cellCol(fc.cell);
        const x = c * 100;
        const y = r * 100;

        let stroke = 'var(--accent-primary)';
        let fillOpacity = 0.13;
        let dashed: string | undefined;
        if (
          fc.role === 'pivot' ||
          fc.role === 'fin' ||
          fc.role === 'colorB' ||
          fc.role === 'alsB' ||
          (fc.role === 'target' && step.techniqueId === 'bug-plus-1' && phaseLevel < 3)
        ) {
          stroke = 'var(--accent-amber)';
        } else if (fc.role === 'target') {
          stroke = 'var(--accent-success)';
          fillOpacity = 0.16;
        } else if (fc.role === 'wing') {
          stroke = 'var(--accent-primary)';
        } else if (fc.role === 'ur') {
          stroke = 'var(--accent-primary)';
        }
        if (fc.role === 'alsA' || fc.role === 'alsB') {
          dashed = '8 4';
        }

        const isPhase1Focal =
          phaseLevel === 1 &&
          (fc.role === 'pivot' ||
            fc.role === 'wing' ||
            (step.techniqueId === 'bug-plus-1' && fc.role === 'target'));

        return (
          <g key={`fc-${idx}`} className={isPhase1Focal ? 'svg-pulse' : undefined}>
            <rect
              x={x + 4}
              y={y + 4}
              width={92}
              height={92}
              rx={8}
              fill={stroke}
              fillOpacity={isPhase1Focal ? 0.18 : fillOpacity}
              stroke={stroke}
              strokeWidth={isPhase1Focal ? 5 : 4}
              strokeDasharray={dashed}
            />
            {/* Color A / B corner badge for Simple Coloring & X-Chain */}
            {(fc.role === 'colorA' || fc.role === 'colorB') && (
              <g>
                <circle
                  cx={x + 90}
                  cy={y + 10}
                  r={9.5}
                  fill={fc.role === 'colorA' ? 'var(--accent-primary)' : 'var(--accent-amber)'}
                />
                <text
                  x={x + 90}
                  y={y + 13.5}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="sans-serif"
                >
                  {fc.role === 'colorA' ? 'A' : 'B'}
                </text>
              </g>
            )}
            {/* ALS badge */}
            {(fc.role === 'alsA' || fc.role === 'alsB') && (
              <g>
                <rect
                  x={x + 77}
                  y={y + 1}
                  width={20}
                  height={14}
                  rx={4}
                  fill={fc.role === 'alsA' ? 'var(--accent-primary)' : 'var(--accent-amber)'}
                />
                <text
                  x={x + 87}
                  y={y + 11.5}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="700"
                >
                  {fc.role === 'alsA' ? 'A' : 'B'}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* 2b. Grouped AIC Node Capsules */}
      {visibleGroupedNodes.map((gn, idx) => {
        const pts = gn.cells.map((c) => candCenter(c, gn.digit));
        const xs = pts.map((p) => p[0]);
        const ys = pts.map((p) => p[1]);
        const pad = 16;
        const x = Math.min(...xs) - pad;
        const y = Math.min(...ys) - pad;
        const w = Math.max(...xs) - Math.min(...xs) + pad * 2;
        const h = Math.max(...ys) - Math.min(...ys) + pad * 2;
        const stroke = gn.role === 'colorB' ? 'var(--accent-amber)' : 'var(--accent-primary)';
        return (
          <g key={`gn-${idx}`} className={phaseLevel === 1 ? 'svg-pulse' : undefined}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx={14}
              fill={stroke}
              fillOpacity={0.14}
              stroke={stroke}
              strokeWidth={3.5}
              strokeDasharray="7 5"
            />
          </g>
        );
      })}

      {/* 3. Strong / Weak / ALS Links */}
      {visibleLinks.map((lk, idx) => {
        const [x1, y1] =
          lk.type === 'als'
            ? cellCenter(lk.fromCell)
            : lk.fromCells && lk.fromCells.length > 1
              ? groupCenter(lk.fromCells, lk.fromDigit)
              : candCenter(lk.fromCell, lk.fromDigit);
        const [x2, y2] =
          lk.type === 'als'
            ? cellCenter(lk.toCell)
            : lk.toCells && lk.toCells.length > 1
              ? groupCenter(lk.toCells, lk.toDigit)
              : candCenter(lk.toCell, lk.toDigit);

        const sameCell =
          (!lk.fromCells || lk.fromCells.length <= 1) &&
          (!lk.toCells || lk.toCells.length <= 1) &&
          lk.fromCell === lk.toCell;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const dist = Math.hypot(dx, dy);
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const curveOffset = lk.type === 'als' || sameCell ? 0 : dist > 220 ? 18 : 0;
        const nx = dist > 0 ? (-dy / dist) * curveOffset : 0;
        const ny = dist > 0 ? (dx / dist) * curveOffset : 0;
        const dPath = `M ${x1} ${y1} Q ${mx + nx} ${my + ny} ${x2} ${y2}`;

        const isStrong = lk.type === 'strong';
        const isAls = lk.type === 'als';
        const stroke = isStrong ? 'var(--accent-primary)' : 'var(--accent-amber)';
        return (
          <path
            key={`lk-${idx}`}
            d={dPath}
            fill="none"
            stroke={stroke}
            strokeWidth={sameCell ? 4.5 : isStrong ? 5 : isAls ? 4 : 3.5}
            strokeOpacity={isAls ? 0.65 : 0.88}
            strokeDasharray={isStrong ? undefined : isAls ? '10 6' : '8 6'}
            strokeLinecap="round"
          />
        );
      })}

      {/* 4. Highlight Base Digits inside visible focusCells */}
      {visibleCells.map((fc, idx) => {
        if (!fc.digits || fc.role === 'target') return null;
        if (step.board[fc.cell] !== 0) return null;
        return fc.digits.map((d) => {
          if ((step.candidates[fc.cell] & bit(d)) === 0) return null;
          const [cx, cy] = candCenter(fc.cell, d);
          const isB =
            fc.role === 'colorB' ||
            fc.role === 'fin' ||
            fc.role === 'pivot' ||
            fc.role === 'alsB';
          return (
            <circle
              key={`hcd-${idx}-${d}`}
              cx={cx}
              cy={cy}
              r={13}
              fill="none"
              stroke={isB ? 'var(--accent-amber)' : 'var(--accent-primary)'}
              strokeWidth={3}
              strokeOpacity={0.9}
            />
          );
        });
      })}

      {/* 5. Eliminations (red circle + animated strike slash) */}
      {showElims &&
        step.eliminations.map((el, idx) => {
          const [cx, cy] = candCenter(el.cell, el.digit);
          return (
            <g key={`el-${idx}`} className={phaseLevel === 3 ? 'svg-pulse' : undefined}>
              <circle
                cx={cx}
                cy={cy}
                r={14}
                fill="var(--accent-danger-soft)"
                fillOpacity={0.78}
                stroke="var(--accent-danger)"
                strokeWidth={3}
              />
              {phaseLevel >= 3 && (
                <line
                  x1={cx - 10}
                  y1={cy + 10}
                  x2={cx + 10}
                  y2={cy - 10}
                  stroke="var(--accent-danger)"
                  strokeWidth={3.5}
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}

      {/* 6. Placements (green highlight ring) */}
      {showPlacements &&
        step.placements.map((pl, idx) => {
          const [cx, cy] = cellCenter(pl.cell);
          void cellBox(pl.cell);
          return (
            <g key={`pl-${idx}`} className={phaseLevel === 3 ? 'svg-pulse' : undefined}>
              <circle
                cx={cx}
                cy={cy}
                r={36}
                fill="none"
                stroke="var(--accent-success)"
                strokeWidth={5}
              />
            </g>
          );
        })}
    </svg>
  );
}
