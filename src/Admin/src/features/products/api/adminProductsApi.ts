import { apiJson } from '../../../../../Shared/utils/api';
import type { PublicProduct } from '../../../utils/adminTypes';

export const adminProductsApi = {
  list: (params: URLSearchParams) =>
    apiJson<PublicProduct[] | { items?: PublicProduct[]; total?: number }>(
      `/api/admin/products?${params.toString()}`,
      { skipAuthHandler: true },
    ),
  create: (payload: Record<string, unknown>) =>
    apiJson<unknown>('/api/admin/products', {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: Record<string, unknown>) =>
    apiJson<unknown>(`/api/admin/products/${id}`, {
      method: 'PUT',
      skipAuthHandler: true,
      body: JSON.stringify(payload),
    }),
  remove: (id: string) =>
    apiJson<string>(`/api/admin/products/${id}`, { method: 'DELETE', skipAuthHandler: true }),
};
