import React from 'react';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import { PageToolbar } from '../../../components/common/PageToolbar';
import { EmptyState } from '../../../components/common/EmptyState';
import { Pagination } from '../../../components/common/Pagination';
import { StatusSwitch } from '../../../components/common/FormControls';
import { TableSkeleton } from '../../../components/common/AdminUiPrimitives';
import { PAGE_SIZE } from '../../../utils/adminFormatters';
import type { AdminCategory } from '../../../utils/adminTypes';

export function CategoriesListPage({
  categories,
  filteredCategories,
  categoriesPaging,
  catsLoading,
  catsError,
  categoriesHasFilter,
  catSearch,
  setCatSearch,
  setCatSearchDebounced,
  catStatusFilter,
  setCatStatusFilter,
  highlightId,
  setCategoriesPage,
  resetCategories,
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
  categories: AdminCategory[];
  filteredCategories: AdminCategory[];
  categoriesPaging: { totalPages: number; safePage: number; paged: AdminCategory[] };
  catsLoading: boolean;
  catsError: string | null;
  categoriesHasFilter: boolean;
  catSearch: string;
  setCatSearch: (v: string) => void;
  setCatSearchDebounced: (v: string) => void;
  catStatusFilter: string;
  setCatStatusFilter: (v: string) => void;
  highlightId: string | null;
  setCategoriesPage: (p: number) => void;
  resetCategories: () => void;
  canCreate: boolean;
  canDetail: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onCreate: () => void;
  onView: (c: AdminCategory) => void;
  onEdit: (c: AdminCategory) => void;
  onToggleStatus: (c: AdminCategory, next: boolean) => void;
  onDelete: (c: AdminCategory) => void;
}) {
  return (
    <section className="sa-list-section">
      <div className="sa-list-card">
        <PageToolbar
          testidPrefix="categories"
          searchValue={catSearch}
          onSearchChange={setCatSearch}
          searchPlaceholder="Tìm tên, slug danh mục..."
          onReset={resetCategories}
          showSearchClear
          onClearSearch={() => { setCatSearch(''); setCatSearchDebounced(''); }}
          resetDisabled={!catSearch.trim() && !catStatusFilter}
          filters={(
            <select className={`sa-input sa-filter-select${catStatusFilter === '' ? ' sa-filter-select--placeholder' : ''}`} value={catStatusFilter} onChange={e => setCatStatusFilter(e.target.value)} data-testid="admin-status-filter" aria-label="Lọc trạng thái danh mục">
              <option value="">Trạng thái</option>
              <option value="true">Hoạt động</option>
              <option value="false">Ngừng hoạt động</option>
            </select>
          )}
          addLabel={canCreate ? 'Thêm mới' : undefined}
          onAdd={canCreate ? onCreate : undefined}
        />
        {!catsLoading && !catsError && (
          <p className="sa-orders-result-count" data-testid="admin-categories-result-count" role="status">
            {filteredCategories.length} / {categories.length} danh mục
          </p>
        )}
        {catsLoading ? (
          <TableSkeleton />
        ) : catsError ? (
          <p className="sa-error">{catsError}</p>
        ) : filteredCategories.length === 0 ? (
          <EmptyState
            title={categoriesHasFilter ? 'Không tìm thấy danh mục' : 'Chưa có danh mục nào'}
            desc={categoriesHasFilter ? 'Thử đổi từ khóa hoặc bộ lọc khác.' : 'Thêm danh mục để nhóm sản phẩm.'}
            action={categoriesHasFilter ? (
              <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-categories-clear-filters-btn" onClick={resetCategories}>
                Xóa bộ lọc
              </button>
            ) : undefined}
          />
        ) : (
          <div className="sa-table-wrap">
            <table>
              <thead><tr><th>STT</th><th>Mã DM</th><th>Tên</th><th>Slug</th><th>Mô tả</th><th>Số SP</th><th>Thứ tự</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>
                {categoriesPaging.paged.map((c, idx) => (
                  <tr key={c.id} className={highlightId === c.id ? 'sa-row-highlight' : undefined}>
                    <td>{(categoriesPaging.safePage - 1) * PAGE_SIZE + idx + 1}</td>
                    <td data-testid="admin-category-code"><span className="sa-code">{c.code ?? '—'}</span></td>
                    <td><strong className="sa-cell-clamp">{c.name}</strong></td>
                    <td><span className="sa-code sa-code-mono">{c.slug ?? '—'}</span></td>
                    <td><span className="sa-cell-clamp">{c.description ?? '—'}</span></td>
                    <td>{c.productCount ?? 0}</td>
                    <td>{c.sortOrder ?? 0}</td>
                    <td>
                      <StatusSwitch
                        checked={c.isActive}
                        disabled={!canEdit}
                        testid={`admin-category-status-switch-${c.id}`}
                        label={`Đổi trạng thái danh mục ${c.name} (${c.isActive ? 'đang Hoạt động' : 'đang Ngừng hoạt động'})`}
                        onToggle={() => { if (canEdit) onToggleStatus(c, !c.isActive); }}
                      />
                    </td>
                    <td className="sa-actions">
                      {canDetail && (
                        <button type="button" className="sa-icon-btn" title="Xem chi tiết danh mục" aria-label={`Xem chi tiết danh mục ${c.name}`} onClick={() => onView(c)}><Eye size={16} strokeWidth={2} /></button>
                      )}
                      {canEdit && (
                        <button type="button" className="sa-icon-btn" title="Sửa danh mục" aria-label={`Sửa danh mục ${c.name}`} onClick={() => onEdit(c)}><Pencil size={16} strokeWidth={2} /></button>
                      )}
                      {canDelete && (
                        <button type="button" className="sa-icon-btn sa-icon-danger" title="Xóa danh mục" aria-label={`Xóa danh mục ${c.name}`} onClick={() => onDelete(c)}><Trash2 size={16} strokeWidth={2} /></button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {filteredCategories.length > 0 && (
          <Pagination page={categoriesPaging.safePage} totalPages={categoriesPaging.totalPages} total={filteredCategories.length} pageSize={PAGE_SIZE} testid="admin-categories-pagination" onPage={setCategoriesPage} />
        )}
      </div>
    </section>
  );
}
