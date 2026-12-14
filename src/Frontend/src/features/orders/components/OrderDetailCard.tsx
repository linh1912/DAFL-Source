import React from 'react';
import { Check, CheckCircle2, MapPin } from 'lucide-react';
import { formatPrice } from '../../../utils/formatters';
import {
  isOrderReturnEligible,
  ORDER_FLOW_STEPS,
  ORDER_STEP_INDEX,
  OrderHistory,
  orderStatusLabelOf,
} from '../types/orders.types';

interface OrderDetailCardProps {
  order: OrderHistory;
  orderDetailLoading: boolean;
  confirmReceivedBusy: boolean;
  onClose: () => void;
  onOpenCancel: (order: OrderHistory) => void;
  onConfirmReceived: (order: OrderHistory) => void;
  onOpenReturn: (order: OrderHistory) => void;
}

export const OrderDetailCard: React.FC<OrderDetailCardProps> = ({
  order,
  orderDetailLoading,
  confirmReceivedBusy,
  onClose,
  onOpenCancel,
  onConfirmReceived,
  onOpenReturn,
}) => {
  const statusLabel = orderStatusLabelOf(order);

  return (
    <div className="order-detail-card" data-testid="order-detail-view">
      <div className="order-detail-header">
        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
          Chi tiết đơn {order.orderDisplayCode || `#${order.orderCode}`}
        </h3>
        <span className={`order-status-badge ${order.status.toLowerCase()}`} data-testid="order-detail-status">
          {statusLabel}
        </span>
      </div>

      <div
        data-testid="order-shipping-info"
        style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 14px', background: 'var(--bg-subtle)', borderRadius: 8, marginBottom: 14, fontSize: '0.85rem' }}
      >
        <MapPin size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>{order.customerName}</strong> ({order.customerPhone}) —{' '}
          <span style={{ color: 'var(--text-muted)' }}>
            {order.shippingAddress ||
              [order.shipDetailAddress, order.shipWardName, order.shipDistrictName, order.shipProvinceName]
                .filter(Boolean)
                .join(', ')}
          </span>
          {order.shipNote && (
            <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
              Ghi chú giao hàng: {order.shipNote}
            </div>
          )}
          <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
            Phương thức thanh toán: {order.paymentMethod === 'PayOS' ? 'PayOS (thanh toán trực tuyến)' : 'Thanh toán khi nhận hàng (COD)'}
          </div>
        </div>
      </div>

      <div className="order-items-list">
        {order.items && order.items.map(item => (
          <div key={item.id} className="order-item-row">
            <img
              src={item.productImageUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80'}
              alt={item.productName}
              className="order-item-img"
            />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 4 }}>{item.productName}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Số lượng: x{item.quantity} • Đơn giá: {formatPrice(item.unitPrice)}
              </div>
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>
              {formatPrice(item.unitPrice * item.quantity)}
            </div>
          </div>
        ))}
      </div>

      <div className="order-detail-totals">
        <div><span>Tạm tính:</span><span>{formatPrice(order.subTotal)}</span></div>
        {(order.shippingFee ?? 0) > 0 && (
          <div><span>Phí vận chuyển:</span><span>{formatPrice(order.shippingFee || 0)}</span></div>
        )}
        {(order.shippingFee ?? 0) === 0 && (
          <div><span>Phí vận chuyển:</span><span>Miễn phí</span></div>
        )}
        {order.discountAmount > 0 && (
          <div><span>Giảm giá{order.voucherCode ? ` (${order.voucherCode})` : ''}:</span><span>-{formatPrice(order.discountAmount)}</span></div>
        )}
        <div className="order-detail-grand-total"><span>Tổng cộng:</span><span>{formatPrice(order.totalAmount)}</span></div>
      </div>

      {/* Stepper vòng đời đơn (§4/§8) + lịch sử trạng thái chi tiết */}
      <div className="order-timeline-box" data-testid="order-timeline">
        <div className="order-stepper" aria-label="Tiến trình đơn hàng">
          {ORDER_FLOW_STEPS.map((step, i) => {
            const currentIdx = ORDER_STEP_INDEX[order.status] ?? 0;
            const cancelled = order.status === 'Cancelled';
            const done = !cancelled && i <= currentIdx;
            const isCurrent = !cancelled && i === currentIdx;
            return (
              <div key={step} className={`order-step ${done ? 'done' : ''} ${isCurrent ? 'current' : ''}`}>
                <span className="order-step-dot">{done ? <Check size={11} /> : i + 1}</span>
                <span className="order-step-label">{step}</span>
                {i < ORDER_FLOW_STEPS.length - 1 && <span className="order-step-line" />}
              </div>
            );
          })}
        </div>
        {order.status === 'Cancelled' && (
          <div style={{ fontSize: '0.8rem', color: '#ef4444', marginTop: 8 }}>Đơn đã hủy — không đi tiếp các bước sau.</div>
        )}
        {order.statusHistories && order.statusHistories.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 10 }}>
            {order.statusHistories.map((h, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem' }}>
                <CheckCircle2 size={12} color="#10b981" />
                <span>{new Date(h.timestamp).toLocaleString('vi-VN')}</span>
                <span style={{ fontWeight: 600 }}>{h.note || 'Cập nhật trạng thái'}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {statusLabel === 'Đã hủy' && order.cancelReason && (
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 10 }}>
          Lý do hủy: <strong style={{ color: 'var(--text-main)' }}>{order.cancelReason}</strong>
        </p>
      )}

      <div className="order-detail-actions">
        {statusLabel === 'Chờ xác nhận' ? (
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => onOpenCancel(order)}
            data-testid="cancel-order-btn"
          >
            Hủy đơn hàng
          </button>
        ) : (statusLabel === 'Đang chuẩn bị' || statusLabel === 'Đang giao') ? (
          <p className="order-support-note" data-testid="order-support-note">
            Đơn hàng đang được xử lý/vận chuyển nên không thể hủy trực tuyến. Vui lòng liên hệ hỗ trợ
          </p>
        ) : null}
        {order.status === 'Delivered' && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={confirmReceivedBusy}
            onClick={() => onConfirmReceived(order)}
            data-testid="confirm-received-btn"
          >
            {confirmReceivedBusy ? 'Đang xác nhận...' : 'Đã nhận hàng'}
          </button>
        )}
        {isOrderReturnEligible(order) && order.items?.length > 0 && (
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => onOpenReturn(order)}
            data-testid="request-return-btn"
          >
            Yêu cầu trả hàng
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onClose}
        >
          Đóng chi tiết
        </button>
      </div>
      {orderDetailLoading && (
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 8 }}>Đang tải chi tiết mới nhất…</p>
      )}
    </div>
  );
};
