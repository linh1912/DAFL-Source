import React from 'react';
import { Eye } from 'lucide-react';
import { PageToolbar } from '../../../components/common/PageToolbar';
import { EmptyState } from '../../../components/common/EmptyState';
import { Pagination } from '../../../components/common/Pagination';
import { DateCell, TableSkeleton } from '../../../components/common/AdminUiPrimitives';
import {
  avatarColor,
  avatarInitial,
  fmtMoney,
  ORDER_STATUS_GROUPS,
  orderListPillClass,
  PAGE_SIZE,
  statusLabel,
} from '../../../utils/adminFormatters';
import type { AdminOrderRow } from '../../../utils/adminTypes';

export function OrdersListPage({
  orders,
  filteredOrders,
  ordersPaging,
  ordersLoading,
  ordersError,
  ordersHasFilter,
  orderSearch,
  setOrderSearch,
  setOrderSearchDebounced,
  orderStatusFilter,
  setOrderStatusFilter,
  setOrdersPage,
  resetOrders,
  canViewDetail,
  onOpenOrderDetail,
}: {
  orders: AdminOrderRow[];
  filteredOrders: AdminOrderRow[];
  ordersPaging: { totalPages: number; safePage: number; paged: AdminOrderRow[] };
  ordersLoading: boolean;
  ordersError: string | null;
  ordersHasFilter: boolean;
  orderSearch: string;
  setOrderSearch: (v: string) => void;
  setOrderSearchDebounced: (v: string) => void;
  orderStatusFilter: string;
  setOrderStatusFilter: (v: string) => void;
  setOrdersPage: (p: number) => void;
  resetOrders: () => void;
  canViewDetail: boolean;
  onOpenOrderDetail: (id: string) => void;
}) {
  return (
    <section className="sa-list-section">
      <div className="sa-list-card sa-orders-card">
        <PageToolbar
          testidPrefix="orders"
          searchValue={orderSearch}
          onSearchChange={setOrderSearch}
          searchPlaceholder="Tìm mã đơn, tên khách, email..."
          onReset={resetOrders}
          showSearchClear
          onClearSearch={() => { setOrderSearch(''); setOrderSearchDebounced(''); }}
          resetDisabled={!orderSearch.trim() && !orderStatusFilter}
          filters={(
            <select
              className={`sa-input sa-filter-select sa-orders-status-filter${orderStatusFilter === '' ? ' sa-filter-select--placeholder' : ''}`}
              value={orderStatusFilter}
              onChange={e => setOrderStatusFilter(e.target.value)}
              data-testid="admin-order-status-filter"
              aria-label="Lọc trạng thái"
            >
              <option value="">Trạng thái</option>
              {ORDER_STATUS_GROUPS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          )}
        />
        {!ordersLoading && !ordersError && (
          <p className="sa-orders-result-count" data-testid="admin-orders-result-count" role="status">
            {filteredOrders.length} / {orders.length} đơn
          </p>
        )}
        {ordersLoading ? (
          <TableSkeleton />
        ) : ordersError ? (
          <p className="sa-error">{ordersError}</p>
        ) : filteredOrders.length === 0 ? (
          <EmptyState
            title={ordersHasFilter ? 'Không tìm thấy đơn hàng' : 'Chưa có đơn hàng nào'}
            desc={ordersHasFilter ? 'Thử đổi từ khóa hoặc bộ lọc khác.' : 'Đơn hàng mới sẽ hiển thị tại đây.'}
            action={ordersHasFilter ? (
              <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-orders-clear-filters-btn" onClick={resetOrders}>
                Xóa bộ lọc
              </button>
            ) : undefined}
          />
        ) : (
          <div className="sa-table-wrap sa-orders-table-wrap">
            <table>
              <thead><tr><th>STT</th><th>Mã đơn</th><th>Khách hàng</th><th>Trạng thái</th><th>Thanh toán</th><th className="sa-cell-money">Tổng tiền</th><th>Ngày đặt</th><th>Thao tác</th></tr></thead>
              <tbody>
                {ordersPaging.paged.map((o, idx) => (
                  <tr key={o.id} onClick={() => { if (canViewDetail) onOpenOrderDetail(o.id); }} className={canViewDetail ? 'sa-clickable' : undefined} data-testid={`admin-order-row-${o.id}`}>
                    <td>{(ordersPaging.safePage - 1) * PAGE_SIZE + idx + 1}</td>
                    <td><span className="sa-code sa-orders-code">{o.orderDisplayCode ?? `#${o.orderCode}`}</span></td>
                    <td>
                      <span className="sa-user-cell">
                        <span className="sa-avatar sa-avatar-sm" style={{ background: avatarColor(o.customerName) }}>{avatarInitial(o.customerName)}</span>
                        <span className="sa-user-cell-names"><strong>{o.customerName}</strong><small>{o.customerEmail}</small></span>
                      </span>
                    </td>
                    <td><span className={orderListPillClass(o.status)}>{o.statusLabel ?? statusLabel(o.status)}</span></td>
                    <td><span className="sa-orders-pay-badge">{o.paymentMethod}</span></td>
                    <td className="sa-cell-money"><span className="sa-money">{fmtMoney(o.totalAmount)}</span></td>
                    <td><DateCell value={o.createdAt} /></td>
                    <td className="sa-actions">
                      {canViewDetail && (
                        <button
                          type="button"
                          className="sa-icon-btn"
                          title="Xem chi tiết đơn"
                          aria-label={`Xem chi tiết đơn ${o.orderDisplayCode ?? `#${o.orderCode}`}`}
                          onClick={e => { e.stopPropagation(); onOpenOrderDetail(o.id); }}
                        >
                          <Eye size={16} strokeWidth={2} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {filteredOrders.length > 0 && (
          <Pagination page={ordersPaging.safePage} totalPages={ordersPaging.totalPages} total={filteredOrders.length} pageSize={PAGE_SIZE} testid="admin-orders-pagination" onPage={setOrdersPage} />
        )}
      </div>
    </section>
  );
}
