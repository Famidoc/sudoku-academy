import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Cloud,
  Compass,
  Copy,
  ExternalLink,
  Gamepad2,
  HardDrive,
  Link2,
  ListChecks,
  Map as MapIcon,
  PlayCircle,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { TECHNIQUE_CATEGORIES, TECHNIQUE_DOCS, type TechniqueDoc } from '../data/techniques';
import { verifyForTechnique } from '../engine/verifier';
import type { CustomPuzzleItem, TechniqueId } from '../engine/types';
import { BUILT_IN_PUZZLES } from '../data/verifiedPuzzles';
import { AnimatedWalkthrough } from './AnimatedWalkthrough';
import { InteractivePractice } from './InteractivePractice';
import { SudokuLinkModal } from './SudokuLinkModal';

interface TechniquePageProps {
  doc: TechniqueDoc;
  customPuzzles: CustomPuzzleItem[];
  puzzleLinks: Record<string, string>;
  initialPuzzleId?: string;
  mastered: boolean;
  onToggleMastered: (id: TechniqueId) => void;
  onSelectTechnique: (id: TechniqueId) => void;
  onOpenAicGuide: (section?: 'overview' | 'eureka') => void;
  onOpenAddModal: () => void;
  onDeleteCustom: (item: CustomPuzzleItem) => void;
  onSavePuzzleLink: (
    puzzleId: string,
    sudokuUrl: string,
    isLocalOnly: boolean,
    pinOverride?: string
  ) => Promise<{ ok: boolean; message?: string }>;
  onOpenCloudModal: () => void;
}

export function TechniquePage({
  doc,
  customPuzzles,
  puzzleLinks,
  initialPuzzleId,
  mastered,
  onToggleMastered,
  onSelectTechnique,
  onOpenAicGuide,
  onOpenAddModal,
  onDeleteCustom,
  onSavePuzzleLink,
  onOpenCloudModal,
}: TechniquePageProps) {
  const category = TECHNIQUE_CATEGORIES.find((c) => c.id === doc.categoryId)!;
  const builtIns = BUILT_IN_PUZZLES[doc.id] ?? [];

  const allPuzzles = useMemo(
    () => [
      ...builtIns.map((b) => ({
        id: b.id,
        title: b.title,
        puzzle81: b.puzzle81,
        notes: b.notes,
        source: 'builtin' as const,
        rawCustom: undefined as CustomPuzzleItem | undefined,
      })),
      ...customPuzzles.map((c) => ({
        id: c.id,
        title: c.title,
        puzzle81: c.puzzle81,
        notes: c.notes,
        source: c.source,
        rawCustom: c,
      })),
    ],
    [builtIns, customPuzzles]
  );

  const [selectedPuzzleId, setSelectedPuzzleId] = useState<string>(
    initialPuzzleId || allPuzzles[0]?.id || ''
  );
  const [mode, setMode] = useState<'walkthrough' | 'practice'>('walkthrough');
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [copiedDeepLink, setCopiedDeepLink] = useState(false);

  useEffect(() => {
    if (initialPuzzleId) {
      setSelectedPuzzleId(initialPuzzleId);
    }
  }, [initialPuzzleId]);

  const activePuzzle =
    allPuzzles.find((p) => p.id === selectedPuzzleId) ?? allPuzzles[0];

  const activeSudokuUrl = activePuzzle ? puzzleLinks[activePuzzle.id] || '' : '';

  const handleSelectPuzzle = (puzzleId: string) => {
    setSelectedPuzzleId(puzzleId);
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}?puzzle=${encodeURIComponent(puzzleId)}#${doc.id}`
    );
  };

  const handleCopyDeepLink = async () => {
    if (!activePuzzle) return;
    const url = `${window.location.origin}${window.location.pathname}?puzzle=${encodeURIComponent(activePuzzle.id)}#${doc.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedDeepLink(true);
      setTimeout(() => setCopiedDeepLink(false), 1800);
    } catch {
      // fallback ignore
    }
  };

  const verification = useMemo(() => {
    if (!activePuzzle) return null;
    return verifyForTechnique(activePuzzle.puzzle81, doc.id);
  }, [activePuzzle, doc.id]);

  const docIndex = TECHNIQUE_DOCS.findIndex((d) => d.id === doc.id);
  const prevDoc = docIndex > 0 ? TECHNIQUE_DOCS[docIndex - 1] : null;
  const nextDoc = docIndex < TECHNIQUE_DOCS.length - 1 ? TECHNIQUE_DOCS[docIndex + 1] : null;

  return (
    <article>
      {/* 標頭區 */}
      <header className="tech-header">
        <div className="tech-header-top">
          <div className="badges-row">
            <span className="badge badge-primary">
              {category.order}. {category.title}
            </span>
            <span className="badge">技巧 #{doc.number}</span>
            <span className="stars" aria-label={`難度 ${doc.difficulty} 顆星`}>
              {'★'.repeat(doc.difficulty)}
              {'☆'.repeat(5 - doc.difficulty)}
            </span>
          </div>

          <button
            type="button"
            className={`btn btn-sm ${mastered ? 'btn-primary' : ''}`}
            onClick={() => onToggleMastered(doc.id)}
          >
            {mastered ? <CheckCircle2 size={15} /> : <Circle size={15} />}
            {mastered ? '已學會' : '標記已學會'}
          </button>
        </div>

        <h1 className="tech-title">
          {doc.nameZh}
          <span className="tech-title-en">{doc.nameEn}</span>
        </h1>
        <p className="tech-tagline">{doc.tagline}</p>
      </header>

      {/* 三段教學卡 */}
      <section className="guide-grid" aria-label="技巧教學說明">
        <div className="paper-card">
          <h2 className="card-heading">
            <BookOpen size={18} /> 使用方法與核心原理
          </h2>
          {doc.howToUse.map((text, idx) => (
            <p key={idx}>{text}</p>
          ))}
          {doc.pitfalls.length > 0 && (
            <div className="pitfall-box">
              <strong>常見誤區：</strong>
              {doc.pitfalls.join(' ')}
            </div>
          )}
        </div>

        <div className="paper-card">
          <h2 className="card-heading">
            <Compass size={18} /> 如何發掘適用時機
          </h2>
          <ul className="guide-list">
            {doc.howToSpot.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="paper-card">
          <h2 className="card-heading">
            <ListChecks size={18} /> 標準解題步驟 SOP
          </h2>
          <ol className="guide-list">
            {doc.steps.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ol>
        </div>
      </section>

      {/* AIC 統一視角小卡（僅在關聯技巧頁面顯示） */}
      {doc.aicPerspective && (
        <aside className="aic-perspective-card" aria-label="AIC 統一視角">
          <div className="aic-perspective-head">
            <div className="aic-perspective-title-row">
              <Sparkles size={16} aria-hidden="true" />
              <span className="aic-perspective-title">AIC 統一視角</span>
              <span className="aic-perspective-badge">{doc.aicPerspective.roleBadge}</span>
            </div>
            <div className="aic-perspective-actions">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onOpenAicGuide('overview')}
              >
                <MapIcon size={14} aria-hidden="true" /> 統一地圖
              </button>
              {doc.id !== 'aic' && (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => onSelectTechnique('aic')}
                >
                  前往 #27 AIC 專章
                </button>
              )}
            </div>
          </div>
          <p className="aic-perspective-summary">{doc.aicPerspective.summary}</p>
          <code className="aic-perspective-pattern">{doc.aicPerspective.pattern}</code>
        </aside>
      )}

      {/* 動態圖解與互動例題工作台 */}
      <section className="workbench-card" aria-label="動態圖解與互動例題工作台">
        <div className="puzzle-bar">
          <div className="puzzle-pills" role="group" aria-label="選擇例題">
            {allPuzzles.map((p, idx) => {
              const label =
                p.source === 'builtin'
                  ? builtIns.length > 1
                    ? `內建 ${idx + 1}：${p.title.replace(/^經典例題：/, '')}`
                    : `內建例題 ${idx + 1}`
                  : p.title;
              return (
                <button
                  key={p.id}
                  type="button"
                  title={p.title}
                  className={`pill-btn ${activePuzzle?.id === p.id ? 'active' : ''}`}
                  onClick={() => handleSelectPuzzle(p.id)}
                >
                  {p.source === 'cloud' && <Cloud size={12} />}
                  {p.source === 'local' && <HardDrive size={12} />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="player-controls">
            {activePuzzle?.rawCustom && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => onDeleteCustom(activePuzzle.rawCustom!)}
              >
                <Trash2 size={14} /> 刪除自訂題
              </button>
            )}
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAddModal}>
              <Plus size={15} /> 新增自訂題例
            </button>
          </div>
        </div>

        {/* 跨站串連工具列（與數獨共享平台雙向連結） */}
        {activePuzzle && (
          <div className="cross-app-bar" role="group" aria-label="與數獨共享平台雙向串連">
            {activeSudokuUrl && (
              <a
                href={activeSudokuUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-sudoku-link"
              >
                <ExternalLink size={14} /> 前往數獨平台挑戰此題
              </a>
            )}
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleCopyDeepLink}
              title="複製連往此題的專屬教學連結，可貼到數獨共享平台"
            >
              {copiedDeepLink ? <Check size={14} /> : <Copy size={14} />}
              {copiedDeepLink ? '已複製本題連結' : '複製本題教學連結'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setLinkModalOpen(true)}
              title="版主可設定或編輯連往數獨共享平台該題的網址"
            >
              <Link2 size={14} />
              {activeSudokuUrl ? '編輯平台連結' : '設定數獨平台連結'}
            </button>
          </div>
        )}

        {/* 雙模式切換（符合 WCAG tabs 規範） */}
        <div
          className="mode-tablist"
          role="tablist"
          aria-label="工作台檢視模式"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault();
              setMode((m) => (m === 'walkthrough' ? 'practice' : 'walkthrough'));
            }
          }}
        >
          <button
            type="button"
            id={`tab-walkthrough-${doc.id}`}
            role="tab"
            aria-selected={mode === 'walkthrough'}
            className="mode-tab"
            onClick={() => setMode('walkthrough')}
          >
            <PlayCircle size={17} /> 模式 A：分步動態圖解
          </button>
          <button
            type="button"
            id={`tab-practice-${doc.id}`}
            role="tab"
            aria-selected={mode === 'practice'}
            className="mode-tab"
            onClick={() => setMode('practice')}
          >
            <Gamepad2 size={17} /> 模式 B：親自互動練習
          </button>
        </div>

        {verification?.ok && verification.data ? (
          <>
            <div
              role="tabpanel"
              aria-labelledby={`tab-walkthrough-${doc.id}`}
              hidden={mode !== 'walkthrough'}
            >
              <AnimatedWalkthrough
                example={verification.data}
                legend={doc.legend}
                title={doc.nameZh}
                notes={activePuzzle?.notes}
                onSelectTechnique={onSelectTechnique}
                onOpenAicGuide={onOpenAicGuide}
              />
            </div>

            <div
              role="tabpanel"
              aria-labelledby={`tab-practice-${doc.id}`}
              hidden={mode !== 'practice'}
            >
              <InteractivePractice example={verification.data} title={doc.nameZh} />
            </div>
          </>
        ) : (
          <div className="feedback-banner err">
            此例題未通過「{doc.nameZh}」嚴格驗證：{verification?.message ?? '無法解析'}
          </div>
        )}
      </section>

      {/* 上下技巧導覽 */}
      <nav className="step-nav-footer" aria-label="上下技巧切換">
        {prevDoc ? (
          <button
            type="button"
            className="btn"
            onClick={() => onSelectTechnique(prevDoc.id)}
          >
            <ChevronLeft size={16} /> #{prevDoc.number} {prevDoc.nameZh}
          </button>
        ) : (
          <span />
        )}
        {nextDoc && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onSelectTechnique(nextDoc.id)}
          >
            #{nextDoc.number} {nextDoc.nameZh} <ChevronRight size={16} />
          </button>
        )}
      </nav>

      {activePuzzle && (
        <SudokuLinkModal
          open={linkModalOpen}
          onClose={() => setLinkModalOpen(false)}
          puzzleId={activePuzzle.id}
          puzzleTitle={activePuzzle.title}
          techniqueName={doc.nameZh}
          currentUrl={activeSudokuUrl}
          isLocalOnlyPuzzle={activePuzzle.source === 'local'}
          onSaveLink={(id, url, pin) =>
            onSavePuzzleLink(id, url, activePuzzle.source === 'local', pin)
          }
          onNeedCloudConfig={() => {
            setLinkModalOpen(false);
            onOpenCloudModal();
          }}
        />
      )}
    </article>
  );
}
