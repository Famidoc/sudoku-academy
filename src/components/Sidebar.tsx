import { useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight, Map as MapIcon, MessageCircle, Search } from 'lucide-react';
import { LINE_GROUP_URL } from '../config/cloud';
import { TECHNIQUE_CATEGORIES, TECHNIQUE_DOCS } from '../data/techniques';
import type { TechniqueCategoryId, TechniqueId } from '../engine/types';

interface SidebarProps {
  activeId: TechniqueId;
  onSelect: (id: TechniqueId) => void;
  onOpenAicGuide: () => void;
  onLineGroupClick: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  mastered: Set<TechniqueId>;
  puzzleCounts: Record<TechniqueId, number>;
  open: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeId,
  onSelect,
  onOpenAicGuide,
  onLineGroupClick,
  mastered,
  puzzleCounts,
  open,
  onCloseMobile,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Set<TechniqueCategoryId>>(new Set());

  const filteredByCat = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<TechniqueCategoryId, typeof TECHNIQUE_DOCS>();
    for (const cat of TECHNIQUE_CATEGORIES) {
      const list = TECHNIQUE_DOCS.filter((doc) => {
        if (doc.categoryId !== cat.id) return false;
        if (!q) return true;
        return (
          doc.nameZh.toLowerCase().includes(q) ||
          doc.nameEn.toLowerCase().includes(q) ||
          doc.number.includes(q) ||
          doc.tagline.toLowerCase().includes(q)
        );
      });
      if (list.length > 0) map.set(cat.id, list);
    }
    return map;
  }, [query]);

  const toggleCat = (id: TechniqueCategoryId) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const masteredPct = Math.round((mastered.size / TECHNIQUE_DOCS.length) * 100);

  return (
    <>
      <div
        className={`sidebar-backdrop ${open ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="數獨解題技巧目錄">
        <div className="sidebar-header">
          <div>
            <div className="progress-row">
              <span>學習進度</span>
              <strong>
                {mastered.size} / {TECHNIQUE_DOCS.length}（{masteredPct}%）
              </strong>
            </div>
            <div className="progress-track" style={{ marginTop: '0.32rem' }}>
              <div className="progress-fill" style={{ width: `${masteredPct}%` }} />
            </div>
          </div>

          <div className="search-box">
            <Search size={15} />
            <input
              type="search"
              className="search-input"
              placeholder="搜尋技巧名稱或編號…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="搜尋技巧"
            />
          </div>
        </div>

        <nav className="sidebar-scroll">
          {TECHNIQUE_CATEGORIES.map((cat) => {
            const list = filteredByCat.get(cat.id);
            if (!list) return null;
            const isClosed = collapsed.has(cat.id) && query.trim() === '';
            return (
              <div className="cat-group" key={cat.id}>
                <button
                  type="button"
                  className="cat-toggle"
                  aria-expanded={!isClosed}
                  onClick={() => toggleCat(cat.id)}
                >
                  <span>
                    {cat.order}. {cat.title}
                  </span>
                  {isClosed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                </button>
                {!isClosed && (
                  <div className="cat-items">
                    {cat.id === 'chains' && (
                      <button
                        type="button"
                        className="nav-guide-btn"
                        onClick={() => {
                          onOpenAicGuide();
                          onCloseMobile();
                        }}
                      >
                        <MapIcon size={14} aria-hidden="true" />
                        <span className="nav-name">強弱鏈與 AIC 統一地圖</span>
                        <span className="nav-guide-badge">心法</span>
                      </button>
                    )}
                    {list.map((doc) => {
                      const active = doc.id === activeId;
                      const isDone = mastered.has(doc.id);
                      const count = puzzleCounts[doc.id] ?? 1;
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          className={`nav-item ${active ? 'active' : ''}`}
                          aria-current={active ? 'page' : undefined}
                          onClick={() => {
                            onSelect(doc.id);
                            onCloseMobile();
                          }}
                        >
                          <span className="nav-num">{doc.number}</span>
                          <span className="nav-name" title={`${doc.nameZh} (${doc.nameEn})`}>
                            {doc.nameZh}
                          </span>
                          <span className="nav-meta">
                            {isDone && (
                              <span className="mastered-dot" title="已學會">
                                <CheckCircle2 size={13} />
                              </span>
                            )}
                            <span>{count}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          {filteredByCat.size === 0 && (
            <div className="empty-state">找不到符合「{query}」的技巧</div>
          )}
        </nav>

        <div className="sidebar-footer">
          <a
            href={LINE_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="sidebar-line-btn"
            onClick={(e) => {
              onLineGroupClick(e);
              onCloseMobile();
            }}
          >
            <MessageCircle size={16} aria-hidden="true" />
            <span>加入 LINE 討論群組</span>
          </a>
        </div>
      </aside>
    </>
  );
}
