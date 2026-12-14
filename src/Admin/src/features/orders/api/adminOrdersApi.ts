import { apiJson } from '../../../../../Shared/utils/api';
import type { AdminOrderRow } from '../../../utils/adminTypes';

export const adminOrdersApi = {
  list: (page = 1, pageSize = 100) =>
    apiJson<AdminOrderRow[]>(`/api/admin/orders?page=${page}&pageSize=${pageSize}`, { skipAuthHandler: true }),
};
