import React from 'react';
import { ArrowLeft, Copy, CreditCard, RefreshCw } from 'lucide-react';
import { formatPrice } from '../../../utils/formatters';
import { PayOSGatewayView } from '../components/PayOSGatewayView';
import { OrderHistory } from '../../orders/types/orders.types';

interface PayOSPaymentPageProps {
  orderCodeNum: number;
  orderHistory: OrderHistory[];
  onBackToOrders: () => void;
  onCopyOrderCode: (orderCode: number) => void;
  onSimulatePaymentForOrder: (orderCode: number, totalAmount?: number) => void;
}

export const PayOSPaymentPage: React.FC<PayOSPaymentPageProps> = ({
  orderCodeNum,
  orderHistory,
  onBackToOrders,
  onCopyOrderCode,
  onSimulatePaymentForOrder,
}) => {
  const order = orderHistory.find(o => o.orderCode === orderCodeNum);
  const totalAmt = order ? order.totalAmount : 0;
  const checkoutUrl = order?.checkoutUrl || '';

  return (
    <section className="payment-page" data-testid="payment-page">
      <div className="payment-page-card">
        <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '6px 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6 }}
            onClick={onBackToOrders}
          >
            <ArrowLeft size={16} /> Quay lại danh sách đơn hàng
          </button>
          <h1 className="page-title" style={{ margin: 0 }}>
            <CreditCard size={24} color="var(--primary)" /> Thanh toán đơn hàng PayOS
          </h1>
        </div>

        <div className="payos-embedded-card" style={{ marginTop: 0 }}>
          <div className="payos-summary-bar">
            <div>
              <span style={{ fontSize: '0.95rem', color: 'var(--text-muted)' }}>Mã đơn: </span>
              <strong style={{ fontSize: '1.1rem' }}>{order?.orderDisplayCode || `#${orderCodeNum}`}</strong>
              <span style={{ margin: '0 8px', color: 'var(--border-subtle)' }}>|</span>
              <span style={{ fontSize: '0.95rem', color: 'var(--text-muted)' }}>Tổng thanh toán: </span>
              <strong style={{ color: '#d81b60', fontSize: '1.25rem' }}>{formatPrice(totalAmt)}</strong>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => onCopyOrderCode(orderCodeNum)}
            >
              <Copy size={13} /> Copy mã đơn
            </button>
          </div>

          <PayOSGatewayView
            orderCode={orderCodeNum}
            totalAmount={totalAmt}
            checkoutUrl={checkoutUrl}
            onSimulateSuccess={() => onSimulatePaymentForOrder(orderCodeNum, totalAmt)}
            onCopyOrderCode={() => onCopyOrderCode(orderCodeNum)}
          />

          <div className="payos-sync-footer">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                <RefreshCw size={14} className="spin" color="#10b981" />
                <span>Lắng nghe kết quả thanh toán từ VietQR / PayOS qua SignalR...</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ fontSize: '0.8rem', padding: '8px 16px' }}
                  onClick={() => onSimulatePaymentForOrder(orderCodeNum, totalAmt)}
                >
                  Kiểm tra trạng thái
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ fontSize: '0.8rem', padding: '8px 16px' }}
                  onClick={onBackToOrders}
                >
                  Xong
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
