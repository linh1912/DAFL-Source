import React from 'react';
import { Eye, History, Pencil, Trash2 } from 'lucide-react';
import { PageToolbar } from '../../../components/common/PageToolbar';
import { EmptyState } from '../../../components/common/EmptyState';
import { Pagination } from '../../../components/common/Pagination';
import { Badge } from '../../../components/common/Badge';
import { StatusSwitch } from '../../../components/common/FormControls';
import { TableSkeleton } from '../../../components/common/AdminUiPrimitives';
import { DISCOUNT_TYPE_LABEL } from '../components/PromoForm';
import { fmtDateShort, fmtMoney, PAGE_SIZE, TIER_LABELS } from '../../../utils/adminFormatters';
import type { Promotion } from '../../../utils/adminTypes';

export function PromotionsListPage({
  filteredPromos,
  promosPaging,
  promosLoading,
  promosError,
  promoSearch,
  setPromoSearch,
  promoStatusFilter,
  setPromoStatusFilter,
  highlightId,
  setPromosPage,
  resetPromos,
  canCreate,
  canDetail,
  canEdit,
  canDelete,
  onCreate,
  onView,
  onEdit,
  onViewUsages,
  onEnable,
  onToggleDisable,
  onDelete,
}: {
  filteredPromos: Promotion[];
  promosPaging: { totalPages: number; safePage: number; paged: Promotion[] };
  promosLoading: boolean;
  promosError: string | null;
  promoSearch: string;
  setPromoSearch: (v: string) => void;
  promoStatusFilter: string;
  setPromoStatusFilter: (v: string) => void;
  highlightId: string | null;
  setPromosPage: (p: number) => void;
  resetPromos: () => void;
  canCreate: boolean;
  canDetail: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onCreate: () => void;
  onView: (p: Promotion) => void;
  onEdit: (p: Promotion) => void;
  onViewUsages: (p: Promotion) => void;
  onEnable: (p: Promotion) => void;
  onToggleDisable: (p: Promotion) => void;
  onDelete: (p: Promotion) => void;
}) {
  return (
    <section className="sa-list-section">
      <div className="sa-list-card">
        <PageToolbar
          testidPrefix="promotions"
          searchValue={promoSearch}
          onSearchChange={setPromoSearch}
          searchPlaceholder="Tìm mã, mô tả khuyến mãi..."
          onReset={resetPromos}
          filters={(
            <select className={`sa-input sa-filter-select${promoStatusFilter === '' ? ' sa-filter-select--placeholder' : ''}`} value={promoStatusFilter} onChange={e => setPromoStatusFilter(e.target.value)} data-testid="admin-status-filter" aria-label="Lọc trạng thái voucher">
              <option value="">Trạng thái</option>
              <option value="Draft">Nháp</option>
              <option value="Active">Đang hoạt động</option>
              <option value="Disabled">Tạm ngưng</option>
              <option value="Expired">Đã hết hạn</option>
            </select>
          )}
          addLabel={canCreate ? 'Thêm mới' : undefined}
          onAdd={canCreate ? onCreate : undefined}
        />
        {promosLoading ? (
          <TableSkeleton />
        ) : promosError ? (
          <p className="sa-error">{promosError}</p>
        ) : filteredPromos.length === 0 ? (
          <EmptyState
            title={promoSearch.trim() || promoStatusFilter ? 'Không tìm thấy khuyến mãi' : 'Chưa có khuyến mãi nào'}
            desc={promoSearch.trim() || promoStatusFilter ? 'Thử đổi từ khóa hoặc bộ lọc khác.' : 'Tạo khuyến mãi để thu hút khách hàng.'}
            action={promoSearch.trim() || promoStatusFilter ? (
              <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-promos-clear-filters-btn" onClick={resetPromos}>
                Xóa bộ lọc
              </button>
            ) : undefined}
          />
        ) : (
          <div className="sa-table-wrap">
            <table>
              <thead><tr><th>STT</th><th>Mã</th><th>Mô tả</th><th>Loại giảm</th><th>Giá trị</th><th>Đơn tối thiểu</th><th>Đã dùng</th><th>Hạn sử dụng</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>
                {promosPaging.paged.map((p, idx) => {
                  const expired = !!p.expiryDate && new Date(p.expiryDate).getTime() < Date.now();
                  const expiringSoon = !expired && !!p.expiryDate && new Date(p.expiryDate).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000;
                  const usagePct = p.maxUses ? Math.min(100, Math.round(((p.usedCount ?? 0) / p.maxUses) * 100)) : null;
                  return (
                    <tr key={p.id} className={highlightId === p.id ? 'sa-row-highlight' : undefined}>
                      <td>{(promosPaging.safePage - 1) * PAGE_SIZE + idx + 1}</td>
                      <td><span className="sa-coupon-tag">{p.code}</span></td>
                      <td><span className="sa-cell-clamp">{p.description ?? '—'}</span></td>
                      <td>{DISCOUNT_TYPE_LABEL[p.discountType] ?? p.discountType}{p.minTier ? <><br /><small>Hạng {TIER_LABELS[p.minTier] ?? p.minTier}+</small></> : null}</td>
                      <td className="sa-cell-money"><span className="sa-money">{p.discountType === 'Percentage' ? `${p.discountValue}%` : p.discountType === 'FreeShip' ? 'Freeship' : fmtMoney(p.discountValue)}</span></td>
                      <td className="sa-cell-money"><span className="sa-money">{fmtMoney(p.minOrderAmount)}</span></td>
                      <td>
                        <span>{p.usedCount ?? 0}{p.maxUses ? `/${p.maxUses}` : ''}</span>
                        {usagePct != null && (
                          <span className="sa-usage-bar" role="img" aria-label={`Đã dùng ${usagePct}%`}>
                            <span className="sa-usage-fill" style={{ width: `${usagePct}%` }} />
                          </span>
                        )}
                      </td>
                      <td>
                        <span>{p.expiryDate ? fmtDateShort(p.expiryDate) : '—'}</span>
                        {expired ? (
                          <><br /><Badge tone="red">Đã hết hạn</Badge></>
                        ) : expiringSoon ? (
                          <><br /><Badge tone="orange">Sắp hết hạn</Badge></>
                        ) : null}
                      </td>
                      <td>
                        {p.status === 'Expired' ? (
                          <span title="Không thể bật khuyến mãi đã hết hạn">
                            <StatusSwitch
                              checked={false}
                              disabled
                              testid={`admin-promo-status-switch-${p.id}`}
                              label={`Khuyến mãi ${p.code} đã hết hạn, không thể bật`}
                              onToggle={() => {}}
                            />
                          </span>
                        ) : p.status === 'Draft' ? (
                          <StatusSwitch
                            checked={false}
                            disabled={!canEdit}
                            testid={`admin-promo-status-switch-${p.id}`}
                            label={`Kích hoạt khuyến mãi ${p.code} (đang Nháp)`}
                            onToggle={() => { if (canEdit) onEnable(p); }}
                          />
                        ) : (
                          <StatusSwitch
                            checked={p.status === 'Active'}
                            disabled={!canEdit}
                            testid={`admin-promo-status-switch-${p.id}`}
                            label={`Đổi trạng thái khuyến mãi ${p.code} (${p.status === 'Active' ? 'đang Hoạt động' : 'đang Ngừng hoạt động'})`}
                            onToggle={() => {
                              if (!canEdit) return;
                              if (p.status === 'Active') onToggleDisable(p);
                              else onEnable(p);
                            }}
                          />
                        )}
                        {p.status === 'Draft' && (<><br /><Badge tone="yellow">Nháp</Badge></>)}
                        {p.status === 'Expired' && (<><br /><Badge tone="gray">Hết hạn</Badge></>)}
                        {p.disabledReason ? <><br /><small>{p.disabledReason}</small></> : null}
                      </td>
                      <td className="sa-actions">
                        {canDetail && (
                          <button type="button" className="sa-icon-btn" title="Xem chi tiết khuyến mãi" aria-label={`Xem chi tiết khuyến mãi ${p.code}`} onClick={() => onView(p)}><Eye size={16} strokeWidth={2} /></button>
                        )}
                        {canEdit && p.status === 'Draft' && (
                          <button type="button" className="sa-icon-btn" title="Sửa khuyến mãi" aria-label={`Sửa khuyến mãi ${p.code}`} onClick={() => onEdit(p)} data-testid="admin-promo-edit-btn"><Pencil size={16} strokeWidth={2} /></button>
                        )}
                        {canDetail && (
                          <button type="button" className="sa-icon-btn" title="Xem lượt sử dụng" aria-label={`Xem lượt sử dụng khuyến mãi ${p.code}`} onClick={() => onViewUsages(p)} data-testid="admin-promo-usages-btn"><History size={16} strokeWidth={2} /></button>
                        )}
                        {canDelete && (p.status === 'Draft' || (p.usedCount ?? 0) === 0) && (
                          <button type="button" className="sa-icon-btn sa-icon-danger" title="Xóa khuyến mãi" aria-label={`Xóa khuyến mãi ${p.code}`} onClick={() => onDelete(p)} data-testid="admin-promo-delete-btn"><Trash2 size={16} strokeWidth={2} /></button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {filteredPromos.length > 0 && (
          <Pagination page={promosPaging.safePage} totalPages={promosPaging.totalPages} total={filteredPromos.length} pageSize={PAGE_SIZE} testid="admin-promos-pagination" onPage={setPromosPage} />
        )}
      </div>
    </section>
  );
}
