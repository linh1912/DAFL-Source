import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckSquare, KeyRound, Lock, Pencil, Plus, ShieldCheck, Trash2, Unlock, XCircle } from 'lucide-react';
import { apiJson } from '../../../../Shared/utils/api';
import { confirmAction } from './ConfirmDialog';
import { FormShell } from './FormShell';
import { FieldError, Req } from './FormControls';
import { PageToolbar } from './PageToolbar';
import { notify, notifyHttpError } from './notify';
import { Badge, EmptyState } from './shared';
import { PHONE_FORMAT_MSG, PHONE_RE, REQUIRED_MSG, formatDateTimeVN, passwordPolicyError } from './formUtils';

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

const ACTION_COLUMNS: Array<{ key: string; label: string }> = [
  { key: 'view', label: 'XEM' },
  { key: 'detail', label: 'CHI TIẾT' },
  { key: 'create', label: 'THÊM MỚI' },
  { key: 'edit', label: 'CHỈNH SỬA' },
  { key: 'delete', label: 'XÓA' },
];

// ============================================================================
// 1. DANH SÁCH VAI TRÒ & PHÂN QUYỀN
// ============================================================================

export function RolesListSection({
  onCreateRole,
  onEditRole,
  onSessionExpired,
}: {
  onCreateRole: () => void;
  onEditRole: (role: AdminRoleDto) => void;
  onSessionExpired: () => void;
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
          addLabel="Thêm mới"
          onAdd={onCreateRole}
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
            action={
              <button type="button" className="sa-btn" onClick={onCreateRole}>
                <Plus size={16} strokeWidth={2} /> Thêm mới vai trò
              </button>
            }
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

// ============================================================================
// 2. THÊM MỚI / CHỈNH SỬA VAI TRÒ & MA TRẬN PHÂN QUYỀN (NHƯ HÌNH 9)
// ============================================================================

export function RoleFormPage({
  roleId,
  onBack,
  onSaved,
  onSessionExpired,
}: {
  roleId?: string;
  onBack: () => void;
  onSaved: () => void;
  onSessionExpired: () => void;
}) {
  const isEdit = Boolean(roleId);
  const [catalog, setCatalog] = useState<PermissionGroupDto[]>([]);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isSystem, setIsSystem] = useState(false);
  const [permissions, setPermissions] = useState<Record<string, string[]>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setFormError(null);
      try {
        if (isEdit && roleId) {
          const { status, body } = await apiJson<{ role: AdminRoleDto; catalog: PermissionGroupDto[] }>(
            `/api/admin/roles/${roleId}`,
            { skipAuthHandler: true },
          );
          if (status === 401) { onSessionExpired(); return; }
          if (!cancelled && body?.success && body.data) {
            const { role, catalog: cat } = body.data;
            setCatalog(cat ?? []);
            setCode(role.code);
            setName(role.name);
            setDescription(role.description ?? '');
            setIsActive(role.isActive);
            setIsSystem(role.isSystem);
            setPermissions(role.permissions ?? {});
          } else if (!cancelled) {
            setFormError(body?.message || 'Không tải được thông tin vai trò.');
          }
        } else {
          const { status, body } = await apiJson<AdminRolesOverviewDto>('/api/admin/roles', { skipAuthHandler: true });
          if (status === 401) { onSessionExpired(); return; }
          if (!cancelled && body?.success && body.data) {
            setCatalog(body.data.catalog ?? []);
          } else if (!cancelled) {
            setFormError(body?.message || 'Không tải được danh mục quyền.');
          }
        }
      } catch {
        if (!cancelled) setFormError('Không thể kết nối đến máy chủ.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [isEdit, roleId, onSessionExpired]);

  const hasPerm = (moduleKey: string, actionKey: string) =>
    (permissions[moduleKey] ?? []).includes(actionKey);

  const toggleModuleAction = (module: PermissionModuleDto, actionKey: string) => {
    if (isSystem) return;
    setPermissions(prev => {
      const cur = new Set(prev[module.key] ?? []);
      if (cur.has(actionKey)) cur.delete(actionKey);
      else cur.add(actionKey);
      const next = { ...prev };
      if (cur.size === 0) delete next[module.key];
      else next[module.key] = Array.from(cur);
      return next;
    });
  };

  const isModuleAllChecked = (module: PermissionModuleDto) =>
    module.actions.length > 0 && module.actions.every(a => hasPerm(module.key, a));

  const toggleModuleAll = (module: PermissionModuleDto) => {
    if (isSystem) return;
    const allChecked = isModuleAllChecked(module);
    setPermissions(prev => {
      const next = { ...prev };
      if (allChecked) delete next[module.key];
      else next[module.key] = [...module.actions];
      return next;
    });
  };

  const isGroupAllChecked = (group: PermissionGroupDto) =>
    group.modules.every(m => isModuleAllChecked(m));

  const isGroupActionChecked = (group: PermissionGroupDto, actionKey: string) => {
    const eligible = group.modules.filter(m => m.actions.includes(actionKey));
    return eligible.length > 0 && eligible.every(m => hasPerm(m.key, actionKey));
  };

  const toggleGroupAll = (group: PermissionGroupDto) => {
    if (isSystem) return;
    const allChecked = isGroupAllChecked(group);
    setPermissions(prev => {
      const next = { ...prev };
      for (const m of group.modules) {
        if (allChecked) delete next[m.key];
        else next[m.key] = [...m.actions];
      }
      return next;
    });
  };

  const toggleGroupAction = (group: PermissionGroupDto, actionKey: string) => {
    if (isSystem) return;
    const allChecked = isGroupActionChecked(group, actionKey);
    setPermissions(prev => {
      const next = { ...prev };
      for (const m of group.modules) {
        if (!m.actions.includes(actionKey)) continue;
        const cur = new Set(next[m.key] ?? []);
        if (allChecked) cur.delete(actionKey);
        else cur.add(actionKey);
        if (cur.size === 0) delete next[m.key];
        else next[m.key] = Array.from(cur);
      }
      return next;
    });
  };

  const selectAllPermissions = () => {
    if (isSystem) return;
    const next: Record<string, string[]> = {};
    for (const g of catalog) {
      for (const m of g.modules) next[m.key] = [...m.actions];
    }
    setPermissions(next);
  };

  const clearAllPermissions = () => {
    if (isSystem) return;
    setPermissions({});
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!isEdit) {
      const c = code.trim();
      if (!c) next.code = REQUIRED_MSG;
      else if (!/^[A-Za-z0-9_-]{2,50}$/.test(c)) next.code = 'ID vai trò chỉ gồm chữ, số, gạch ngang/gạch dưới (2–50 ký tự).';
    }
    const n = name.trim();
    if (!n) next.name = REQUIRED_MSG;
    else if (n.length < 2 || n.length > 120) next.name = 'Tên vai trò phải có từ 2 đến 120 ký tự.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setSaving(true);
    try {
      const url = isEdit && roleId ? `/api/admin/roles/${roleId}` : '/api/admin/roles';
      const method = isEdit ? 'PUT' : 'POST';
      const payload = isEdit
        ? { name: name.trim(), description: description.trim() || null, isActive, permissions }
        : { code: code.trim().toUpperCase(), name: name.trim(), description: description.trim() || null, isActive, permissions };
      const { status, body } = await apiJson<AdminRoleDto>(url, {
        method,
        skipAuthHandler: true,
        body: JSON.stringify(payload),
      });
      if (status === 401) { onSessionExpired(); return; }
      if (body?.success) {
        notify.success(
          isEdit ? 'Đã cập nhật vai trò' : 'Đã thêm mới vai trò',
          body.message || `Đã lưu vai trò ${name.trim()}.`,
        );
        onSaved();
      } else {
        const errs = (body as { errors?: string[] } | null)?.errors;
        setFormError(errs?.join(' ') || body?.message || 'Không lưu được vai trò.');
      }
    } catch {
      setFormError('Không thể kết nối đến máy chủ.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="sa-role-form-page" data-testid="admin-role-form-page">
      <nav className="sa-breadcrumb" aria-label="Breadcrumb">
        <span className="sa-breadcrumb-link" onClick={onBack} style={{ cursor: 'pointer' }}>Vai trò &amp; Phân quyền</span>
        <span aria-hidden="true">&gt;</span>
        <span aria-current="page">{isEdit ? 'Chỉnh sửa vai trò & phân quyền' : 'Thêm mới vai trò & phân quyền'}</span>
      </nav>

      <div className="sa-promo-page-head sa-page-sticky-head">
        <div className="sa-promo-page-head-text">
          <h2>{isEdit ? 'Chỉnh sửa vai trò & phân quyền' : 'Thêm mới vai trò & phân quyền'}</h2>
        </div>
        <div className="sa-promo-page-head-actions">
          <button type="button" className="sa-btn sa-btn-ghost" onClick={onBack} data-testid="admin-role-back-btn">
            <ArrowLeft size={16} strokeWidth={2} /> Quay lại
          </button>
          <button type="submit" form="admin-role-matrix-form" className="sa-btn" disabled={saving || loading} data-testid="admin-role-save-btn">
            {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Thêm mới'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="sa-list-card">
          <div className="sa-skeleton-table" aria-busy="true"><div className="sa-skeleton-row" /><div className="sa-skeleton-row" /></div>
        </div>
      ) : (
        <form id="admin-role-matrix-form" onSubmit={handleSubmit} noValidate className="sa-role-form">
          {formError && <p className="sa-error" role="alert">{formError}</p>}

          <div className="sa-list-card sa-role-meta-grid">
            <div className="sa-role-meta-left">
              <div className="sa-field">
                <label className="sa-field-label" htmlFor="admin-role-code">ID vai trò{!isEdit && <Req />}</label>
                <input
                  id="admin-role-code"
                  className={`sa-input${errors.code ? ' sa-input-error' : ''}`}
                  value={code}
                  disabled={isEdit}
                  placeholder="Ví dụ: ROLE_STAFF_ORDERS"
                  maxLength={50}
                  data-testid="admin-role-code-input"
                  onChange={e => { setCode(e.target.value.toUpperCase()); setErrors(prev => ({ ...prev, code: '' })); }}
                />
                <FieldError message={errors.code} testid="admin-role-code-error" />
              </div>
              <div className="sa-field">
                <label className="sa-field-label" htmlFor="admin-role-name">Tên vai trò<Req /></label>
                <input
                  id="admin-role-name"
                  className={`sa-input${errors.name ? ' sa-input-error' : ''}`}
                  value={name}
                  placeholder="Ví dụ: Nhân viên xử lý đơn hàng"
                  maxLength={120}
                  data-testid="admin-role-name-input"
                  onChange={e => { setName(e.target.value); setErrors(prev => ({ ...prev, name: '' })); }}
                />
                <FieldError message={errors.name} testid="admin-role-name-error" />
              </div>
              <label className="sa-role-active-check">
                <input
                  type="checkbox"
                  checked={isActive}
                  disabled={isSystem}
                  onChange={e => setIsActive(e.target.checked)}
                  data-testid="admin-role-active-checkbox"
                />
                <span>Đang hoạt động</span>
              </label>
            </div>
            <div className="sa-field sa-role-meta-desc">
              <label className="sa-field-label" htmlFor="admin-role-desc">Mô tả</label>
              <textarea
                id="admin-role-desc"
                className="sa-input sa-role-desc-textarea"
                value={description}
                placeholder="Mô tả phạm vi nhiệm vụ của vai trò quản trị này..."
                maxLength={500}
                data-testid="admin-role-desc-input"
                onChange={e => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="sa-matrix-toolbar">
            {isSystem ? (
              <p className="sa-muted-text" style={{ margin: 0 }}>
                Vai trò hệ thống mặc định luôn giữ toàn quyền truy cập trên tất cả phân hệ quản trị.
              </p>
            ) : (
              <span className="sa-muted-text">Chọn quyền truy cập theo từng phân hệ chức năng quản trị:</span>
            )}
            <div className="sa-matrix-toolbar-btns">
              <button
                type="button"
                className="sa-btn"
                disabled={isSystem}
                onClick={selectAllPermissions}
                data-testid="admin-role-select-all-btn"
              >
                <CheckSquare size={15} strokeWidth={2} /> Chọn tất cả
              </button>
              <button
                type="button"
                className="sa-btn sa-btn-danger"
                disabled={isSystem}
                onClick={clearAllPermissions}
                data-testid="admin-role-clear-all-btn"
              >
                <XCircle size={15} strokeWidth={2} /> Bỏ chọn tất cả
              </button>
            </div>
          </div>

          <div className="sa-list-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="sa-table-wrap">
              <table className="sa-matrix-table" data-testid="admin-role-matrix-table">
                <thead>
                  <tr>
                    <th className="sa-matrix-col-name">Chức năng</th>
                    {ACTION_COLUMNS.map(col => (
                      <th key={col.key} className="sa-matrix-col-check">{col.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {catalog.map(group => (
                    <React.Fragment key={group.key}>
                      <tr className="sa-matrix-group-row">
                        <td className="sa-matrix-col-name">
                          <label className="sa-matrix-check-label">
                            <input
                              type="checkbox"
                              checked={isGroupAllChecked(group)}
                              disabled={isSystem}
                              onChange={() => toggleGroupAll(group)}
                            />
                            <span>{group.label}</span>
                          </label>
                        </td>
                        {ACTION_COLUMNS.map(col => {
                          const hasCol = group.modules.some(m => m.actions.includes(col.key));
                          return (
                            <td key={col.key} className="sa-matrix-col-check">
                              {hasCol ? (
                                <input
                                  type="checkbox"
                                  aria-label={`Chọn tất cả ${col.label} cho nhóm ${group.label}`}
                                  checked={isGroupActionChecked(group, col.key)}
                                  disabled={isSystem}
                                  onChange={() => toggleGroupAction(group, col.key)}
                                />
                              ) : null}
                            </td>
                          );
                        })}
                      </tr>
                      {group.modules.map(mod => (
                        <tr key={mod.key} className="sa-matrix-module-row">
                          <td className="sa-matrix-col-name sa-matrix-indent">
                            <label className="sa-matrix-check-label">
                              <input
                                type="checkbox"
                                checked={isModuleAllChecked(mod)}
                                disabled={isSystem}
                                onChange={() => toggleModuleAll(mod)}
                              />
                              <span>{mod.label}</span>
                            </label>
                          </td>
                          {ACTION_COLUMNS.map(col => (
                            <td key={col.key} className="sa-matrix-col-check">
                              {mod.actions.includes(col.key) ? (
                                <input
                                  type="checkbox"
                                  aria-label={`${mod.label} — ${col.label}`}
                                  data-testid={`perm-${mod.key}-${col.key}`}
                                  checked={hasPerm(mod.key, col.key)}
                                  disabled={isSystem}
                                  onChange={() => toggleModuleAction(mod, col.key)}
                                />
                              ) : (
                                <span className="sa-matrix-na">—</span>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="sa-role-form-footer">
            <button type="button" className="sa-btn sa-btn-ghost" onClick={onBack}>
              Quay lại
            </button>
            <button type="submit" className="sa-btn" disabled={saving}>
              {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Thêm mới'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

// ============================================================================
// 3. QUẢN TRỊ VIÊN (Tài khoản quản trị — TÁCH BIỆT HOÀN TOÀN KHỎI KHÁCH HÀNG)
// ============================================================================

export function AdminUsersSection({
  currentAdminId,
  onSessionExpired,
}: {
  currentAdminId?: string;
  onSessionExpired: () => void;
}) {
  const [admins, setAdmins] = useState<AdminUserDto[]>([]);
  const [roles, setRoles] = useState<AdminRoleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  // Modal / Drawer form tạo hoặc sửa quản trị viên
  const [editing, setEditing] = useState<AdminUserDto | null>(null);
  const [creating, setCreating] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [adminRoleId, setAdminRoleId] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, rolesRes] = await Promise.all([
        apiJson<AdminUserDto[]>('/api/admin/admin-users', { skipAuthHandler: true }),
        apiJson<AdminRolesOverviewDto>('/api/admin/roles', { skipAuthHandler: true }),
      ]);
      if (usersRes.status === 401 || rolesRes.status === 401) { onSessionExpired(); return; }
      if (usersRes.body?.success && Array.isArray(usersRes.body.data)) {
        setAdmins(usersRes.body.data);
      } else {
        setError(usersRes.body?.message || 'Không tải được danh sách quản trị viên.');
      }
      if (rolesRes.body?.success && rolesRes.body.data) {
        setRoles(rolesRes.body.data.roles ?? []);
      }
    } catch {
      setError('Không thể kết nối đến máy chủ.');
    } finally {
      setLoading(false);
    }
  }, [onSessionExpired]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return admins.filter(a => {
      if (roleFilter && a.adminRoleId !== roleFilter) return false;
      if (!q) return true;
      return a.email.toLowerCase().includes(q)
        || a.fullName.toLowerCase().includes(q)
        || (a.phoneNumber ?? '').toLowerCase().includes(q);
    });
  }, [admins, search, roleFilter]);

  const openCreate = () => {
    setCreating(true);
    setEditing(null);
    setFullName('');
    setEmail('');
    setPhoneNumber('');
    setPassword('');
    const defaultRole = roles.find(r => r.isActive && !r.isSystem) ?? roles.find(r => r.isActive);
    setAdminRoleId(defaultRole?.id ?? '');
    setIsLocked(false);
    setFormErrors({});
    setFormError(null);
  };

  const openEdit = (u: AdminUserDto) => {
    setEditing(u);
    setCreating(false);
    setFullName(u.fullName);
    setEmail(u.email);
    setPhoneNumber(u.phoneNumber ?? '');
    setPassword('');
    setAdminRoleId(u.adminRoleId ?? roles.find(r => r.isSystem)?.id ?? '');
    setIsLocked(u.isLocked);
    setFormErrors({});
    setFormError(null);
  };

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = REQUIRED_MSG;
    if (creating) {
      const em = email.trim();
      if (!em) errs.email = REQUIRED_MSG;
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) errs.email = 'Email không đúng định dạng.';
      const pwErr = passwordPolicyError(password);
      if (pwErr) errs.password = pwErr;
    }
    const ph = phoneNumber.trim();
    if (ph && !PHONE_RE.test(ph)) errs.phoneNumber = PHONE_FORMAT_MSG;
    if (!adminRoleId) errs.adminRoleId = REQUIRED_MSG;
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    setFormError(null);
    try {
      const url = creating ? '/api/admin/admin-users' : `/api/admin/admin-users/${editing!.id}`;
      const method = creating ? 'POST' : 'PUT';
      const bodyPayload = creating
        ? { email: email.trim(), fullName: fullName.trim(), phoneNumber: ph || null, password, adminRoleId }
        : { fullName: fullName.trim(), phoneNumber: ph || null, adminRoleId, isLocked };
      const { status, body } = await apiJson<AdminUserDto>(url, {
        method,
        skipAuthHandler: true,
        body: JSON.stringify(bodyPayload),
      });
      if (status === 401) { onSessionExpired(); return; }
      if (body?.success) {
        notify.success(
          creating ? 'Đã tạo quản trị viên' : 'Đã cập nhật quản trị viên',
          body.message || 'Thao tác thành công.',
        );
        closeForm();
        await loadData();
      } else {
        const errs = (body as { errors?: string[] } | null)?.errors;
        setFormError(errs?.join(' ') || body?.message || 'Không lưu được tài khoản quản trị.');
      }
    } catch {
      setFormError('Không thể kết nối đến máy chủ.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleLock = async (u: AdminUserDto) => {
    const nextLocked = !u.isLocked;
    const { confirmed } = await confirmAction({
      title: nextLocked ? 'Khóa tài khoản quản trị?' : 'Mở khóa tài khoản quản trị?',
      message: nextLocked
        ? `Tài khoản **${u.fullName}** (${u.email}) sẽ bị đăng xuất và không thể truy cập trang quản trị.`
        : `Mở khóa lại quyền đăng nhập cho **${u.fullName}** (${u.email}).`,
      confirmText: nextLocked ? 'Khóa tài khoản' : 'Mở khóa',
      cancelText: 'Hủy',
      variant: nextLocked ? 'warning' : 'info',
    });
    if (!confirmed || !u.adminRoleId) return;

    try {
      const { status, body } = await apiJson<AdminUserDto>(`/api/admin/admin-users/${u.id}`, {
        method: 'PUT',
        skipAuthHandler: true,
        body: JSON.stringify({
          fullName: u.fullName,
          phoneNumber: u.phoneNumber ?? null,
          adminRoleId: u.adminRoleId,
          isLocked: nextLocked,
        }),
      });
      if (status === 401) { onSessionExpired(); return; }
      if (body?.success) {
        notify.success(nextLocked ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản');
        await loadData();
      } else {
        notifyHttpError(status, body?.message);
      }
    } catch {
      notifyHttpError(0);
    }
  };

  const activeRoles = roles.filter(r => r.isActive);

  return (
    <section className="sa-list-section" data-testid="admin-users-section">
      <div className="sa-list-card">
        <PageToolbar
          testidPrefix="admin-users"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Tìm họ tên, email, SĐT quản trị viên..."
          onReset={() => { setSearch(''); setRoleFilter(''); }}
          showSearchClear
          onClearSearch={() => setSearch('')}
          resetDisabled={!search.trim() && !roleFilter}
          filters={(
            <select
              className={`sa-input sa-filter-select${roleFilter === '' ? ' sa-filter-select--placeholder' : ''}`}
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              data-testid="admin-users-role-filter"
              aria-label="Lọc theo vai trò quản trị"
            >
              <option value="">Tất cả vai trò</option>
              {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          )}
          addLabel="Thêm quản trị viên"
          onAdd={openCreate}
        />

        {loading ? (
          <div className="sa-skeleton-table" aria-busy="true" aria-label="Đang tải dữ liệu">
            {[0, 1, 2].map(i => <div key={i} className="sa-skeleton-row" />)}
          </div>
        ) : error ? (
          <p className="sa-error" role="alert">{error}</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Chưa có quản trị viên phù hợp"
            desc="Thêm tài khoản quản trị viên mới hoặc thử đổi bộ lọc."
            action={<button type="button" className="sa-btn" onClick={openCreate}>+ Thêm quản trị viên</button>}
          />
        ) : (
          <div className="sa-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Quản trị viên</th>
                  <th>Số điện thoại</th>
                  <th>Vai trò phân quyền</th>
                  <th>Trạng thái</th>
                  <th>Đăng nhập gần nhất</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u, idx) => {
                  const isSelf = u.id === currentAdminId;
                  return (
                    <tr key={u.id} data-testid={`admin-user-row-${u.id}`}>
                      <td>{idx + 1}</td>
                      <td>
                        <div className="sa-user-cell-names">
                          <strong>
                            {u.fullName}
                            {isSelf && <span className="sa-self-tag">Bạn</span>}
                          </strong>
                          <small>{u.email}</small>
                        </div>
                      </td>
                      <td>{u.phoneNumber || '—'}</td>
                      <td>
                        <Badge tone={u.adminRoleCode === 'ROLE_SUPERADMIN' ? 'green' : 'blue'}>
                          <ShieldCheck size={12} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                          {u.adminRoleName ?? u.role}
                        </Badge>
                      </td>
                      <td>
                        <Badge tone={u.isLocked ? 'red' : 'green'}>
                          {u.isLocked ? 'Đã khóa' : 'Hoạt động'}
                        </Badge>
                      </td>
                      <td>{u.lastLoginAt ? formatDateTimeVN(u.lastLoginAt) : 'Chưa đăng nhập'}</td>
                      <td className="sa-actions">
                        <button
                          type="button"
                          className="sa-icon-btn"
                          title="Chỉnh sửa vai trò / thông tin"
                          aria-label={`Sửa ${u.fullName}`}
                          onClick={() => openEdit(u)}
                        >
                          <KeyRound size={16} strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          className={`sa-icon-btn${u.isLocked ? '' : ' sa-icon-danger'}`}
                          disabled={isSelf}
                          title={isSelf ? 'Không thể tự khóa tài khoản đang đăng nhập' : u.isLocked ? 'Mở khóa' : 'Khóa tài khoản'}
                          aria-label={u.isLocked ? `Mở khóa ${u.fullName}` : `Khóa ${u.fullName}`}
                          onClick={() => void toggleLock(u)}
                        >
                          {u.isLocked ? <Unlock size={16} strokeWidth={2} /> : <Lock size={16} strokeWidth={2} />}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {(creating || editing) && (
        <FormShell
          width={560}
          testid="admin-user-form-modal"
          title={creating ? 'Thêm quản trị viên mới' : 'Cập nhật quản trị viên'}
          onClose={closeForm}
          onSubmit={handleSave}
          footer={(
            <>
              <button type="button" className="sa-btn sa-btn-ghost" onClick={closeForm}>Hủy</button>
              <button type="submit" className="sa-btn" disabled={submitting}>
                {submitting ? 'Đang lưu...' : creating ? 'Tạo tài khoản' : 'Lưu thay đổi'}
              </button>
            </>
          )}
        >
          <p className="sa-muted" style={{ marginTop: 0, marginBottom: 14, fontSize: 13 }}>
            {creating ? 'Tạo tài khoản nhân viên quản trị và gán vai trò phân quyền.' : `Cập nhật thông tin và vai trò cho ${editing?.email}`}
          </p>
          {formError && <p className="sa-error" role="alert">{formError}</p>}
          <div className="sa-form-grid" style={{ gridTemplateColumns: '1fr', gap: 14 }}>
            <div className="sa-field">
              <label className="sa-field-label" htmlFor="admin-user-fullname">Họ tên<Req /></label>
              <input
                id="admin-user-fullname"
                className={`sa-input${formErrors.fullName ? ' sa-input-error' : ''}`}
                value={fullName}
                onChange={e => setFullName(e.target.value)}
              />
              <FieldError message={formErrors.fullName} />
            </div>
            <div className="sa-field">
              <label className="sa-field-label" htmlFor="admin-user-email">Email<Req /></label>
              <input
                id="admin-user-email"
                className={`sa-input${formErrors.email ? ' sa-input-error' : ''}`}
                value={email}
                disabled={!creating}
                onChange={e => setEmail(e.target.value)}
              />
              <FieldError message={formErrors.email} />
            </div>
            <div className="sa-field">
              <label className="sa-field-label" htmlFor="admin-user-phone">Số điện thoại</label>
              <input
                id="admin-user-phone"
                className={`sa-input${formErrors.phoneNumber ? ' sa-input-error' : ''}`}
                value={phoneNumber}
                placeholder="0xxxxxxxxx"
                onChange={e => setPhoneNumber(e.target.value)}
              />
              <FieldError message={formErrors.phoneNumber} />
            </div>
            {creating && (
              <div className="sa-field">
                <label className="sa-field-label" htmlFor="admin-user-password">Mật khẩu<Req /></label>
                <input
                  id="admin-user-password"
                  type="password"
                  className={`sa-input${formErrors.password ? ' sa-input-error' : ''}`}
                  value={password}
                  placeholder="Tối thiểu 8 ký tự, gồm chữ hoa, số, ký tự đặc biệt"
                  onChange={e => setPassword(e.target.value)}
                />
                <FieldError message={formErrors.password} />
              </div>
            )}
            <div className="sa-field">
              <label className="sa-field-label" htmlFor="admin-user-role">Vai trò phân quyền<Req /></label>
              <select
                id="admin-user-role"
                className={`sa-input${formErrors.adminRoleId ? ' sa-input-error' : ''}`}
                value={adminRoleId}
                onChange={e => setAdminRoleId(e.target.value)}
              >
                <option value="">Chọn vai trò...</option>
                {activeRoles.map(r => (
                  <option key={r.id} value={r.id}>{r.name} ({r.code})</option>
                ))}
              </select>
              <FieldError message={formErrors.adminRoleId} />
            </div>
          </div>
        </FormShell>
      )}
    </section>
  );
}
