import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import { formatPrice } from '../../../utils/formatters';
import { enhanceImageUrl, IMAGE_PLACEHOLDER } from '../../../utils/images';
import { CancelOrderModal } from '../components/CancelOrderModal';
import { OrderDetailCard } from '../components/OrderDetailCard';
import { ReturnOrderModal } from '../components/ReturnOrderModal';
import { OrderHistory, orderStatusLabelOf } from '../types/orders.types';

const STATUS_FILTER_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'Chờ xác nhận', label: 'Chờ xác nhận' },
  { value: 'Chờ thanh toán', label: 'Chờ thanh toán' },
  { value: 'Đã xác nhận', label: 'Đã xác nhận' },
  { value: 'Đang giao', label: 'Đang giao' },
  { value: 'Đã giao', label: 'Đã giao' },
  { value: 'Hoàn tất', label: 'Hoàn tất' },
  { value: 'Trả hàng', label: 'Trả hàng' },
  { value: 'Đã hủy', label: 'Đã hủy' },
];

interface OrdersPageProps {
  orderHistory: OrderHistory[];
  ordersList: OrderHistory[];
  ordersLoading: boolean;
  ordersPageNum: number;
  setOrdersPageNum: React.Dispatch<React.SetStateAction<number>>;
  ordersHasNext: boolean;
  orderStatusFilter: string;
  setOrderStatusFilter: (val: string) => void;
  selectedOrder: OrderHistory | null;
  setSelectedOrder: (order: OrderHistory | null) => void;
  orderDetailLoading: boolean;
  cancelSuccessCode: string | null;
  confirmReceivedBusy: boolean;
  cancelTarget: OrderHistory | null;
  setCancelTarget: (order: OrderHistory | null) => void;
  cancelReasonChoice: string;
  setCancelReasonChoice: (val: string) => void;
  cancelReasonText: string;
  setCancelReasonText: (val: string) => void;
  cancelBusy: boolean;
  cancelError: string | null;
  setCancelError: (err: string | null) => void;
  returnTarget: OrderHistory | null;
  setReturnTarget: (order: OrderHistory | null) => void;
  returnProductId: string;
  setReturnProductId: (val: string) => void;
  returnQty: number;
  setReturnQty: (val: number) => void;
  returnReason: string;
  setReturnReason: (val: string) => void;
  returnNote: string;
  setReturnNote: (val: string) => void;
  returnBusy: boolean;
  returnError: string | null;
  setReturnError: (err: string | null) => void;
  onNavigateHome: () => void;
  onNavigateProfile: () => void;
  onNavigatePayment: (orderCode: number) => void;
  onRefresh: () => void;
  onOpenOrderDetail: (order: OrderHistory) => void;
  onReorder: (order: OrderHistory) => void;
  onCancelOrder: () => void;
  onConfirmReceived: (order: OrderHistory) => void;
  onCreateReturnRequest: (e: React.FormEvent) => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({
  orderHistory,
  ordersList,
  ordersLoading,
  ordersPageNum,
  setOrdersPageNum,
  ordersHasNext,
  orderStatusFilter,
  setOrderStatusFilter,
  selectedOrder,
  setSelectedOrder,
  orderDetailLoading,
  cancelSuccessCode,
  confirmReceivedBusy,
  cancelTarget,
  setCancelTarget,
  cancelReasonChoice,
  setCancelReasonChoice,
  cancelReasonText,
  setCancelReasonText,
  cancelBusy,
  cancelError,
  setCancelError,
  returnTarget,
  setReturnTarget,
  returnProductId,
  setReturnProductId,
  returnQty,
  setReturnQty,
  returnReason,
  setReturnReason,
  returnNote,
  setReturnNote,
  returnBusy,
  returnError,
  setReturnError,
  onNavigateHome,
  onNavigateProfile,
  onNavigatePayment,
  onRefresh,
  onOpenOrderDetail,
  onReorder,
  onCancelOrder,
  onConfirmReceived,
  onCreateReturnRequest,
}) => {
  return (
    <section className="orders-page">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '8px 14px', fontSize: '0.85rem' }}
              onClick={onNavigateHome}
            >
              <ArrowLeft size={16} /> Tiếp tục mua sắm
            </button>
            <h1 className="page-title" style={{ margin: 0 }}>
              <Package size={26} color="var(--primary)" /> Đơn hàng của tôi
            </h1>
          </div>
          <p className="page-subtitle" style={{ marginTop: 6 }}>
            Theo dõi đơn theo trạng thái, xem chi tiết và hủy đơn khi còn chờ xác nhận.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onRefresh}
            disabled={ordersLoading}
            style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={15} className={ordersLoading ? 'spin' : ''} />
            Làm mới danh sách
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onNavigateProfile}
            style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <MapPin size={15} color="#d81b60" /> Sổ địa chỉ giao hàng
          </button>
        </div>
      </div>

      {/* Bộ lọc theo trạng thái */}
      <div className="order-filter-tabs" data-testid="order-status-filter" role="tablist" aria-label="Lọc đơn theo trạng thái">
        {STATUS_FILTER_TABS.map(tab => {
          const tabCount = tab.value === ''
            ? orderHistory.length
            : orderHistory.filter(o => o.statusLabel === tab.value).length;
          return (
            <button
              key={tab.value || 'all'}
              type="button"
              role="tab"
              aria-selected={orderStatusFilter === tab.value}
              className={`order-filter-btn ${orderStatusFilter === tab.value ? 'active' : ''}`}
              data-testid={`order-status-tab-${tab.value || 'all'}`}
              onClick={() => setOrderStatusFilter(tab.value)}
            >
              {tab.label}
              {tabCount > 0 ? ` (${tabCount})` : ''}
            </button>
          );
        })}
      </div>

      {cancelSuccessCode && (
        <div className="cancel-success-banner" data-testid="cancel-success-msg">
          <CheckCircle2 size={16} color="#16a34a" /> Hủy đơn thành công
        </div>
      )}

      {/* Orders List */}
      {ordersLoading && ordersList.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          <RefreshCw size={36} className="spin" style={{ margin: '0 auto 12px', color: 'var(--primary)' }} />
          <p>Đang tải danh sách đơn hàng từ máy chủ...</p>
        </div>
      ) : ordersList.length === 0 ? (
        <div className="empty-state-card" data-testid="orders-empty-state">
          <Package size={56} style={{ margin: '0 auto 14px', opacity: 0.3, color: 'var(--text-muted)' }} />
          <h3 style={{ fontSize: '1.2rem', marginBottom: 8 }}>Bạn chưa có đơn hàng nào</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 20 }}>
            Khám phá deal mỹ phẩm nổi bật trên DAFL!
          </p>
          <button type="button" className="btn btn-primary" onClick={onNavigateHome}>
            <ShoppingBag size={16} /> Mua sắm ngay
          </button>
        </div>
      ) : (
        <>
          <div className="orders-list-container" data-testid="orders-list">
            {ordersList.map(order => {
              const label = orderStatusLabelOf(order);
              const displayCode = order.orderDisplayCode || `#${order.orderCode}`;
              return (
                <div key={order.id} className="order-card order-card-compact" data-testid={`order-item-${displayCode}`}>
                  <div className="order-card-summary-row">
                    <div className="order-summary-left">
                      <span className="order-code-text">
                        {displayCode}
                      </span>
                      <span className="order-date-text">
                        {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                      <span className={`order-status-badge ${order.status.toLowerCase()}`}>
                        {label}
                      </span>
                    </div>

                    <div className="order-summary-right">
                      <strong className="order-total-amount">{formatPrice(order.totalAmount)}</strong>
                      <div className="order-summary-actions">
                        {label === 'Chờ thanh toán' && (
                          <button
                            type="button"
                            className="btn btn-primary order-action-btn"
                            onClick={() => onNavigatePayment(order.orderCode)}
                          >
                            <CreditCard size={14} /> Thanh toán ngay
                          </button>
                        )}
                        {(order.status === 'Paid' || order.status === 'Delivered' || order.status === 'Completed' || order.status === 'Cancelled') && (
                          <button
                            type="button"
                            className="btn btn-secondary order-action-btn"
                            onClick={() => onReorder(order)}
                          >
                            <RotateCcw size={13} /> Mua lại
                          </button>
                        )}
                        <button
                          type="button"
                          className="order-detail-pill-btn"
                          onClick={() => onOpenOrderDetail(order)}
                          data-testid={`order-detail-btn-${displayCode}`}
                        >
                          Xem chi tiết →
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="order-thumbs-strip">
                    {order.items && order.items.slice(0, 5).map(item => (
                      <div
                        key={item.id}
                        className="order-thumb-item"
                        title={`${item.productName} (x${item.quantity})`}
                        onClick={() => onOpenOrderDetail(order)}
                      >
                        <img
                          src={enhanceImageUrl(item.productImageUrl)}
                          alt={item.productName}
                          className="order-thumb-img"
                          onError={e => {
                            if (e.currentTarget.src !== IMAGE_PLACEHOLDER) e.currentTarget.src = IMAGE_PLACEHOLDER;
                          }}
                        />
                        {item.quantity > 1 && (
                          <span className="order-thumb-qty">x{item.quantity}</span>
                        )}
                      </div>
                    ))}
                    {order.items && order.items.length > 5 && (
                      <span className="order-thumbs-more">
                        +{order.items.length - 5}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Phân trang đơn hàng */}
          <nav className="catalog-pagination" data-testid="orders-pagination" aria-label="Phân trang đơn hàng">
            <button
              type="button"
              className="btn btn-secondary pagination-btn"
              disabled={ordersPageNum <= 1}
              onClick={() => setOrdersPageNum(p => Math.max(1, p - 1))}
              data-testid="orders-prev-btn"
            >
              ← Trang trước
            </button>
            <span className="pagination-current">Trang {ordersPageNum}</span>
            <button
              type="button"
              className="btn btn-secondary pagination-btn"
              disabled={!ordersHasNext}
              onClick={() => setOrdersPageNum(p => p + 1)}
              data-testid="orders-next-btn"
            >
              Trang sau →
            </button>
          </nav>
        </>
      )}

      {/* Chi tiết đơn hàng (CN-08.2) */}
      {selectedOrder && (
        <OrderDetailCard
          order={selectedOrder}
          orderDetailLoading={orderDetailLoading}
          confirmReceivedBusy={confirmReceivedBusy}
          onClose={() => setSelectedOrder(null)}
          onOpenCancel={order => {
            setCancelTarget(order);
            setCancelReasonChoice('Đổi ý, không muốn mua nữa');
            setCancelReasonText('');
            setCancelError(null);
          }}
          onConfirmReceived={onConfirmReceived}
          onOpenReturn={order => {
            setReturnTarget(order);
            setReturnProductId(order.items[0].productId);
            setReturnQty(1);
            setReturnReason('Sản phẩm lỗi / hư hỏng');
            setReturnNote('');
            setReturnError(null);
          }}
        />
      )}

      {/* Modal Yêu cầu trả hàng */}
      <ReturnOrderModal
        returnTarget={returnTarget}
        returnProductId={returnProductId}
        setReturnProductId={setReturnProductId}
        returnQty={returnQty}
        setReturnQty={setReturnQty}
        returnReason={returnReason}
        setReturnReason={setReturnReason}
        returnNote={returnNote}
        setReturnNote={setReturnNote}
        returnBusy={returnBusy}
        returnError={returnError}
        onClose={() => setReturnTarget(null)}
        onSubmit={onCreateReturnRequest}
      />

      {/* Hộp xác nhận hủy đơn (CN-08.3) */}
      <CancelOrderModal
        cancelTarget={cancelTarget}
        cancelReasonChoice={cancelReasonChoice}
        setCancelReasonChoice={setCancelReasonChoice}
        cancelReasonText={cancelReasonText}
        setCancelReasonText={setCancelReasonText}
        cancelBusy={cancelBusy}
        cancelError={cancelError}
        onClose={() => setCancelTarget(null)}
        onConfirmCancel={onCancelOrder}
      />
    </section>
  );
};
