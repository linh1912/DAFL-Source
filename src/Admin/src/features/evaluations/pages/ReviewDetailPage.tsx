import React, { useState } from 'react';
import { ArrowLeft, Star } from 'lucide-react';
import { Badge } from '../../../components/common/Badge';
import { EntityBreadcrumb } from '../../../components/common/EntityBreadcrumb';
import { formatDateTimeVN } from '../../../utils/formUtils';

export interface ReviewDetailRow {
  id: string;
  productId: string;
  productName?: string | null;
  userId?: string | null;
  userName?: string | null;
  rating: number;
  comment?: string | null;
  createdAt: string;
  isHidden?: boolean;
  adminReply?: string | null;
  adminRepliedAt?: string | null;
}

const fmtMoney = (n?: number | null) => `${(n ?? 0).toLocaleString('vi-VN')}₫`;
// Đợt 26 — ngày-giờ dd/mm/yyyy HH:mm (dùng sẵn formatDateTimeVN; toLocaleString cũ kèm giây).
const fmtDate = (s?: string | null) => formatDateTimeVN(s ?? '');


const Kv = ({ label, value, testid }: { label: string; value: React.ReactNode; testid?: string }) => (
  <div className="sa-promo-kv" data-testid={testid}>
    <span className="sa-promo-kv-label">{label}</span>
    <span className="sa-promo-kv-value">{value}</span>
  </div>
);

/** 5 sao Lucide (kẹp 0–5, làm tròn xuống): sao đầy fill vàng, sao rỗng viền xám. */
const reviewStars = (rating: number) => {
  const r = Math.max(0, Math.min(5, Math.floor(rating || 0)));
  return (
    <span className="sa-stars" aria-hidden="true">
      {[0, 1, 2, 3, 4].map(i => (
        <Star key={i} size={14} strokeWidth={2} color={i < r ? '#f59e0b' : '#d1d5db'} fill={i < r ? '#f59e0b' : 'none'} />
      ))}
    </span>
  );
};


// ============================================================================
// TRANG CHI TIẾT ĐÁNH GIÁ — /reviews/:id (chỉ xem + xóa)
// ============================================================================

export function ReviewDetailPage({ review, onBackToList, onDelete, onReply, onToggleVisibility }: {
  review: ReviewDetailRow;
  onBackToList: () => void;
  /** Xóa qua popup A6 (cha giữ requestDeleteReview). */
  onDelete?: (review: ReviewDetailRow) => void;
  onReply?: (review: ReviewDetailRow, reply: string) => Promise<boolean>;
  onToggleVisibility?: (review: ReviewDetailRow, nextHidden: boolean) => Promise<void>;
}) {
  const [replyText, setReplyText] = useState(review.adminReply ?? '');
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [visBusy, setVisBusy] = useState(false);

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onReply) return;
    const trimmed = replyText.trim();
    if (!trimmed) {
      setReplyError('Vui lòng nhập nội dung phản hồi.');
      return;
    }
    setReplyError(null);
    setReplyBusy(true);
    try {
      await onReply(review, trimmed);
    } finally {
      setReplyBusy(false);
    }
  };

  const handleToggleVis = async () => {
    if (!onToggleVisibility) return;
    setVisBusy(true);
    try {
      await onToggleVisibility(review, !review.isHidden);
    } finally {
      setVisBusy(false);
    }
  };

  return (
    <section className="sa-promo-page" data-testid="admin-review-detail-page">
      <EntityBreadcrumb root="Đánh giá" current={review.productName ?? 'Sản phẩm'} onBackToList={onBackToList} />
      <div className="sa-promo-page-head sa-page-sticky-head">
        <div className="sa-promo-page-head-text">
          <h2 data-testid="admin-review-detail-title">
            Đánh giá — {review.productName ?? 'Sản phẩm'}{' '}
            {review.isHidden && <Badge tone="orange" testid="admin-review-hidden-badge">Đã ẩn</Badge>}
          </h2>
          <p>{review.userName ?? '—'} · {fmtDate(review.createdAt)}</p>
        </div>
        <div className="sa-promo-page-head-actions">
          <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-review-detail-back-btn" onClick={onBackToList}>
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" /> Quay lại
          </button>
          {onToggleVisibility && (
            <button
              type="button"
              className="sa-btn sa-btn-ghost"
              data-testid="admin-review-visibility-btn"
              disabled={visBusy}
              onClick={() => void handleToggleVis()}
            >
              {visBusy ? 'Đang cập nhật...' : (review.isHidden ? 'Hiển thị lại' : 'Ẩn đánh giá')}
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              className="sa-btn sa-btn-danger"
              data-testid="admin-review-delete-btn"
              onClick={() => onDelete(review)}
            >
              Xóa đánh giá
            </button>
          )}
        </div>
      </div>

      <div className="sa-list-card sa-promo-detail-card" data-testid="admin-review-detail-info">
        <h3>Chi tiết đánh giá</h3>
        <Kv label="Sản phẩm" value={review.productName ?? '—'} />
        <Kv label="Khách hàng" value={review.userName ?? '—'} />
        <Kv label="Số sao" value={<span>{reviewStars(review.rating)} ({review.rating}/5)</span>} />
        <Kv label="Nội dung" value={review.comment ?? '—'} />
        <Kv label="Trạng thái" value={<Badge tone={review.isHidden ? 'orange' : 'green'}>{review.isHidden ? 'Đã ẩn (kiểm duyệt)' : 'Đang hiển thị'}</Badge>} />
        <Kv label="Ngày tạo" value={fmtDate(review.createdAt)} />
        {review.adminReply && (
          <Kv label="Phản hồi của DAFL" value={<span>{review.adminReply}{review.adminRepliedAt ? ` (${fmtDate(review.adminRepliedAt)})` : ''}</span>} />
        )}
      </div>

      {onReply && (
        <div className="sa-list-card sa-promo-detail-card" style={{ marginTop: 16 }} data-testid="admin-review-reply-card">
          <h3>Phản hồi đánh giá</h3>
          <form onSubmit={e => void handleReplySubmit(e)}>
            <label className="sa-entity-field">
              <span>Nội dung phản hồi tới khách hàng</span>
              <textarea
                className="sa-input"
                rows={3}
                maxLength={1000}
                placeholder="Cảm ơn bạn đã tin dùng sản phẩm của DAFL..."
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                data-testid="admin-review-reply-input"
              />
            </label>
            {replyError && <p className="sa-error">{replyError}</p>}
            <div className="sa-entity-panel-actions" style={{ justifyContent: 'flex-start', marginTop: 10 }}>
              <button type="submit" className="sa-btn" disabled={replyBusy} data-testid="admin-review-reply-submit-btn">
                {replyBusy ? 'Đang gửi...' : (review.adminReply ? 'Cập nhật phản hồi' : 'Gửi phản hồi')}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}