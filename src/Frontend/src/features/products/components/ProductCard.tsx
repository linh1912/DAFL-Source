import React, { useState } from 'react';
import { Star, Heart } from 'lucide-react';
import { Product } from '../../../../../Shared/types';
import { formatPrice } from '../../../utils/formatters';
import { IMAGE_PLACEHOLDER, enhanceImageUrl } from '../../../utils/images';

export interface ProductCardProps {
  product: Product;
  onOpenDetail: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onOpenDetail,
  onAddToCart,
}) => {
  const [liked, setLiked] = useState(false);
  const isOutOfStock = product.availableStock <= 0;
  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : null;

  const filledStars = Math.max(1, Math.min(5, Math.round(product.rating || 5)));
  const resolvedImage = enhanceImageUrl(product.imageUrl);

  return (
    <div
      className="product-card"
      onClick={() => onOpenDetail(product)}
      data-testid={`product-card-${product.id}`}
    >
      <div className="product-image-wrap">
        <img
          src={resolvedImage}
          alt={product.name}
          className="product-image"
          loading="lazy"
          decoding="async"
          onError={e => {
            if (e.currentTarget.src !== IMAGE_PLACEHOLDER) e.currentTarget.src = IMAGE_PLACEHOLDER;
          }}
        />
        {discountPercent !== null && (
          <span className="product-discount-badge">-{discountPercent}%</span>
        )}
        <button
          type="button"
          className={`product-wishlist-btn ${liked ? 'active' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            setLiked(prev => !prev);
          }}
          aria-label="Yêu thích sản phẩm"
          title="Yêu thích"
        >
          <Heart size={15} fill={liked ? '#C84664' : 'none'} />
        </button>
      </div>

      <div className="product-content">
        <div className="product-eyebrow">
          {product.categoryName || 'DAFL BEAUTY'}
        </div>

        <div className="product-title-price-row">
          <h3 className="product-name" data-testid={`product-name-${product.id}`}>
            {product.name}
          </h3>
          <div className="product-price-block">
            <span className="product-price" data-testid={`product-price-${product.id}`}>
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="product-original-price">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>
        </div>

        <div className="product-meta-row">
          <div className="product-rating-line" aria-label={`${product.rating ? product.rating.toFixed(1) : '5.0'} sao`}>
            <span className="product-stars" aria-hidden="true">
              {[1, 2, 3, 4, 5].map(star => (
                <Star
                  key={star}
                  size={12}
                  fill={star <= filledStars ? '#B5C467' : 'none'}
                  color={star <= filledStars ? '#9FB24E' : '#D4C7CC'}
                />
              ))}
            </span>
            <span>({product.reviewCount || 0})</span>
          </div>
          <span className={`product-stock ${isOutOfStock ? 'out' : ''}`} data-testid={`product-stock-${product.id}`}>
            {isOutOfStock ? 'Hết hàng' : `Còn ${product.availableStock}`}
          </span>
        </div>

        <div className="product-footer">
          <button
            type="button"
            className="btn btn-primary product-add-btn"
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(product);
            }}
            disabled={isOutOfStock}
            data-testid={`add-to-cart-btn-${product.id}`}
            title={isOutOfStock ? 'Sản phẩm tạm hết hàng' : 'Thêm vào giỏ hàng'}
          >
            {isOutOfStock ? 'Hết hàng' : 'Thêm vào giỏ'}
          </button>
        </div>
      </div>
    </div>
  );
};
