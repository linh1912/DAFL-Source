import React from 'react';
import { Link } from 'react-router-dom';
import { Tag, Copy, Sparkles, ArrowRight, Heart, ShoppingBag, Headphones } from 'lucide-react';
import { Product, Voucher } from '../../../../Shared/types';
import { formatPrice } from '../../utils/formatters';
import { ProductCard } from '../../features/products/components/ProductCard';

export interface PromotionsPageProps {
  vouchers: Voucher[];
  products: Product[];
  onCopyCode: (code: string) => void;
  onOpenDetail: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onGoShop: () => void;
}

export const PromotionsPage: React.FC<PromotionsPageProps> = ({
  vouchers,
  products,
  onCopyCode,
  onOpenDetail,
  onAddToCart,
  onGoShop,
}) => {
  const discountedProducts = products.filter(p => p.originalPrice && p.originalPrice > p.price);

  return (
    <section className="promotions-page" data-testid="promotions-page">
      <nav className="dafl-breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <span>/</span>
        <span aria-current="page">Khuyến mãi</span>
      </nav>

      <div className="catalog-hero-banner">
        <div>
          <span className="brand-story-badge">ƯU ĐÃI ĐANG DIỄN RA</span>
          <h1>Chương trình khuyến mãi DAFL</h1>
          <p>Mã giảm giá chính thức và sản phẩm làm đẹp đang ưu đãi từ hệ thống.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onGoShop}>
          Mua sắm ngay <ArrowRight size={16} />
        </button>
      </div>

      <div style={{ marginBottom: 32 }}>
        <div className="section-header-luxury">
          <div>
            <h2>Mã giảm giá đang áp dụng</h2>
            <p>Sao chép mã và nhập tại bước giỏ hàng để được giảm giá trực tiếp.</p>
          </div>
        </div>
        {vouchers.length === 0 ? (
          <div className="shop-empty-state">
            <p>Hiện chưa có mã khuyến mãi nào đang mở.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {vouchers.map(v => (
              <div
                key={v.code}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 18,
                  padding: 20,
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: 'var(--dafl-blush-2)',
                      color: 'var(--primary)',
                      fontWeight: 800,
                      fontSize: '0.9rem',
                      padding: '5px 12px',
                      borderRadius: 999,
                    }}
                  >
                    <Tag size={14} /> {v.code}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                    onClick={() => onCopyCode(v.code)}
                  >
                    <Copy size={13} /> Sao chép
                  </button>
                </div>
                <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                  {v.discountType === 'Percentage'
                    ? `Giảm ${v.discountValue}%${v.maxDiscountAmount ? ` (tối đa ${formatPrice(v.maxDiscountAmount)})` : ''}`
                    : `Giảm ${formatPrice(v.discountValue)}`}
                </div>
                {v.description && (
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: 0 }}>{v.description}</p>
                )}
                <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: 'auto' }}>
                  {v.minOrderAmount > 0 ? `Đơn tối thiểu ${formatPrice(v.minOrderAmount)}` : 'Áp dụng mọi đơn hàng'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="section-header-luxury">
          <div>
            <h2>Sản phẩm đang giảm giá</h2>
            <p>Cập nhật trực tiếp theo giá niêm yết và giá khuyến mãi hiện tại.</p>
          </div>
        </div>
        {discountedProducts.length === 0 ? (
          <div className="shop-empty-state">
            <p>Hiện chưa có sản phẩm nào đang giảm giá trong danh sách hiện tại.</p>
          </div>
        ) : (
          <div className="products-grid">
            {discountedProducts.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                onOpenDetail={onOpenDetail}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export const AboutPage: React.FC<{ onExploreProducts: () => void }> = ({ onExploreProducts }) => (
  <section className="about-page" data-testid="about-page">
    <nav className="dafl-breadcrumb" aria-label="Đường dẫn">
      <Link to="/">Trang chủ</Link>
      <span>/</span>
      <span aria-current="page">Giới thiệu</span>
    </nav>

    {/* Khu vực 1 – Banner thương hiệu */}
    <div className="about-hero-banner">
      <div className="about-hero-copy">
        <span className="brand-story-badge">DAFL BEAUTY &amp; CARE</span>
        <h1>Nâng niu vẻ đẹp tự nhiên mỗi ngày</h1>
        <p className="about-slogan">
          “Tinh tế trong từng lựa chọn làm đẹp — minh bạch từ trải nghiệm đến đơn hàng.”
        </p>
        <p className="about-intro-text">
          DAFL mang đến không gian mua sắm mỹ phẩm trực tuyến hiện đại, nơi bạn dễ dàng tìm thấy các dòng chăm sóc da,
          son môi, trang điểm và chăm sóc tóc phù hợp nhu cầu cá nhân với giá bán rõ ràng và tồn kho cập nhật theo thời gian thực.
        </p>
        <button type="button" className="btn btn-primary about-hero-cta" onClick={onExploreProducts}>
          Khám phá sản phẩm <ArrowRight size={16} />
        </button>
      </div>
      <div className="about-hero-media">
        <img
          src="/images/about-banner.jpg"
          alt="Bộ sưu tập mỹ phẩm tinh tế tại DAFL"
          className="about-hero-img"
        />
      </div>
    </div>

    {/* Khu vực 2 – Câu chuyện thương hiệu */}
    <div className="about-story-grid">
      <div className="about-story-media">
        <img
          src="/images/about-story.jpg"
          alt="Khoảnh khắc chăm sóc da tinh tế cùng DAFL"
          className="about-story-img"
        />
      </div>
      <div className="about-story-content">
        <span className="about-section-eyebrow">CÂU CHUYỆN THƯƠNG HIỆU</span>
        <h2>Bắt đầu từ mong muốn đơn giản hóa hành trình làm đẹp</h2>
        <p>
          Thay vì phải tìm kiếm qua nhiều nguồn thông tin rời rạc, DAFL xây dựng một nền tảng thương mại điện tử chuyên biệt
          cho mỹ phẩm với cấu trúc danh mục khoa học, bộ lọc giá trực quan và trang chi tiết sản phẩm đầy đủ mô tả, thành phần, công dụng.
        </p>
        <p>
          Mỗi bước trong quy trình mua sắm tại DAFL — từ việc xem sản phẩm, thêm vào giỏ hàng, áp dụng mã giảm giá đến thanh toán COD hoặc
          trực tuyến PayOS và theo dõi trạng thái đơn hàng — đều được thiết kế liền mạch, rõ ràng và thân thiện với người dùng.
        </p>
      </div>
    </div>

    {/* Khu vực 3 – Giá trị DAFL hướng tới */}
    <div className="about-values-section">
      <div className="about-values-header">
        <span className="about-section-eyebrow">GIÁ TRỊ CỐT LÕI</span>
        <h2>Những giá trị DAFL hướng tới</h2>
        <p>Tập trung vào chất lượng hiển thị, sự thuận tiện và trải nghiệm khách hàng xuyên suốt.</p>
      </div>

      <div className="about-values-grid">
        <article className="about-value-card">
          <div className="about-value-icon">
            <Sparkles size={20} color="#C84664" />
          </div>
          <h3>Chất lượng sản phẩm</h3>
          <p>
            Hiển thị đầy đủ hình ảnh, mô tả, thành phần, công dụng, đánh giá người mua và số lượng tồn kho thực tế cho từng sản phẩm.
          </p>
        </article>

        <article className="about-value-card">
          <div className="about-value-icon">
            <Heart size={20} color="#C84664" />
          </div>
          <h3>Trải nghiệm mua sắm</h3>
          <p>
            Giao diện trắng – hồng phấn thanh lịch, tìm kiếm nhanh theo tên hoặc từ khóa và sắp xếp sản phẩm theo đúng nhu cầu làm đẹp.
          </p>
        </article>

        <article className="about-value-card">
          <div className="about-value-icon">
            <ShoppingBag size={20} color="#C84664" />
          </div>
          <h3>Sự thuận tiện</h3>
          <p>
            Quản lý giỏ hàng linh hoạt, lưu sẵn sổ địa chỉ giao nhận, hỗ trợ COD và PayOS cùng theo dõi chi tiết từng trạng thái đơn hàng.
          </p>
        </article>

        <article className="about-value-card">
          <div className="about-value-icon">
            <Headphones size={20} color="#C84664" />
          </div>
          <h3>Dịch vụ khách hàng</h3>
          <p>
            Tích điểm hội viên rõ ràng trên từng đơn hoàn tất, thông báo trạng thái đơn kịp thời và hỗ trợ khách hàng tận tâm qua hotline 1900 0000.
          </p>
        </article>
      </div>
    </div>
  </section>
);
