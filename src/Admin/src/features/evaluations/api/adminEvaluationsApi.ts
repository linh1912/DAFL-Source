import { apiJson } from '../../../../../Shared/utils/api';
import type { AdminReview } from '../../../utils/adminTypes';

export const adminEvaluationsApi = {
  list: (params: URLSearchParams) =>
    apiJson<AdminReview[] | { items?: AdminReview[]; total?: number }>(
      `/api/admin/evaluations?${params.toString()}`,
      { skipAuthHandler: true },
    ),
  reply: (id: string, reply: string) =>
    apiJson<AdminReview>(`/api/admin/evaluations/${id}/reply`, {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify({ reply }),
    }),
  setVisibility: (id: string, isHidden: boolean) =>
    apiJson<AdminReview>(`/api/admin/evaluations/${id}/visibility`, {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify({ isHidden }),
    }),
  remove: (id: string) =>
    apiJson<string>(`/api/admin/evaluations/${id}`, { method: 'DELETE', skipAuthHandler: true }),
};
