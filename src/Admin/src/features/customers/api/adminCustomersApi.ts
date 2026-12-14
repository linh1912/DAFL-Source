import { apiJson } from '../../../../../Shared/utils/api';
import type { Customer } from '../../../utils/adminTypes';

export const adminCustomersApi = {
  list: (params: URLSearchParams) =>
    apiJson<Customer[]>(`/api/admin/customers?${params.toString()}`, { skipAuthHandler: true }),
  getDetail: (id: string) =>
    apiJson<{ customer: Customer }>(`/api/admin/customers/${encodeURIComponent(id)}`, { skipAuthHandler: true }),
  update: (id: string, payload: Record<string, unknown>) =>
    apiJson<unknown>(`/api/admin/customers/${id}`, {
      method: 'PUT',
      skipAuthHandler: true,
      body: JSON.stringify(payload),
    }),
  lock: (id: string, reason: string) =>
    apiJson<string>(`/api/admin/customers/${id}/lock`, {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify({ reason }),
    }),
  unlock: (id: string) =>
    apiJson<string>(`/api/admin/customers/${id}/unlock`, {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify({}),
    }),
};
