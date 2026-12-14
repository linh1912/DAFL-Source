import { apiJson } from '../../../../../Shared/utils/api';
import type { ReturnReq } from '../../../utils/adminTypes';

export const adminReturnsApi = {
  list: (status?: string) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    const q = params.toString();
    return apiJson<ReturnReq[]>(`/api/admin/returns${q ? `?${q}` : ''}`, { skipAuthHandler: true });
  },
  resolve: (id: string, approve: boolean, adminNote?: string) =>
    apiJson<string>(`/api/admin/returns/${id}/resolve`, {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify({ approve, adminNote }),
    }),
  recordRefund: (refundId: string, transactionCode: string) =>
    apiJson<string>(`/api/admin/refunds/${refundId}/record`, {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify({ transactionCode }),
    }),
};
