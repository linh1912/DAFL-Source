import { apiJson } from '../../../../../Shared/utils/api';
import { OrderHistory } from '../types/orders.types';

export function fetchOrderHistoryApi() {
  return apiJson<OrderHistory[]>('/api/orders/history');
}

export function fetchOrdersPageApi(params: URLSearchParams) {
  return apiJson<OrderHistory[]>(`/api/orders?${params.toString()}`);
}

export function fetchOrderDetailApi(orderId: string) {
  return apiJson<OrderHistory>(`/api/orders/${orderId}`);
}

export function cancelOrderApi(orderId: string, reason: string) {
  return apiJson<any>(`/api/orders/${orderId}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export function confirmReceivedOrderApi(orderId: string) {
  return apiJson<string>(`/api/orders/${orderId}/confirm-received`, {
    method: 'POST',
  });
}

export function createReturnRequestApi(
  orderId: string,
  payload: {
    productId: string;
    quantity: number;
    reason: string;
    note: string | null;
  }
) {
  return apiJson<any>(`/api/orders/${orderId}/returns`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
