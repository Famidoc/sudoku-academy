import { useRef, useState } from 'react';
import { Cloud, Download, KeyRound, RefreshCw, Upload } from 'lucide-react';
import type { CustomPuzzleItem } from '../engine/types';
import {
  getAdminPin,
  getGasUrl,
  getLastSync,
  setAdminPin,
  setGasUrl,
  verifyCloudPin,
} from '../services/storage';
import { NativeDialog } from './NativeDialog';

interface CloudSyncModalProps {
  open: boolean;
  onClose: () => void;
  customPuzzles: CustomPuzzleItem[];
  onSyncNow: () => Promise<{ ok: boolean; message: string }>;
  onImportJson: (items: CustomPuzzleItem[]) => void;
}

export function CloudSyncModal({
  open,
  onClose,
  customPuzzles,
  onSyncNow,
  onImportJson,
}: CloudSyncModalProps) {
  const [url, setUrl] = useState(() => getGasUrl());
  const [pin, setPin] = useState(() => getAdminPin());
  const [status, setStatus] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveAndVerify = async () => {
    setGasUrl(url);
    setAdminPin(pin);
    if (!url.trim()) {
      setUrl(getGasUrl());
      setStatus({ kind: 'info', text: '已恢復使用預設公開雲端網址。' });
      return;
    }
    if (!pin.trim()) {
      setStatus({ kind: 'info', text: '已儲存雲端網址（未輸入管理口令，可公開讀取雲端題庫）。' });
      return;
    }
    setBusy(true);
    const res = await verifyCloudPin(pin.trim(), url.trim());
    setBusy(false);
    if (res.ok) {
      setStatus({ kind: 'ok', text: '管理口令驗證成功！已記住於本機，之後新增／刪除雲端題例免重輸。' });
    } else {
      setStatus({ kind: 'err', text: res.message || '管理口令錯誤，請重新確認。' });
    }
  };

  const handleSync = async () => {
    setGasUrl(url);
    setBusy(true);
    const res = await onSyncNow();
    setBusy(false);
    setStatus({ kind: res.ok ? 'ok' : 'err', text: res.message });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(customPuzzles, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `sudoku-academy-custom-puzzles-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error('JSON 必須為陣列格式');
      onImportJson(parsed);
      setStatus({ kind: 'ok', text: `已匯入 ${parsed.length} 筆自訂題例至本機！` });
    } catch (err) {
      setStatus({
        kind: 'err',
        text: `匯入失敗：${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      e.target.value = '';
    }
  };

  const lastSync = getLastSync();

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title="雲端同步與題庫備份設定"
      titleId="cloud-sync-title"
      narrow
      footer={
        <button type="button" className="btn" onClick={onClose}>
          完成
        </button>
      }
    >
      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
        本平台已自動連線公開題庫，開啟即可瀏覽所有內建與雲端題例；您可隨時同步最新題庫，或透過 JSON 備份本機自訂題例。
      </p>

      <div className="player-controls">
        <button type="button" className="btn btn-primary btn-sm" disabled={busy || !url.trim()} onClick={handleSync}>
          <RefreshCw size={14} /> 立即同步雲端
        </button>
      </div>

      {lastSync && (
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          上次同步：{new Date(lastSync).toLocaleString('zh-TW')}
        </div>
      )}

      {status && (
        <div className={`feedback-banner ${status.kind}`} role="status">
          {status.text}
        </div>
      )}

      <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '0.25rem 0' }} />

      <div className="field">
        <label>本機備份（JSON 匯出／匯入，目前共 {customPuzzles.length} 筆自訂題例）</label>
        <div className="player-controls">
          <button type="button" className="btn btn-sm" onClick={handleExport}>
            <Download size={14} /> 匯出 JSON
          </button>
          <button type="button" className="btn btn-sm" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> 匯入 JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={handleImportFile}
          />
        </div>
      </div>

      <details className="meta-details">
        <summary>版主進階管理設定（管理口令與雲端網址）</summary>
        <div
          className="meta-details-body"
          style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingTop: '0.75rem' }}
        >
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            採用「<strong>公開讀取＋管理口令寫入</strong>」機制：新增／刪除雲端題例與設定平台連結時需驗證管理口令，口令僅儲存於 Google Apps Script 後端，不會出現在網頁原始碼中。
          </p>

          <div className="field">
            <label htmlFor="gas-url-input">
              <Cloud size={13} style={{ verticalAlign: 'middle' }} /> Google Apps Script 網頁應用程式網址
            </label>
            <input
              id="gas-url-input"
              className="input"
              placeholder="https://script.google.com/macros/s/.../exec"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="admin-pin-input">
              <KeyRound size={13} style={{ verticalAlign: 'middle' }} /> 管理口令（驗證成功後僅記於本機）
            </label>
            <input
              id="admin-pin-input"
              type="password"
              className="input"
              placeholder="輸入雲端寫入管理口令"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
          </div>

          <div className="player-controls">
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={handleSaveAndVerify}>
              儲存並驗證口令
            </button>
          </div>
        </div>
      </details>
    </NativeDialog>
  );
}
