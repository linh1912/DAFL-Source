import { OrderHistory } from '../../../../../Shared/types';

export type { OrderHistory };

/** Số đơn mỗi trang ở trang Đơn hàng. */
export const ORDERS_PAGE_SIZE = 10;

/** Các mốc vòng đời đơn theo tài liệu nghiệp vụ §4/§8 (dùng vẽ stepper ở chi tiết đơn). */
export const ORDER_FLOW_STEPS = ['Đặt hàng', 'Thanh toán', 'Xác nhận', 'Đang giao', 'Đã giao', 'Hoàn tất'];

export const ORDER_STEP_INDEX: Record<string, number> = {
  Pending: 0,
  Expired: 0,
  Paid: 1,
  Confirmed: 2,
  Preparing: 2,
  Shipping: 3,
  Delivered: 4,
  Completed: 5,
};

export const orderStatusLabelOf = (order: OrderHistory): string =>
  order.statusLabel || (order.status === 'Pending'
    ? (order.paymentMethod === 'PayOS' ? 'Chờ thanh toán' : 'Chờ xác nhận')
    : order.status === 'Paid' ? 'Chờ xác nhận'
    : order.status === 'Confirmed' ? 'Đã xác nhận'
    : order.status === 'Preparing' ? 'Đang chuẩn bị'
    : order.status === 'Shipping' ? 'Đang giao'
    : order.status === 'Delivered' ? 'Đã giao'
    : order.status === 'Completed' ? 'Hoàn tất'
    : order.status === 'ReturnRequested' ? 'Trả hàng'
    : order.status === 'Cancelled' ? 'Đã hủy'
    : order.status === 'Expired' ? 'Đã hết hạn' : order.status);

export const isOrderReturnEligible = (order: OrderHistory): boolean => {
  if (order.status !== 'Delivered' && order.status !== 'Completed') return false;
  const refStr = order.deliveredAt || order.completedAt || order.createdAt;
  const refTime = new Date(refStr).getTime();
  if (Number.isNaN(refTime)) return false;
  return Date.now() - refTime <= 7 * 24 * 60 * 60 * 1000;
};
