import { apiJson } from '../../../../../Shared/utils/api';
import type { AuditLog } from '../../../utils/adminTypes';

export const adminAuditLogsApi = {
  list: (page = 1, pageSize = 20) =>
    apiJson<AuditLog[]>(`/api/admin/audit-log?page=${page}&pageSize=${pageSize}`, { skipAuthHandler: true }),
};
