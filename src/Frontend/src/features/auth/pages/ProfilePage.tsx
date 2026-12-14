import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Award, Check, Key, LogOut, MapPin, ShieldCheck, User as UserIcon } from 'lucide-react';
import { PasswordRuleList } from '../../../../../Shared/components/auth/AuthModal';
import { AddressBook } from '../components/AddressBook';
import { ChangePasswordErrors, User } from '../types/auth.types';

interface ProfilePageProps {
  user: User | null;
  profileSection: 'info' | 'addresses' | 'password';
  setProfileSection: (section: 'info' | 'addresses' | 'password') => void;
  profileFullName: string;
  setProfileFullName: (value: string) => void;
  profilePhone: string;
  setProfilePhone: (value: string) => void;
  profileEmail: string;
  profileNameError: string | null;
  setProfileNameError: (err: string | null) => void;
  profilePhoneError: string | null;
  setProfilePhoneError: (err: string | null) => void;
  profileSuccess: boolean;
  setProfileSuccess: (v: boolean) => void;
  savingProfile: boolean;
  onSaveProfile: (e: React.FormEvent) => void;
  cpCurrent: string;
  setCpCurrent: (value: string) => void;
  cpNew: string;
  setCpNew: (value: string) => void;
  cpConfirm: string;
  setCpConfirm: (value: string) => void;
  cpErrors: ChangePasswordErrors;
  setCpErrors: React.Dispatch<React.SetStateAction<ChangePasswordErrors>>;
  cpSuccess: boolean;
  setCpSuccess: (v: boolean) => void;
  cpBusy: boolean;
  onChangePassword: (e: React.FormEvent) => void;
  setPasswordValue: string;
  setSetPasswordValue: (value: string) => void;
  setPasswordConfirm: string;
  setSetPasswordConfirm: (value: string) => void;
  setPasswordError: string | null;
  setSetPasswordError: (err: string | null) => void;
  setPasswordDone: boolean;
  settingPassword: boolean;
  onSetPassword: (e: React.FormEvent) => void;
  onNavigateHome: () => void;
  onNavigateMembership: () => void;
  onLogout: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  profileSection,
  setProfileSection,
  profileFullName,
  setProfileFullName,
  profilePhone,
  setProfilePhone,
  profileEmail,
  profileNameError,
  setProfileNameError,
  profilePhoneError,
  setProfilePhoneError,
  profileSuccess,
  setProfileSuccess,
  savingProfile,
  onSaveProfile,
  cpCurrent,
  setCpCurrent,
  cpNew,
  setCpNew,
  cpConfirm,
  setCpConfirm,
  cpErrors,
  setCpErrors,
  cpSuccess,
  setCpSuccess,
  cpBusy,
  onChangePassword,
  setPasswordValue,
  setSetPasswordValue,
  setPasswordConfirm,
  setSetPasswordConfirm,
  setPasswordError,
  setSetPasswordError,
  setPasswordDone,
  settingPassword,
  onSetPassword,
  onNavigateHome,
  onNavigateMembership,
  onLogout,
}) => {
  return (
    <section className="profile-page">
      <nav className="dafl-breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <span>/</span>
        <span aria-current="page">Tài khoản của tôi</span>
      </nav>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={onNavigateHome}
            >
              <ArrowLeft size={16} /> Trang chủ
            </button>
            <h1 className="page-title" style={{ margin: 0 }}>
              <UserIcon size={26} color="var(--primary)" /> Tài khoản của tôi
            </h1>
          </div>
        </div>
      </div>

      <div className="profile-shell">
        <aside className="profile-sidebar" aria-label="Menu tài khoản">
          <div className="profile-sidebar-title">Tài khoản của tôi</div>
          <div className="profile-nav-list">
            <button
              type="button"
              className={`profile-nav-item ${profileSection === 'info' ? 'active' : ''}`}
              onClick={() => {
                setProfileSection('info');
                document.getElementById('profile-info-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              <UserIcon size={16} /> Hồ sơ cá nhân
            </button>
            <button
              type="button"
              className={`profile-nav-item ${profileSection === 'addresses' ? 'active' : ''}`}
              onClick={() => {
                setProfileSection('addresses');
                document.getElementById('profile-addresses-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              <MapPin size={16} /> Địa chỉ giao hàng
            </button>
            <button
              type="button"
              className="profile-nav-item"
              onClick={onNavigateMembership}
            >
              <Award size={16} /> Điểm thưởng hội viên
            </button>
            {user && user.hasPassword !== false && (
              <button
                type="button"
                className={`profile-nav-item ${profileSection === 'password' ? 'active' : ''}`}
                onClick={() => {
                  setProfileSection('password');
                  document.getElementById('profile-password-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                <Key size={16} /> Đổi mật khẩu
              </button>
            )}
            {user && (
              <button
                type="button"
                className="profile-nav-item danger"
                onClick={onLogout}
              >
                <LogOut size={16} /> Đăng xuất
              </button>
            )}
          </div>
        </aside>

        <div className="profile-card" id="profile-info-section">
          {/* User Avatar & Session Info */}
          <div className="profile-avatar-banner">
            <div className="profile-avatar-circle">
              {(profileFullName || user?.fullName || 'U').charAt(0).toUpperCase()}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                  {profileFullName || user?.fullName || 'Thông tin tài khoản'}
                </h3>
                <span className="brand-badge" style={{ fontSize: '0.75rem' }}>
                  {user?.role || 'Khách hàng'}
                </span>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '4px 0 0' }}>
                {profileEmail || user?.email || 'Chưa liên kết email'} • Hồ sơ, mật khẩu &amp; sổ địa chỉ
              </p>
            </div>

            {user && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ color: '#dc2626', borderColor: 'rgba(220, 38, 38, 0.25)', fontSize: '0.8rem', padding: '6px 12px' }}
                onClick={onLogout}
              >
                <LogOut size={14} /> Đăng xuất
              </button>
            )}
          </div>

          {/* Form hồ sơ (CN-03.1) */}
          <form onSubmit={onSaveProfile} noValidate data-testid="profile-form">
            <h3 className="profile-section-title">Thông tin cá nhân</h3>
            <div className="address-form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="profile-name">Họ và tên</label>
                <input
                  id="profile-name"
                  className="form-input"
                  data-testid="profile-name-input"
                  value={profileFullName}
                  onChange={e => {
                    setProfileFullName(e.target.value);
                    setProfileNameError(null);
                    setProfileSuccess(false);
                  }}
                  placeholder="Nguyễn Văn A"
                  style={profileNameError ? { borderColor: '#d81b60' } : {}}
                />
                {profileNameError && (
                  <div data-testid="profile-name-error" style={{ color: '#d81b60', fontSize: '0.8rem', marginTop: 6 }}>
                    {profileNameError}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="profile-phone">Số điện thoại</label>
                <input
                  id="profile-phone"
                  className="form-input"
                  data-testid="profile-phone-input"
                  value={profilePhone}
                  onChange={e => {
                    setProfilePhone(e.target.value);
                    setProfilePhoneError(null);
                    setProfileSuccess(false);
                  }}
                  placeholder="0987654321"
                  style={profilePhoneError ? { borderColor: '#d81b60' } : {}}
                />
                {profilePhoneError && (
                  <div data-testid="profile-phone-error" style={{ color: '#d81b60', fontSize: '0.8rem', marginTop: 6 }}>
                    {profilePhoneError}
                  </div>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="profile-email">Email đăng nhập (không thể thay đổi)</label>
              <input
                id="profile-email"
                className="form-input"
                type="email"
                data-testid="profile-email-input"
                value={profileEmail}
                disabled
                readOnly
              />
            </div>

            {profileSuccess && (
              <div
                data-testid="profile-success-msg"
                style={{ background: 'rgba(22, 163, 74, 0.1)', border: '1px solid #16a34a', borderRadius: 8, padding: '10px 14px', fontSize: '0.87rem', marginTop: 6 }}
              >
                Cập nhật thành công
              </div>
            )}

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ padding: '12px 28px', display: 'flex', alignItems: 'center', gap: 8 }}
                disabled={savingProfile}
                data-testid="profile-save-btn"
              >
                <Check size={16} /> {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>

          {/* Đổi mật khẩu (CN-03.2) — chỉ khi tài khoản có mật khẩu */}
          {user && user.hasPassword !== false && (
            <form
              id="profile-password-section"
              onSubmit={onChangePassword}
              noValidate
              data-testid="change-password-form"
              style={{ marginTop: 26, paddingTop: 22, borderTop: '1px solid var(--border-subtle)' }}
            >
              <h3 className="profile-section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={17} color="var(--primary)" /> Đổi mật khẩu
              </h3>
              <div className="form-group">
                <label className="form-label" htmlFor="cp-current">Mật khẩu hiện tại</label>
                <input
                  id="cp-current"
                  className="form-input"
                  type="password"
                  data-testid="change-password-current-input"
                  value={cpCurrent}
                  onChange={e => {
                    setCpCurrent(e.target.value);
                    setCpErrors(prev => ({ ...prev, current: undefined }));
                    setCpSuccess(false);
                  }}
                  style={cpErrors.current ? { borderColor: '#d81b60' } : {}}
                />
                {cpErrors.current && (
                  <div data-testid="change-password-current-error" style={{ color: '#d81b60', fontSize: '0.8rem', marginTop: 6 }}>
                    {cpErrors.current}
                  </div>
                )}
              </div>
              <div className="address-form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="cp-new">Mật khẩu mới</label>
                  <input
                    id="cp-new"
                    className="form-input"
                    type="password"
                    data-testid="change-password-new-input"
                    value={cpNew}
                    onChange={e => {
                      setCpNew(e.target.value);
                      setCpErrors(prev => ({ ...prev, next: undefined }));
                      setCpSuccess(false);
                    }}
                    placeholder="Tối thiểu 8 ký tự, gồm chữ hoa & ký tự đặc biệt"
                    style={cpErrors.next ? { borderColor: '#d81b60' } : {}}
                  />
                  <PasswordRuleList password={cpNew} testIdPrefix="change-password" />
                  {cpErrors.next && (
                    <div data-testid="change-password-new-error" style={{ color: '#d81b60', fontSize: '0.8rem', marginTop: 6 }}>
                      {cpErrors.next}
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="cp-confirm">Nhập lại mật khẩu mới</label>
                  <input
                    id="cp-confirm"
                    className="form-input"
                    type="password"
                    data-testid="change-password-confirm-input"
                    value={cpConfirm}
                    onChange={e => {
                      setCpConfirm(e.target.value);
                      setCpErrors(prev => ({ ...prev, confirm: undefined }));
                      setCpSuccess(false);
                    }}
                    placeholder="Nhập lại mật khẩu mới để xác nhận"
                    style={cpErrors.confirm ? { borderColor: '#d81b60' } : {}}
                  />
                  {cpErrors.confirm && (
                    <div data-testid="change-password-confirm-error" style={{ color: '#d81b60', fontSize: '0.8rem', marginTop: 6 }}>
                      {cpErrors.confirm}
                    </div>
                  )}
                </div>
              </div>
              {cpSuccess && (
                <div
                  data-testid="change-password-success"
                  style={{ background: 'rgba(22, 163, 74, 0.1)', border: '1px solid #16a34a', borderRadius: 8, padding: '10px 14px', fontSize: '0.87rem', marginTop: 6 }}
                >
                  Đổi mật khẩu thành công
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ padding: '11px 24px', display: 'flex', alignItems: 'center', gap: 8 }}
                  disabled={cpBusy}
                  data-testid="change-password-submit-btn"
                >
                  <Check size={16} /> {cpBusy ? 'Đang đổi mật khẩu...' : 'Đổi mật khẩu'}
                </button>
              </div>
            </form>
          )}

          {/* Đặt mật khẩu — chỉ hiện khi tài khoản chưa có mật khẩu */}
          {user && !setPasswordDone && (user.hasPassword === false || (user.hasPassword === undefined && !!user.authProvider)) && (
            <form
              onSubmit={onSetPassword}
              noValidate
              data-testid="set-password-form"
              style={{ marginTop: 26, paddingTop: 22, borderTop: '1px solid var(--border-subtle)' }}
            >
              <h3 className="profile-section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={17} color="var(--primary)" /> Đặt mật khẩu
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '0 0 16px', lineHeight: 1.5 }}>
                Tài khoản của bạn được tạo bằng {user.authProvider || 'mạng xã hội'} và chưa có mật khẩu.
                Đặt mật khẩu để có thể đăng nhập bằng cả hai cách.
              </p>
              <div className="address-form-grid">
                <div className="form-group">
                  <label className="form-label">Mật khẩu mới</label>
                  <input
                    className="form-input"
                    type="password"
                    data-testid="set-password-input"
                    value={setPasswordValue}
                    onChange={e => {
                      setSetPasswordValue(e.target.value);
                      if (setPasswordError) setSetPasswordError(null);
                    }}
                    placeholder="Tối thiểu 8 ký tự, gồm chữ hoa & ký tự đặc biệt"
                  />
                  <PasswordRuleList password={setPasswordValue} testIdPrefix="set-password" />
                </div>
                <div className="form-group">
                  <label className="form-label">Nhập lại mật khẩu</label>
                  <input
                    className="form-input"
                    type="password"
                    data-testid="set-password-confirm-input"
                    value={setPasswordConfirm}
                    onChange={e => {
                      setSetPasswordConfirm(e.target.value);
                      if (setPasswordError) setSetPasswordError(null);
                    }}
                    placeholder="Nhập lại mật khẩu để xác nhận"
                  />
                </div>
              </div>
              {setPasswordError && (
                <div data-testid="set-password-error" style={{ color: '#d81b60', fontSize: '0.82rem', marginTop: 8 }}>
                  {setPasswordError}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ padding: '11px 24px', display: 'flex', alignItems: 'center', gap: 8 }}
                  disabled={settingPassword}
                  data-testid="set-password-submit-btn"
                >
                  <Check size={16} /> {settingPassword ? 'Đang đặt mật khẩu...' : 'Đặt mật khẩu'}
                </button>
              </div>
            </form>
          )}
          {user && setPasswordDone && (
            <div
              data-testid="set-password-success"
              style={{ marginTop: 26, padding: '12px 14px', border: '1px solid #10b981', background: 'rgba(16, 185, 129, 0.1)', borderRadius: 10, fontSize: '0.87rem' }}
            >
              Đã đặt mật khẩu thành công — từ nay bạn đăng nhập được bằng email + mật khẩu hoặc {user.authProvider || 'mạng xã hội'}.
            </div>
          )}

          {/* Sổ địa chỉ (CN-03.3) */}
          {user && (
            <div id="profile-addresses-section" style={{ marginTop: 26, paddingTop: 22, borderTop: '1px solid var(--border-subtle)' }}>
              <AddressBook />
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
