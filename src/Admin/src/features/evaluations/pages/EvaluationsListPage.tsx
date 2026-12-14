import React from 'react';
import { Eye, Trash2 } from 'lucide-react';
import { PageToolbar } from '../../../components/common/PageToolbar';
import { EmptyState } from '../../../components/common/EmptyState';
import { Pagination } from '../../../components/common/Pagination';
import { Badge } from '../../../components/common/Badge';
import { DateCell, ReviewStars, TableSkeleton } from '../../../components/common/AdminUiPrimitives';
import { PAGE_SIZE, shortComment } from '../../../utils/adminFormatters';
import type { AdminReview } from '../../../utils/adminTypes';

export function EvaluationsListPage({
  reviews,
  reviewsLoading,
  reviewsError,
  reviewsHasFilter,
  reviewSearch,
  setReviewSearch,
  setReviewSearchDebounced,
  reviewRatingFilter,
  setReviewRatingFilter,
  reviewsPage,
  reviewsTotalPages,
  reviewsTotalForPager,
  goReviewsPage,
  resetReviews,
  canDetail,
  canDelete,
  onOpenReviewDetail,
  onDeleteReview,
}: {
  reviews: AdminReview[];
  reviewsLoading: boolean;
  reviewsError: string | null;
  reviewsHasFilter: boolean;
  reviewSearch: string;
  setReviewSearch: (v: string) => void;
  setReviewSearchDebounced: (v: string) => void;
  reviewRatingFilter: string;
  setReviewRatingFilter: (v: string) => void;
  reviewsPage: number;
  reviewsTotalPages: number;
  reviewsTotalForPager: number;
  goReviewsPage: (p: number) => void;
  resetReviews: () => void;
  canDetail: boolean;
  canDelete: boolean;
  onOpenReviewDetail: (r: AdminReview) => void;
  onDeleteReview: (r: AdminReview) => void;
}) {
  return (
    <section className="sa-list-section" data-testid="admin-reviews-section">
      <div className="sa-list-card">
        <PageToolbar
          testidPrefix="reviews"
          searchValue={reviewSearch}
          onSearchChange={setReviewSearch}
          searchPlaceholder="Tìm tên sản phẩm, khách hàng, nội dung..."
          onReset={resetReviews}
          showSearchClear
          onClearSearch={() => { setReviewSearch(''); setReviewSearchDebounced(''); }}
          resetDisabled={!reviewSearch.trim() && !reviewRatingFilter}
          filters={(
            <select className={`sa-input sa-filter-select${reviewRatingFilter === '' ? ' sa-filter-select--placeholder' : ''}`} value={reviewRatingFilter} onChange={e => setReviewRatingFilter(e.target.value)} data-testid="admin-review-rating-filter" aria-label="Lọc theo số sao">
              <option value="">Số sao</option>
              <option value="5">5 sao</option>
              <option value="4">4 sao</option>
              <option value="3">3 sao</option>
              <option value="2">2 sao</option>
              <option value="1">1 sao</option>
            </select>
          )}
        />
        {reviewsLoading ? (
          <TableSkeleton />
        ) : reviewsError ? (
          <p className="sa-error">{reviewsError}</p>
        ) : reviews.length === 0 ? (
          <EmptyState
            title={reviewsHasFilter ? 'Không tìm thấy đánh giá' : 'Chưa có đánh giá nào'}
            desc={reviewsHasFilter ? 'Thử đổi từ khóa hoặc bộ lọc khác.' : 'Đánh giá của khách hàng sẽ hiển thị tại đây.'}
            action={reviewsHasFilter ? (
              <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-reviews-clear-filters-btn" onClick={resetReviews}>
                Xóa bộ lọc
              </button>
            ) : undefined}
          />
        ) : (
          <div className="sa-table-wrap">
            <table>
              <thead><tr><th>STT</th><th>Sản phẩm</th><th>Khách hàng</th><th>Sao</th><th>Nội dung</th><th>Ngày</th><th>Thao tác</th></tr></thead>
              <tbody>
                {reviews.map((r, idx) => (
                  <tr key={r.id} onClick={() => { if (canDetail) onOpenReviewDetail(r); }} style={canDetail ? { cursor: 'pointer' } : undefined} data-testid={`admin-review-row-${r.id}`}>
                    <td>{(reviewsPage - 1) * PAGE_SIZE + idx + 1}</td>
                    <td><strong className="sa-cell-clamp">{r.productName ?? '—'}</strong></td>
                    <td>{r.userName ?? '—'}</td>
                    <td><span aria-label={`${r.rating} trên 5 sao`}><ReviewStars rating={r.rating} /> ({r.rating}/5)</span></td>
                    <td>
                      <span className="sa-cell-clamp">{shortComment(r.comment)}</span>
                      {r.isHidden && <Badge tone="orange">Đã ẩn</Badge>}
                      {r.adminReply && <Badge tone="green">Đã phản hồi</Badge>}
                    </td>
                    <td><DateCell value={r.createdAt} /></td>
                    <td className="sa-actions" onClick={e => e.stopPropagation()}>
                      {canDetail && (
                        <button type="button" className="sa-icon-btn" title="Xem chi tiết đánh giá" aria-label={`Xem đánh giá của ${r.userName ?? 'khách hàng'}`} onClick={() => onOpenReviewDetail(r)}><Eye size={16} strokeWidth={2} /></button>
                      )}
                      {canDelete && (
                        <button type="button" className="sa-icon-btn sa-icon-danger" title="Xóa đánh giá" aria-label={`Xóa đánh giá của ${r.userName ?? 'khách hàng'}`} onClick={() => onDeleteReview(r)}><Trash2 size={16} strokeWidth={2} /></button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {reviews.length > 0 && (
          <Pagination page={reviewsPage} totalPages={reviewsTotalPages} total={reviewsTotalForPager} pageSize={PAGE_SIZE} testid="admin-reviews-pagination" onPage={goReviewsPage} />
        )}
      </div>
    </section>
  );
}
