import { useCallback, useEffect, useMemo, useState } from 'react';
import { Cloud, HelpCircle, LayoutGrid, Menu, MessageCircle, Moon, QrCode, Sun } from 'lucide-react';
import { APP_ATTRIBUTION, LINE_GROUP_URL } from './config/cloud';
import { TECHNIQUE_DOCS, TECHNIQUE_DOC_MAP } from './data/techniques';
import { BUILT_IN_PUZZLES } from './data/verifiedPuzzles';
import type { CustomPuzzleItem, TechniqueId } from './engine/types';
import {
  addCloudPuzzle,
  deleteCloudPuzzle,
  fetchCloudPuzzles,
  getAdminPin,
  getGasUrl,
  loadLocalCustomPuzzles,
  loadLocalPuzzleLinks,
  loadMastered,
  mergePuzzles,
  saveLocalCustomPuzzles,
  saveLocalPuzzleLinks,
  saveMastered,
  setAdminPin,
  setCloudPuzzleLink,
} from './services/storage';
import { Sidebar } from './components/Sidebar';
import { TechniquePage } from './components/TechniquePage';
import { AddPuzzleModal } from './components/AddPuzzleModal';
import { CloudSyncModal } from './components/CloudSyncModal';
import { ShareQrModal } from './components/ShareQrModal';
import { LineGroupModal, isMobileDevice } from './components/LineGroupModal';
import { HelpModal } from './components/HelpModal';
import { AicGuideModal, type AicGuideSection } from './components/AicGuideModal';

function getInitialTechniqueId(): TechniqueId {
  const hash = window.location.hash.replace(/^#/, '') as TechniqueId;
  if (hash && TECHNIQUE_DOC_MAP[hash]) return hash;
  return 'full-house';
}

function getInitialPuzzleId(): string {
  try {
    return new URLSearchParams(window.location.search).get('puzzle') || '';
  } catch {
    return '';
  }
}

function getEffectiveTheme(): 'light' | 'dark' {
  const stored = localStorage.getItem('sudoku-academy-theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function App() {
  const [activeId, setActiveId] = useState<TechniqueId>(getInitialTechniqueId);
  const [requestedPuzzleId, setRequestedPuzzleId] = useState<string>(getInitialPuzzleId);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getEffectiveTheme());
  const [mastered, setMastered] = useState<Set<TechniqueId>>(() => loadMastered());
  const [customPuzzles, setCustomPuzzles] = useState<CustomPuzzleItem[]>(() =>
    loadLocalCustomPuzzles()
  );
  const [puzzleLinks, setPuzzleLinks] = useState<Record<string, string>>(() =>
    loadLocalPuzzleLinks()
  );
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [lineModalOpen, setLineModalOpen] = useState(false);
  const [aicGuideState, setAicGuideState] = useState<{ open: boolean; section: AicGuideSection }>({
    open: false,
    section: 'overview',
  });

  const handleLineGroupClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (!isMobileDevice()) {
      e.preventDefault();
      setLineModalOpen(true);
    }
  }, []);

  const handleOpenAicGuide = useCallback((section: AicGuideSection = 'overview') => {
    setAicGuideState({ open: true, section });
  }, []);

  const activeDoc = TECHNIQUE_DOC_MAP[activeId] ?? TECHNIQUE_DOCS[0];

  const handleSelectTechnique = useCallback((id: TechniqueId) => {
    setRequestedPuzzleId('');
    setActiveId(id);
    window.history.replaceState(null, '', `${window.location.pathname}#${id}`);
  }, []);

  // Sync URL hash on initial mount only if no ?puzzle= deep link is present
  useEffect(() => {
    if (!window.location.hash) {
      const search = window.location.search || '';
      window.history.replaceState(null, '', `${window.location.pathname}${search}#${activeId}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeId]);

  useEffect(() => {
    const onHash = () => {
      setActiveId(getInitialTechniqueId());
      setRequestedPuzzleId(getInitialPuzzleId());
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Follow system theme changes when user hasn't pinned a theme
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      try {
        if (!localStorage.getItem('sudoku-academy-theme')) {
          setTheme(e.matches ? 'dark' : 'light');
        }
      } catch {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggleTheme = () => {
    const next: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
    const sysDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const meta = document.querySelector('meta[name="color-scheme"]');
    try {
      if ((next === 'dark') === sysDark) {
        localStorage.removeItem('sudoku-academy-theme');
        if (meta) meta.setAttribute('content', 'light dark');
      } else {
        localStorage.setItem('sudoku-academy-theme', next);
        if (meta) meta.setAttribute('content', next);
      }
    } catch {
      if (meta) meta.setAttribute('content', next);
    }
    document.documentElement.dataset.theme = next;
    setTheme(next);
  };

  const syncFromCloud = useCallback(async () => {
    const url = getGasUrl();
    if (!url) return { ok: false, message: '尚未設定 GAS 雲端網址。' };
    const res = await fetchCloudPuzzles(url);
    if (!res.ok || !res.items) {
      return { ok: false, message: res.message || '同步失敗' };
    }
    const localOnlyIds = new Set(
      loadLocalCustomPuzzles()
        .filter((p) => p.source === 'local')
        .map((p) => p.id)
    );
    setCustomPuzzles((prev) => {
      const localOnly = prev.filter((p) => p.source === 'local');
      localOnly.forEach((p) => localOnlyIds.add(p.id));
      const merged = mergePuzzles(localOnly, res.items!);
      saveLocalCustomPuzzles(merged);
      return merged;
    });
    if (res.links) {
      setPuzzleLinks((prev) => {
        const next: Record<string, string> = { ...res.links! };
        for (const id of localOnlyIds) {
          if (prev[id] && !next[id]) next[id] = prev[id];
        }
        saveLocalPuzzleLinks(next);
        return next;
      });
    }
    return { ok: true, message: `已從雲端同步 ${res.items.length} 筆自訂題例！` };
  }, []);

  // Public read on initial mount when GAS URL is configured
  useEffect(() => {
    if (getGasUrl()) {
      void syncFromCloud();
    }
  }, [syncFromCloud]);

  const handleToggleMastered = (id: TechniqueId) => {
    setMastered((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveMastered(next);
      return next;
    });
  };

  const handleSaveCustom = async (item: CustomPuzzleItem, toCloud: boolean) => {
    if (toCloud) {
      const { source: _s, ...payload } = item;
      void _s;
      const res = await addCloudPuzzle(payload, getAdminPin());
      if (!res.ok) return { ok: false, message: res.message || '雲端寫入失敗' };
      const savedItem: CustomPuzzleItem = { ...item, source: 'cloud' };
      setCustomPuzzles((prev) => {
        const next = [savedItem, ...prev.filter((p) => p.id !== savedItem.id)];
        saveLocalCustomPuzzles(next);
        return next;
      });
      return { ok: true };
    }
    const localItem: CustomPuzzleItem = { ...item, source: 'local' };
    setCustomPuzzles((prev) => {
      const next = [localItem, ...prev.filter((p) => p.id !== localItem.id)];
      saveLocalCustomPuzzles(next);
      return next;
    });
    return { ok: true };
  };

  const handleDeleteCustom = async (item: CustomPuzzleItem) => {
    if (!window.confirm(`確定要刪除自訂題例「${item.title}」嗎？`)) return;
    if (item.source === 'cloud') {
      const pin = getAdminPin();
      if (!pin) {
        setCloudModalOpen(true);
        return;
      }
      const res = await deleteCloudPuzzle(item.id, pin);
      if (!res.ok) {
        window.alert(res.message || '雲端刪除失敗，請確認管理口令是否正確。');
        return;
      }
    }
    setCustomPuzzles((prev) => {
      const next = prev.filter((p) => p.id !== item.id);
      saveLocalCustomPuzzles(next);
      return next;
    });
    setPuzzleLinks((prev) => {
      if (!(item.id in prev)) return prev;
      const next = { ...prev };
      delete next[item.id];
      saveLocalPuzzleLinks(next);
      return next;
    });
  };

  const handleSavePuzzleLink = async (
    puzzleId: string,
    sudokuUrl: string,
    isLocalOnly: boolean,
    pinOverride?: string
  ) => {
    if (!isLocalOnly) {
      const pin = pinOverride?.trim() || getAdminPin();
      if (!pin) {
        return { ok: false, message: '請先輸入版主管理口令。' };
      }
      const res = await setCloudPuzzleLink(puzzleId, sudokuUrl, pin);
      if (!res.ok) {
        return { ok: false, message: res.message || '雲端儲存連結失敗。' };
      }
      if (pinOverride?.trim()) {
        setAdminPin(pin);
      }
    }
    setPuzzleLinks((prev) => {
      const next = { ...prev };
      if (sudokuUrl) next[puzzleId] = sudokuUrl;
      else delete next[puzzleId];
      saveLocalPuzzleLinks(next);
      return next;
    });
    return { ok: true };
  };

  const handleImportJson = (items: CustomPuzzleItem[]) => {
    setCustomPuzzles((prev) => {
      const normalized: CustomPuzzleItem[] = items
        .filter((it) => it && it.puzzle81 && it.techniqueId && TECHNIQUE_DOC_MAP[it.techniqueId])
        .map((it) => ({
          ...it,
          id: it.id || `import-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          source: 'local',
        }));
      const merged = mergePuzzles(normalized, prev);
      saveLocalCustomPuzzles(merged);
      return merged;
    });
  };

  const puzzleCounts = useMemo(() => {
    const counts = {} as Record<TechniqueId, number>;
    for (const doc of TECHNIQUE_DOCS) {
      counts[doc.id] =
        (BUILT_IN_PUZZLES[doc.id]?.length ?? 0) +
        customPuzzles.filter((p) => p.techniqueId === doc.id).length;
    }
    return counts;
  }, [customPuzzles]);

  const activeCustomPuzzles = useMemo(
    () => customPuzzles.filter((p) => p.techniqueId === activeId),
    [customPuzzles, activeId]
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            aria-label="開啟技巧目錄"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={19} aria-hidden="true" />
          </button>
          <div className="brand">
            <img src="./icon.svg" alt="" className="brand-mark" />
            <div className="brand-text">
              <h1 className="brand-title">
                數獨解題學院<span className="brand-title-en"> — Sudoku Academy</span>
              </h1>
              <p className="brand-sub">7 大分類 · 30 種大師級技巧 · 嚴格邏輯驗證</p>
            </div>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setHelpModalOpen(true)}
            aria-label="使用說明"
            title="使用說明與操作指南"
          >
            <HelpCircle size={16} aria-hidden="true" />
            <span className="btn-label-desktop">使用說明</span>
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setCloudModalOpen(true)}
            aria-label="雲端同步"
            title="雲端同步與題庫備份"
          >
            <Cloud size={16} aria-hidden="true" />
            <span className="btn-label-desktop">雲端同步</span>
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setQrModalOpen(true)}
            aria-label="QR 分享"
            title="分享網址 QR Code"
          >
            <QrCode size={16} aria-hidden="true" />
            <span className="btn-label-desktop">QR 分享</span>
          </button>

          <button
            type="button"
            className="btn btn-sm"
            data-famidoc-apps-hub
            data-famidoc-app-id="sudoku-academy"
            onClick={() =>
              (window as unknown as { openFamidocAppsHub?: (id?: string) => void }).openFamidocAppsHub?.('sudoku-academy')
            }
            aria-label="探索更多 App"
            title="探索更多 Famidoc App（14 款作品）"
          >
            <LayoutGrid size={16} aria-hidden="true" />
            <span className="btn-label-desktop">更多 App</span>
          </button>

          <a
            href={LINE_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-line"
            aria-label="加入 LINE 討論群組"
            title="加入 LINE 討論群組"
            onClick={handleLineGroupClick}
          >
            <MessageCircle size={16} aria-hidden="true" />
            <span className="btn-label-desktop">LINE 群組</span>
          </a>

          <button
            type="button"
            className="icon-btn btn-sm"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? '切換為日間書房模式' : '切換為夜間書房模式'}
            title={theme === 'dark' ? '日間書房模式' : '夜間書房模式'}
          >
            {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
        </div>
      </header>

      <div className="layout">
        <Sidebar
          activeId={activeId}
          onSelect={handleSelectTechnique}
          onOpenAicGuide={() => handleOpenAicGuide('overview')}
          onLineGroupClick={handleLineGroupClick}
          mastered={mastered}
          puzzleCounts={puzzleCounts}
          open={sidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
        />

        <main className="main-content">
          <TechniquePage
            key={activeDoc.id}
            doc={activeDoc}
            customPuzzles={activeCustomPuzzles}
            puzzleLinks={puzzleLinks}
            initialPuzzleId={requestedPuzzleId}
            mastered={mastered.has(activeDoc.id)}
            onToggleMastered={handleToggleMastered}
            onSelectTechnique={handleSelectTechnique}
            onOpenAicGuide={handleOpenAicGuide}
            onOpenAddModal={() => setAddModalOpen(true)}
            onDeleteCustom={handleDeleteCustom}
            onSavePuzzleLink={handleSavePuzzleLink}
            onOpenCloudModal={() => setCloudModalOpen(true)}
          />
        </main>
      </div>

      <footer className="app-footer">
        <div>
          <strong>數獨解題學院</strong> — 每道內建例題與新增題例皆通過唯一解與嚴格必要性邏輯驗證
        </div>
        <div className="footer-links">
          <a
            href={LINE_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="footer-line-link"
            onClick={handleLineGroupClick}
          >
            <MessageCircle size={14} aria-hidden="true" />
            <span>加入 LINE 討論群組</span>
          </a>
        </div>
        <div style={{ marginTop: '0.2rem' }}>{APP_ATTRIBUTION}</div>
      </footer>

      <AddPuzzleModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        techniqueId={activeId}
        onSave={handleSaveCustom}
        onSwitchTechnique={(id) => {
          handleSelectTechnique(id);
        }}
        onNeedPinConfig={() => {
          setAddModalOpen(false);
          setCloudModalOpen(true);
        }}
      />

      <CloudSyncModal
        open={cloudModalOpen}
        onClose={() => setCloudModalOpen(false)}
        customPuzzles={customPuzzles}
        onSyncNow={syncFromCloud}
        onImportJson={handleImportJson}
      />

      <ShareQrModal open={qrModalOpen} onClose={() => setQrModalOpen(false)} />

      <LineGroupModal open={lineModalOpen} onClose={() => setLineModalOpen(false)} />

      <HelpModal open={helpModalOpen} onClose={() => setHelpModalOpen(false)} />

      <AicGuideModal
        open={aicGuideState.open}
        initialSection={aicGuideState.section}
        onClose={() => setAicGuideState((prev) => ({ ...prev, open: false }))}
        onSelectTechnique={handleSelectTechnique}
      />
    </div>
  );
}
export default App;
