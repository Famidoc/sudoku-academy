import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Pause,
  Play,
  RotateCcw,
  Check,
  GitBranch,
} from 'lucide-react';
import { TECHNIQUE_DOC_MAP, type LegendItem } from '../data/techniques';
import { parsePuzzle81 } from '../engine/board';
import { findAlternativeSteps } from '../engine/verifier';
import {
  TECHNIQUE_RANK,
  type MilestoneStep,
  type TechniqueId,
  type VerifiedExampleData,
} from '../engine/types';
import { SudokuBoard } from './SudokuBoard';
import { EurekaBar } from './EurekaBar';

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
  onSelectTechnique?: (id: TechniqueId) => void;
  onOpenAicGuide?: (section?: 'overview' | 'eureka') => void;
}

export function AnimatedWalkthrough({
  example,
  legend,
  title,
  notes,
  onSelectTechnique,
  onOpenAicGuide,
}: AnimatedWalkthroughProps) {
  const [milestoneIdx, setMilestoneIdx] = useState(0);
  const [altOpen, setAltOpen] = useState(false);
  const [selectedAltIdx, setSelectedAltIdx] = useState<number | null>(null);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(2600);
  const [copied, setCopied] = useState(false);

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

  const solution = useMemo(
    () => Array.from(example.solution81, (ch) => ch.charCodeAt(0) - 48),
    [example.solution81]
  );

  const alternatives = useMemo(
    () =>
      TECHNIQUE_RANK[activeMilestone.step.techniqueId] >= 4
        ? findAlternativeSteps(
            activeMilestone.step.board,
            activeMilestone.step.candidates,
            activeMilestone.step,
            solution
          )
        : [],
    [activeMilestone, solution]
  );

  const altTechNames = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    for (const alt of alternatives) {
      const name = TECHNIQUE_DOC_MAP[alt.techniqueId]?.nameZh ?? alt.techniqueId;
      if (!seen.has(name)) {
        seen.add(name);
        names.push(name);
      }
    }
    return names;
  }, [alternatives]);

  const activeAlt =
    selectedAltIdx !== null && alternatives[selectedAltIdx]
      ? alternatives[selectedAltIdx]
      : null;
  const step = activeAlt ?? activeMilestone.step;
  const activeDoc = TECHNIQUE_DOC_MAP[step.techniqueId];
  const activeTitle = activeDoc?.nameZh ?? title;
  const activeLegend = activeDoc?.legend ?? legend;

  const priorNote =
    safeMilestoneIdx === 0
      ? activeMilestone.priorStepsFromPrev > 0
        ? `已完成前置 ${activeMilestone.priorStepsFromPrev} 步推演，目前`
        : '目前'
      : `自上一解點再推進 ${activeMilestone.priorStepsFromPrev} 步後，目前`;
  const goalHint =
    step.placements.length > 0
      ? '能確定的關鍵填數位置'
      : '關鍵結構與可剔除的候選數';
  const observePhase: DisplayPhase = {
    title: '全盤自由觀察（無標記提示）',
    description: `${priorNote}盤面尚未加上任何框選或連線。請先自行掃描整個盤面與候選數，試著找出「${activeTitle}」${goalHint}；準備好後再按「下一步」或「自動播放」核對分步圖解。`,
    highlightLevel: 0,
  };
  const displayPhases: DisplayPhase[] = [observePhase, ...step.phases];
  const current = displayPhases[Math.min(phaseIdx, displayPhases.length - 1)];
  const givenBoard = parsePuzzle81(example.puzzle81) ?? step.board;

  useEffect(() => {
    setMilestoneIdx(0);
    setAltOpen(false);
    setSelectedAltIdx(null);
    setPhaseIdx(0);
    setPlaying(false);
  }, [example.puzzle81, example.triggerStep.techniqueId]);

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

  const handleSelectMilestone = (idx: number) => {
    setMilestoneIdx(idx);
    setSelectedAltIdx(null);
    setAltOpen(false);
    setPhaseIdx(0);
    setPlaying(false);
  };

  const handleCopy81 = async () => {
    try {
      await navigator.clipboard.writeText(example.puzzle81);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignore
    }
  };

  const nextMilestone =
    safeMilestoneIdx < milestones.length - 1 ? milestones[safeMilestoneIdx + 1] : null;
  const nextMilestoneName = nextMilestone
    ? TECHNIQUE_DOC_MAP[nextMilestone.step.techniqueId]?.nameZh ??
      nextMilestone.step.techniqueId
    : '';

  return (
    <div>
      {milestones.length > 1 && (
        <div className="milestone-bar" role="navigation" aria-label="本題解點路線圖">
          <div className="milestone-bar-head">
            <span className="milestone-bar-title">
              本題共 {milestones.length} 個關鍵解點
            </span>
            {example.solvedCompletely && (
              <span className="milestone-bar-note">依序突破即可完整解完</span>
            )}
          </div>
          <div className="milestone-list">
            {milestones.map((m, idx) => {
              const mName =
                TECHNIQUE_DOC_MAP[m.step.techniqueId]?.nameZh ?? m.step.techniqueId;
              const isActive = idx === safeMilestoneIdx;
              return (
                <span key={`${m.stepNumber}-${m.step.techniqueId}`} className="milestone-item">
                  <button
                    type="button"
                    className={`milestone-pill ${isActive ? 'active' : ''}`}
                    aria-current={isActive ? 'step' : undefined}
                    onClick={() => handleSelectMilestone(idx)}
                  >
                    <span>
                      解點 {idx + 1}：{mName}
                    </span>
                    <span className="milestone-tag">第 {m.stepNumber} 步</span>
                    {m.isPrimary && <span className="milestone-tag primary">主解點</span>}
                  </button>
                  {idx < milestones.length - 1 && (
                    <ArrowRight size={14} className="milestone-arrow" aria-hidden="true" />
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className="workbench-split">
        <div>
          <SudokuBoard
            board={step.board}
            givenBoard={givenBoard}
            candidates={step.candidates}
            step={step}
            phaseLevel={current.highlightLevel}
            showPlacementInPhase4
            ariaLabel={`${activeTitle} 動態圖解盤面`}
          />
        </div>

        <div className="player-panel">
          <div>
            <div className="badges-row" style={{ marginBottom: '0.45rem' }}>
              <span className="badge badge-success">嚴格驗證通過</span>
              {milestones.length > 1 && (
                <span className="badge badge-amber">
                  解點 {safeMilestoneIdx + 1}/{milestones.length}
                </span>
              )}
              <span className="badge">
                {safeMilestoneIdx === 0
                  ? `前置 ${activeMilestone.priorStepsFromPrev} 步`
                  : `推進 ${activeMilestone.priorStepsFromPrev} 步後遇解點`}
              </span>
              {step.techniqueId !== example.triggerStep.techniqueId &&
                onSelectTechnique && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onSelectTechnique(step.techniqueId)}
                  >
                    查看「{activeTitle}」教學 <ArrowRight size={13} />
                  </button>
                )}
            </div>

            {activeAlt && (
              <div className="alt-active-banner" role="status">
                <span>
                  正在檢視同盤面其他解法：<strong>{activeTitle}</strong>
                </span>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setSelectedAltIdx(null);
                    setPhaseIdx(0);
                    setPlaying(false);
                  }}
                >
                  回到主解法
                </button>
              </div>
            )}

            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              {phaseIdx === 0
                ? `請先自由觀察盤面，試著自行找出「${activeTitle}」的突破點（進入步驟 1 後顯示本步摘要）`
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
            {phaseIdx >= 2 && step.eureka && (
              <EurekaBar
                eureka={step.eureka}
                onOpenGuide={() => onOpenAicGuide?.('eureka')}
              />
            )}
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

          {phaseIdx >= displayPhases.length - 1 && nextMilestone && (
            <button
              type="button"
              className="btn btn-primary next-milestone-cta"
              onClick={() => handleSelectMilestone(safeMilestoneIdx + 1)}
            >
              前往解點 {safeMilestoneIdx + 2}：{nextMilestoneName} <ArrowRight size={15} />
            </button>
          )}

          {/* 圖例 */}
          <div className="legend-row" aria-label="圖解顏色說明">
            {activeLegend.map((item, idx) => (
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

          {/* 同盤面其他可行解法（顯眼琥珀卡片） */}
          {alternatives.length > 0 && (
            <div className={`alt-solutions-card ${altOpen ? 'open' : ''}`}>
              <button
                type="button"
                className="alt-solutions-trigger"
                aria-expanded={altOpen}
                aria-controls="alt-solutions-panel"
                onClick={() => setAltOpen((o) => !o)}
              >
                <div className="alt-solutions-trigger-main">
                  <div className="alt-solutions-trigger-row">
                    <GitBranch size={16} aria-hidden="true" />
                    <span className="alt-solutions-title">探索本盤面其他可行解法</span>
                    <span className="alt-solutions-count">
                      另有 {alternatives.length} 種解法
                    </span>
                  </div>
                  <div className="alt-solutions-preview">
                    亦可改用：{altTechNames.join('、')}
                  </div>
                </div>
                <span className="alt-solutions-toggle">
                  <span>{altOpen ? '收合' : '展開對比'}</span>
                  {altOpen ? (
                    <ChevronUp size={16} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={16} aria-hidden="true" />
                  )}
                </span>
              </button>

              {altOpen && (
                <div id="alt-solutions-panel" className="alt-solutions-body">
                  <div className="alt-solutions-list">
                    <button
                      type="button"
                      className={`alt-solution-btn ${selectedAltIdx === null ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedAltIdx(null);
                        setPhaseIdx(0);
                        setPlaying(false);
                      }}
                    >
                      <span className="alt-solution-tech">
                        主解法：{TECHNIQUE_DOC_MAP[activeMilestone.step.techniqueId]?.nameZh ?? activeMilestone.step.techniqueId}
                      </span>
                      <span className="alt-solution-sum">{activeMilestone.step.summary}</span>
                    </button>
                    {alternatives.map((alt, idx) => {
                      const altName =
                        TECHNIQUE_DOC_MAP[alt.techniqueId]?.nameZh ?? alt.techniqueId;
                      return (
                        <button
                          key={`${alt.techniqueId}-${idx}`}
                          type="button"
                          className={`alt-solution-btn ${selectedAltIdx === idx ? 'active' : ''}`}
                          onClick={() => {
                            setSelectedAltIdx(idx);
                            setPhaseIdx(1);
                            setPlaying(false);
                          }}
                        >
                          <span className="alt-solution-tech">{altName}</span>
                          <span className="alt-solution-sum">{alt.summary}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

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
    </div>
  );
}
