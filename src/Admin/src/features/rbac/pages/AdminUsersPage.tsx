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
// 3. QUẢN TRỊ VIÊN (Tài khoản quản trị — TÁCH BIỆT HOÀN TOÀN KHỎI KHÁCH HÀNG)
// ============================================================================

export function AdminUsersSection({
  currentAdminId,
  onSessionExpired,
  canCreate = true,
  canEdit = true,
}: {
  currentAdminId?: string;
  onSessionExpired: () => void;
  canCreate?: boolean;
  canEdit?: boolean;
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
          addLabel={canCreate ? 'Thêm quản trị viên' : undefined}
          onAdd={canCreate ? openCreate : undefined}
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
            action={canCreate ? <button type="button" className="sa-btn" onClick={openCreate}>+ Thêm quản trị viên</button> : undefined}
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
                        {canEdit && (
                          <>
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
                          </>
                        )}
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