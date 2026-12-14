import React from 'react';
import { Eye, Pencil } from 'lucide-react';
import { PageToolbar } from '../../../components/common/PageToolbar';
import { EmptyState } from '../../../components/common/EmptyState';
import { Pagination } from '../../../components/common/Pagination';
import { StatusSwitch } from '../../../components/common/FormControls';
import { TableSkeleton } from '../../../components/common/AdminUiPrimitives';
import { avatarColor, avatarInitial, fmtMoney, PAGE_SIZE, TIER_LABELS } from '../../../utils/adminFormatters';
import type { Customer } from '../../../utils/adminTypes';

export function CustomersListPage({
  customers,
  filteredCustomers,
  customersPaging,
  customersLoading,
  customersError,
  customersHasFilter,
  customerSearch,
  setCustomerSearch,
  setCustomerSearchDebounced,
  customerTierFilter,
  setCustomerTierFilter,
  customerStatusFilter,
  setCustomerStatusFilter,
  highlightId,
  setCustomersPage,
  resetCustomers,
  canDetail,
  canEdit,
  onView,
  onEdit,
  onToggleLock,
}: {
  customers: Customer[];
  filteredCustomers: Customer[];
  customersPaging: { totalPages: number; safePage: number; paged: Customer[] };
  customersLoading: boolean;
  customersError: string | null;
  customersHasFilter: boolean;
  customerSearch: string;
  setCustomerSearch: (v: string) => void;
  setCustomerSearchDebounced: (v: string) => void;
  customerTierFilter: string;
  setCustomerTierFilter: (v: string) => void;
  customerStatusFilter: string;
  setCustomerStatusFilter: (v: string) => void;
  highlightId: string | null;
  setCustomersPage: (p: number) => void;
  resetCustomers: () => void;
  canDetail: boolean;
  canEdit: boolean;
  onView: (c: Customer) => void;
  onEdit: (c: Customer) => void;
  onToggleLock: (c: Customer) => void;
}) {
  return (
    <section className="sa-list-section">
      <div className="sa-list-card">
        <PageToolbar
          testidPrefix="customers"
          searchValue={customerSearch}
          onSearchChange={setCustomerSearch}
          searchPlaceholder="Tìm email, tên, SĐT..."
          onReset={resetCustomers}
          showSearchClear
          onClearSearch={() => { setCustomerSearch(''); setCustomerSearchDebounced(''); }}
          resetDisabled={!customerSearch.trim() && !customerTierFilter && !customerStatusFilter}
          filters={(
            <>
              <select className={`sa-input sa-filter-select${customerTierFilter === '' ? ' sa-filter-select--placeholder' : ''}`} value={customerTierFilter} onChange={e => setCustomerTierFilter(e.target.value)} aria-label="Lọc hạng">
                <option value="">Hạng</option>
                <option value="Member">Thường</option>
                <option value="Silver">Bạc</option>
                <option value="Gold">Vàng</option>
                <option value="Diamond">Kim cương</option>
              </select>
              <select className={`sa-input sa-filter-select${customerStatusFilter === '' ? ' sa-filter-select--placeholder' : ''}`} value={customerStatusFilter} onChange={e => setCustomerStatusFilter(e.target.value)} data-testid="admin-status-filter" aria-label="Lọc trạng thái khách hàng">
                <option value="">Trạng thái</option>
                <option value="active">Hoạt động</option>
                <option value="locked">Đã khoá</option>
              </select>
            </>
          )}
        />
        {customersLoading ? (
          <TableSkeleton />
        ) : customersError ? (
          <p className="sa-error">{customersError}</p>
        ) : customers.length === 0 ? (
          <EmptyState
            title={customersHasFilter ? 'Không tìm thấy khách hàng' : 'Chưa có khách hàng nào'}
            desc={customersHasFilter ? 'Thử đổi từ khóa hoặc bộ lọc khác.' : 'Khách hàng đăng ký mới sẽ hiển thị tại đây.'}
            action={customersHasFilter ? (
              <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-customers-clear-filters-btn" onClick={resetCustomers}>
                Xóa bộ lọc
              </button>
            ) : undefined}
          />
        ) : (
          <div className="sa-table-wrap">
            <table>
              <thead><tr><th>STT</th><th>Mã KH</th><th>Khách hàng</th><th>Điện thoại</th><th>Hạng</th><th>Chi tiêu 12 tháng</th><th>Điểm</th><th>Số đơn</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>
                {customersPaging.paged.map((c, idx) => (
                  <tr key={c.id} className={highlightId === c.id ? 'sa-row-highlight' : undefined}>
                    <td>{(customersPaging.safePage - 1) * PAGE_SIZE + idx + 1}</td>
                    <td data-testid="admin-customer-code"><span className="sa-code">{c.code ?? '—'}</span></td>
                    <td>
                      <span className="sa-user-cell">
                        <span className="sa-avatar sa-avatar-sm" style={{ background: avatarColor(c.fullName) }}>{avatarInitial(c.fullName)}</span>
                        <span className="sa-user-cell-names"><strong>{c.fullName}</strong><small>{c.email}</small></span>
                      </span>
                    </td>
                    <td>{c.phoneNumber ?? '—'}</td>
                    <td>{TIER_LABELS[c.membershipTier ?? ''] ?? c.membershipTier ?? '—'}</td>
                    <td className="sa-cell-money"><span className="sa-money">{fmtMoney(c.totalSpent12m)}</span></td>
                    <td data-testid={`admin-customer-points-${c.id}`}>{(c.availablePoints ?? 0).toLocaleString('vi-VN')}</td>
                    <td>{c.orderCount ?? 0}</td>
                    <td>
                      <StatusSwitch
                        checked={!c.isLocked}
                        disabled={!canEdit}
                        testid={`admin-customer-status-switch-${c.id}`}
                        label={`${c.isLocked ? 'Mở khóa' : 'Khóa'} tài khoản ${c.fullName}`}
                        onToggle={() => { if (canEdit) onToggleLock(c); }}
                      />
                    </td>
                    <td className="sa-actions">
                      {canDetail && (
                        <button type="button" className="sa-icon-btn" title="Xem chi tiết khách hàng" aria-label={`Xem khách hàng ${c.fullName}`} onClick={() => onView(c)}><Eye size={16} strokeWidth={2} /></button>
                      )}
                      {canEdit && (
                        <button type="button" className="sa-icon-btn" title="Sửa thông tin khách hàng" aria-label={`Sửa khách hàng ${c.fullName}`} onClick={() => onEdit(c)}><Pencil size={16} strokeWidth={2} /></button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {customers.length > 0 && (
          <Pagination page={customersPaging.safePage} totalPages={customersPaging.totalPages} total={filteredCustomers.length} pageSize={PAGE_SIZE} testid="admin-customers-pagination" onPage={setCustomersPage} />
        )}
      </div>
    </section>
  );
}
