import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckSquare, KeyRound, Lock, Pencil, Plus, ShieldCheck, Trash2, Unlock, XCircle } from 'lucide-react';
import { apiJson } from '../../../../../Shared/utils/api';
import { confirmAction } from '../../../components/common/ConfirmDialog';
import { FormShell } from '../../../components/common/FormShell';
import { FieldError, Req } from '../../../components/common/FormControls';
import { PageToolbar } from '../../../components/common/PageToolbar';
import { notify, notifyHttpError } from '../../../utils/notify';
import { Badge } from '../../../components/common/Badge';
import { EmptyState } from '../../../components/common/EmptyState';
import { PHONE_FORMAT_MSG, PHONE_RE, REQUIRED_MSG, formatDateTimeVN, passwordPolicyError } from '../../../utils/formUtils';
import {
  ACTION_COLUMNS,
  type AdminRoleDto,
  type AdminRolesOverviewDto,
  type AdminUserDto,
  type PermissionGroupDto,
  type PermissionModuleDto,
} from '../types/rbac.types';
export type { AdminRoleDto, AdminRolesOverviewDto, AdminUserDto, PermissionGroupDto, PermissionModuleDto };

// ============================================================================
// 1. DANH SÁCH VAI TRÒ & PHÂN QUYỀN
// ============================================================================

export function RolesListSection({
  onCreateRole,
  onEditRole,
  onSessionExpired,
  canCreate = true,
  canEdit = true,
  canDelete = true,
}: {
  onCreateRole: () => void;
  onEditRole: (role: AdminRoleDto) => void;
  onSessionExpired: () => void;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}) {
  const [roles, setRoles] = useState<AdminRoleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadRoles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { status, body } = await apiJson<AdminRolesOverviewDto>('/api/admin/roles', { skipAuthHandler: true });
      if (status === 401) { onSessionExpired(); return; }
      if (body?.success && body.data) setRoles(body.data.roles ?? []);
      else setError(body?.message || 'Không tải được danh sách vai trò.');
    } catch {
      setError('Không thể kết nối đến máy chủ.');
    } finally {
      setLoading(false);
    }
  }, [onSessionExpired]);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roles.filter(r => {
      if (statusFilter === 'active' && !r.isActive) return false;
      if (statusFilter === 'inactive' && r.isActive) return false;
      if (!q) return true;
      return r.code.toLowerCase().includes(q)
        || r.name.toLowerCase().includes(q)
        || (r.description ?? '').toLowerCase().includes(q);
    });
  }, [roles, search, statusFilter]);

  const handleDelete = async (role: AdminRoleDto) => {
    if (role.isSystem) return;
    const { confirmed } = await confirmAction({
      title: 'Xóa vai trò quản trị?',
      message: `Bạn có chắc chắn muốn xóa vai trò **${role.name}** (${role.code})? Hành động này không thể hoàn tác.`,
      confirmText: 'Xóa vai trò',
      cancelText: 'Hủy',
      variant: 'danger',
      irreversible: true,
    });
    if (!confirmed) return;

    try {
      const { status, body } = await apiJson<string>(`/api/admin/roles/${role.id}`, {
        method: 'DELETE',
        skipAuthHandler: true,
      });
      if (status === 401) { onSessionExpired(); return; }
      if (body?.success) {
        notify.success('Đã xóa vai trò', body.message || `Đã xóa vai trò ${role.name}.`);
        await loadRoles();
      } else {
        notifyHttpError(status, body?.message);
      }
    } catch {
      notifyHttpError(0);
    }
  };

  return (
    <section className="sa-list-section" data-testid="admin-roles-list-section">
      <div className="sa-list-card">
        <PageToolbar
          testidPrefix="roles"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Tìm ID vai trò, tên vai trò..."
          onReset={() => { setSearch(''); setStatusFilter(''); }}
          showSearchClear
          onClearSearch={() => setSearch('')}
          resetDisabled={!search.trim() && !statusFilter}
          filters={(
            <select
              className={`sa-input sa-filter-select${statusFilter === '' ? ' sa-filter-select--placeholder' : ''}`}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              data-testid="admin-roles-status-filter"
              aria-label="Lọc trạng thái vai trò"
            >
              <option value="">Trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="inactive">Ngừng hoạt động</option>
            </select>
          )}
          addLabel={canCreate ? 'Thêm mới' : undefined}
          onAdd={canCreate ? onCreateRole : undefined}
        />

        {loading ? (
          <div className="sa-skeleton-table" aria-busy="true" aria-label="Đang tải dữ liệu">
            {[0, 1, 2].map(i => <div key={i} className="sa-skeleton-row" />)}
          </div>
        ) : error ? (
          <p className="sa-error" role="alert">{error}</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Không có vai trò phù hợp"
            desc="Thử thay đổi điều kiện tìm kiếm hoặc tạo mới vai trò quản trị."
            action={canCreate ? (
              <button type="button" className="sa-btn" onClick={onCreateRole}>
                <Plus size={16} strokeWidth={2} /> Thêm mới vai trò
              </button>
            ) : undefined}
          />
        ) : (
          <div className="sa-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>STT</th>
                  <th>ID vai trò</th>
                  <th>Tên vai trò</th>
                  <th>Mô tả</th>
                  <th>Số quản trị viên</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, idx) => (
                  <tr key={r.id} data-testid={`admin-role-row-${r.code}`}>
                    <td>{idx + 1}</td>
                    <td><span className="sa-code sa-code-mono">{r.code}</span></td>
                    <td>
                      <strong>{r.name}</strong>
                      {r.isSystem && <span className="sa-self-tag">Hệ thống</span>}
                    </td>
                    <td><span className="sa-cell-clamp">{r.description || '—'}</span></td>
                    <td>{r.adminCount}</td>
                    <td>
                      <Badge tone={r.isActive ? 'green' : 'gray'}>
                        {r.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                      </Badge>
                    </td>
                    <td className="sa-actions">
                      {canEdit && (
                        <button
                          type="button"
                          className="sa-icon-btn"
                          title="Chỉnh sửa vai trò & phân quyền"
                          aria-label={`Chỉnh sửa vai trò ${r.name}`}
                          data-testid={`admin-role-edit-${r.code}`}
                          onClick={() => onEditRole(r)}
                        >
                          <Pencil size={16} strokeWidth={2} />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          className="sa-icon-btn sa-icon-danger"
                          title={r.isSystem ? 'Không thể xóa vai trò hệ thống' : 'Xóa vai trò'}
                          aria-label={`Xóa vai trò ${r.name}`}
                          disabled={r.isSystem}
                          data-testid={`admin-role-delete-${r.code}`}
                          onClick={() => void handleDelete(r)}
                        >
                          <Trash2 size={16} strokeWidth={2} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}