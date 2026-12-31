import { useEffect, useRef } from 'react';
import { ArrowRight, Layers, Link2, Sparkles } from 'lucide-react';
import { NativeDialog } from './NativeDialog';
import type { TechniqueId } from '../engine/types';

export type AicGuideSection = 'overview' | 'eureka';

interface AicGuideModalProps {
  open: boolean;
  onClose: () => void;
  initialSection?: AicGuideSection;
  onSelectTechnique: (id: TechniqueId) => void;
}

interface FamilyRow {
  id: TechniqueId;
  num: string;
  name: string;
  relation: string;
  skeleton: string;
}

const AIC_FAMILY_ROWS: FamilyRow[] = [
  {
    id: 'x-wing',
    num: '12',
    name: 'X-Wing（二階魚）',
    relation: '4 節點同數連續環（彩蛋）',
    skeleton: '-(d)A = (d)B - (d)C = (d)D-',
  },
  {
    id: 'xy-wing',
    num: '16',
    name: 'XY-Wing',
    relation: '3 格最短雙值 AIC',
    skeleton: '(z=x)翼1 - (x=y)樞紐 - (y=z)翼2',
  },
  {
    id: 'w-wing',
    num: '18',
    name: 'W-Wing',
    relation: '最迷你混搭強鏈 AIC',
    skeleton: '(b=a)C1 - (a)S1 = (a)S2 - (a=b)C2',
  },
  {
    id: 'skyscraper',
    num: '22',
    name: '摩天樓',
    relation: '4 節點平行單數 AIC',
    skeleton: '(d)頂1 = (d)基1 - (d)基2 = (d)頂2',
  },
  {
    id: 'two-string-kite',
    num: '23',
    name: '雙線風箏',
    relation: '4 節點行列＋宮橋接 AIC',
    skeleton: '(d)行尾 = (d)行橋 - (d)列橋 = (d)列尾',
  },
  {
    id: 'simple-coloring',
    num: '24',
    name: '簡易著色',
    relation: '純強鏈單數 AIC 網',
    skeleton: '(d)A = (d)B = (d)A = (d)B',
  },
  {
    id: 'x-chain',
    num: '25',
    name: '單數鏈 X-Chain',
    relation: '純同數開放式 AIC',
    skeleton: '(d)1 = (d)2 - … = (d)n',
  },
  {
    id: 'xy-chain',
    num: '26',
    name: '雙值鏈 XY-Chain',
    relation: '純雙值格開放式 AIC',
    skeleton: '(z=a)1 - (a=b)2 - … - (k=z)n',
  },
  {
    id: 'aic',
    num: '27',
    name: '交替推理鏈 AIC',
    relation: '混搭雙值＋區域強鏈（核心）',
    skeleton: '(a)1 = (a)2 - (a=b)3 - (b)4 = (b)5',
  },
  {
    id: 'aic-loop',
    num: '28',
    name: 'AIC 連續環',
    relation: '首尾弱鏈閉合、弱鏈全升強',
    skeleton: '-(a)1 = (a)2 - (a=b)3 - (b=a)4-',
  },
  {
    id: 'grouped-aic',
    num: '29',
    name: '群組 AIC',
    relation: '納入同宮同線 2～3 格群組節點',
    skeleton: '(a)1 = (a-b)2 - (b)34 = (b)5',
  },
  {
    id: 'als-xz',
    num: '30',
    name: '近鎖定集合 ALS-XZ',
    relation: '將單點升級為 ALS 集合的廣義 AIC',
    skeleton: '(Z)ALS_A = (X)ALS_A - (X)ALS_B = (Z)ALS_B',
  },
];

const EUREKA_ROWS = [
  { symbol: '=', meaning: '強鏈（Strong Link）', example: '至少一端為真（二選一必然成立）' },
  { symbol: '-', meaning: '弱鏈（Weak Link）', example: '至多一端為真（兩端不能同時為真）' },
  { symbol: 'r1c2', meaning: '單一格座標', example: '第 1 行第 2 列（Row 1, Col 2）' },
  { symbol: '(3=7)r1c2', meaning: '格內雙值強鏈合併寫法', example: '等同於 (3)r1c2 = (7)r1c2' },
  { symbol: '(3-6)r9c6', meaning: '格內多值弱鏈合併寫法', example: 'r9c6 含 3 數以上，3 與 6 互為弱鏈' },
  { symbol: '(5)r1c78', meaning: '群組節點（Grouped Node）', example: '同宮同行的 r1c7 與 r1c8 打包成整體' },
  { symbol: '-( … )-', meaning: 'AIC 連續閉合環', example: '首尾由弱鏈接成環，所有弱鏈升格為強鏈' },
  { symbol: '=> r5c2<>3', meaning: '推論刪除結論', example: '從 r5c2 刪除候選數 3（多個以逗號分隔）' },
];

export function AicGuideModal({
  open,
  onClose,
  initialSection = 'overview',
  onSelectTechnique,
}: AicGuideModalProps) {
  const eurekaRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open || initialSection !== 'eureka') return;
    const timer = window.setTimeout(() => {
      eurekaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [open, initialSection]);

  const handleJump = (id: TechniqueId) => {
    onClose();
    onSelectTechnique(id);
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title="強弱鏈與 AIC 統一地圖"
      titleId="aic-guide-title"
      footer={
        <>
          <button
            type="button"
            className="btn"
            onClick={() => handleJump('aic')}
          >
            前往 #27 交替推理鏈 <ArrowRight size={15} />
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            我懂了
          </button>
        </>
      }
    >
      {/* 1. 強鏈 vs 弱鏈 */}
      <section className="paper-card" style={{ padding: '0.9rem 1rem' }}>
        <h2 className="card-heading" style={{ fontSize: '0.98rem', marginBottom: '0.55rem' }}>
          <Link2 size={17} /> 一、強鏈（=）vs 弱鏈（-）核心定義
        </h2>
        <div className="aic-compare-grid">
          <div className="aic-link-box strong">
            <div className="aic-link-box-title">
              <span className="eureka-strong">=</span> 強鏈 Strong Link（至少一真）
            </div>
            <p>
              <strong>「如果 A 是假，B 必然是真。」</strong>只有兩種來源：
            </p>
            <ul className="guide-list" style={{ marginTop: '0.3rem' }}>
              <li><strong>區域共軛對</strong>：同行／列／宮裡某數字只剩 2 格。</li>
              <li><strong>雙值格內</strong>：某格只剩 2 個候選數。</li>
            </ul>
          </div>
          <div className="aic-link-box weak">
            <div className="aic-link-box-title">
              <span className="eureka-weak">-</span> 弱鏈 Weak Link（至多一真）
            </div>
            <p>
              <strong>「如果 A 是真，B 必然是假。」</strong>兩者互見即成立：
            </p>
            <ul className="guide-list" style={{ marginTop: '0.3rem' }}>
              <li><strong>同區互見同數</strong>：同行／列／宮內兩個含同數的格。</li>
              <li><strong>同格異數</strong>：同一格裡的任意兩個候選數。</li>
            </ul>
          </div>
        </div>
        <p className="aic-rule-tip">
          <strong>鐵律「強可代弱」：</strong>強鏈同時保證「不能兩者皆假」與「不能兩者皆真」，因此在鏈中需要弱鏈（<code>-</code>）的位置，隨時都能拿強鏈來充當！
        </p>
      </section>

      {/* 2. 四步反證 */}
      <section className="paper-card" style={{ padding: '0.9rem 1rem' }}>
        <h2 className="card-heading" style={{ fontSize: '0.98rem', marginBottom: '0.5rem' }}>
          <Sparkles size={17} /> 二、為什麼「強－弱－強」交替一定成立？
        </h2>
        <div className="aic-proof-flow" aria-label="AIC 四步反證推導">
          <div className="aic-proof-step">假設起點 A 為<strong>假</strong></div>
          <span className="aic-proof-arrow">=(強)→</span>
          <div className="aic-proof-step">B 必為<strong>真</strong></div>
          <span className="aic-proof-arrow">-(弱)→</span>
          <div className="aic-proof-step">C 必為<strong>假</strong></div>
          <span className="aic-proof-arrow">=(強)→</span>
          <div className="aic-proof-step end">終點 D 必為<strong>真</strong></div>
        </div>
        <p style={{ margin: '0.55rem 0 0', fontSize: '0.87rem' }}>
          結論：不論現實如何，<strong>起點 A 與終點 D 不可能同時為假（至少有一端必為真）</strong>！就像多米諾骨牌一樣，只要嚴格「強開頭、強結尾、中間強弱交替」，整條推演就滴水不漏。
        </p>
      </section>

      {/* 3. 四大進階形態 */}
      <section className="paper-card" style={{ padding: '0.9rem 1rem' }}>
        <h2 className="card-heading" style={{ fontSize: '0.98rem', marginBottom: '0.5rem' }}>
          <Layers size={17} /> 三、四大 AIC 高階形態速查
        </h2>
        <div className="aic-forms-grid">
          <div className="aic-form-item">
            <strong>AIC Type 1（首尾同數）</strong>
            <span>兩端都是同一個數字 d，刪除同時看見兩端的所有外部 d。</span>
          </div>
          <div className="aic-form-item">
            <strong>AIC Type 2（首尾異數互見）</strong>
            <span>兩端是 (a)格1 與 (b)格2 且互見：直接刪對方的候選數；若同格則刪其餘數。</span>
          </div>
          <div className="aic-form-item">
            <strong>Continuous Loop（連續環）</strong>
            <span>首尾再用弱鏈接起來成環，環上所有弱鏈升格為強鏈，一擊掃蕩多處！</span>
          </div>
          <div className="aic-form-item">
            <strong>Grouped AIC（群組鏈）</strong>
            <span>同宮同行／同列的 2～3 格打包成整體節點，突破單格限制。</span>
          </div>
        </div>
      </section>

      {/* 4. 全站技巧 AIC 家族族譜表 */}
      <section className="paper-card" style={{ padding: '0.9rem 1rem' }}>
        <h2
          id="aic-family-table-caption"
          className="card-heading"
          style={{ fontSize: '0.98rem', marginBottom: '0.55rem' }}
        >
          四、全站技巧 AIC 家族族譜（點擊可直接跳轉）
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="aic-family-table-caption"
          className="table-wrapper"
        >
          <table className="aic-table aic-family-table">
            <thead>
              <tr>
                <th>技巧名稱</th>
                <th>在 AIC 體系中的定位</th>
                <th>鏈式骨架</th>
              </tr>
            </thead>
            <tbody>
              {AIC_FAMILY_ROWS.map((row) => (
                <tr key={row.id}>
                  <th>
                    <button
                      type="button"
                      className="aic-table-jump"
                      onClick={() => handleJump(row.id)}
                    >
                      <span className="nav-num">{row.num}</span>
                      <span>{row.name}</span>
                    </button>
                  </th>
                  <td>{row.relation}</td>
                  <td>
                    <code className="aic-skeleton">{row.skeleton}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pitfall-box" style={{ marginTop: '0.7rem' }}>
          <strong>非 AIC 的三大獨立支柱：</strong>
          ① <strong>唯一性</strong>（<code>#19–#21</code> UR／BUG+1，依賴唯一解元規則）；
          ② <strong>高階魚形</strong>（<code>#13</code> 劍魚、<code>#14</code> 水母，多線交叉鎖定）；
          ③ <strong>數組集合</strong>（<code>#08–#11</code> 三／四元數組，同區鴿籠原理）。這些無法單靠一條線性 AIC 推得！
        </div>
      </section>

      {/* 5. Eureka 鏈式記法速查小抄 */}
      <section
        ref={eurekaRef}
        id="aic-eureka-section"
        className="paper-card"
        style={{ padding: '0.9rem 1rem' }}
      >
        <h2
          id="aic-eureka-table-caption"
          className="card-heading"
          style={{ fontSize: '0.98rem', marginBottom: '0.55rem' }}
        >
          五、Eureka 鏈式記法速查小抄
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="aic-eureka-table-caption"
          className="table-wrapper"
        >
          <table className="aic-table aic-eureka-table">
            <thead>
              <tr>
                <th>符號</th>
                <th>含義</th>
                <th>說明／範例</th>
              </tr>
            </thead>
            <tbody>
              {EUREKA_ROWS.map((row) => (
                <tr key={row.symbol}>
                  <th>
                    <code className="aic-skeleton">{row.symbol}</code>
                  </th>
                  <td>{row.meaning}</td>
                  <td>{row.example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="eureka-demo-box">
          <div className="eureka-demo-title">完整雙語範例拆解：</div>
          <code className="eureka-code">
            (<span className="eureka-strong">6</span>)r2c1{' '}
            <span className="eureka-strong">=</span> (6)r2c5{' '}
            <span className="eureka-weak">-</span> (6<span className="eureka-strong">=</span>8)r1c5{' '}
            <span className="eureka-weak">-</span> (8<span className="eureka-strong">=</span>7)r2c4{' '}
            <span className="eureka-arrow">=&gt;</span>{' '}
            <span className="eureka-elim">r2c1&lt;&gt;7</span>
          </code>
          <p className="eureka-demo-desc">
            中文翻譯：「若 r2c1 不是 6 → 同行強鏈逼出 r2c5=6 → 同宮排除 r1c5 的 6，雙值格逼出 r1c5=8 → 同宮排除 r2c4 的 8，雙值格逼出 r2c4=7 → 因此 r2c1 與 r2c4 必有一端分別為 6 或 7，故 r2c1 不能填 7！」
          </p>
        </div>
      </section>
    </NativeDialog>
  );
}
