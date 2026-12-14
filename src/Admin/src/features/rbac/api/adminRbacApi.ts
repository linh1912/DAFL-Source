import { apiJson } from '../../../../../Shared/utils/api';
import type { AdminRoleDto, AdminRolesOverviewDto, AdminUserDto, PermissionGroupDto } from '../types/rbac.types';

export const adminRbacApi = {
  listRoles: () => apiJson<AdminRolesOverviewDto>('/api/admin/roles', { skipAuthHandler: true }),
  getRole: (id: string) =>
    apiJson<{ role: AdminRoleDto; catalog: PermissionGroupDto[] }>(`/api/admin/roles/${id}`, { skipAuthHandler: true }),
  listUsers: (params: URLSearchParams) =>
    apiJson<AdminUserDto[]>(`/api/admin/admin-users?${params.toString()}`, { skipAuthHandler: true }),
};
