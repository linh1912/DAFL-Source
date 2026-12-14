import React from 'react';
import { PageToolbar } from '../../../components/common/PageToolbar';
import { EmptyState } from '../../../components/common/EmptyState';
import { Pagination } from '../../../components/common/Pagination';
import { Badge } from '../../../components/common/Badge';
import { TableSkeleton } from '../../../components/common/AdminUiPrimitives';
import { fmtMoney, PAGE_SIZE, RETURN_STATUS_LABELS, returnStatusTone } from '../../../utils/adminFormatters';
import type { ReturnReq } from '../../../utils/adminTypes';

export function ReturnsListPage({
  returnsList,
  filteredReturns,
  returnsPaging,
  returnsLoading,
  returnsError,
  returnsHasFilter,
  returnSearch,
  setReturnSearch,
  setReturnSearchDebounced,
  returnStatusFilter,
  setReturnStatusFilter,
  setReturnsPage,
  resetReturns,
  canDetail,
  canEdit,
  onOpenReturnDetail,
  onOpenRecordRefund,
}: {
  returnsList: ReturnReq[];
  filteredReturns: ReturnReq[];
  returnsPaging: { totalPages: number; safePage: number; paged: ReturnReq[] };
  returnsLoading: boolean;
  returnsError: string | null;
  returnsHasFilter: boolean;
  returnSearch: string;
  setReturnSearch: (v: string) => void;
  setReturnSearchDebounced: (v: string) => void;
  returnStatusFilter: string;
  setReturnStatusFilter: (v: string) => void;
  setReturnsPage: (p: number) => void;
  resetReturns: () => void;
  canDetail: boolean;
  canEdit: boolean;
  onOpenReturnDetail: (r: ReturnReq) => void;
  onOpenRecordRefund: (r: ReturnReq) => void;
}) {
  return (
    <section className="sa-list-section">
      <div className="sa-list-card">
        <PageToolbar
          testidPrefix="returns"
          searchValue={returnSearch}
          onSearchChange={setReturnSearch}
          searchPlaceholder="Tìm mã đơn, sản phẩm, lý do..."
          onReset={resetReturns}
          showSearchClear
          onClearSearch={() => { setReturnSearch(''); setReturnSearchDebounced(''); }}
          resetDisabled={!returnSearch.trim() && !returnStatusFilter}
          filters={(
            <select className={`sa-input sa-filter-select${returnStatusFilter === '' ? ' sa-filter-select--placeholder' : ''}`} value={returnStatusFilter} onChange={e => setReturnStatusFilter(e.target.value)} aria-label="Lọc trạng thái trả hàng">
              <option value="">Trạng thái</option>
              <option value="Pending">Chờ duyệt</option>
              <option value="Approved">Đã duyệt</option>
              <option value="Rejected">Đã từ chối</option>
            </select>
          )}
        />
        {!returnsLoading && !returnsError && (
          <p className="sa-orders-result-count" data-testid="admin-returns-result-count" role="status">
            {filteredReturns.length} / {returnsList.length} yêu cầu
          </p>
        )}
        {returnsLoading ? (
          <TableSkeleton />
        ) : returnsError ? (
          <p className="sa-error">{returnsError}</p>
        ) : filteredReturns.length === 0 ? (
          <EmptyState
            title={returnsHasFilter ? 'Không tìm thấy yêu cầu trả hàng' : 'Chưa có yêu cầu trả hàng nào'}
            desc={returnsHasFilter ? 'Thử đổi từ khóa hoặc bộ lọc khác.' : 'Yêu cầu trả hàng của khách sẽ hiển thị tại đây.'}
            action={returnsHasFilter ? (
              <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-returns-clear-filters-btn" onClick={resetReturns}>
                Xóa bộ lọc
              </button>
            ) : undefined}
          />
        ) : (
          <div className="sa-table-wrap">
            <table>
              <thead><tr><th>STT</th><th>Mã đơn</th><th>Sản phẩm</th><th>SL</th><th>Lý do</th><th>Trạng thái</th><th>Hoàn tiền</th><th>Thao tác</th></tr></thead>
              <tbody>
                {returnsPaging.paged.map((r, idx) => (
                  <tr key={r.id} onClick={() => { if (canDetail) onOpenReturnDetail(r); }} className={canDetail ? 'sa-clickable' : undefined} style={canDetail ? { cursor: 'pointer' } : undefined} data-testid={`admin-return-row-${r.id}`}>
                    <td>{(returnsPaging.safePage - 1) * PAGE_SIZE + idx + 1}</td>
                    <td><span className="sa-code">{r.orderDisplayCode ?? r.orderId}</span></td>
                    <td><span className="sa-cell-clamp">{r.productName}</span></td>
                    <td>{r.quantity}</td>
                    <td><span className="sa-cell-clamp">{r.reason}</span>{r.note ? <><br /><small>{r.note}</small></> : null}</td>
                    <td><Badge tone={returnStatusTone(r.status)}>{RETURN_STATUS_LABELS[r.status] ?? r.status}</Badge>{r.adminNote ? <><br /><small>{r.adminNote}</small></> : null}</td>
                    <td>{r.refundStatus ?? '—'}{r.refundAmount ? <><br /><small className="sa-money">{fmtMoney(r.refundAmount)}</small></> : null}</td>
                    <td className="sa-actions" onClick={e => e.stopPropagation()}>
                      {canEdit && r.status === 'Pending' && (
                        <button type="button" className="sa-btn sa-btn-ghost" style={{ padding: '0.4rem 0.8rem' }} onClick={() => onOpenReturnDetail(r)}>Duyệt / Từ chối</button>
                      )}
                      {canEdit && r.status === 'Approved' && r.refundStatus === 'PendingRefund' && r.refundId && (
                        <button type="button" className="sa-btn" style={{ padding: '0.4rem 0.8rem' }} onClick={() => onOpenRecordRefund(r)} data-testid="admin-return-record-refund-btn">Ghi nhận đã hoàn tiền</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {filteredReturns.length > 0 && (
          <Pagination page={returnsPaging.safePage} totalPages={returnsPaging.totalPages} total={filteredReturns.length} pageSize={PAGE_SIZE} testid="admin-returns-pagination" onPage={setReturnsPage} />
        )}
      </div>
    </section>
  );
}
