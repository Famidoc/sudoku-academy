import { bit, cellBox, cellCol, cellRow } from '../engine/board';
import type { SolveStep } from '../engine/types';
import { TechniqueOverlay } from './TechniqueOverlay';

interface SudokuBoardProps {
  board: number[];
  givenBoard?: number[];
  candidates?: number[];
  step?: SolveStep;
  phaseLevel?: 0 | 1 | 2 | 3 | 4;
  showCandidates?: boolean;
  interactive?: boolean;
  selectedCell?: number | null;
  errorCells?: Set<number>;
  onSelectCell?: (cell: number) => void;
  showPlacementInPhase4?: boolean;
  ariaLabel?: string;
}

export function SudokuBoard({
  board,
  givenBoard,
  candidates,
  step,
  phaseLevel = 4,
  showCandidates = true,
  interactive = false,
  selectedCell = null,
  errorCells,
  onSelectCell,
  showPlacementInPhase4 = false,
  ariaLabel = '9x9 數獨盤面',
}: SudokuBoardProps) {
  const selectedRow = selectedCell !== null ? cellRow(selectedCell) : -1;
  const selectedCol = selectedCell !== null ? cellCol(selectedCell) : -1;
  const selectedBox = selectedCell !== null ? cellBox(selectedCell) : -1;
  const selectedVal = selectedCell !== null ? board[selectedCell] : 0;

  const elimSet = new Set<number>();
  const placementMap = new Map<number, number>();
  if (step) {
    for (const el of step.eliminations) elimSet.add(el.cell * 10 + el.digit);
    for (const pl of step.placements) placementMap.set(pl.cell, pl.digit);
  }

  return (
    <div className="board-wrap" role="grid" aria-label={ariaLabel}>
      <div className="board-grid">
        {Array.from({ length: 81 }, (_, cell) => {
          const r = cellRow(cell);
          const c = cellCol(cell);
          const b = cellBox(cell);
          const val = board[cell];
          const isGiven = givenBoard ? givenBoard[cell] !== 0 : val !== 0;
          const phasePlacedDigit =
            showPlacementInPhase4 && phaseLevel === 4 ? placementMap.get(cell) : undefined;
          const displayVal = phasePlacedDigit ?? val;
          const isSelected = cell === selectedCell;
          const isPeer =
            interactive &&
            selectedCell !== null &&
            !isSelected &&
            (r === selectedRow || c === selectedCol || b === selectedBox);
          const isSameDigit =
            interactive && selectedVal !== 0 && displayVal === selectedVal && !isSelected;

          const classes = ['cell'];
          if (interactive) classes.push('interactive');
          if (c === 2 || c === 5) classes.push('box-right');
          if (r === 2 || r === 5) classes.push('box-bottom');
          if (c === 8) classes.push('col-last');
          if (r === 8) classes.push('row-last');
          if (isSelected) classes.push('selected');
          else if (isSameDigit) classes.push('same-digit');
          else if (isPeer) classes.push('peer');

          const mask = candidates ? candidates[cell] : 0;
          const isError = errorCells?.has(cell);

          return (
            <div
              key={cell}
              role="gridcell"
              tabIndex={interactive ? (isSelected || (selectedCell === null && cell === 0) ? 0 : -1) : -1}
              aria-label={`第${r + 1}行第${c + 1}列${displayVal ? `，數字${displayVal}` : '，空格'}`}
              className={classes.join(' ')}
              onClick={interactive ? () => onSelectCell?.(cell) : undefined}
            >
              {displayVal !== 0 ? (
                <span
                  className={[
                    'cell-value',
                    phasePlacedDigit
                      ? 'placed-highlight'
                      : isError
                        ? 'error'
                        : isGiven
                          ? 'given'
                          : interactive
                            ? 'user-filled'
                            : 'derived',
                  ].join(' ')}
                >
                  {displayVal}
                </span>
              ) : (
                showCandidates &&
                mask !== 0 && (
                  <div className="cands-grid">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
                      const has = (mask & bit(d)) !== 0;
                      const isElim = elimSet.has(cell * 10 + d);
                      const hideInPhase4 = phaseLevel === 4 && isElim && step;
                      const candClasses = ['cand'];
                      if (!has || hideInPhase4) candClasses.push('hidden');
                      else if (phaseLevel >= 3 && isElim && step) candClasses.push('highlight-elim');
                      else if (
                        phaseLevel >= 3 &&
                        placementMap.get(cell) === d &&
                        step
                      ) {
                        candClasses.push('highlight-target');
                      }
                      return (
                        <span key={d} className={candClasses.join(' ')}>
                          {d}
                        </span>
                      );
                    })}
                  </div>
                )
              )}
            </div>
          );
        })}
      </div>

      {step && phaseLevel > 0 && (
        <TechniqueOverlay step={step} phaseLevel={phaseLevel as 1 | 2 | 3 | 4} />
      )}
    </div>
  );
}
