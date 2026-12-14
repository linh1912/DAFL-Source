import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Layers,
  Minus,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { User } from '../../../../../Shared/types';
import { formatPrice } from '../../../utils/formatters';
import { resolveGalleryImages } from '../../../utils/images';
import { ProductGallery } from '../components/ProductGallery';
import { ReviewForm } from '../components/ReviewForm';
import { Product, ProductDetail } from '../types/products.types';
import { getProductDetailExtra } from '../utils/productDetailHelper';

interface ProductDetailPageProps {
  selectedProduct: ProductDetail | null;
  productDetailLoading: boolean;
  productNotFound: boolean;
  detailQuantity: number;
  setDetailQuantity: React.Dispatch<React.SetStateAction<number>>;
  detailTab: 'desc' | 'ingredients' | 'policy';
  setDetailTab: (tab: 'desc' | 'ingredients' | 'policy') => void;
  products: Product[];
  user: User | null;
  onNavigateHome: () => void;
  onNavigateLogin: () => void;
  onAddToCart: (product: Product, qty?: number) => void;
  onBuyNow: (product: Product, qty?: number) => void;
  onReviewSubmitted: (productId: string) => void;
  renderSectionCard: (product: Product, suffix: string) => React.ReactNode;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  selectedProduct,
  productDetailLoading,
  productNotFound,
  detailQuantity,
  setDetailQuantity,
  detailTab,
  setDetailTab,
  products,
  user,
  onNavigateHome,
  onNavigateLogin,
  onAddToCart,
  onBuyNow,
  onReviewSubmitted,
  renderSectionCard,
}) => {
  return (
    <section className="product-detail-page" data-testid="product-detail-page">
      <nav className="dafl-breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <span>/</span>
        <Link to="/products">Sản phẩm</Link>
        {selectedProduct && (
          <>
            <span>/</span>
            <span aria-current="page">{selectedProduct.name}</span>
          </>
        )}
      </nav>
      <div className="product-detail-page-card">
        <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '6px 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6 }}
            onClick={onNavigateHome}
            data-testid="product-detail-back-btn"
          >
            <ArrowLeft size={16} /> Tiếp tục mua sắm
          </button>
          {selectedProduct && (
            <span className="product-category-badge" style={{ position: 'static' }}>
              {selectedProduct.categoryName}
            </span>
          )}
        </div>

        {productDetailLoading ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
            <RefreshCw size={32} className="spin" style={{ margin: '0 auto 12px', color: 'var(--primary)' }} />
            <p>Đang tải thông tin chi tiết sản phẩm...</p>
          </div>
        ) : productNotFound || !selectedProduct ? (
          <div style={{ textAlign: 'center', padding: '60px 0' }} data-testid="product-not-found-page">
            <Package size={48} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
            <h3 style={{ fontSize: '1.2rem', marginBottom: 8 }}>404 - Không tìm thấy sản phẩm</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Sản phẩm không tồn tại hoặc đã ngừng bán.
            </p>
            <button type="button" className="btn btn-primary" onClick={onNavigateHome} style={{ marginTop: 12 }}>
              Quay lại trang chủ
            </button>
          </div>
        ) : (
          <>
            <div className="product-detail-layout">
              <div>
                <ProductGallery
                  images={resolveGalleryImages(selectedProduct.imageUrl, selectedProduct.images)}
                  alt={selectedProduct.name}
                />
                <div className="product-trust-badges">
                  <div className="product-trust-badge">
                    <Truck size={14} color="var(--primary)" /> Miễn phí vận chuyển
                  </div>
                  <div className="product-trust-badge">
                    <RotateCcw size={14} color="var(--primary)" /> Đổi trả trong 7 ngày
                  </div>
                  <div className="product-trust-badge">
                    <ShieldCheck size={14} color="var(--primary)" /> Thanh toán an toàn
                  </div>
                </div>
              </div>

              <div>
                <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: 8, color: 'var(--text-main)', lineHeight: 1.25 }}>{selectedProduct.name}</h1>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700, fontSize: '0.9rem' }}>
                    <Star size={15} fill="#f5a623" color="#f5a623" />
                    {(selectedProduct.rating ?? 5).toFixed(1)}
                  </span>
                  <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    ({selectedProduct.evaluations?.length ?? selectedProduct.reviewCount ?? 0} đánh giá)
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 16 }}>
                  <span style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--primary)' }}>
                    {formatPrice(selectedProduct.price)}
                  </span>
                  {selectedProduct.originalPrice && (
                    <span style={{ fontSize: '1rem', color: 'var(--text-dim)', textDecoration: 'line-through' }}>
                      {formatPrice(selectedProduct.originalPrice)}
                    </span>
                  )}
                  {selectedProduct.originalPrice && selectedProduct.originalPrice > selectedProduct.price && (
                    <span style={{ fontSize: '0.8rem', background: 'var(--dafl-blush-2)', color: 'var(--primary)', padding: '3px 10px', borderRadius: 999, fontWeight: 700 }}>
                      -{Math.round(((selectedProduct.originalPrice - selectedProduct.price) / selectedProduct.originalPrice) * 100)}%
                    </span>
                  )}
                </div>

                <div className="product-detail-desc" style={{ marginBottom: 16 }}>
                  {selectedProduct.description}
                </div>

                <div className={`product-detail-stock-pill ${selectedProduct.availableStock > 0 ? 'in-stock' : 'out-stock'}`}>
                  <span>●</span>
                  <span>{selectedProduct.availableStock > 0 ? `Còn hàng (${selectedProduct.availableStock} sản phẩm)` : 'Hết hàng'}</span>
                </div>

                {/* Biến thể: BE hiện có một biến thể duy nhất cho mỗi sản phẩm (chính sản phẩm). */}
                <div style={{ marginBottom: 18 }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, display: 'block', marginBottom: 8 }}>Phiên bản:</span>
                  <button
                    type="button"
                    className="variant-option active"
                    data-testid={`variant-option-${selectedProduct.id}`}
                    disabled={selectedProduct.availableStock <= 0}
                  >
                    Mặc định
                  </button>
                </div>

                {selectedProduct.availableStock <= 0 ? (
                  <div
                    data-testid="detail-out-of-stock-notice"
                    style={{ background: 'rgba(200, 53, 94, 0.08)', border: '1px solid rgba(200, 53, 94, 0.25)', color: '#b91c1c', borderRadius: 12, padding: '10px 14px', fontSize: '0.88rem', marginBottom: 20 }}
                  >
                    Sản phẩm đã hết hàng — hiện không thể thêm vào giỏ hoặc mua ngay.
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Số lượng:</span>
                    <div className="cart-item-actions">
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => setDetailQuantity(q => Math.max(1, q - 1))}
                        disabled={detailQuantity <= 1}
                        data-testid="detail-qty-minus"
                        title="Giảm số lượng"
                      >
                        <Minus size={14} />
                      </button>
                      <span style={{ minWidth: 28, textAlign: 'center', fontWeight: 700 }} data-testid="detail-qty-value">
                        {detailQuantity}
                      </span>
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => setDetailQuantity(q => Math.min(selectedProduct.availableStock, q + 1))}
                        disabled={detailQuantity >= selectedProduct.availableStock}
                        data-testid="detail-qty-plus"
                        title="Tăng số lượng"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: '100%', padding: '13px', borderRadius: 999, border: '1px solid #F0B6C7' }}
                    onClick={() => {
                      onAddToCart(selectedProduct, detailQuantity);
                    }}
                    disabled={selectedProduct.availableStock <= 0}
                    data-testid="detail-add-to-cart-btn"
                  >
                    <Plus size={16} /> Thêm vào giỏ hàng
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: '100%', padding: '13px', borderRadius: 999 }}
                    onClick={() => {
                      onBuyNow(selectedProduct, detailQuantity);
                    }}
                    disabled={selectedProduct.availableStock <= 0}
                    data-testid="buy-now-btn"
                  >
                    Mua ngay
                  </button>
                </div>
              </div>
            </div>

            {/* Tab thông tin chi tiết sản phẩm */}
            {(() => {
              const extra = getProductDetailExtra(selectedProduct);
              return (
                <div className="product-detail-expanded" style={{ marginTop: 28 }}>
                  <div className="product-detail-tabs" role="tablist" aria-label="Thông tin sản phẩm">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={detailTab === 'desc'}
                      className={`product-detail-tab-btn ${detailTab === 'desc' ? 'active' : ''}`}
                      onClick={() => setDetailTab('desc')}
                    >
                      Mô tả sản phẩm
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={detailTab === 'ingredients'}
                      className={`product-detail-tab-btn ${detailTab === 'ingredients' ? 'active' : ''}`}
                      onClick={() => setDetailTab('ingredients')}
                    >
                      Thành phần &amp; Công dụng
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={detailTab === 'policy'}
                      className={`product-detail-tab-btn ${detailTab === 'policy' ? 'active' : ''}`}
                      onClick={() => setDetailTab('policy')}
                    >
                      Hướng dẫn &amp; Chính sách
                    </button>
                    <button
                      type="button"
                      className="product-detail-tab-btn"
                      onClick={() => document.getElementById('product-reviews-anchor')?.scrollIntoView({ behavior: 'smooth' })}
                    >
                      Đánh giá ({selectedProduct.evaluations?.length ?? selectedProduct.reviewCount ?? 0})
                    </button>
                  </div>

                  {detailTab === 'desc' && (
                    <div className="detail-section">
                      <h4 className="detail-section-title">
                        <Sparkles size={18} color="var(--primary)" /> Đặc điểm nổi bật &amp; Giới thiệu
                      </h4>
                      <ul style={{ paddingLeft: 20, margin: '0 0 18px', lineHeight: 1.8 }}>
                        {extra.highlights.map((h, idx) => (
                          <li key={idx} style={{ color: 'var(--text-main)', fontSize: '0.92rem', marginBottom: 6 }}>
                            {h}
                          </li>
                        ))}
                      </ul>
                      <div style={{ background: 'var(--bg-subtle)', padding: 18, borderRadius: 14, border: '1px solid var(--border-subtle)' }}>
                        {extra.detailedArticle.map((para, idx) => (
                          <p key={idx} className="detail-article-p" style={{ marginBottom: idx === extra.detailedArticle.length - 1 ? 0 : 12 }}>
                            {para}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {detailTab === 'ingredients' && (
                    <div className="detail-section">
                      <h4 className="detail-section-title">
                        <Layers size={18} color="var(--primary)" /> Thông số &amp; Ưu điểm nổi bật
                      </h4>
                      <table className="specs-table" style={{ marginBottom: 18 }}>
                        <tbody>
                          {extra.specs.map((item, idx) => (
                            <tr key={idx}>
                              <td className="specs-label">{item.label}</td>
                              <td className="specs-value">{item.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div className="features-grid">
                        {extra.features.map((feat, idx) => (
                          <div key={idx} className="feature-box">
                            <div className="feature-box-title">✓ {feat.title}</div>
                            <div className="feature-box-desc">{feat.desc}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {detailTab === 'policy' && (
                    <div className="detail-section">
                      <h4 className="detail-section-title">
                        <CheckCircle2 size={18} color="#10b981" /> Hướng dẫn sử dụng &amp; Chính sách đổi trả
                      </h4>
                      <div style={{ background: 'var(--bg-subtle)', padding: 16, borderRadius: 14, border: '1px solid var(--border-subtle)', marginBottom: 18 }}>
                        <ol style={{ paddingLeft: 20, margin: 0, lineHeight: 1.8 }}>
                          {extra.usageGuide.map((g, idx) => (
                            <li key={idx} style={{ color: 'var(--text-main)', fontSize: '0.9rem', marginBottom: 4 }}>
                              {g}
                            </li>
                          ))}
                        </ol>
                      </div>
                      <div className="guarantees-grid">
                        {extra.guarantees.map((g, idx) => (
                          <div key={idx} className="guarantee-card">
                            <div>
                              <div className="guarantee-title">{g.title}</div>
                              <div className="guarantee-desc">{g.desc}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Đánh giá của khách hàng */}
            {(() => {
              const evals = selectedProduct.evaluations ?? [];
              const avg = evals.length > 0
                ? evals.reduce((s, e) => s + (e.rating || 0), 0) / evals.length
                : (selectedProduct.rating ?? 0);
              const total = evals.length > 0 ? evals.length : (selectedProduct.reviewCount ?? 0);
              const dist = [5, 4, 3, 2, 1].map(star => ({
                star,
                count: evals.filter(e => e.rating === star).length,
              }));
              const maxCount = Math.max(1, ...dist.map(d => d.count));
              return (
                <section id="product-reviews-anchor" className="detail-section" data-testid="product-reviews-section" style={{ marginTop: 28 }}>
                  <h4 className="detail-section-title">
                    <Star size={18} color="var(--primary)" /> Đánh giá của khách hàng
                  </h4>
                  {evals.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '1rem', margin: 0 }}>
                      Chưa có đánh giá nào — hãy là người đầu tiên đánh giá sản phẩm này.
                    </p>
                  ) : (
                    <>
                      <div
                        data-testid="product-rating-summary"
                        style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap', background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)', borderRadius: 12, padding: 18, marginBottom: 16 }}
                      >
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--primary)', lineHeight: 1 }}>{avg.toFixed(1)}</div>
                          <div style={{ display: 'flex', gap: 2, justifyContent: 'center', margin: '6px 0' }}>
                            {[1, 2, 3, 4, 5].map(i => (
                              <Star key={i} size={18} fill={i <= Math.round(avg) ? '#f5a623' : 'none'} color="#f5a623" />
                            ))}
                          </div>
                          <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{total} đánh giá</div>
                        </div>
                        <div style={{ flex: 1, minWidth: 220 }}>
                          {dist.map(d => (
                            <div key={d.star} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, fontSize: '0.9rem' }}>
                              <span style={{ width: 28 }}>{d.star} ★</span>
                              <div style={{ flex: 1, height: 8, background: '#f0f0f0', borderRadius: 999, overflow: 'hidden' }}>
                                <div style={{ width: `${(d.count / maxCount) * 100}%`, height: '100%', background: '#d81b60', borderRadius: 999 }} />
                              </div>
                              <span style={{ width: 24, textAlign: 'right', color: 'var(--text-muted)' }}>{d.count}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                        {evals.map(ev => (
                          <li key={ev.id} data-testid="product-review-item" style={{ borderBottom: '1px solid var(--border-subtle)', padding: '12px 0' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                              <span style={{ width: 36, height: 36, borderRadius: '50%', background: '#ffe8f0', color: '#d81b60', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0 }}>
                                {(ev.userName || 'K').charAt(0).toUpperCase()}
                              </span>
                              <div>
                                <div style={{ fontWeight: 700, fontSize: '1rem' }}>{ev.userName}</div>
                                <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                                  {[1, 2, 3, 4, 5].map(i => (
                                    <Star key={i} size={14} fill={i <= ev.rating ? '#f5a623' : 'none'} color="#f5a623" />
                                  ))}
                                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginLeft: 6 }}>
                                    {new Date(ev.createdAt).toLocaleDateString('vi-VN')}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <p style={{ margin: 0, fontSize: '1rem', lineHeight: 1.6 }}>{ev.comment}</p>
                            {ev.adminReply && (
                              <div
                                data-testid="product-review-admin-reply"
                                style={{
                                  marginTop: 8,
                                  padding: '10px 12px',
                                  borderRadius: 8,
                                  background: '#fff5f8',
                                  borderLeft: '3px solid #d81b60',
                                  fontSize: '0.92rem',
                                }}
                              >
                                <strong style={{ color: '#d81b60' }}>Phản hồi từ DAFL Store:</strong>{' '}
                                <span>{ev.adminReply}</span>
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <ReviewForm
                    productId={selectedProduct.id}
                    userId={user?.id ?? null}
                    defaultName={user?.fullName ?? ''}
                    canReview={Boolean(user && selectedProduct.canReview)}
                    eligibilityReason={
                      !user
                        ? 'Vui lòng đăng nhập và mua sản phẩm thành công để gửi đánh giá.'
                        : (selectedProduct.reviewEligibilityReason || 'Chỉ khách hàng đã mua và nhận sản phẩm này mới có thể đánh giá.')
                    }
                    onRequireLogin={onNavigateLogin}
                    onSubmitted={() => onReviewSubmitted(selectedProduct.id)}
                  />
                </section>
              );
            })()}

            {/* Sản phẩm liên quan */}
            {(() => {
              const related = products
                .filter(p => p.id !== selectedProduct.id && (p.categoryId === selectedProduct.categoryId || !selectedProduct.categoryId))
                .slice(0, 4);
              const fallbackRelated = related.length > 0
                ? related
                : products.filter(p => p.id !== selectedProduct.id).slice(0, 4);
              if (fallbackRelated.length === 0) return null;
              return (
                <section style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border-subtle)' }} aria-label="Sản phẩm liên quan">
                  <div className="section-header-luxury">
                    <div>
                      <h2>Sản phẩm liên quan</h2>
                      <p>Gợi ý cùng danh mục có thể bạn quan tâm</p>
                    </div>
                  </div>
                  <div className="products-grid">
                    {fallbackRelated.map(p => renderSectionCard(p, '-related'))}
                  </div>
                </section>
              );
            })()}
          </>
        )}
      </div>
    </section>
  );
};
