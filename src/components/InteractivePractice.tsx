import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eraser,
  Lightbulb,
  Pencil,
  Redo2,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { TECHNIQUE_DOC_MAP } from '../data/techniques';
import { PEERS, bit, formatCell, initCandidates } from '../engine/board';
import type { MilestoneStep, VerifiedExampleData } from '../engine/types';
import { SudokuBoard } from './SudokuBoard';

interface InteractivePracticeProps {
  example: VerifiedExampleData;
  title: string;
}

interface Snapshot {
  board: number[];
  candidates: number[];
}

export function InteractivePractice({ example, title }: InteractivePracticeProps) {
  const [startMode, setStartMode] = useState<'stall' | 'opening'>('stall');
  const [milestoneIdx, setMilestoneIdx] = useState(0);
  const [milestoneSolved, setMilestoneSolved] = useState(false);
  const [selectedCell, setSelectedCell] = useState<number | null>(null);

  const milestones: MilestoneStep[] = useMemo(
    () =>
      example.keyMilestones.length > 0
        ? example.keyMilestones
        : [
            {
              index: 0,
              stepNumber: example.priorStepsCount + 1,
              priorStepsFromPrev: example.priorStepsCount,
              step: example.triggerStep,
              isPrimary: true,
            },
          ],
    [example]
  );

  const safeMilestoneIdx = Math.min(milestoneIdx, milestones.length - 1);
  const activeMilestone = milestones[safeMilestoneIdx];
  const activeStep = activeMilestone.step;
  const activeStepTitle =
    TECHNIQUE_DOC_MAP[activeStep.techniqueId]?.nameZh ?? title;

  const [pencilMode, setPencilMode] = useState<boolean>(
    activeStep.eliminations.length > 0
  );
  const [board, setBoard] = useState<number[]>([]);
  const [candidates, setCandidates] = useState<number[]>([]);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const [showOverlayHint, setShowOverlayHint] = useState(false);
  const [hintLevel, setHintLevel] = useState<1 | 2 | 3>(1);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(
    null
  );

  const solution = Array.from(example.solution81, (ch) => ch.charCodeAt(0) - 48);
  const baseBoard =
    startMode === 'stall'
      ? activeStep.board
      : Array.from(example.puzzle81, (ch) => ch.charCodeAt(0) - 48);

  const resetBoard = useCallback(
    (mode: 'stall' | 'opening', stepForStall = activeStep) => {
      if (mode === 'stall') {
        setBoard(stepForStall.board.slice());
        setCandidates(stepForStall.candidates.slice());
        setPencilMode(stepForStall.eliminations.length > 0);
      } else {
        const op = Array.from(example.puzzle81, (ch) => ch.charCodeAt(0) - 48);
        setBoard(op);
        setCandidates(initCandidates(op));
        setPencilMode(false);
      }
      setHistory([]);
      setFuture([]);
      setSelectedCell(null);
      setShowOverlayHint(false);
      setHintLevel(1);
      setMilestoneSolved(false);
      setFeedback(null);
    },
    [example.puzzle81, activeStep]
  );

  useEffect(() => {
    setMilestoneIdx(0);
  }, [example.puzzle81]);

  useEffect(() => {
    resetBoard(startMode, activeStep);
  }, [example.puzzle81, startMode, safeMilestoneIdx, activeStep, resetBoard]);

  const pushHistory = () => {
    setHistory((h) => [...h.slice(-40), { board: board.slice(), candidates: candidates.slice() }]);
    setFuture([]);
  };

  const applyDigit = useCallback(
    (digit: number) => {
      if (selectedCell === null) return;
      if (baseBoard[selectedCell] !== 0) return;

      if (pencilMode) {
        if (board[selectedCell] !== 0) return;
        pushHistory();
        const nextCands = candidates.slice();
        nextCands[selectedCell] ^= bit(digit);
        setCandidates(nextCands);
        setFeedback(null);
      } else {
        pushHistory();
        const nextBoard = board.slice();
        const nextCands = candidates.slice();
        if (nextBoard[selectedCell] === digit) {
          nextBoard[selectedCell] = 0;
        } else {
          nextBoard[selectedCell] = digit;
          nextCands[selectedCell] = 0;
          const m = ~bit(digit);
          for (const p of PEERS[selectedCell]) {
            nextCands[p] &= m;
          }
        }
        setBoard(nextBoard);
        setCandidates(nextCands);
        if (nextBoard.every((v, i) => v === solution[i])) {
          setFeedback({ kind: 'ok', text: '太棒了！您已完整解出這道數獨！' });
        } else {
          setFeedback(null);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedCell, baseBoard, pencilMode, board, candidates, solution]
  );

  const handleClear = useCallback(() => {
    if (selectedCell === null || baseBoard[selectedCell] !== 0) return;
    pushHistory();
    const nextBoard = board.slice();
    nextBoard[selectedCell] = 0;
    setBoard(nextBoard);
    setFeedback(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCell, baseBoard, board]);

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setFuture((f) => [{ board: board.slice(), candidates: candidates.slice() }, ...f]);
    setHistory((h) => h.slice(0, -1));
    setBoard(prev.board);
    setCandidates(prev.candidates);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const nxt = future[0];
    setHistory((h) => [...h, { board: board.slice(), candidates: candidates.slice() }]);
    setFuture((f) => f.slice(1));
    setBoard(nxt.board);
    setCandidates(nxt.candidates);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (document.querySelector('dialog[open]')) return;
      if (selectedCell === null) return;

      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        applyDigit(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        handleClear();
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setPencilMode((m) => !m);
      } else if (e.key === 'ArrowUp' && selectedCell >= 9) {
        e.preventDefault();
        setSelectedCell(selectedCell - 9);
      } else if (e.key === 'ArrowDown' && selectedCell < 72) {
        e.preventDefault();
        setSelectedCell(selectedCell + 9);
      } else if (e.key === 'ArrowLeft' && selectedCell % 9 > 0) {
        e.preventDefault();
        setSelectedCell(selectedCell - 1);
      } else if (e.key === 'ArrowRight' && selectedCell % 9 < 8) {
        e.preventDefault();
        setSelectedCell(selectedCell + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCell, applyDigit, handleClear]);

  const handleCheck = () => {
    const step = activeStep;
    const errors = board.filter((v, i) => v !== 0 && v !== solution[i]);
    if (errors.length > 0) {
      setFeedback({
        kind: 'err',
        text: `目前盤面有 ${errors.length} 格與唯一解不符（已以紅字標示），請檢查後重試。`,
      });
      return;
    }

    if (step.placements.length > 0) {
      const done = step.placements.every((pl) => board[pl.cell] === pl.digit);
      if (done) {
        setMilestoneSolved(true);
        setFeedback({
          kind: 'ok',
          text: `挑戰成功！您已正確找出關鍵填數：${step.placements.map((p) => `${formatCell(p.cell)}=${p.digit}`).join('、')}。`,
        });
      } else {
        setFeedback({
          kind: 'info',
          text: `目前填寫完全正確，但還沒填入本技巧的關鍵解答格（共 ${step.placements.length} 格）。需要時可按「給一步提示」。`,
        });
      }
      return;
    }

    // Elimination step check
    const removed = step.eliminations.filter(
      (el) => (candidates[el.cell] & bit(el.digit)) === 0
    );
    const total = step.eliminations.length;
    if (removed.length === total) {
      setMilestoneSolved(true);
      setFeedback({
        kind: 'ok',
        text: `突破成功！您已精準刪除了本技巧全部 ${total} 個目標候選數！`,
      });
    } else {
      setFeedback({
        kind: 'info',
        text: `進度：已刪除 ${removed.length} / ${total} 個目標候選數。請切換到「候選數筆記模式」，點擊目標格後再點數字即可劃除！`,
      });
    }
  };

  const handleHint = () => {
    if (!showOverlayHint) {
      const nextLevel: 1 | 2 | 3 = 1;
      setShowOverlayHint(true);
      setHintLevel(nextLevel);
      const phase = activeStep.phases[0];
      setFeedback({ kind: 'info', text: `提示 ${nextLevel}/3：${phase.description}` });
    } else if (hintLevel < 3) {
      const nextLevel = (hintLevel + 1) as 1 | 2 | 3;
      setHintLevel(nextLevel);
      const phase = activeStep.phases[Math.min(nextLevel - 1, activeStep.phases.length - 1)];
      setFeedback({ kind: 'info', text: `提示 ${nextLevel}/3：${phase.description}` });
    } else {
      setShowOverlayHint(false);
      setHintLevel(1);
      setFeedback({ kind: 'info', text: '已關閉盤面圖解提示，可繼續嘗試或再點一次重新查看。' });
    }
  };

  const errorCells = new Set<number>();
  for (let i = 0; i < 81; i++) {
    if (board[i] !== 0 && board[i] !== solution[i]) errorCells.add(i);
  }

  return (
    <div className="workbench-split">
      <div>
        <SudokuBoard
          board={board.length === 81 ? board : baseBoard}
          givenBoard={baseBoard}
          candidates={candidates.length === 81 ? candidates : activeStep.candidates}
          step={showOverlayHint ? activeStep : undefined}
          phaseLevel={hintLevel}
          interactive
          selectedCell={selectedCell}
          errorCells={errorCells}
          onSelectCell={setSelectedCell}
          ariaLabel={`${activeStepTitle} 互動練習盤面`}
        />
      </div>

      <div className="player-panel">
        <div className="puzzle-pills" role="group" aria-label="練習起點切換">
          <button
            type="button"
            className={`pill-btn ${startMode === 'stall' ? 'active' : ''}`}
            onClick={() => setStartMode('stall')}
          >
            從關鍵卡關盤面挑戰
          </button>
          <button
            type="button"
            className={`pill-btn ${startMode === 'opening' ? 'active' : ''}`}
            onClick={() => setStartMode('opening')}
          >
            從 81 碼開局完整挑戰
          </button>
        </div>

        {startMode === 'stall' && milestones.length > 1 && (
          <div className="puzzle-pills" role="group" aria-label="選擇挑戰解點">
            {milestones.map((m, idx) => {
              const mName =
                TECHNIQUE_DOC_MAP[m.step.techniqueId]?.nameZh ?? m.step.techniqueId;
              return (
                <button
                  key={`${m.stepNumber}-${m.step.techniqueId}`}
                  type="button"
                  className={`pill-btn ${idx === safeMilestoneIdx ? 'active' : ''}`}
                  aria-current={idx === safeMilestoneIdx ? 'step' : undefined}
                  onClick={() => setMilestoneIdx(idx)}
                >
                  解點 {idx + 1}：{mName}
                </button>
              );
            })}
          </div>
        )}

        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          {activeStep.placements.length > 0
            ? '任務：找出本技巧能確定的解答格並填入數字。'
            : `任務：切換至「候選數筆記模式」，找出並刪除此技巧可消除的候選數（共 ${activeStep.eliminations.length} 個）。`}
          {selectedCell !== null && (
            <>
              {' '}目前選取：<strong>{formatCell(selectedCell)}</strong>
            </>
          )}
        </p>

        <div className="player-controls">
          <button
            type="button"
            className={`btn btn-sm ${!pencilMode ? 'btn-primary' : ''}`}
            onClick={() => setPencilMode(false)}
          >
            填數模式
          </button>
          <button
            type="button"
            className={`btn btn-sm ${pencilMode ? 'btn-primary' : ''}`}
            onClick={() => setPencilMode(true)}
          >
            <Pencil size={14} /> 候選數筆記
          </button>
          <button type="button" className="btn btn-sm" onClick={handleClear}>
            <Eraser size={14} /> 清除
          </button>
        </div>

        <div className="keypad" role="group" aria-label="數字鍵盤">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
            <button key={d} type="button" className="key-btn" onClick={() => applyDigit(d)}>
              {d}
            </button>
          ))}
        </div>

        <div className="player-controls">
          <button type="button" className="btn btn-primary btn-sm" onClick={handleCheck}>
            <CheckCircle2 size={15} /> 檢查本技巧突破
          </button>
          <button type="button" className="btn btn-sm" onClick={handleHint}>
            <Lightbulb size={15} /> {showOverlayHint ? `再提示 (${hintLevel}/3)` : '給一步提示'}
          </button>
          <button type="button" className="btn btn-sm" disabled={history.length === 0} onClick={handleUndo}>
            <Undo2 size={14} /> 復原
          </button>
          <button type="button" className="btn btn-sm" disabled={future.length === 0} onClick={handleRedo}>
            <Redo2 size={14} /> 重做
          </button>
          <button type="button" className="btn btn-sm" onClick={() => resetBoard(startMode)}>
            <RotateCcw size={14} /> 重置
          </button>
        </div>

        {feedback && (
          <div className={`feedback-banner ${feedback.kind}`} role="status">
            {feedback.text}
          </div>
        )}

        {milestoneSolved &&
          startMode === 'stall' &&
          safeMilestoneIdx < milestones.length - 1 && (
            <button
              type="button"
              className="btn btn-primary next-milestone-cta"
              onClick={() => setMilestoneIdx((i) => Math.min(milestones.length - 1, i + 1))}
            >
              自動推進至解點 {safeMilestoneIdx + 2} 繼續挑戰 <ArrowRight size={15} />
            </button>
          )}

        <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          鍵盤快捷鍵：方向鍵移動格位、<code>1–9</code> 填寫／切換候選數、<code>N</code> 切換筆記模式、<code>Backspace</code> 清除。
        </p>
      </div>
    </div>
  );
}
