import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Pause,
  Play,
  RotateCcw,
  Check,
} from 'lucide-react';
import type { LegendItem } from '../data/techniques';
import { parsePuzzle81 } from '../engine/board';
import type { VerifiedExampleData } from '../engine/types';
import { SudokuBoard } from './SudokuBoard';

interface DisplayPhase {
  title: string;
  description: string;
  highlightLevel: 0 | 1 | 2 | 3 | 4;
}

interface AnimatedWalkthroughProps {
  example: VerifiedExampleData;
  legend: LegendItem[];
  title: string;
  notes?: string;
}

export function AnimatedWalkthrough({
  example,
  legend,
  title,
  notes,
}: AnimatedWalkthroughProps) {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(2600);
  const [copied, setCopied] = useState(false);

  const step = example.triggerStep;
  const priorNote =
    example.priorStepsCount > 0
      ? `已完成前置 ${example.priorStepsCount} 步推演，目前`
      : '目前';
  const goalHint =
    step.placements.length > 0
      ? '能確定的關鍵填數位置'
      : '關鍵結構與可剔除的候選數';
  const observePhase: DisplayPhase = {
    title: '全盤自由觀察（無標記提示）',
    description: `${priorNote}盤面尚未加上任何框選或連線。請先自行掃描整個盤面與候選數，試著找出「${title}」${goalHint}；準備好後再按「下一步」或「自動播放」核對分步圖解。`,
    highlightLevel: 0,
  };
  const displayPhases: DisplayPhase[] = [observePhase, ...step.phases];
  const current = displayPhases[Math.min(phaseIdx, displayPhases.length - 1)];
  const givenBoard = parsePuzzle81(example.puzzle81) ?? step.board;

  useEffect(() => {
    setPhaseIdx(0);
    setPlaying(false);
  }, [example.puzzle81, step.techniqueId]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setPhaseIdx((prev) => {
        if (prev >= displayPhases.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [playing, speedMs, displayPhases.length]);

  const handleCopy81 = async () => {
    try {
      await navigator.clipboard.writeText(example.puzzle81);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignore
    }
  };

  return (
    <div className="workbench-split">
      <div>
        <SudokuBoard
          board={step.board}
          givenBoard={givenBoard}
          candidates={step.candidates}
          step={step}
          phaseLevel={current.highlightLevel}
          showPlacementInPhase4
          ariaLabel={`${title} 動態圖解盤面`}
        />
      </div>

      <div className="player-panel">
        <div>
          <div className="badges-row" style={{ marginBottom: '0.45rem' }}>
            <span className="badge badge-success">嚴格驗證通過</span>
            <span className="badge">前置 {example.priorStepsCount} 步</span>
          </div>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            {phaseIdx === 0
              ? `請先自由觀察盤面，試著自行找出「${title}」的突破點（進入步驟 1 後顯示本步摘要）`
              : step.summary}
          </p>
        </div>

        {/* 步驟 0～4 階段切換按鈕 */}
        <div className="phase-dots" role="group" aria-label="圖解步驟切換">
          {displayPhases.map((p, idx) => (
            <button
              key={idx}
              type="button"
              className={`phase-btn ${idx === phaseIdx ? 'active' : ''}`}
              aria-current={idx === phaseIdx ? 'step' : undefined}
              onClick={() => {
                setPlaying(false);
                setPhaseIdx(idx);
              }}
            >
              步驟 {idx}
              <span className="visually-hidden">：{p.title}</span>
            </button>
          ))}
        </div>

        {/* 當前步驟說明卡 */}
        <div className="phase-card" aria-live="polite">
          <h3 className="phase-title">
            {phaseIdx}. {current.title}
          </h3>
          <p className="phase-desc">{current.description}</p>
        </div>

        {/* 播放控制 */}
        <div className="player-controls">
          <button
            type="button"
            className="btn btn-sm"
            disabled={phaseIdx === 0}
            onClick={() => {
              setPlaying(false);
              setPhaseIdx((i) => Math.max(0, i - 1));
            }}
          >
            <ChevronLeft size={16} /> 上一步
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              if (playing) {
                setPlaying(false);
              } else {
                if (phaseIdx >= displayPhases.length - 1) setPhaseIdx(0);
                setPlaying(true);
              }
            }}
          >
            {playing ? <Pause size={15} /> : <Play size={15} />}
            {playing ? '暫停' : phaseIdx >= displayPhases.length - 1 ? '重播動畫' : '自動播放'}
          </button>

          <button
            type="button"
            className="btn btn-sm"
            disabled={phaseIdx >= displayPhases.length - 1}
            onClick={() => {
              setPlaying(false);
              setPhaseIdx((i) => Math.min(displayPhases.length - 1, i + 1));
            }}
          >
            下一步 <ChevronRight size={16} />
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setPlaying(false);
              setPhaseIdx(0);
            }}
            title="重置到步驟 0"
          >
            <RotateCcw size={14} /> 重置
          </button>

          <select
            className="input"
            aria-label="播放速度"
            style={{ padding: '0.28rem 0.45rem', fontSize: '0.8rem', marginLeft: 'auto' }}
            value={speedMs}
            onChange={(e) => setSpeedMs(Number(e.target.value))}
          >
            <option value={3800}>慢速 3.8s</option>
            <option value={2600}>標準 2.6s</option>
            <option value={1500}>快速 1.5s</option>
          </select>
        </div>

        {/* 圖例 */}
        <div className="legend-row" aria-label="圖解顏色說明">
          {legend.map((item, idx) => (
            <span key={idx} className="legend-item">
              <span
                className="legend-swatch"
                style={{
                  background: item.style === 'dashed' ? 'transparent' : item.color,
                  border: item.style === 'dashed' ? `2px dashed ${item.color}` : 'none',
                  borderRadius: item.style === 'circle' ? '99px' : '3px',
                }}
              />
              <span>{item.label}</span>
            </span>
          ))}
        </div>

        {/* 可展開的原題 81 碼與前置歷程 */}
        <details className="meta-details">
          <summary>展開原題 81 碼與前置推演摘要</summary>
          <div className="meta-details-body">
            <p style={{ margin: '0.55rem 0 0.3rem' }}>{example.priorSummary}</p>
            {notes && (
              <p style={{ margin: '0.25rem 0', color: 'var(--text-muted)' }}>備註：{notes}</p>
            )}
            <div className="code-81">{example.puzzle81}</div>
            <button type="button" className="btn btn-sm" onClick={handleCopy81}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? '已複製 81 碼' : '複製開局 81 碼'}
            </button>
          </div>
        </details>
      </div>
    </div>
  );
}
