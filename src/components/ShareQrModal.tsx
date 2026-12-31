import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Share2 } from 'lucide-react';
import { APP_ATTRIBUTION, APP_TITLE } from '../config/cloud';
import { NativeDialog } from './NativeDialog';

interface ShareQrModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShareQrModal({ open, onClose }: ShareQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [includeCurrentPage, setIncludeCurrentPage] = useState(false);

  useEffect(() => {
    if (open) {
      setIncludeCurrentPage(false);
      setCopied(false);
    }
  }, [open]);

  const canonicalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  const currentPageUrl =
    typeof window !== 'undefined' ? window.location.href : '';
  const hasSpecificTarget = Boolean(
    typeof window !== 'undefined' && (window.location.search || window.location.hash)
  );
  const shareUrl =
    includeCurrentPage && hasSpecificTarget ? currentPageUrl : canonicalUrl;

  useEffect(() => {
    if (!open || !shareUrl) return;
    QRCode.toDataURL(shareUrl, {
      width: 360,
      margin: 2,
      color: { dark: '#1F5C6E', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [open, shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        // ignore
      }
    }
  };

  const handleDownloadCard = async () => {
    if (!qrDataUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Warm paper card background
    ctx.fillStyle = '#F8F4EC';
    ctx.fillRect(0, 0, 720, 900);

    // Outer frame
    ctx.strokeStyle = '#1F5C6E';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, 672, 852);

    // Title
    ctx.fillStyle = '#1F5C6E';
    ctx.font = 'bold 34px "Noto Serif TC", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('數獨解題學院', 360, 108);

    ctx.fillStyle = '#665D50';
    ctx.font = '20px "Noto Sans TC", sans-serif';
    ctx.fillText('Sudoku Academy · 30 種大師級技巧動態圖解', 360, 150);

    // White box for QR
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(140, 195, 440, 440);
    ctx.strokeStyle = '#DDD3C2';
    ctx.lineWidth = 2;
    ctx.strokeRect(140, 195, 440, 440);

    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('QR load failed'));
      img.src = qrDataUrl;
    });
    ctx.drawImage(img, 165, 220, 390, 390);

    // URL
    ctx.fillStyle = '#26231E';
    ctx.font = '17px ui-monospace, Consolas, monospace';
    const shortUrl = shareUrl.length > 52 ? shareUrl.slice(0, 49) + '…' : shareUrl;
    ctx.fillText(shortUrl, 360, 695);

    // Hint
    ctx.fillStyle = '#C87D1A';
    ctx.font = 'bold 20px "Noto Sans TC", sans-serif';
    ctx.fillText('掃描 QR Code 立即開啟互動教學', 360, 750);

    // Attribution
    ctx.fillStyle = '#665D50';
    ctx.font = '18px "Noto Sans TC", sans-serif';
    ctx.fillText(APP_ATTRIBUTION, 360, 825);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'sudoku-academy-qr-card.png';
    a.click();
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: APP_TITLE,
        text: '7 大分類、30 種由淺至深的數獨解題技巧動態圖解與互動練習！',
        url: shareUrl,
      });
    } catch {
      // user cancelled
    }
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title="分享數獨解題學院 QR Code"
      titleId="share-qr-title"
      narrow
      footer={
        <button type="button" className="btn" onClick={onClose}>
          關閉
        </button>
      }
    >
      {hasSpecificTarget && (
        <div
          className="puzzle-pills"
          role="group"
          aria-label="選擇分享網址範圍"
          style={{ justifyContent: 'center' }}
        >
          <button
            type="button"
            className={`pill-btn ${!includeCurrentPage ? 'active' : ''}`}
            onClick={() => setIncludeCurrentPage(false)}
          >
            分享學院首頁網址
          </button>
          <button
            type="button"
            className={`pill-btn ${includeCurrentPage ? 'active' : ''}`}
            onClick={() => setIncludeCurrentPage(true)}
          >
            分享目前技巧／例題
          </button>
        </div>
      )}

      <div className="qr-preview-box">
        {qrDataUrl ? (
          <img src={qrDataUrl} alt="數獨解題學院網址 QR Code" />
        ) : (
          <div style={{ width: 220, height: 220, display: 'grid', placeItems: 'center' }}>
            產生中…
          </div>
        )}
        <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1F5C6E' }}>{APP_TITLE}</div>
        <div
          style={{
            fontSize: '0.74rem',
            fontFamily: 'var(--font-mono)',
            wordBreak: 'break-all',
            textAlign: 'center',
            color: '#665D50',
          }}
        >
          {shareUrl}
        </div>
      </div>

      <div className="player-controls" style={{ justifyContent: 'center' }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={handleCopy}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? '已複製網址' : '複製網址'}
        </button>
        <button type="button" className="btn btn-sm" onClick={handleDownloadCard} disabled={!qrDataUrl}>
          <Download size={14} /> 下載 PNG 圖卡
        </button>
        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
          <button type="button" className="btn btn-sm" onClick={handleNativeShare}>
            <Share2 size={14} /> 原生分享
          </button>
        )}
      </div>
    </NativeDialog>
  );
}
