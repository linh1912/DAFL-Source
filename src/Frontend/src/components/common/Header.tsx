import React, { useState } from 'react';
import {
  ShoppingBag, Search, Bell, LogOut, User as UserIcon,
  Sun, Moon, ChevronDown, X, Package, ShieldCheck, Award, Menu
} from 'lucide-react';
import { User } from '../../../../Shared/types';

export interface HeaderProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  onNavigate: (route: 'home' | 'cart' | 'login' | 'register' | 'orders' | 'profile' | 'membership' | 'notifications' | 'admin') => void;
  onNavigatePath?: (path: string) => void;
  activePath?: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  unreadCount: number;
  onToggleNotif: () => void;
  user: User | null;
  isAdmin?: boolean;
  profileFullName: string;
  isAccountDropdownOpen: boolean;
  setIsAccountDropdownOpen: (open: boolean) => void;
  accountDropdownRef: React.RefObject<HTMLDivElement>;
  onLogout: () => void;
  onOpenAuth: () => void;
  totalItemCount: number;
  onOpenCart: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  setSearchQuery,
  onNavigate,
  onNavigatePath,
  activePath = '/',
  theme,
  onToggleTheme,
  unreadCount,
  onToggleNotif,
  user,
  profileFullName,
  isAccountDropdownOpen,
  setIsAccountDropdownOpen,
  accountDropdownRef,
  onLogout,
  onOpenAuth,
  totalItemCount,
  onOpenCart,
  isAdmin,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const goPath = (path: string) => {
    setMobileMenuOpen(false);
    if (onNavigatePath) {
      onNavigatePath(path);
    } else if (path === '/') {
      onNavigate('home');
    }
  };

  const navItems = [
    { path: '/', label: 'Trang chủ' },
    { path: '/products', label: 'Sản phẩm' },
    { path: '/promotions', label: 'Khuyến mãi' },
    { path: '/about', label: 'Giới thiệu' },
  ];

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && activePath !== '/' && activePath !== '/products') {
      goPath('/products');
    }
  };

  return (
    <>
      <header className="header" data-testid="header">
        <a
          href="/"
          onClick={(e) => { e.preventDefault(); onNavigate('home'); }}
          className="brand"
          data-testid="brand-logo"
        >
          <span className="brand-name">DAFL</span>
        </a>

        <nav className="header-nav" aria-label="Điều hướng chính">
          {navItems.map(item => (
            <button
              key={item.path}
              type="button"
              className={`header-nav-link ${activePath === item.path ? 'active' : ''}`}
              onClick={() => goPath(item.path)}
              data-testid={`nav-link-${item.path === '/' ? 'home' : item.path.slice(1)}`}
            >
              {item.label}
              {item.path === '/products' && <ChevronDown size={14} />}
            </button>
          ))}
          {isAdmin && (
            <button
              type="button"
              className="header-nav-link"
              onClick={() => onNavigate('admin')}
              data-testid="admin-nav-link"
            >
              <ShieldCheck size={15} />
              <span>Quản trị</span>
            </button>
          )}
        </nav>

        {/* Search Bar */}
        <div className="search-bar" data-testid="search-bar">
          <Search className="search-icon" size={16} />
          <input
            type="text"
            className="search-input"
            placeholder="Tìm son, serum, kem chống nắng…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            data-testid="search-input"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', display: 'flex', padding: 2 }}
              title="Xóa tìm kiếm"
              data-testid="search-clear-btn"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Header Actions */}
        <div className="header-actions">
          <button
            type="button"
            className="btn-theme-compact"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            aria-label="Chuyển đổi giao diện Sáng / Tối"
            data-testid="theme-toggle-btn"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button
            type="button"
            className="btn-icon"
            onClick={onToggleNotif}
            title="Thông báo"
            aria-label="Thông báo"
            data-testid="notif-bell-btn"
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="badge-count" data-testid="notif-badge-count">{unreadCount}</span>}
          </button>

          {/* User Account Dropdown */}
          <div className="account-dropdown-wrapper" ref={accountDropdownRef}>
            <button
              type="button"
              className={`btn btn-secondary btn-account-toggle ${user ? 'has-user' : ''} ${isAccountDropdownOpen ? 'active' : ''}`}
              onClick={() => setIsAccountDropdownOpen(!isAccountDropdownOpen)}
              title="Tài khoản"
              aria-label="Tài khoản"
              data-testid="account-toggle-btn"
            >
              {user ? (
                <>
                  <div className="account-avatar-mini">
                    {(profileFullName || user.fullName).charAt(0).toUpperCase()}
                  </div>
                  <span className="account-toggle-name">{profileFullName || user.fullName}</span>
                </>
              ) : (
                <UserIcon size={19} />
              )}
            </button>

            {isAccountDropdownOpen && (
              <div className="account-dropdown-menu" data-testid="account-dropdown-menu">
                <div className="dropdown-header">
                  <div className="dropdown-user-name">
                    {user ? (profileFullName || user.fullName) : 'Khách hàng'}
                  </div>
                  <div className="dropdown-user-role">
                    {user ? (user.role === 'Admin' || user.role === 'SuperAdmin' ? 'Quản trị viên' : 'Thành viên DAFL') : 'Chưa đăng nhập'}
                  </div>
                </div>

                <div className="dropdown-divider" />

                <div className="dropdown-nav-list">
                  <button
                    type="button"
                    className="dropdown-nav-item"
                    onClick={() => {
                      setIsAccountDropdownOpen(false);
                      if (!user) {
                        onOpenAuth();
                      } else {
                        onNavigate('orders');
                      }
                    }}
                    data-testid="dropdown-orders-btn"
                  >
                    <Package size={16} className="dropdown-item-icon" />
                    <span className="dropdown-item-label">Đơn hàng của tôi</span>
                  </button>

                  <button
                    type="button"
                    className="dropdown-nav-item"
                    onClick={() => {
                      setIsAccountDropdownOpen(false);
                      if (!user) {
                        onOpenAuth();
                      } else {
                        onNavigate('membership');
                      }
                    }}
                    data-testid="dropdown-membership-btn"
                  >
                    <Award size={16} className="dropdown-item-icon" />
                    <span className="dropdown-item-label">Hội viên của tôi</span>
                  </button>

                  <button
                    type="button"
                    className="dropdown-nav-item"
                    onClick={() => {
                      setIsAccountDropdownOpen(false);
                      if (!user) {
                        onOpenAuth();
                      } else {
                        onNavigate('profile');
                      }
                    }}
                    data-testid="dropdown-profile-btn"
                  >
                    <UserIcon size={16} className="dropdown-item-icon" />
                    <span className="dropdown-item-label">Thông tin &amp; Sổ địa chỉ</span>
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      className="dropdown-nav-item"
                      onClick={() => {
                        setIsAccountDropdownOpen(false);
                        onNavigate('admin');
                      }}
                      data-testid="dropdown-admin-btn"
                    >
                      <ShieldCheck size={16} className="dropdown-item-icon" />
                      <span className="dropdown-item-label">Trang quản trị</span>
                    </button>
                  )}
                </div>

                <div className="dropdown-divider" />

                <div className="dropdown-footer">
                  {user ? (
                    <button
                      type="button"
                      className="dropdown-logout-btn"
                      onClick={() => {
                        onLogout();
                        setIsAccountDropdownOpen(false);
                      }}
                      data-testid="dropdown-logout-btn"
                    >
                      <LogOut size={15} />
                      <span>Đăng xuất tài khoản</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary dropdown-login-btn"
                      onClick={() => {
                        onOpenAuth();
                        setIsAccountDropdownOpen(false);
                      }}
                      data-testid="dropdown-login-btn"
                    >
                      <UserIcon size={15} />
                      <span>Đăng nhập / Đăng ký</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Cart Button */}
          <button
            type="button"
            className="btn btn-cart"
            onClick={onOpenCart}
            title="Giỏ hàng"
            aria-label="Giỏ hàng"
            data-testid="cart-btn"
          >
            <ShoppingBag size={19} />
            {totalItemCount > 0 && (
              <span className="badge-count" data-testid="cart-badge-count">
                {totalItemCount}
              </span>
            )}
          </button>

          <button
            type="button"
            className="header-mobile-menu-btn"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            aria-label="Mở menu điều hướng"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <nav className="header-mobile-drawer" aria-label="Menu di động">
          {navItems.map(item => (
            <button
              key={item.path}
              type="button"
              className={`header-nav-link ${activePath === item.path ? 'active' : ''}`}
              onClick={() => goPath(item.path)}
            >
              {item.label}
            </button>
          ))}
          {isAdmin && (
            <button
              type="button"
              className="header-nav-link"
              onClick={() => { setMobileMenuOpen(false); onNavigate('admin'); }}
            >
              Quản trị
            </button>
          )}
        </nav>
      )}
    </>
  );
};
