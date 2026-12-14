import React, { useMemo, useState } from 'react';
import { Package, LayoutGrid, List } from 'lucide-react';
import { Category, Product } from '../../../../../Shared/types';
import { ProductCard } from './ProductCard';

export interface CatalogSectionProps {
  categories: Category[];
  selectedCategory: string | null;
  onSelectCategory: (id: string | null) => void;
  products: Product[];
  loading: boolean;
  sortOrder: 'newest' | 'price-asc' | 'price-desc';
  onSortChange: (val: 'newest' | 'price-asc' | 'price-desc') => void;
  pricePresets: { label: string; from: string; to: string }[];
  activePricePreset: number | null;
  onApplyPricePreset: (index: number) => void;
  priceFromText: string;
  onPriceFromChange: (val: string) => void;
  priceToText: string;
  onPriceToChange: (val: string) => void;
  priceFilterError: string | null;
  onApplyPriceFilter: () => void;
  onClearFilters: () => void;
  catalogPage: number;
  catalogHasNext: boolean;
  catalogKnownTotal: number | null;
  onPageChange: (page: number) => void;
  onOpenDetail: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  showListToggle?: boolean;
  showStockFilter?: boolean;
  onViewAll?: () => void;
}

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
  products,
  loading,
  sortOrder,
  onSortChange,
  pricePresets,
  activePricePreset,
  onApplyPricePreset,
  priceFromText,
  onPriceFromChange,
  priceToText,
  onPriceToChange,
  priceFilterError,
  onApplyPriceFilter,
  onClearFilters,
  catalogPage,
  catalogHasNext,
  catalogKnownTotal,
  onPageChange,
  onOpenDetail,
  onAddToCart,
  showListToggle = false,
  showStockFilter = false,
  onViewAll,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [stockFilter, setStockFilter] = useState<'all' | 'in' | 'out'>('all');

  const visibleProducts = useMemo(() => {
    if (!showStockFilter || stockFilter === 'all') return products;
    if (stockFilter === 'in') return products.filter(p => p.availableStock > 0);
    return products.filter(p => p.availableStock <= 0);
  }, [products, stockFilter, showStockFilter]);

  const activeCategoryName = selectedCategory
    ? categories.find(c => c.id === selectedCategory)?.name || 'Danh mục sản phẩm'
    : 'Tất cả sản phẩm';

  return (
    <div className="shop-layout">
      <aside className="shop-sidebar" aria-label="Bộ lọc sản phẩm">
        <div className="filter-panel">
          <div className="filter-group">
            <h3>Khoảng giá</h3>
            <div className="price-presets" data-testid="price-presets">
              {pricePresets.map((preset, index) => (
                <button
                  key={preset.label}
                  type="button"
                  className={`price-preset-btn${activePricePreset === index ? ' active' : ''}`}
                  onClick={() => onApplyPricePreset(index)}
                  data-testid={`price-preset-${index}`}
                  aria-pressed={activePricePreset === index}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="price-range-inputs">
              <input
                className="form-input"
                type="text"
                inputMode="numeric"
                placeholder="Từ (đ)"
                value={priceFromText}
                onChange={e => onPriceFromChange(e.target.value)}
                data-testid="price-from-input"
                aria-label="Giá từ"
              />
              <span className="price-range-sep">—</span>
              <input
                className="form-input"
                type="text"
                inputMode="numeric"
                placeholder="Đến (đ)"
                value={priceToText}
                onChange={e => onPriceToChange(e.target.value)}
                data-testid="price-to-input"
                aria-label="Giá đến"
              />
            </div>
            {priceFilterError && (
              <div data-testid="price-filter-error" className="filter-error">
                {priceFilterError}
              </div>
            )}
            <button
              type="button"
              className="btn btn-secondary price-apply-btn"
              onClick={onApplyPriceFilter}
              data-testid="price-apply-btn"
            >
              Áp dụng
            </button>
          </div>

          <div className="filter-group">
            <h3>Danh mục</h3>
            <button
              type="button"
              className={`filter-link ${selectedCategory === null ? 'active' : ''}`}
              onClick={() => onSelectCategory(null)}
            >
              Tất cả sản phẩm
            </button>
            {categories.map(category => (
              <button
                key={category.id}
                type="button"
                className={`filter-link ${selectedCategory === category.id ? 'active' : ''}`}
                onClick={() => onSelectCategory(selectedCategory === category.id ? null : category.id)}
              >
                {category.name}
              </button>
            ))}
          </div>

          {showStockFilter && (
            <div className="filter-group">
              <h3>Tình trạng</h3>
              {[
                { key: 'all' as const, label: 'Tất cả sản phẩm' },
                { key: 'in' as const, label: 'Còn hàng' },
                { key: 'out' as const, label: 'Hết hàng' },
              ].map(opt => (
                <button
                  key={opt.key}
                  type="button"
                  className={`filter-link ${stockFilter === opt.key ? 'active' : ''}`}
                  onClick={() => setStockFilter(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {(selectedCategory !== null || priceFromText.trim() !== '' || priceToText.trim() !== '' || (showStockFilter && stockFilter !== 'all')) && (
            <button
              type="button"
              className="btn btn-secondary filter-reset-sidebar-btn"
              onClick={() => {
                setStockFilter('all');
                onClearFilters();
              }}
            >
              Xóa bộ lọc hiện tại
            </button>
          )}
        </div>
      </aside>

      <section id="products-section" className="shop-main">
        <div className="shop-section-header">
          <h2>{activeCategoryName}</h2>
          <div className="catalog-toolbar">
            <span className="product-count-badge" data-testid="catalog-result-count">
              <Package size={14} color="var(--primary)" />
              <span>
                {catalogKnownTotal !== null
                  ? `Hiển thị ${visibleProducts.length} / ${catalogKnownTotal} sản phẩm`
                  : `Hiển thị ${visibleProducts.length} sản phẩm`}
                {catalogPage > 1 ? ` • Trang ${catalogPage}` : ''}
              </span>
            </span>
            <label className="sort-label">
              Sắp xếp:
              <select
                className="form-input sort-select"
                value={sortOrder}
                onChange={e => onSortChange(e.target.value as 'newest' | 'price-asc' | 'price-desc')}
                data-testid="sort-select"
              >
                <option value="newest">Mới nhất</option>
                <option value="price-asc">Giá tăng dần</option>
                <option value="price-desc">Giá giảm dần</option>
              </select>
            </label>
            {showListToggle && (
              <div className="view-mode-toggle" role="group" aria-label="Chế độ hiển thị">
                <button
                  type="button"
                  className={`view-mode-btn ${viewMode === 'grid' ? 'active' : ''}`}
                  onClick={() => setViewMode('grid')}
                  title="Xem dạng lưới"
                  aria-label="Xem dạng lưới"
                >
                  <LayoutGrid size={16} />
                </button>
                <button
                  type="button"
                  className={`view-mode-btn ${viewMode === 'list' ? 'active' : ''}`}
                  onClick={() => setViewMode('list')}
                  title="Xem dạng danh sách"
                  aria-label="Xem dạng danh sách"
                >
                  <List size={16} />
                </button>
              </div>
            )}
            {onViewAll && (
              <button
                type="button"
                className="section-view-all-link"
                onClick={onViewAll}
              >
                Xem tất cả →
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="products-skeleton" data-testid="catalog-skeleton" aria-label="Đang tải sản phẩm">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton-card">
                <div className="skeleton-img" />
                <div className="skeleton-line short" />
                <div className="skeleton-line" />
                <div className="skeleton-line price" />
              </div>
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="shop-empty-state" data-testid="catalog-empty-state">
            <p>Không tìm thấy sản phẩm phù hợp</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setStockFilter('all');
                onClearFilters();
              }}
              data-testid="clear-filters-btn"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <>
            <div className={`products-grid ${showListToggle && viewMode === 'list' ? 'list-view' : ''}`}>
              {visibleProducts.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onOpenDetail={onOpenDetail}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>

            <nav className="catalog-pagination" data-testid="catalog-pagination" aria-label="Phân trang sản phẩm">
              <button
                type="button"
                className="btn btn-secondary pagination-btn"
                disabled={catalogPage <= 1}
                onClick={() => onPageChange(Math.max(1, catalogPage - 1))}
                data-testid="pagination-prev-btn"
              >
                ← Trang trước
              </button>
              {Array.from({ length: catalogPage }, (_, i) => i + 1).map(n => (
                <button
                  key={n}
                  type="button"
                  className={`btn pagination-page-btn ${n === catalogPage ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => onPageChange(n)}
                  data-testid={`pagination-page-${n}`}
                >
                  {n}
                </button>
              ))}
              {catalogHasNext && (
                <button
                  type="button"
                  className={`btn btn-secondary pagination-page-btn`}
                  onClick={() => onPageChange(catalogPage + 1)}
                  data-testid={`pagination-page-${catalogPage + 1}`}
                >
                  {catalogPage + 1}
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary pagination-btn"
                disabled={!catalogHasNext}
                onClick={() => onPageChange(catalogPage + 1)}
                data-testid="pagination-next-btn"
              >
                Trang sau →
              </button>
            </nav>
          </>
        )}
      </section>
    </div>
  );
};
