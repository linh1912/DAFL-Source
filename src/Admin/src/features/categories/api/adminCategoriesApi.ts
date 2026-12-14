import { apiJson } from '../../../../../Shared/utils/api';
import type { AdminCategory } from '../../../utils/adminTypes';

export const adminCategoriesApi = {
  list: () => apiJson<AdminCategory[]>('/api/admin/categories', { skipAuthHandler: true }),
  create: (payload: Record<string, unknown>) =>
    apiJson<unknown>('/api/admin/categories', {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: Record<string, unknown>) =>
    apiJson<unknown>(`/api/admin/categories/${id}`, {
      method: 'PUT',
      skipAuthHandler: true,
      body: JSON.stringify(payload),
    }),
  remove: (id: string) =>
    apiJson<string>(`/api/admin/categories/${id}`, { method: 'DELETE', skipAuthHandler: true }),
};
