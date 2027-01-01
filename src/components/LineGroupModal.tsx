import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { LINE_GROUP_URL } from '../config/cloud';
import { NativeDialog } from './NativeDialog';

export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const uaData = (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData;
  if (typeof uaData?.mobile === 'boolean') return uaData.mobile;
  const ua = navigator.userAgent || '';
  if (/Android|iPhone|iPod|Windows Phone|IEMobile|Opera Mini|Mobile/i.test(ua)) return true;
  if (/iPad/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)) return true;
  return false;
}

interface LineGroupModalProps {
  open: boolean;
  onClose: () => void;
}

export function LineGroupModal({ open, onClose }: LineGroupModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    QRCode.toDataURL(LINE_GROUP_URL, {
      width: 360,
      margin: 2,
      color: { dark: '#007A00', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [open]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(LINE_GROUP_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = LINE_GROUP_URL;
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

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title="加入 LINE 討論群組"
      titleId="line-group-modal-title"
      narrow
      footer={
        <button type="button" className="btn" onClick={onClose}>
          關閉
        </button>
      }
    >
      <div className="qr-preview-box">
        {qrDataUrl ? (
          <img src={qrDataUrl} alt="LINE 討論群組 QR Code" />
        ) : (
          <div style={{ width: 220, height: 220, display: 'grid', placeItems: 'center' }}>
            產生中…
          </div>
        )}
        <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#008200' }}>
          數獨交流 LINE 討論群組
        </div>
        <div
          style={{
            fontSize: '0.74rem',
            fontFamily: 'var(--font-mono)',
            wordBreak: 'break-all',
            textAlign: 'center',
            color: '#665D50',
          }}
        >
          {LINE_GROUP_URL}
        </div>
      </div>

      <p className="line-modal-tip">
        💻 電腦版 LINE 無法直接透過瀏覽器加入群組。請用手機開啟 LINE 掃描上方 QR Code 即可加入（加入後電腦版 LINE 會自動同步群組）；若手機不在手邊，可先複製連結貼到電腦版 LINE 的「Keep 筆記」，之後在手機點擊加入。
      </p>

      <div className="player-controls" style={{ justifyContent: 'center' }}>
        <button type="button" className="btn btn-line-solid btn-sm" onClick={handleCopy}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? '已複製連結' : '複製邀請連結'}
        </button>
        <a
          href={LINE_GROUP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-sm"
          style={{ textDecoration: 'none' }}
        >
          <ExternalLink size={14} /> 直接開啟 LINE
        </a>
      </div>
    </NativeDialog>
  );
}
