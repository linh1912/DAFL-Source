import { apiJson } from '../../../../../Shared/utils/api';
import type { Promotion } from '../../../utils/adminTypes';

export const adminPromotionsApi = {
  list: (params: URLSearchParams) =>
    apiJson<Promotion[]>(`/api/admin/promotions?${params.toString()}`, { skipAuthHandler: true }),
  create: (payload: Record<string, unknown>) =>
    apiJson<unknown>('/api/admin/promotions', {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: Record<string, unknown>) =>
    apiJson<unknown>(`/api/admin/promotions/${id}`, {
      method: 'PUT',
      skipAuthHandler: true,
      body: JSON.stringify(payload),
    }),
  remove: (id: string) =>
    apiJson<string>(`/api/admin/promotions/${id}`, { method: 'DELETE', skipAuthHandler: true }),
  activate: (id: string) =>
    apiJson<string>(`/api/admin/promotions/${id}/activate`, {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify({}),
    }),
  disable: (id: string, reason: string) =>
    apiJson<string>(`/api/admin/promotions/${id}/disable`, {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify({ reason }),
    }),
};
