import { BookOpen, Cloud, Gamepad2, PlusCircle, Smartphone } from 'lucide-react';
import { NativeDialog } from './NativeDialog';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export function HelpModal({ open, onClose }: HelpModalProps) {
  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title="使用說明與操作指南"
      titleId="help-modal-title"
      footer={
        <button type="button" className="btn btn-primary" onClick={onClose}>
          開始學習
        </button>
      }
    >
      <div className="paper-card" style={{ padding: '0.85rem 1rem' }}>
        <h2 className="card-heading" style={{ fontSize: '0.96rem', marginBottom: '0.45rem' }}>
          <BookOpen size={17} /> 一、學習路線與目錄導覽
        </h2>
        <ul className="guide-list">
          <li>左側目錄將 <strong>30 種解題技巧</strong>依難度分為 <strong>7 大分類</strong>（<code>01</code> 基礎入門 → <code>30</code> 近鎖定集合），第 7 類上方亦提供「<strong>強弱鏈與 AIC 統一地圖</strong>」心法導讀，手機版可點左上角選單按鈕開啟抽屜。</li>
          <li>上方搜尋框可快速過濾中文名稱、英文名稱或編號；每頁右上角可點擊「<strong>標記已學會</strong>」追蹤個人進度（自動儲存在本機）。</li>
          <li>每種技巧分頁都包含三大教學重點：<strong>使用方法與常見誤區</strong>、<strong>如何發掘適用時機</strong>、<strong>標準解題步驟 SOP</strong>。</li>
        </ul>
      </div>

      <div className="paper-card" style={{ padding: '0.85rem 1rem' }}>
        <h2 className="card-heading" style={{ fontSize: '0.96rem', marginBottom: '0.45rem' }}>
          <Gamepad2 size={17} /> 二、雙模式工作台操作指南
        </h2>
        <ul className="guide-list">
          <li><strong>模式 A：分步動態圖解</strong> — 從無標記的「<strong>步驟 0：全盤觀察</strong>」開始，讓您先自行掃描盤面尋找突破點；再循序展開步驟 1～4（步驟 1 亮起關鍵區域／樞紐格／起點或矩形框，步驟 2 展開連線與關係，步驟 3 標示刪除／填入，步驟 4 呈現套用後成果），可切換自動播放與速度。鏈翼與 AIC 類技巧另支援「<strong>中文白話 ＋ 彩色 Eureka 鏈式記法</strong>」雙軌對照。</li>
          <li><strong>模式 B：親自互動練習</strong> — 可自由選擇「<strong>從關鍵卡關盤面挑戰</strong>」（專練本技巧）或「<strong>從 81 碼開局完整挑戰</strong>」。點擊「<strong>給一步提示</strong>」可循序取得 3 層提示，「<strong>檢查本技巧突破</strong>」會即時驗證您的填數或刪減。</li>
          <li><strong>鍵盤快捷鍵</strong>：<code>↑↓←→</code> 移動格位、<code>1–9</code> 填寫／切換候選數、<code>N</code> 切換「填數／候選數筆記」模式、<code>Backspace</code> 清除。</li>
        </ul>
      </div>

      <div className="paper-card" style={{ padding: '0.85rem 1rem' }}>
        <h2 className="card-heading" style={{ fontSize: '0.96rem', marginBottom: '0.45rem' }}>
          <PlusCircle size={17} /> 三、新增自訂題例（嚴格驗證模式）
        </h2>
        <ul className="guide-list">
          <li>點擊例題列右側「<strong>＋ 新增自訂題例</strong>」，支援貼上 81 碼字串（相容 <code>0</code>、<code>.</code> 與換行格式）或直接點選小盤面建題。</li>
          <li>系統會自動驗證：<strong>① 唯一解</strong> → <strong>② 低階技巧必定卡關</strong> → <strong>③ 卡關處精確觸發該技巧</strong>。通過後會自動產生 4 階段動態圖解並可儲存收錄。</li>
          <li>若題目只需更基礎的技巧即可解完（或實際需要別的技巧），系統會明確說明並提供「<strong>一鍵切換至建議技巧分頁</strong>」按鈕。</li>
        </ul>
      </div>

      <div className="paper-card" style={{ padding: '0.85rem 1rem' }}>
        <h2 className="card-heading" style={{ fontSize: '0.96rem', marginBottom: '0.45rem' }}>
          <Cloud size={17} /> 四、雲端同步與 <Smartphone size={15} style={{ verticalAlign: 'middle' }} /> 安裝手機 PWA
        </h2>
        <ul className="guide-list">
          <li><strong>公開讀取＋管理口令寫入</strong>：任何人開啟網址皆可瀏覽所有內建與雲端題庫；只有在第一次於新裝置「新增／刪除雲端題例」時，需到右上角「<strong>雲端同步</strong>」輸入管理口令（驗證成功後即記於該裝置，免重複輸入）。</li>
          <li>「雲端同步」視窗亦提供 <strong>JSON 匯出／匯入</strong>，方便離線備份自訂題庫。</li>
          <li><strong>安裝到手機</strong>：點擊頂部「<strong>QR 分享</strong>」，用手機掃描 QR Code 開啟正式 HTTPS 網址後，在瀏覽器選單點「<strong>加入主畫面</strong>」或「<strong>安裝應用程式</strong>」，即可像原生 App 一樣離線瀏覽與跨裝置同步！</li>
          <li><strong>與數獨共享平台雙向串連</strong>：每道內建／自訂例題上方皆可「<strong>複製本題教學連結</strong>」（貼到數獨共享平台該題）；版主亦可點擊「<strong>設定數獨平台連結</strong>」輸入管理口令同步至雲端，讓所有學習者直接從圖解跳轉去挑戰！</li>
        </ul>
      </div>
    </NativeDialog>
  );
}
