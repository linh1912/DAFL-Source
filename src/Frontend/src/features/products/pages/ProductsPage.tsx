import React from 'react';
import { Link } from 'react-router-dom';
import { CatalogSection } from '../components/CatalogSection';
import { CategoryFilter } from '../components/CategoryFilter';
import { Category, PricePreset, Product, SortOrder } from '../types/products.types';

interface ProductsPageProps {
  categories: Category[];
  selectedCategory: string | null;
  onSelectCategory: (id: string | null) => void;
  products: Product[];
  loading: boolean;
  sortOrder: SortOrder;
  onSortChange: (order: SortOrder) => void;
  pricePresets: PricePreset[];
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
}

export const ProductsPage: React.FC<ProductsPageProps> = ({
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
}) => {
  return (
    <section className="products-page" data-testid="products-page">
      <nav className="dafl-breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <span>/</span>
        <span aria-current="page">
          {selectedCategory ? (categories.find(c => c.id === selectedCategory)?.name || 'Sản phẩm') : 'Sản phẩm'}
        </span>
      </nav>

      <div className="catalog-hero-banner">
        <div>
          <span className="brand-story-badge">BỘ SƯU TẬP MỸ PHẨM</span>
          <h1>
            {selectedCategory
              ? (categories.find(c => c.id === selectedCategory)?.name || 'Danh mục sản phẩm')
              : 'Tất cả sản phẩm làm đẹp'}
          </h1>
          <p>Làn da khỏe đẹp, rạng rỡ mỗi ngày cùng sản phẩm chính hãng từ DAFL.</p>
        </div>
      </div>

      <CategoryFilter
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
      />

      <CatalogSection
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        products={products}
        loading={loading}
        sortOrder={sortOrder}
        onSortChange={onSortChange}
        pricePresets={pricePresets}
        activePricePreset={activePricePreset}
        onApplyPricePreset={onApplyPricePreset}
        priceFromText={priceFromText}
        onPriceFromChange={onPriceFromChange}
        priceToText={priceToText}
        onPriceToChange={onPriceToChange}
        priceFilterError={priceFilterError}
        onApplyPriceFilter={onApplyPriceFilter}
        onClearFilters={onClearFilters}
        catalogPage={catalogPage}
        catalogHasNext={catalogHasNext}
        catalogKnownTotal={catalogKnownTotal}
        onPageChange={onPageChange}
        onOpenDetail={onOpenDetail}
        onAddToCart={onAddToCart}
        showListToggle={true}
        showStockFilter={true}
      />
    </section>
  );
};
