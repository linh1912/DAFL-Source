import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { IMAGE_PLACEHOLDER } from '../../../utils/images';
import { CatalogSection } from '../components/CatalogSection';
import {
  Category,
  COSMETIC_ICON_CATEGORIES,
  HERO_FALLBACK_IMAGE,
  HERO_SLIDES,
  PricePreset,
  Product,
  SortOrder,
} from '../types/products.types';

interface HomePageProps {
  heroSlide: number;
  setHeroSlide: React.Dispatch<React.SetStateAction<number>>;
  categories: Category[];
  selectedCategory: string | null;
  onSelectCategory: (id: string | null) => void;
  onGoToCosmeticCategory: (slug: string) => void;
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
  onViewAllProducts: () => void;
  onNavigateAbout: () => void;
  flashSaleProducts: Product[];
  flashCountdown: string;
  bestSellerProducts: Product[];
  suggestedProducts: Product[];
  renderSectionCard: (product: Product, suffix: string) => React.ReactNode;
}

export const HomePage: React.FC<HomePageProps> = ({
  heroSlide,
  setHeroSlide,
  categories,
  selectedCategory,
  onSelectCategory,
  onGoToCosmeticCategory,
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
  onViewAllProducts,
  onNavigateAbout,
  flashSaleProducts,
  flashCountdown,
  bestSellerProducts,
  suggestedProducts,
  renderSectionCard,
}) => {
  return (
    <>
      {/* Hero carousel — ít chữ, tự chạy */}
      <section className="hero-carousel" data-testid="hero-carousel" aria-label="Ưu đãi nổi bật">
        {HERO_SLIDES.map((slide, i) => (
          <div
            key={slide.title}
            className={`hero-slide ${i === heroSlide ? 'active' : ''}`}
            data-testid={`hero-slide-${i}`}
            aria-hidden={i !== heroSlide}
          >
            <img
              className="hero-slide-img"
              src={slide.image}
              alt=""
              aria-hidden="true"
              loading={i === 0 ? 'eager' : 'lazy'}
              onError={e => {
                const img = e.currentTarget;
                if (img.src !== HERO_FALLBACK_IMAGE) img.src = HERO_FALLBACK_IMAGE;
              }}
            />
            <div className="hero-text-box">
              <div className="hero-top-badge">
                <Sparkles size={14} color="var(--primary)" />
                <span>{slide.badge}</span>
              </div>
              <h1 className="hero-title">{slide.title}</h1>
              <p className="hero-subtitle">{slide.sub}</p>
              <button
                type="button"
                className="hero-pdd-cta"
                onClick={() => document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' })}
              >
                {slide.cta} →
              </button>
            </div>
          </div>
        ))}
        <div className="hero-dots" role="tablist" aria-label="Chọn slide">
          {HERO_SLIDES.map((slide, i) => (
            <button
              key={slide.title}
              type="button"
              role="tab"
              aria-selected={i === heroSlide}
              aria-label={`Slide ${i + 1}: ${slide.badge}`}
              className={`hero-dot ${i === heroSlide ? 'active' : ''}`}
              data-testid={`hero-dot-${i}`}
              onClick={() => setHeroSlide(i)}
            />
          ))}
        </div>
        <button
          type="button"
          className="hero-nav-btn hero-prev-btn"
          data-testid="hero-prev-btn"
          aria-label="Slide trước"
          onClick={() => setHeroSlide(prev => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
        >
          ‹
        </button>
        <button
          type="button"
          className="hero-nav-btn hero-next-btn"
          data-testid="hero-next-btn"
          aria-label="Slide sau"
          onClick={() => setHeroSlide(prev => (prev + 1) % HERO_SLIDES.length)}
        >
          ›
        </button>
      </section>

      {/* Hàng 6 danh mục mỹ phẩm nổi bật — ảnh studio tối giản */}
      <section className="category-icon-row" data-testid="category-icon-row" aria-label="Danh mục mỹ phẩm">
        {COSMETIC_ICON_CATEGORIES.map(item => {
          const matched = categories.find(c => c.slug === item.slug);
          const isActive = matched ? selectedCategory === matched.id : false;
          return (
            <button
              key={item.slug}
              type="button"
              className={`category-icon-btn ${isActive ? 'active' : ''}`}
              data-testid={`category-icon-${item.slug}`}
              aria-pressed={isActive}
              onClick={() => onGoToCosmeticCategory(item.slug)}
            >
              <span className="category-thumb-wrap" aria-hidden="true">
                <img
                  src={item.thumb}
                  alt=""
                  className="category-thumb-img"
                  onError={e => {
                    if (e.currentTarget.src !== IMAGE_PLACEHOLDER) e.currentTarget.src = IMAGE_PLACEHOLDER;
                  }}
                />
              </span>
              <span>{matched?.name ?? item.label}</span>
            </button>
          );
        })}
      </section>

      {/* Khu vực sản phẩm chính — Bố cục 2 cột: Bộ lọc cột trái + Lưới sản phẩm bên phải */}
      <div style={{ marginBottom: 32 }}>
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
          onViewAll={onViewAllProducts}
        />
      </div>

      {/* Flash Sale — 4 sản phẩm nổi bật */}
      {selectedCategory === null && flashSaleProducts.length > 0 && (
        <section className="flash-sale-section" data-testid="flash-sale-section" aria-label="Flash Sale">
          <div className="shop-strip-header">
            <h2>Ưu đãi trong ngày</h2>
            <span>
              Kết thúc sau&nbsp;
              <strong data-testid="flash-sale-countdown" style={{ color: 'var(--dafl-rose)', fontSize: '1.05rem' }}>{flashCountdown}</strong>
            </span>
          </div>
          <div className="products-grid">
            {flashSaleProducts.map(product => (
              <div key={product.id} data-testid={`flash-sale-item-${product.id}`}>
                {renderSectionCard(product, '-flash')}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bán chạy + Gợi ý cho bạn — mỗi khung 4 sản phẩm tinh gọn */}
      {selectedCategory === null && products.length > 0 && (
        <>
          <section className="best-seller-section" data-testid="best-seller-section" aria-label="Bán chạy">
            <div className="shop-strip-header">
              <h2>Bán chạy</h2>
              <span>Được lựa chọn nhiều tuần này</span>
            </div>
            <div className="products-grid">
              {bestSellerProducts.map(product => renderSectionCard(product, '-best'))}
            </div>
          </section>
          {suggestedProducts.length > 0 && (
            <section className="suggested-section" data-testid="suggested-section" aria-label="Gợi ý cho bạn">
              <div className="shop-strip-header">
                <h2>Gợi ý cho bạn</h2>
                <span>Có thể phù hợp với chu trình dưỡng da của bạn</span>
              </div>
              <div className="products-grid">
                {suggestedProducts.map(product => renderSectionCard(product, '-suggest'))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Khung giới thiệu thương hiệu kiểu editorial gọn gàng, không lặp box hồng AI */}
      <section className="home-editorial-band" aria-label="Câu chuyện DAFL">
        <div className="home-editorial-media">
          <img src="/images/about-story.jpg" alt="Không gian mỹ phẩm DAFL" className="home-editorial-img" />
        </div>
        <div className="home-editorial-copy">
          <span className="home-editorial-kicker">DAFL BEAUTY &amp; CARE</span>
          <h2>Chăm sóc vẻ đẹp tự nhiên mỗi ngày</h2>
          <p>
            Tuyển chọn những dòng mỹ phẩm chăm sóc da, trang điểm và nước hoa được ưa chuộng với thông tin rõ ràng,
            tồn kho cập nhật trực tiếp và quy trình đặt hàng thuận tiện trên toàn quốc.
          </p>
          <button
            type="button"
            className="btn home-editorial-btn"
            onClick={onNavigateAbout}
          >
            Tìm hiểu về DAFL <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </>
  );
};
