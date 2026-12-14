export interface PermissionModuleDto {
  key: string;
  label: string;
  actions: string[];
}

export interface PermissionGroupDto {
  key: string;
  label: string;
  modules: PermissionModuleDto[];
}

export interface AdminRoleDto {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  isSystem: boolean;
  permissions: Record<string, string[]>;
  adminCount: number;
  createdAt: string;
  updatedAt?: string | null;
}

export interface AdminRolesOverviewDto {
  catalog: PermissionGroupDto[];
  roles: AdminRoleDto[];
}

export interface AdminUserDto {
  id: string;
  email: string;
  fullName: string;
  phoneNumber?: string | null;
  role: string;
  adminRoleId?: string | null;
  adminRoleCode?: string | null;
  adminRoleName?: string | null;
  isLocked: boolean;
  createdAt: string;
  lastLoginAt?: string | null;
}


export const ACTION_COLUMNS: Array<{ key: string; label: string }> = [
  { key: 'view', label: 'XEM' },
  { key: 'detail', label: 'CHI TIẾT' },
  { key: 'create', label: 'THÊM MỚI' },
  { key: 'edit', label: 'CHỈNH SỬA' },
  { key: 'delete', label: 'XÓA' },
];