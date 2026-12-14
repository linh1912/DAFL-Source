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