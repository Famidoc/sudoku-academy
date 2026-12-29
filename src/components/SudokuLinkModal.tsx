import { useEffect, useState } from 'react';
import { ExternalLink, KeyRound, Link2, Trash2 } from 'lucide-react';
import { getAdminPin, getGasUrl, normalizeExternalUrl } from '../services/storage';
import { NativeDialog } from './NativeDialog';

interface SudokuLinkModalProps {
  open: boolean;
  onClose: () => void;
  puzzleId: string;
  puzzleTitle: string;
  techniqueName: string;
  currentUrl: string;
  isLocalOnlyPuzzle: boolean;
  onSaveLink: (
    puzzleId: string,
    sudokuUrl: string,
    pinOverride?: string
  ) => Promise<{ ok: boolean; message?: string }>;
  onNeedCloudConfig: () => void;
}

export function SudokuLinkModal({
  open,
  onClose,
  puzzleId,
  puzzleTitle,
  techniqueName,
  currentUrl,
  isLocalOnlyPuzzle,
  onSaveLink,
  onNeedCloudConfig,
}: SudokuLinkModalProps) {
  const [urlInput, setUrlInput] = useState(currentUrl);
  const [pinInput, setPinInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (open) {
      setUrlInput(currentUrl);
      setPinInput('');
      setStatus(null);
    }
  }, [open, puzzleId, currentUrl]);

  const hasGasUrl = Boolean(getGasUrl());
  const needsPinInput = !isLocalOnlyPuzzle && hasGasUrl && !getAdminPin();
  const normalizedPreview = normalizeExternalUrl(urlInput);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const normalized = normalizeExternalUrl(urlInput);
    if (normalized === null) {
      setStatus({
        kind: 'err',
        text: '網址格式不正確，請輸入以 https:// 或 http:// 開頭的完整網址（或留空以清除連結）。',
      });
      return;
    }

    if (!isLocalOnlyPuzzle) {
      if (!hasGasUrl) {
        onNeedCloudConfig();
        return;
      }
      const effectivePin = pinInput.trim() || getAdminPin();
      if (!effectivePin) {
        setStatus({
          kind: 'err',
          text: '請輸入版主管理口令以將連結同步至雲端。',
        });
        return;
      }
    }

    setSaving(true);
    setStatus(null);
    const res = await onSaveLink(puzzleId, normalized, pinInput.trim() || undefined);
    setSaving(false);
    if (res.ok) {
      onClose();
    } else {
      setStatus({ kind: 'err', text: res.message || '儲存失敗，請稍後再試。' });
    }
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title={currentUrl ? '編輯數獨共享平台連結' : '設定數獨共享平台連結'}
      titleId="sudoku-link-modal-title"
      narrow
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving || (!isLocalOnlyPuzzle && !hasGasUrl)}
            onClick={() => handleSave()}
          >
            {saving ? '儲存中…' : isLocalOnlyPuzzle ? '儲存於本機' : '儲存並同步雲端'}
          </button>
        </>
      }
    >
      <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
        對象：<strong>{techniqueName}</strong> · <strong>{puzzleTitle}</strong>
      </p>

      <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
        {isLocalOnlyPuzzle
          ? '此為僅存本機的自訂題例，設定後的連結會儲存在此裝置的瀏覽器中。'
          : '設定後會同步至雲端（公開讀取＋管理口令寫入），所有造訪數獨解題學院的學習者都能一鍵前往數獨共享平台挑戰該題。'}
      </p>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
        <div className="field">
          <label htmlFor="sudoku-link-url-input">
            <Link2 size={13} style={{ verticalAlign: 'middle' }} /> 數獨共享平台該題網址（留空可清除）
          </label>
          <input
            id="sudoku-link-url-input"
            type="url"
            className="input"
            placeholder="https://famidoc.github.io/sudoku/sudoku.html?id=..."
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              setStatus(null);
            }}
            autoFocus
          />
        </div>

        {(normalizedPreview || urlInput.trim()) && (
          <div className="player-controls">
            {normalizedPreview && (
              <a
                href={normalizedPreview}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={14} /> 測試開啟
              </a>
            )}
            {urlInput.trim() && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  setUrlInput('');
                  setStatus(null);
                }}
              >
                <Trash2 size={14} /> 清除連結
              </button>
            )}
          </div>
        )}

        {!isLocalOnlyPuzzle && !hasGasUrl && (
          <div className="feedback-banner err" role="status">
            尚未設定 GAS 雲端網址。
            <div style={{ marginTop: '0.45rem' }}>
              <button type="button" className="btn btn-sm" onClick={onNeedCloudConfig}>
                前往雲端同步設定
              </button>
            </div>
          </div>
        )}

        {needsPinInput && (
          <div className="field">
            <label htmlFor="sudoku-link-pin-input">
              <KeyRound size={13} style={{ verticalAlign: 'middle' }} /> 版主管理口令（驗證成功後將記於本機）
            </label>
            <input
              id="sudoku-link-pin-input"
              type="password"
              className="input"
              placeholder="輸入雲端寫入管理口令"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setStatus(null);
              }}
            />
          </div>
        )}
      </form>

      {status && (
        <div className={`feedback-banner ${status.kind}`} role="status">
          {status.text}
        </div>
      )}
    </NativeDialog>
  );
}
