import React from 'react';
import { Star, X } from 'lucide-react';
import { fmtDateShort, fmtTimeShort } from '../../utils/adminFormatters';

export const DateCell = ({ value }: { value?: string | null }) => {
  if (!value) return <>—</>;
  const t = fmtTimeShort(value);
  return (
    <span className="sa-date-cell">
      <span>{fmtDateShort(value)}</span>
      {t && <small>{t}</small>}
    </span>
  );
};

export const TableSkeleton = () => (
  <div className="sa-skeleton-table" aria-busy="true" aria-label="Đang tải dữ liệu">
    {[0, 1, 2, 3, 4].map(i => <div key={i} className="sa-skeleton-row" />)}
  </div>
);

export const ReviewStars = ({ rating }: { rating: number }) => {
  const r = Math.max(0, Math.min(5, Math.floor(rating || 0)));
  return (
    <span className="sa-stars" aria-hidden="true">
      {[0, 1, 2, 3, 4].map(i => (
        <Star key={i} size={14} strokeWidth={2} color={i < r ? '#f59e0b' : '#d1d5db'} fill={i < r ? '#f59e0b' : 'none'} />
      ))}
    </span>
  );
};

export function SparkModal({ title, onClose, children, footer, testid, hideFooter }: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  testid?: string;
  hideFooter?: boolean;
}) {
  return (
    <div className="sa-modal-overlay" onClick={onClose}>
      <div className="sa-modal" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()} data-testid={testid}>
        <div className="sa-modal-head">
          <h3>{title}</h3>
          <button type="button" className="sa-modal-close" onClick={onClose} aria-label="Đóng"><X size={18} strokeWidth={2} /></button>
        </div>
        <div className="sa-modal-body">{children}</div>
        {!hideFooter && (
          <div className="sa-modal-foot">
            <button type="button" className="sa-btn sa-btn-ghost" onClick={onClose}>Đóng</button>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export const KvRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="sa-kv"><span>{label}</span><div>{value}</div></div>
);
