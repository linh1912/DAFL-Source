import { ApiResponse } from '../../../../../Shared/types';
import { apiFetch } from '../../../../../Shared/utils/api';
import { CheckoutResult } from '../types/checkout.types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export async function checkoutOrderApi(payload: unknown, idemKey: string): Promise<ApiResponse<CheckoutResult>> {
  const res = await apiFetch('/api/orders/checkout', {
    method: 'POST',
    headers: { 'Idempotency-Key': idemKey },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export function saveDefaultAddressApi(payload: Record<string, unknown>) {
  return apiFetch('/api/addresses', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchPaymentStatusApi(orderCode: number): Promise<ApiResponse<any>> {
  const res = await fetch(`${API_BASE}/api/payments/status/${orderCode}`);
  return res.json();
}
