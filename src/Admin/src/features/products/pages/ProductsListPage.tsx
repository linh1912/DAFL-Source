import React from 'react';
import { Eye, Pencil, ShoppingBag, Trash2 } from 'lucide-react';
import { PageToolbar } from '../../../components/common/PageToolbar';
import { EmptyState } from '../../../components/common/EmptyState';
import { Pagination } from '../../../components/common/Pagination';
import { Badge } from '../../../components/common/Badge';
import { StatusSwitch } from '../../../components/common/FormControls';
import { TableSkeleton } from '../../../components/common/AdminUiPrimitives';
import { discountPct, fmtMoney, PAGE_SIZE } from '../../../utils/adminFormatters';
import type { AdminCategory, PublicProduct } from '../../../utils/adminTypes';

export function ProductsListPage({
  filteredProducts,
  productsPaging,
  productsLoading,
  productsError,
  productsHasFilter,
  productSearch,
  setProductSearch,
  setProductSearchDebounced,
  productCatFilter,
  setProductCatFilter,
  productStatusFilter,
  setProductStatusFilter,
  categories,
  highlightId,
  setProductsPage,
  resetProducts,
  canCreate,
  canDetail,
  canEdit,
  canDelete,
  onCreate,
  onView,
  onEdit,
  onToggleStatus,
  onDelete,
}: {
  filteredProducts: PublicProduct[];
  productsPaging: { totalPages: number; safePage: number; paged: PublicProduct[] };
  productsLoading: boolean;
  productsError: string | null;
  productsHasFilter: boolean;
  productSearch: string;
  setProductSearch: (v: string) => void;
  setProductSearchDebounced: (v: string) => void;
  productCatFilter: string;
  setProductCatFilter: (v: string) => void;
  productStatusFilter: string;
  setProductStatusFilter: (v: string) => void;
  categories: AdminCategory[];
  highlightId: string | null;
  setProductsPage: (p: number) => void;
  resetProducts: () => void;
  canCreate: boolean;
  canDetail: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onCreate: () => void;
  onView: (p: PublicProduct) => void;
  onEdit: (p: PublicProduct) => void;
  onToggleStatus: (p: PublicProduct, next: boolean) => void;
  onDelete: (p: PublicProduct) => void;
}) {
  return (
    <section className="sa-list-section">
      <div className="sa-list-card">
        <PageToolbar
          testidPrefix="products"
          searchValue={productSearch}
          onSearchChange={setProductSearch}
          searchPlaceholder="Tìm tên hoặc mã sản phẩm..."
          onReset={resetProducts}
          showSearchClear
          onClearSearch={() => { setProductSearch(''); setProductSearchDebounced(''); }}
          resetDisabled={!productsHasFilter}
          filters={(
            <>
              <select className={`sa-input sa-filter-select${productCatFilter === '' ? ' sa-filter-select--placeholder' : ''}`} value={productCatFilter} onChange={e => setProductCatFilter(e.target.value)} aria-label="Lọc danh mục">
                <option value="">Danh mục</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select className={`sa-input sa-filter-select${productStatusFilter === '' ? ' sa-filter-select--placeholder' : ''}`} value={productStatusFilter} onChange={e => setProductStatusFilter(e.target.value)} data-testid="admin-status-filter" aria-label="Lọc trạng thái sản phẩm">
                <option value="">Trạng thái</option>
                <option value="true">Đang hoạt động</option>
                <option value="false">Ngừng hoạt động</option>
              </select>
            </>
          )}
          addLabel={canCreate ? 'Thêm mới' : undefined}
          onAdd={canCreate ? onCreate : undefined}
        />
        {productsLoading ? (
          <TableSkeleton />
        ) : productsError ? (
          <p className="sa-error">{productsError}</p>
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            title={productsHasFilter ? 'Không tìm thấy sản phẩm' : 'Chưa có sản phẩm nào'}
            desc={productsHasFilter ? 'Thử đổi từ khóa hoặc bộ lọc khác.' : 'Thêm sản phẩm mới để bắt đầu bán hàng.'}
            action={productsHasFilter ? (
              <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-products-clear-filters-btn" onClick={resetProducts}>
                Xóa bộ lọc
              </button>
            ) : undefined}
          />
        ) : (
          <div className="sa-table-wrap">
            <table>
              <thead><tr><th>STT</th><th>Mã SP</th><th>Sản phẩm</th><th>Danh mục</th><th>Giá</th><th>Tồn kho</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>
                {productsPaging.paged.map((p, idx) => {
                  const pct = discountPct(p.price, p.originalPrice);
                  const stock = p.availableStock ?? 0;
                  return (
                    <tr key={p.id} className={highlightId === p.id ? 'sa-row-highlight' : undefined}>
                      <td>{(productsPaging.safePage - 1) * PAGE_SIZE + idx + 1}</td>
                      <td data-testid="admin-product-code"><span className="sa-code">{p.code ?? '—'}</span></td>
                      <td>
                        <span className="sa-user-cell">
                          {p.imageUrl
                            ? <img src={p.imageUrl} alt={p.name} className="sa-thumb" />
                            : <span className="sa-thumb sa-thumb-ph" aria-hidden="true"><ShoppingBag size={24} strokeWidth={1.8} /></span>}
                          <span className="sa-user-cell-names"><strong className="sa-cell-clamp">{p.name}</strong></span>
                        </span>
                      </td>
                      <td>{p.categoryName ?? '—'}</td>
                      <td className="sa-cell-money">
                        <span className="sa-money">{fmtMoney(p.price)}</span>
                        {p.originalPrice && p.originalPrice > p.price ? (
                          <>
                            <br />
                            <small className="sa-original-price"><s>{fmtMoney(p.originalPrice)}</s></small>
                            {pct != null && <span className="sa-discount-badge">-{pct}%</span>}
                          </>
                        ) : null}
                      </td>
                      <td>
                        <span>{p.availableStock ?? '—'}</span>
                        {stock === 0 ? (
                          <><br /><Badge tone="red">Hết hàng</Badge></>
                        ) : stock < 20 ? (
                          <><br /><Badge tone="orange">Sắp hết</Badge></>
                        ) : null}
                      </td>
                      <td>
                        <StatusSwitch
                          checked={p.isActive ?? true}
                          disabled={!canEdit}
                          testid={`admin-product-status-switch-${p.id}`}
                          label={`Đổi trạng thái sản phẩm ${p.name} (${(p.isActive ?? true) ? 'đang Hoạt động' : 'đang Ngừng hoạt động'})`}
                          onToggle={() => { if (canEdit) onToggleStatus(p, !(p.isActive ?? true)); }}
                        />
                      </td>
                      <td className="sa-actions">
                        {canDetail && (
                          <button type="button" className="sa-icon-btn" title="Xem chi tiết sản phẩm" aria-label={`Xem chi tiết sản phẩm ${p.name}`} onClick={() => onView(p)}><Eye size={16} strokeWidth={2} /></button>
                        )}
                        {canEdit && (
                          <button type="button" className="sa-icon-btn" title="Sửa sản phẩm" aria-label={`Sửa sản phẩm ${p.name}`} onClick={() => onEdit(p)}><Pencil size={16} strokeWidth={2} /></button>
                        )}
                        {canDelete && (
                          <button type="button" className="sa-icon-btn sa-icon-danger" title="Xóa sản phẩm" aria-label={`Xóa sản phẩm ${p.name}`} onClick={() => onDelete(p)}><Trash2 size={16} strokeWidth={2} /></button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {filteredProducts.length > 0 && (
          <Pagination page={productsPaging.safePage} totalPages={productsPaging.totalPages} total={filteredProducts.length} pageSize={PAGE_SIZE} testid="admin-products-pagination" onPage={setProductsPage} />
        )}
      </div>
    </section>
  );
}
