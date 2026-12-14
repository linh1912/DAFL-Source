import React from 'react';
import { AppRoute, User } from '../../../Shared/types';
import { Header } from '../components/common/Header';
import { SiteFooter } from '../components/common/SiteFooter';
import { ToastAlertBanner } from '../components/common/ToastAlertBanner';
import { ToastAlertState } from '../hooks/useToast';
import { NotificationsModal } from '../features/notifications/components/NotificationsModal';
import { NotificationItem } from '../features/notifications/types/notifications.types';

interface ShopLayoutProps {
  isStandalone: boolean;
  toastAlert: ToastAlertState | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onNavigate: (route: AppRoute | string, param?: string | number, returnUrl?: string) => void;
  onNavigatePath: (path: string) => void;
  activePath: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  unreadCount: number;
  onToggleNotif: () => void;
  user: User | null;
  profileFullName: string;
  isAccountDropdownOpen: boolean;
  setIsAccountDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  accountDropdownRef: React.RefObject<HTMLDivElement>;
  onLogout: () => void;
  onOpenAuth: () => void;
  totalItemCount: number;
  onOpenCart: () => void;
  isAdmin: boolean;
  isNotifOpen: boolean;
  notifications: NotificationItem[];
  onCloseNotif: () => void;
  onMarkNotifRead: (id: string) => void;
  onMarkAllNotifRead: () => void;
  children: React.ReactNode;
}

export const ShopLayout: React.FC<ShopLayoutProps> = ({
  isStandalone,
  toastAlert,
  searchQuery,
  setSearchQuery,
  onNavigate,
  onNavigatePath,
  activePath,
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
  isNotifOpen,
  notifications,
  onCloseNotif,
  onMarkNotifRead,
  onMarkAllNotifRead,
  children,
}) => {
  return (
    <div className="app-container">
      {!isStandalone && <ToastAlertBanner toastAlert={toastAlert} />}

      {!isStandalone && (
        <Header
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onNavigate={onNavigate}
          onNavigatePath={onNavigatePath}
          activePath={activePath}
          theme={theme}
          onToggleTheme={onToggleTheme}
          unreadCount={unreadCount}
          onToggleNotif={onToggleNotif}
          user={user}
          profileFullName={profileFullName}
          isAccountDropdownOpen={isAccountDropdownOpen}
          setIsAccountDropdownOpen={setIsAccountDropdownOpen}
          accountDropdownRef={accountDropdownRef}
          onLogout={onLogout}
          onOpenAuth={onOpenAuth}
          totalItemCount={totalItemCount}
          onOpenCart={onOpenCart}
          isAdmin={isAdmin}
        />
      )}

      {children}

      {!isStandalone && <SiteFooter />}

      <NotificationsModal
        isOpen={isNotifOpen}
        notifications={notifications}
        unreadCount={unreadCount}
        onClose={onCloseNotif}
        onMarkAsRead={onMarkNotifRead}
        onMarkAllAsRead={onMarkAllNotifRead}
      />
    </div>
  );
};
