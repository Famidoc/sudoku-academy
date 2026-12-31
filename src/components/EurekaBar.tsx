import { useState } from 'react';
import { Check, Copy, HelpCircle } from 'lucide-react';

interface EurekaBarProps {
  eureka: string;
  onOpenGuide: () => void;
}

function renderChainSegment(segment: string, keyPrefix: string) {
  // Tokenize parentheses, '=', '-', and grouped cell tokens like r1c78 / r123c7
  const parts = segment.split(/([=-]|r\d+c\d+)/g);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part === '=') {
      return (
        <span key={`${keyPrefix}-${idx}`} className="eureka-strong">
          =
        </span>
      );
    }
    if (part === '-') {
      return (
        <span key={`${keyPrefix}-${idx}`} className="eureka-weak">
          -
        </span>
      );
    }
    const isGrouped = /^r\d{2,}c\d+$/.test(part) || /^r\d+c\d{2,}$/.test(part);
    if (isGrouped) {
      return (
        <span key={`${keyPrefix}-${idx}`} className="eureka-group">
          {part}
        </span>
      );
    }
    return <span key={`${keyPrefix}-${idx}`}>{part}</span>;
  });
}

export function EurekaBar({ eureka, onOpenGuide }: EurekaBarProps) {
  const [copied, setCopied] = useState(false);

  const [chainPart, elimPart] = eureka.split('=>').map((s) => s.trim());

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(eureka);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="eureka-bar" role="region" aria-label="Eureka 標準鏈式記法">
      <div className="eureka-head">
        <span className="eureka-label">Eureka 鏈式記法</span>
        <div className="eureka-actions">
          <button
            type="button"
            className="eureka-icon-btn"
            onClick={handleCopy}
            title="複製 Eureka 記法"
            aria-label="複製 Eureka 記法"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? '已複製' : '複製'}</span>
          </button>
          <button
            type="button"
            className="eureka-icon-btn"
            onClick={onOpenGuide}
            title="查看 Eureka 記法速查表"
            aria-label="查看 Eureka 記法速查表"
          >
            <HelpCircle size={13} />
            <span>速查</span>
          </button>
        </div>
      </div>
      <code className="eureka-code">
        {renderChainSegment(chainPart, 'ch')}
        {elimPart && (
          <>
            {' '}
            <span className="eureka-arrow">=&gt;</span>{' '}
            <span className="eureka-elim">{elimPart}</span>
          </>
        )}
      </code>
    </div>
  );
}
