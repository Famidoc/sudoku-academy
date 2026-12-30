import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Cloud, HardDrive, ShieldCheck } from 'lucide-react';
import { TECHNIQUE_DOC_MAP } from '../data/techniques';
import { TECHNIQUE_SHORT_NAMES, type CustomPuzzleItem, type TechniqueId, type VerificationResult } from '../engine/types';
import { verifyForTechnique } from '../engine/verifier';
import { boardToString, parsePuzzle81 } from '../engine/board';
import { getAdminPin, getGasUrl } from '../services/storage';
import { NativeDialog } from './NativeDialog';
import { SudokuBoard } from './SudokuBoard';

interface AddPuzzleModalProps {
  open: boolean;
  onClose: () => void;
  techniqueId: TechniqueId;
  onSave: (item: CustomPuzzleItem, toCloud: boolean) => Promise<{ ok: boolean; message?: string }>;
  onSwitchTechnique: (id: TechniqueId) => void;
  onNeedPinConfig: () => void;
}

export function AddPuzzleModal({
  open,
  onClose,
  techniqueId,
  onSave,
  onSwitchTechnique,
  onNeedPinConfig,
}: AddPuzzleModalProps) {
  const doc = TECHNIQUE_DOC_MAP[techniqueId];
  const [inputMode, setInputMode] = useState<'text' | 'grid'>('text');
  const [rawText, setRawText] = useState('');
  const [grid, setGrid] = useState<string[]>(() => new Array(81).fill(''));
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (open) {
      setResult(null);
      setSaveMsg(null);
    }
  }, [open, techniqueId]);

  const syncTextToGrid = (txt: string) => {
    const cleaned = txt.replace(/[\s|_+,-]/g, '').replace(/\./g, '0');
    if (cleaned.length === 81 && /^[0-9]{81}$/.test(cleaned)) {
      setGrid(Array.from(cleaned, (ch) => (ch === '0' ? '' : ch)));
    }
  };

  const handleTextChange = (val: string) => {
    setRawText(val);
    setResult(null);
    setSaveMsg(null);
    syncTextToGrid(val);
  };

  const handleGridCell = (idx: number, val: string) => {
    const digit = val.replace(/[^1-9]/g, '').slice(-1);
    const next = grid.slice();
    next[idx] = digit;
    setGrid(next);
    setRawText(next.map((c) => c || '0').join(''));
    setResult(null);
    setSaveMsg(null);
  };

  const handleVerify = () => {
    setSaveMsg(null);
    const v = verifyForTechnique(rawText, techniqueId);
    setResult(v);
  };

  const handleSave = async (toCloud: boolean) => {
    if (!result?.ok || !result.data) return;
    if (toCloud) {
      if (!getGasUrl()) {
        onNeedPinConfig();
        return;
      }
      if (!getAdminPin()) {
        setSaveMsg({
          ok: false,
          text: '請先在右上角「雲端設定」輸入管理口令後，再儲存到雲端（或先點「僅存本機」）。',
        });
        return;
      }
    }
    setSaving(true);
    setSaveMsg(null);
    const now = new Date().toISOString();
    const cleanBoard = parsePuzzle81(result.data.puzzle81);
    const item: CustomPuzzleItem = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      techniqueId,
      title: title.trim() || `自訂 ${doc.nameZh} 題例`,
      puzzle81: cleanBoard ? boardToString(cleanBoard) : result.data.puzzle81,
      solution81: result.data.solution81,
      notes: notes.trim() || result.data.triggerStep.summary,
      createdAt: now,
      updatedAt: now,
      source: toCloud ? 'cloud' : 'local',
    };
    const res = await onSave(item, toCloud);
    setSaving(false);
    if (res.ok) {
      setRawText('');
      setGrid(new Array(81).fill(''));
      setTitle('');
      setNotes('');
      setResult(null);
      onClose();
    } else {
      setSaveMsg({ ok: false, text: res.message || '儲存失敗，請稍後再試。' });
    }
  };

  const suggested = result?.suggestedTechniqueId;

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title={`新增自訂題例：${doc.nameZh}（嚴格驗證模式）`}
      titleId="add-puzzle-title"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="btn"
            disabled={!result?.ok || saving}
            onClick={() => handleSave(false)}
          >
            <HardDrive size={15} /> 僅存本機
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!result?.ok || saving}
            onClick={() => handleSave(true)}
          >
            <Cloud size={15} /> {saving ? '同步中…' : '同步儲存到雲端'}
          </button>
        </>
      }
    >
      <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
        為確保教學題庫 100% 純度，只有通過「① 唯一解、② 低階技巧必卡關、③ 卡關處精確觸發<strong>{doc.nameZh}</strong>」的題目才能收錄。
      </p>

      <div className="puzzle-pills">
        <button
          type="button"
          className={`pill-btn ${inputMode === 'text' ? 'active' : ''}`}
          onClick={() => setInputMode('text')}
        >
          貼上 81 碼字串
        </button>
        <button
          type="button"
          className={`pill-btn ${inputMode === 'grid' ? 'active' : ''}`}
          onClick={() => setInputMode('grid')}
        >
          點選盤面手動建題
        </button>
      </div>

      {inputMode === 'text' ? (
        <div className="field">
          <label htmlFor="puzzle81-input">81 碼數獨題目（相容 0、. 與換行格式）</label>
          <textarea
            id="puzzle81-input"
            className="textarea"
            placeholder="例如：000000000017020803003000204..."
            value={rawText}
            onChange={(e) => handleTextChange(e.target.value)}
            autoFocus
          />
        </div>
      ) : (
        <div className="field">
          <label>點擊格子輸入已知數字（1–9，留空代表空格）</label>
          <div className="mini-board" role="grid" aria-label="自訂題目小盤面">
            {grid.map((val, idx) => {
              const r = Math.floor(idx / 9);
              const c = idx % 9;
              return (
                <input
                  key={idx}
                  className={`mini-cell ${c === 2 || c === 5 ? 'br' : ''} ${r === 2 || r === 5 ? 'bb' : ''}`}
                  inputMode="numeric"
                  maxLength={1}
                  aria-label={`R${r + 1}C${c + 1}`}
                  value={val}
                  onChange={(e) => handleGridCell(idx, e.target.value)}
                />
              );
            })}
          </div>
        </div>
      )}

      <div>
        <button type="button" className="btn btn-primary" onClick={handleVerify}>
          <ShieldCheck size={16} /> 執行嚴格邏輯驗證
        </button>
      </div>

      {result && (
        <div className={`feedback-banner ${result.ok ? 'ok' : 'err'}`} role="status">
          <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>
            {result.ok ? '✅ 通過嚴格驗證！' : '❌ 未通過嚴格驗證'}
          </div>
          <div>{result.message}</div>
          {!result.ok && suggested && suggested !== techniqueId && (
            <div style={{ marginTop: '0.55rem' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  onSwitchTechnique(suggested);
                  setResult(null);
                }}
              >
                切換至「{TECHNIQUE_SHORT_NAMES[suggested]}」分頁收錄 <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      {result?.ok && result.data && (
        <>
          <div className="badges-row">
            <span className="badge badge-success">
              <CheckCircle2 size={13} /> 唯一解驗證通過
            </span>
            <span className="badge badge-success">
              <CheckCircle2 size={13} /> 前置 {result.data.priorStepsCount} 步必卡關
            </span>
            <span className="badge badge-success">
              <CheckCircle2 size={13} /> 觸發 {doc.nameZh}
            </span>
            {result.data.keyMilestones.length > 1 && (
              <span className="badge badge-amber">
                含 {result.data.keyMilestones.length} 個關鍵解點
              </span>
            )}
          </div>
          {result.data.keyMilestones.length > 1 && (
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              解點路線：
              {result.data.keyMilestones
                .map(
                  (m) =>
                    TECHNIQUE_SHORT_NAMES[m.step.techniqueId].split(' (')[0]
                )
                .join(' → ')}
            </p>
          )}

          <div className="workbench-split" style={{ alignItems: 'center' }}>
            <div style={{ maxWidth: 280, margin: '0 auto', width: '100%' }}>
              <SudokuBoard
                board={result.data.triggerStep.board}
                candidates={result.data.triggerStep.candidates}
                step={result.data.triggerStep}
                phaseLevel={3}
                ariaLabel="驗證預覽盤面"
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <div className="field">
                <label htmlFor="custom-title">題例標題（選填）</label>
                <input
                  id="custom-title"
                  className="input"
                  placeholder={`例如：實戰 ${doc.nameZh} 突破`}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="custom-notes">解題筆記（選填）</label>
                <input
                  id="custom-notes"
                  className="input"
                  placeholder={result.data.triggerStep.summary}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </div>
        </>
      )}

      {saveMsg && (
        <div className={`feedback-banner ${saveMsg.ok ? 'ok' : 'err'}`} role="status">
          {saveMsg.text}
        </div>
      )}
    </NativeDialog>
  );
}
