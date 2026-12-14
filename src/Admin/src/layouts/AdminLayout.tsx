import React from 'react';
import { Bell, ChevronDown, Maximize2, Menu, Star } from 'lucide-react';
import type { NotificationItem } from '../../../Shared/types';
import { ToastHost } from '../components/common/Toast';
import { ConfirmDialogHost } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { NAV_BY_KEY, NAV_GROUPS, type Tab } from '../guards/adminPermissionGuard';
import { avatarColor, avatarInitial, badgeText, fmtDate } from '../utils/adminFormatters';
import type { AdminProfile } from '../utils/adminTypes';

export interface AdminLayoutProps {
  profile: AdminProfile | null;
  effectiveTab: Tab;
  firstAllowedTab: Tab | null;
  can: (moduleKey: string, action?: string) => boolean;
  canTab: (t: Tab, action?: string) => boolean;
  goTab: (key: Tab) => void;
  navBadgeOf: (key: Tab) => number | null;
  openGroups: Record<string, boolean>;
  toggleGroup: (key: string) => void;
  sidebarHidden: boolean;
  setSidebarHidden: React.Dispatch<React.SetStateAction<boolean>>;
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  navRef: React.RefObject<HTMLElement>;
  navFadeTop: boolean;
  navFadeBottom: boolean;
  sidebarUserMenuRef: React.RefObject<HTMLDivElement>;
  sidebarUserMenuOpen: boolean;
  setSidebarUserMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  userMenuRef: React.RefObject<HTMLDivElement>;
  avatarMenuOpen: boolean;
  setAvatarMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  notifOpen: boolean;
  setNotifOpen: React.Dispatch<React.SetStateAction<boolean>>;
  notifs: NotificationItem[];
  notifLoading: boolean;
  unreadNotifCount: number;
  loadNotifications: () => Promise<void>;
  markAllNotifRead: () => Promise<void>;
  onOpenProfile: (pwOpen: boolean) => void;
  onOpenRoles: () => void;
  onRequestLogout: () => Promise<void>;
  onToggleFullscreen: () => void;
  showPagehead: boolean;
  pageTitle: string;
  routeAllowed: boolean;
  children: React.ReactNode;
}

export function AdminLayout({
  profile,
  effectiveTab,
  firstAllowedTab,
  can,
  canTab,
  goTab,
  navBadgeOf,
  openGroups,
  toggleGroup,
  sidebarHidden,
  setSidebarHidden,
  sidebarOpen,
  setSidebarOpen,
  navRef,
  navFadeTop,
  navFadeBottom,
  sidebarUserMenuRef,
  sidebarUserMenuOpen,
  setSidebarUserMenuOpen,
  userMenuRef,
  avatarMenuOpen,
  setAvatarMenuOpen,
  notifOpen,
  setNotifOpen,
  notifs,
  notifLoading,
  unreadNotifCount,
  loadNotifications,
  markAllNotifRead,
  onOpenProfile,
  onOpenRoles,
  onRequestLogout,
  onToggleFullscreen,
  showPagehead,
  pageTitle,
  routeAllowed,
  children,
}: AdminLayoutProps) {
  const profileName = profile?.fullName ?? profile?.email ?? '?';

  return (
    <div data-testid="admin-page" className={`spark-admin${sidebarHidden ? ' sa-sidebar-hidden' : ''}${sidebarOpen ? ' sa-drawer-open' : ''}`}>
      <ToastHost />
      <ConfirmDialogHost />
      <aside className="sa-sidebar">
        <button
          type="button"
          className="sa-logo"
          onClick={() => { if (can('dashboard', 'view')) goTab('dashboard'); else if (firstAllowedTab) goTab(firstAllowedTab); }}
          aria-label="Về trang mặc định"
          title="DAFL Admin"
        >
          <span className="sa-logo-star" aria-hidden="true"><Star size={20} strokeWidth={2} fill="currentColor" /></span>
          <span className="sa-logo-text">DAFL Admin</span>
        </button>
        <nav
          ref={navRef}
          className={`sa-nav${navFadeTop ? ' sa-nav-fade-top' : ''}${navFadeBottom ? ' sa-nav-fade-bottom' : ''}`}
          aria-label="Menu chính"
        >
          {can('dashboard', 'view') && (
            <button
              type="button"
              data-testid={NAV_BY_KEY.dashboard.testid}
              onClick={() => { goTab('dashboard'); }}
              className={`sa-nav-btn sa-nav-overview${effectiveTab === 'dashboard' ? ' sa-active' : ''}`}
              aria-current={effectiveTab === 'dashboard' ? 'page' : undefined}
            >
              <span className="sa-nav-label">Tổng quan</span>
            </button>
          )}
          {NAV_GROUPS.map(g => {
            const items = g.keys.filter(key => canTab(key, 'view')).map(key => NAV_BY_KEY[key]);
            if (items.length === 0) return null;
            const open = openGroups[g.key] ?? false;
            return (
              <div key={g.key} className={`sa-nav-group${open ? ' sa-open' : ''}`} role="group" aria-labelledby={`admin-nav-group-title-${g.key}`}>
                <button
                  type="button"
                  className="sa-nav-group-title"
                  data-testid={`admin-nav-group-${g.key}`}
                  aria-expanded={open}
                  aria-controls={`admin-nav-group-items-${g.key}`}
                  onClick={() => toggleGroup(g.key)}
                >
                  <span id={`admin-nav-group-title-${g.key}`}>{g.title}</span>
                  <ChevronDown size={16} strokeWidth={2} aria-hidden="true" className="sa-nav-group-chevron" />
                </button>
                <div className="sa-nav-group-items" id={`admin-nav-group-items-${g.key}`}>
                  <div className="sa-nav-group-items-inner">
                    {items.map(item => {
                      const badge = badgeText(navBadgeOf(item.key));
                      return (
                        <button
                          key={item.key}
                          type="button"
                          data-testid={item.testid}
                          onClick={() => { goTab(item.key); }}
                          className={`sa-nav-btn${effectiveTab === item.key ? ' sa-active' : ''}`}
                          aria-current={effectiveTab === item.key ? 'page' : undefined}
                        >
                          <span className="sa-nav-label">{item.label}</span>
                          {badge && (
                            <span key={badge} className="sa-nav-badge" data-testid={`admin-nav-${item.key}-badge`}>{badge}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>
        <div className="sa-sidebar-user" ref={sidebarUserMenuRef}>
          <button
            type="button"
            className="sa-sidebar-user-card"
            data-testid="admin-sidebar-user-btn"
            onClick={() => setSidebarUserMenuOpen(v => !v)}
            aria-label="Menu tài khoản quản trị"
            aria-expanded={sidebarUserMenuOpen}
            aria-haspopup="menu"
          >
            <span className="sa-avatar sa-sidebar-avatar" aria-hidden="true">{avatarInitial(profileName)}</span>
            <span className="sa-sidebar-user-info">
              <span className="sa-sidebar-user-name">{profile?.fullName ?? profile?.email}</span>
              <span className="sa-sidebar-user-email">{profile?.email}</span>
            </span>
            <span className="sa-sidebar-user-chevron" aria-hidden="true">▾</span>
          </button>
          {sidebarUserMenuOpen && (
            <div className="sa-sidebar-user-menu" role="menu" aria-label="Tài khoản quản trị" data-testid="admin-sidebar-user-menu">
              <button
                type="button"
                role="menuitem"
                data-testid="admin-sidebar-user-menu-profile"
                onClick={() => { setSidebarUserMenuOpen(false); onOpenProfile(false); setSidebarOpen(false); }}
              >
                Hồ sơ
              </button>
              {can('admin_roles', 'view') && (
                <button
                  type="button"
                  role="menuitem"
                  data-testid="admin-sidebar-user-menu-roles"
                  onClick={() => { setSidebarUserMenuOpen(false); onOpenRoles(); setSidebarOpen(false); }}
                >
                  Vai trò &amp; Phân quyền
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                data-testid="admin-sidebar-user-menu-change-password"
                onClick={() => { setSidebarUserMenuOpen(false); onOpenProfile(true); setSidebarOpen(false); }}
              >
                Đổi mật khẩu
              </button>
              <div className="sa-sidebar-user-menu-sep" aria-hidden="true" />
              <button
                type="button"
                role="menuitem"
                className="sa-sidebar-user-menu-logout"
                data-testid="admin-sidebar-user-menu-logout"
                onClick={() => { setSidebarUserMenuOpen(false); void onRequestLogout(); }}
              >
                Đăng xuất
              </button>
            </div>
          )}
        </div>
      </aside>
      {sidebarOpen && <div className="sa-overlay" onClick={() => setSidebarOpen(false)} aria-hidden="true" />}

      <div className="sa-main">
        <header className="sa-topbar">
          <button
            type="button"
            className="sa-topbar-btn"
            onClick={() => {
              if (window.matchMedia('(max-width: 959px)').matches) setSidebarOpen(v => !v);
              else {
                setSidebarHidden(v => {
                  const next = !v;
                  try { window.localStorage.setItem('dafl_admin_sidebar_hidden', next ? '1' : '0'); } catch { /* bỏ qua */ }
                  return next;
                });
              }
            }}
            aria-label="Thu gọn / mở menu"
            title="Thu gọn / mở menu"
          >
            <Menu size={18} strokeWidth={2} />
          </button>
          <div className="sa-topbar-spacer" />
          <button type="button" className="sa-topbar-btn" onClick={onToggleFullscreen} aria-label="Toàn màn hình" title="Toàn màn hình">
            <Maximize2 size={18} strokeWidth={2} />
          </button>
          <div className="sa-popover-wrap">
            <button
              type="button"
              className="sa-topbar-btn"
              onClick={() => {
                const next = !notifOpen;
                setNotifOpen(next);
                setAvatarMenuOpen(false);
                if (next) void loadNotifications();
              }}
              aria-label="Thông báo"
              title="Thông báo"
            >
              <Bell size={18} strokeWidth={2} />
              {unreadNotifCount > 0 && <span className="sa-notif-dot" aria-hidden="true" />}
            </button>
            {notifOpen && (
              <div className="sa-popover" role="dialog" aria-label="Thông báo">
                <div className="sa-popover-head">
                  <span>Thông báo</span>
                  {unreadNotifCount > 0 && (
                    <button type="button" onClick={() => void markAllNotifRead()}>Đánh dấu đã đọc</button>
                  )}
                </div>
                {notifLoading ? (
                  <div className="sa-popover-empty">Đang tải thông báo...</div>
                ) : notifs.length === 0 ? (
                  <div className="sa-popover-empty">Chưa có thông báo mới</div>
                ) : (
                  notifs.map(n => (
                    <div key={n.id} className={`sa-notif-item${n.isRead ? '' : ' sa-unread'}`}>
                      <div className="sa-notif-title">{n.title}</div>
                      <div className="sa-notif-msg">{n.message}</div>
                      <div className="sa-notif-time">{fmtDate(n.createdAt)}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="sa-popover-wrap" ref={userMenuRef}>
            <button
              type="button"
              className="sa-topbar-user"
              data-testid="admin-user-menu-btn"
              onClick={() => { setAvatarMenuOpen(v => !v); setNotifOpen(false); }}
              aria-label="Menu tài khoản"
              aria-expanded={avatarMenuOpen}
              aria-haspopup="menu"
            >
              <span className="sa-avatar sa-avatar-sm" style={{ background: avatarColor(profileName) }}>{avatarInitial(profileName)}</span>
              <span className="sa-topbar-user-name">{profile?.fullName ?? profile?.email}</span>
              <ChevronDown size={16} strokeWidth={2} aria-hidden="true" />
            </button>
            {avatarMenuOpen && (
              <div className="sa-popover sa-topbar-user-menu" role="menu" aria-label="Tài khoản" data-testid="admin-user-menu">
                <button
                  type="button"
                  className="sa-topbar-user-menu-item"
                  data-testid="admin-user-menu-profile"
                  role="menuitem"
                  onClick={() => { setAvatarMenuOpen(false); onOpenProfile(false); }}
                >
                  Thông tin cá nhân
                </button>
                <div className="sa-topbar-user-menu-sep" aria-hidden="true" />
                <button
                  type="button"
                  className="sa-topbar-user-menu-item sa-topbar-user-menu-logout"
                  data-testid="admin-user-menu-logout"
                  role="menuitem"
                  onClick={() => void onRequestLogout()}
                >
                  Đăng xuất
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="sa-content">
          {showPagehead && (
            <div className="sa-pagehead">
              <div>
                <h1>{pageTitle}</h1>
              </div>
            </div>
          )}

          <main>
            {!routeAllowed ? (
              <section className="sa-list-section" data-testid="admin-no-permission">
                <div className="sa-list-card">
                  <EmptyState
                    title="Bạn không có quyền truy cập chức năng này"
                    desc={profile?.adminRoleName
                      ? `Vai trò hiện tại (${profile.adminRoleName}) chưa được cấp quyền cho phân hệ hoặc thao tác này.`
                      : 'Tài khoản của bạn chưa được cấp quyền truy cập phân hệ này.'}
                    action={firstAllowedTab ? (
                      <button type="button" className="sa-btn" onClick={() => goTab(firstAllowedTab)}>
                        Quay về phân hệ được phép
                      </button>
                    ) : undefined}
                  />
                </div>
              </section>
            ) : children}
          </main>
        </div>
      </div>
    </div>
  );
}
