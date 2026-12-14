import React, { useState } from 'react';
import { ShoppingBag, X, CreditCard, Clock, Copy, Check, RotateCcw, ArrowLeft, AlertTriangle, MapPin } from 'lucide-react';
import { CartItem, Voucher, CheckoutResult, User } from '../../../../../Shared/types';
import { formatPrice, formatTime } from '../../../utils/formatters';
import { CartItemRow } from './CartItemRow';
import { VoucherSection } from './VoucherSection';
import { UsePointsSection } from './UsePointsSection';
import { CheckoutForm, CheckoutFormValues, COD_MAX_TOTAL, PaymentMethodChoice } from '../../checkout/components/CheckoutForm';
import { PayOSGatewayView } from '../../checkout/components/PayOSGatewayView';

export interface CartDrawerProps {
  isOpen?: boolean;
  onClose: () => void;
  cart: CartItem[];
  vouchers: Voucher[];
  voucherCodeInput: string;
  setVoucherCodeInput: (val: string) => void;
  appliedVoucher: { code: string; discountAmount: number } | null;
  voucherMessage: string | null;
  rawSubTotal: number;
  /** Phí ship ước tính (O1: 25.000đ, miễn phí khi tạm tính ≥ 299.000đ) — finalTotal đã gồm phí này. */
  shippingFee?: number;
  finalTotal: number;
  totalItemCount: number;
  customerName: string;
  setCustomerName: (val: string) => void;
  customerEmail: string;
  setCustomerEmail: (val: string) => void;
  customerPhone: string;
  setCustomerPhone: (val: string) => void;
  shippingAddress: string;
  setShippingAddress: (val: string) => void;
  checkoutResult: CheckoutResult | null;
  isCheckingOut: boolean;
  orderStatus: string;
  timeLeft: number;
  onUpdateQuantity: (productId: string, delta: number) => void;
  /** Đặt số lượng trực tiếp cho một dòng giỏ (CN-06.3). */
  onSetQuantity?: (productId: string, quantity: number) => void;
  /** Xóa hẳn một dòng giỏ sau khi người dùng xác nhận (CN-06.4). */
  onRemoveItem?: (productId: string) => void;
  /** Lỗi đặt hàng từ BE — hiển thị nguyên văn phía trên form thanh toán (CN-07). */
  checkoutError?: string | null;
  /** Giá trong giỏ vừa thay đổi → hiển thị checkout-price-changed-notice, yêu cầu xác nhận lại (CN-07 E2). */
  priceChangedPending?: boolean;
  /** Địa chỉ giao hàng của đơn vừa đặt — hiển thị trong order-success-view. */
  lastOrderAddress?: string;
  onApplyVoucher: (code?: string) => void;
  onRemoveVoucher: () => void;
  onCheckout: (e: React.FormEvent, values?: CheckoutFormValues) => void;
  onNavigateToOrders: () => void;
  onNavigateToHome: () => void;
  onCopyOrderCode?: (orderCode: number) => void;
  onManualRecheckOrder?: (orderCode: number) => void;
  onSimulateSuccess?: () => void;
  onResetCheckout?: () => void;
  user?: User | null;
  onRequireAuth?: () => void;
  isModal?: boolean;
  /** Điểm hội viên ở checkout (đợt 15, phần 2/4) — App.tsx fetch từ
   *  GET /api/membership/me và truyền xuống; CartDrawer chỉ hiển thị. */
  pointsAvailable?: number;
  pointsMaxPointsPercent?: number;
  pointsTierLabel?: string;
  pointsMaxAllowed?: number;
  pointsToUse?: number;
  onPointsToUseChange?: (n: number) => void;
  pointsDisabledReason?: string | null;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  vouchers,
  voucherCodeInput,
  setVoucherCodeInput,
  appliedVoucher,
  voucherMessage,
  rawSubTotal,
  shippingFee,
  finalTotal,
  totalItemCount,
  customerName,
  setCustomerName,
  customerEmail,
  setCustomerEmail,
  customerPhone,
  setCustomerPhone,
  shippingAddress,
  setShippingAddress,
  checkoutResult,
  isCheckingOut,
  orderStatus,
  timeLeft,
  onUpdateQuantity,
  onSetQuantity,
  onRemoveItem,
  checkoutError,
  priceChangedPending,
  lastOrderAddress,
  onApplyVoucher,
  onRemoveVoucher,
  onCheckout,
  onNavigateToOrders,
  onNavigateToHome,
  onCopyOrderCode,
  onManualRecheckOrder,
  onSimulateSuccess,
  onResetCheckout,
  user,
  onRequireAuth,
  isModal = false,
  pointsAvailable,
  pointsMaxPointsPercent,
  pointsTierLabel,
  pointsMaxAllowed,
  pointsToUse,
  onPointsToUseChange,
  pointsDisabledReason,
}) => {
  // Dòng giỏ đang chờ xác nhận xóa (CN-06.4 — áp cho cả nút Xóa và giảm về 0).
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethodChoice>('COD');
  const pendingRemoveItem = pendingRemoveId ? cart.find(i => i.product.id === pendingRemoveId) : undefined;
  const hasUnavailable = cart.some(i => i.isAvailable === false);
  const isCodSuccess = !!checkoutResult && checkoutResult.paymentMethod === 'COD';
  const effectiveMethodForLabel: PaymentMethodChoice = finalTotal <= COD_MAX_TOTAL ? selectedPaymentMethod : 'PayOS';
  const checkoutSubmitLabel = isCheckingOut
    ? 'Đang xử lý đơn hàng...'
    : !user && onRequireAuth
    ? `Đăng nhập để thanh toán (${formatPrice(finalTotal)})`
    : effectiveMethodForLabel === 'COD'
    ? `Đặt hàng (${formatPrice(finalTotal)})`
    : `Thanh toán trực tuyến PayOS (${formatPrice(finalTotal)})`;

  if (isOpen === false) return null;

  const content = (
    <div
      className={`cart-container ${isModal ? `modal-content ${checkoutResult ? 'modal-content-lg' : ''}` : 'cart-page-content'}`}
      onClick={e => e.stopPropagation()}
      data-testid="cart-drawer"
    >
      <div className={isModal ? 'modal-header' : 'cart-page-header'}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {!isModal && (
            <button
              type="button"
              className="btn btn-secondary cart-back-link"
              style={{ padding: '6px 10px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 4 }}
              onClick={() => {
                onClose();
                onNavigateToHome?.();
              }}
              data-testid="cart-close-btn"
              title="Quay lại trang chủ"
            >
              <ArrowLeft size={16} /> Quay lại
            </button>
          )}
          <h2 className={isModal ? 'modal-title' : 'page-title'} style={{ margin: 0 }} data-testid="cart-drawer-title">
            <ShoppingBag size={24} color="var(--primary)" />
            {checkoutResult
              ? isCodSuccess
                ? 'Đặt hàng thành công'
                : 'Thanh toán PayOS'
              : 'Giỏ hàng'}
          </h2>
        </div>
        {isModal && (
          <button className="close-btn" onClick={onClose} data-testid="cart-close-btn" title="Đóng">
            <X size={20} />
          </button>
        )}
      </div>

      {/* View 1: Cart Items, Voucher, and Checkout Form */}
      {!checkoutResult ? (
        <>
          {cart.length === 0 ? (
            <div className="cart-empty-box" style={{ textAlign: 'center', padding: '48px 20px', color: '#9ca3af', minHeight: 360, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }} data-testid="cart-empty-state">
              <div style={{ width: 104, height: 104, borderRadius: '50%', background: 'var(--bg-subtle, #f3f4f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                <ShoppingBag size={72} style={{ opacity: 0.35 }} />
              </div>
              <h3 style={{ fontSize: '1.2rem', marginBottom: 8, color: 'var(--text-main)' }}>Giỏ hàng trống</h3>
              <p style={{ marginBottom: 20 }}>Khám phá deal mỹ phẩm ngay.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onClose();
                  onNavigateToHome?.();
                }}
                style={{ padding: '10px 24px', borderRadius: 999 }}
              >
                Tiếp tục mua sắm
              </button>
            </div>
          ) : isModal ? (
            <div>
              {hasUnavailable && (
                <div className="cart-unavailable-banner">
                  Một số sản phẩm trong giỏ đã ngừng bán hoặc hết hàng — các sản phẩm này không được tính vào tổng tiền và không thể đặt hàng.
                </div>
              )}
              <div style={{ maxHeight: 240, overflowY: 'auto', marginBottom: 16 }} data-testid="cart-items-list">
                {cart.map(item => (
                  <CartItemRow
                    key={item.product.id}
                    item={item}
                    onUpdateQuantity={onUpdateQuantity}
                    onSetQuantity={onSetQuantity}
                    onRemoveRequest={(productId) => setPendingRemoveId(productId)}
                  />
                ))}
              </div>
              <VoucherSection
                vouchers={vouchers}
                voucherCodeInput={voucherCodeInput}
                setVoucherCodeInput={setVoucherCodeInput}
                appliedVoucher={appliedVoucher}
                voucherMessage={voucherMessage}
                onApplyVoucher={onApplyVoucher}
                onRemoveVoucher={onRemoveVoucher}
              />
              <div
                className="cart-summary-card"
                style={{ marginTop: 14, marginBottom: 18 }}
                data-testid="cart-pricing-summary"
              >
                <h4 className="checkout-card-heading">Tóm tắt đơn hàng</h4>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  <span>Tạm tính ({totalItemCount} sản phẩm):</span>
                  <span data-testid="cart-raw-subtotal">{formatPrice(rawSubTotal)}</span>
                </div>
                {appliedVoucher && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.9rem', color: '#10b981', fontWeight: 600 }}>
                    <span>Khuyến mãi Voucher ({appliedVoucher.code}):</span>
                    <span data-testid="cart-voucher-discount">-{formatPrice(appliedVoucher.discountAmount)}</span>
                  </div>
                )}
                <UsePointsSection
                  availablePoints={pointsAvailable}
                  maxPointsPercent={pointsMaxPointsPercent}
                  tierLabel={pointsTierLabel}
                  maxAllowed={pointsMaxAllowed}
                  pointsToUse={pointsToUse}
                  onPointsToUseChange={onPointsToUseChange}
                  disabledReason={pointsDisabledReason}
                />
                {(pointsToUse ?? 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.9rem', color: '#10b981', fontWeight: 600 }}>
                    <span>Giảm giá bằng điểm hội viên:</span>
                    <span data-testid="cart-points-discount">-{formatPrice((pointsToUse ?? 0) * 1000)}</span>
                  </div>
                )}
                {shippingFee !== undefined && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    <span>Phí vận chuyển:</span>
                    <span data-testid="cart-shipping-fee">{shippingFee === 0 ? 'Miễn phí' : formatPrice(shippingFee)}</span>
                  </div>
                )}
                <div className="cart-summary-total-row">
                  <span>Tổng thanh toán:</span>
                  <span className="cart-summary-total-amount" data-testid="cart-final-total">{formatPrice(finalTotal)}</span>
                </div>
              </div>
              {priceChangedPending && (
                <div className="checkout-notice checkout-notice-warning" data-testid="checkout-price-changed-notice">
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    Giá của một số sản phẩm trong giỏ vừa thay đổi. Vui lòng kiểm tra lại giỏ hàng,
                    rồi nhấn nút đặt hàng một lần nữa để xác nhận mức giá mới.
                  </span>
                </div>
              )}
              {checkoutError && (
                <div className="checkout-notice checkout-notice-error" data-testid="checkout-error-msg">
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{checkoutError}</span>
                </div>
              )}
              <CheckoutForm
                customerName={customerName}
                setCustomerName={setCustomerName}
                customerEmail={customerEmail}
                setCustomerEmail={setCustomerEmail}
                customerPhone={customerPhone}
                setCustomerPhone={setCustomerPhone}
                shippingAddress={shippingAddress}
                setShippingAddress={setShippingAddress}
                finalTotal={finalTotal}
                isCheckingOut={isCheckingOut}
                onSubmit={onCheckout}
                user={user}
                onRequireAuth={onRequireAuth}
              />
            </div>
          ) : (
            <div className="cart-two-columns-layout">
              {/* Cột trái: Thông tin giao hàng + Phương thức thanh toán (theo bố cục mẫu) */}
              <div className="cart-left-col">
                <CheckoutForm
                  customerName={customerName}
                  setCustomerName={setCustomerName}
                  customerEmail={customerEmail}
                  setCustomerEmail={setCustomerEmail}
                  customerPhone={customerPhone}
                  setCustomerPhone={setCustomerPhone}
                  shippingAddress={shippingAddress}
                  setShippingAddress={setShippingAddress}
                  finalTotal={finalTotal}
                  isCheckingOut={isCheckingOut}
                  onSubmit={onCheckout}
                  user={user}
                  onRequireAuth={onRequireAuth}
                  externalSubmitFormId="dafl-checkout-form"
                  onPaymentMethodChange={setSelectedPaymentMethod}
                />
              </div>

              {/* Cột phải: Giỏ hàng + Mã khuyến mãi + Tóm tắt đơn hàng + Nút Đặt hàng */}
              <div className="cart-right-col">
                <div className="checkout-section-card" style={{ marginBottom: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h4 className="checkout-card-heading" style={{ margin: 0 }}>
                      Giỏ hàng ({totalItemCount})
                    </h4>
                  </div>
                  {hasUnavailable && (
                    <div className="cart-unavailable-banner">
                      Một số sản phẩm trong giỏ đã ngừng bán hoặc hết hàng — các sản phẩm này không được tính vào tổng tiền và không thể đặt hàng.
                    </div>
                  )}
                  <div data-testid="cart-items-list">
                    {cart.map(item => (
                      <CartItemRow
                        key={item.product.id}
                        item={item}
                        onUpdateQuantity={onUpdateQuantity}
                        onSetQuantity={onSetQuantity}
                        onRemoveRequest={(productId) => setPendingRemoveId(productId)}
                      />
                    ))}
                  </div>
                </div>

                <div className="checkout-section-card" style={{ marginBottom: 18 }}>
                  <h4 className="checkout-card-heading">Mã khuyến mãi</h4>
                  <VoucherSection
                    vouchers={vouchers}
                    voucherCodeInput={voucherCodeInput}
                    setVoucherCodeInput={setVoucherCodeInput}
                    appliedVoucher={appliedVoucher}
                    voucherMessage={voucherMessage}
                    onApplyVoucher={onApplyVoucher}
                    onRemoveVoucher={onRemoveVoucher}
                  />
                </div>

                <div
                  className="cart-summary-card checkout-section-card"
                  data-testid="cart-pricing-summary"
                >
                  <h4 className="checkout-card-heading">
                    Tóm tắt đơn hàng
                  </h4>
                  {/* Tiến độ freeship (đơn ≥ 299.000đ) */}
                  {(() => {
                    const FREE_SHIP_AT = 299000;
                    const remaining = Math.max(0, FREE_SHIP_AT - rawSubTotal);
                    const pct = Math.min(100, Math.round((rawSubTotal / FREE_SHIP_AT) * 100));
                    return (
                      <div className="freeship-progress" data-testid="cart-freeship-progress">
                        <div className="freeship-progress-label">
                          {remaining === 0 ? (
                            <span>Đã đủ điều kiện miễn phí vận chuyển</span>
                          ) : (
                            <span>Thêm <strong>{formatPrice(remaining)}</strong> để được miễn phí vận chuyển</span>
                          )}
                          <span>{pct}%</span>
                        </div>
                        <div className="freeship-progress-track">
                          <div className="freeship-progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })()}
                  <div className="cart-summary-line">
                    <span>Tạm tính ({totalItemCount} sản phẩm):</span>
                    <span data-testid="cart-raw-subtotal">{formatPrice(rawSubTotal)}</span>
                  </div>
                  {appliedVoucher && (
                    <div className="cart-summary-line discount">
                      <span>Khuyến mãi Voucher ({appliedVoucher.code}):</span>
                      <span data-testid="cart-voucher-discount">-{formatPrice(appliedVoucher.discountAmount)}</span>
                    </div>
                  )}
                  <UsePointsSection
                    availablePoints={pointsAvailable}
                    maxPointsPercent={pointsMaxPointsPercent}
                    tierLabel={pointsTierLabel}
                    maxAllowed={pointsMaxAllowed}
                    pointsToUse={pointsToUse}
                    onPointsToUseChange={onPointsToUseChange}
                    disabledReason={pointsDisabledReason}
                  />
                  {(pointsToUse ?? 0) > 0 && (
                    <div className="cart-summary-line discount">
                      <span>Giảm giá bằng điểm hội viên:</span>
                      <span data-testid="cart-points-discount">-{formatPrice((pointsToUse ?? 0) * 1000)}</span>
                    </div>
                  )}
                  {shippingFee !== undefined && (
                    <div className="cart-summary-line">
                      <span>Phí vận chuyển:</span>
                      <span data-testid="cart-shipping-fee">{shippingFee === 0 ? 'Miễn phí' : formatPrice(shippingFee)}</span>
                    </div>
                  )}
                  <div className="cart-summary-total-row">
                    <span>Tổng thanh toán:</span>
                    <span className="cart-summary-total-amount" data-testid="cart-final-total">{formatPrice(finalTotal)}</span>
                  </div>

                  {priceChangedPending && (
                    <div className="checkout-notice checkout-notice-warning" style={{ marginTop: 12 }} data-testid="checkout-price-changed-notice">
                      <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>
                        Giá của một số sản phẩm trong giỏ vừa thay đổi. Vui lòng kiểm tra lại giỏ hàng,
                        rồi nhấn nút đặt hàng một lần nữa để xác nhận mức giá mới.
                      </span>
                    </div>
                  )}

                  {checkoutError && (
                    <div className="checkout-notice checkout-notice-error" style={{ marginTop: 12 }} data-testid="checkout-error-msg">
                      <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{checkoutError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    form="dafl-checkout-form"
                    className="btn btn-primary checkout-submit-btn"
                    style={{ width: '100%', height: 50, padding: '0 16px', marginTop: 16, borderRadius: 12, fontSize: '0.96rem' }}
                    disabled={isCheckingOut}
                    data-testid="cart-checkout-btn"
                  >
                    {checkoutSubmitLabel}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Hộp xác nhận xóa sản phẩm khỏi giỏ (CN-06.4) */}
          {pendingRemoveItem && (
            <div className="modal-overlay" onClick={() => setPendingRemoveId(null)}>
              <div className="modal-content remove-confirm-dialog" onClick={e => e.stopPropagation()} data-testid="cart-remove-confirm-dialog">
                <div className="modal-header">
                  <h2 className="modal-title" style={{ margin: 0 }}>Xóa sản phẩm khỏi giỏ?</h2>
                  <button className="close-btn" onClick={() => setPendingRemoveId(null)} title="Đóng">
                    <X size={20} />
                  </button>
                </div>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: 18 }}>
                  Bạn có chắc muốn xóa <strong style={{ color: 'var(--text-main)' }}>{pendingRemoveItem.product.name}</strong> khỏi giỏ hàng không?
                </p>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setPendingRemoveId(null)}
                    data-testid="cart-remove-cancel-btn"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      onRemoveItem?.(pendingRemoveItem.product.id);
                      setPendingRemoveId(null);
                    }}
                    data-testid="cart-remove-confirm-btn"
                  >
                    Xóa khỏi giỏ
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      ) : isCodSuccess ? (
        /* View 2a: Đặt hàng COD thành công — Phong cách hoa phấn DAFL (Hình 5) */
        <div className="order-success-celebration" data-testid="order-success-view">
          <div className="order-success-petals" aria-hidden="true" />
          <div className="order-success-inner">
            <div className="order-success-badge scale-in">
              <Check size={46} strokeWidth={3.2} color="#FFFFFF" />
            </div>
            <h3 className="order-success-heading">
              Đặt hàng thành công!
            </h3>
            <p className="order-success-sub">
              Cảm ơn bạn đã mua sắm tại DAFL
            </p>
            <div className="order-success-code-pill" data-testid="order-success-code">
              Mã đơn hàng: {checkoutResult.orderDisplayCode || `#${checkoutResult.orderCode}`}
            </div>
            <div className="order-success-total">
              Tổng thanh toán:{' '}
              <strong>{formatPrice(checkoutResult.totalAmount)}</strong>
              <span className="order-success-meta"> · Thanh toán khi nhận hàng (COD) · Chờ xác nhận</span>
            </div>
            {lastOrderAddress && (
              <p className="order-success-address">
                <MapPin size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Giao đến: {lastOrderAddress}</span>
              </p>
            )}
            <div className="order-success-actions">
              <button
                type="button"
                className="btn order-success-btn-outline"
                onClick={onNavigateToOrders}
                data-testid="view-orders-btn"
              >
                Xem đơn hàng
              </button>
              <button
                type="button"
                className="btn order-success-btn-blush"
                onClick={onNavigateToHome}
                data-testid="continue-shopping-btn"
              >
                Tiếp tục mua sắm
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* View 2: Embedded PayOS Payment View directly on the web page */
        <div data-testid="checkout-payment-view">
          <div style={{ textAlign: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: '1.35rem', lineHeight: 1.35, padding: '0 16px', marginBottom: 4, fontWeight: 800, overflowWrap: 'break-word' }} data-testid="checkout-order-code">
              Đơn hàng #{checkoutResult.orderCode}
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '0 16px' }}>
              Quét mã VietQR tại chỗ hoặc mở PayOS ở tab mới — an toàn, không cần đăng nhập
            </p>
          </div>

          {orderStatus === 'Pending' && (
            <div className="payos-embedded-card" style={{ marginTop: 0 }}>
              <div className="payos-embedded-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CreditCard size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                      Cổng thanh toán PayOS (Thực hiện trực tiếp)
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Quét mã QR VietQR hoặc chuyển khoản trực tiếp qua ngân hàng
                    </div>
                  </div>
                </div>
                <div className="timer-badge" style={{ margin: 0 }} data-testid="payment-timer">
                  <Clock size={13} /> {formatTime(timeLeft)}
                </div>
              </div>

              <div className="payos-summary-bar">
                <div>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Số tiền thanh toán: </span>
                  <strong style={{ color: '#d81b60', fontSize: '1.2rem' }} data-testid="payment-total-amount">
                    {formatPrice(checkoutResult.totalAmount)}
                  </strong>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '8px 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                    onClick={() => onCopyOrderCode && onCopyOrderCode(checkoutResult.orderCode)}
                    data-testid="copy-order-code-btn"
                  >
                    <Copy size={12} /> Sao chép mã
                  </button>
                  {onResetCheckout && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '8px 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                      onClick={onResetCheckout}
                      data-testid="back-to-cart-btn"
                      title="Quay lại giỏ hàng để chọn hoặc thay đổi sản phẩm"
                    >
                      <RotateCcw size={12} /> Đổi giỏ hàng
                    </button>
                  )}
                </div>
              </div>

              {/* PayOS Gateway View (VietQR tại chỗ) */}
              <PayOSGatewayView
                orderCode={checkoutResult.orderCode}
                totalAmount={checkoutResult.totalAmount}
                checkoutUrl={checkoutResult.checkoutUrl}
                qrCode={checkoutResult.qrCode}
                accountNumber={checkoutResult.accountNumber}
                accountName={checkoutResult.accountName}
                bin={checkoutResult.bin}
                paymentDescription={checkoutResult.paymentDescription}
                onSimulateSuccess={onSimulateSuccess}
                onCopyOrderCode={() => onCopyOrderCode && onCopyOrderCode(checkoutResult.orderCode)}
              />
            </div>
          )}

          {orderStatus === 'Paid' && (
            <div className="order-success-celebration" data-testid="order-paid-view">
              <div className="order-success-petals" aria-hidden="true" />
              <div className="order-success-inner">
                <div className="order-success-badge scale-in">
                  <Check size={46} strokeWidth={3.2} color="#FFFFFF" />
                </div>
                <h3 className="order-success-heading">
                  Thanh toán thành công!
                </h3>
                <p className="order-success-sub">
                  Cảm ơn bạn đã mua sắm tại DAFL
                </p>
                <div className="order-success-code-pill">
                  Mã đơn hàng: {checkoutResult.orderDisplayCode || `#${checkoutResult.orderCode}`}
                </div>
                <div className="order-success-total">
                  Tổng thanh toán:{' '}
                  <strong>{formatPrice(checkoutResult.totalAmount)}</strong>
                </div>
                <div className="order-success-actions">
                  <button
                    type="button"
                    className="btn order-success-btn-outline"
                    onClick={onNavigateToOrders}
                    data-testid="view-orders-btn"
                  >
                    Xem đơn hàng
                  </button>
                  <button
                    type="button"
                    className="btn order-success-btn-blush"
                    onClick={onNavigateToHome}
                    data-testid="continue-shopping-btn"
                  >
                    Tiếp tục mua sắm
                  </button>
                </div>
              </div>
            </div>
          )}

          {orderStatus === 'Expired' && (
            <div style={{ textAlign: 'center', padding: '30px 0' }} data-testid="order-expired-view">
              <Clock size={56} color="#f43f5e" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ fontSize: '1.3rem', color: '#f43f5e', marginBottom: 8 }}>Đơn hàng đã hết hạn giữ chỗ!</h3>
              <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: 20 }}>
                Đã quá 15 phút mà đơn hàng chưa được thanh toán. Số lượng tồn kho đã được hoàn trả lại cho hệ thống.
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onNavigateToHome}
                data-testid="recreate-order-btn"
              >
                Tạo lại đơn hàng
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (isModal) {
    return (
      <div className="modal-overlay" onClick={onClose} data-testid="cart-modal-overlay">
        {content}
      </div>
    );
  }

  return (
    <div className="cart-page-wrapper" data-testid="cart-page">
      {content}
    </div>
  );
};
