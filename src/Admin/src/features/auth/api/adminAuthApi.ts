import { apiJson } from '../../../../../Shared/utils/api';
import type { NotificationItem } from '../../../../../Shared/types';
import type { AdminProfile } from '../../../utils/adminTypes';

export const adminAuthApi = {
  getProfile: () => apiJson<AdminProfile>('/api/admin/profile', { skipAuthHandler: true }),
  getCurrentMe: () => apiJson<{ email?: string }>('/api/auth/me', { skipAuthHandler: true }),
  updateProfile: (payload: { fullName: string; phoneNumber: string | null; address: string | null }) =>
    apiJson<unknown>('/api/admin/profile', {
      method: 'PUT',
      skipAuthHandler: true,
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { currentPassword: string; newPassword: string; confirmNewPassword: string }) =>
    apiJson<unknown>('/api/admin/change-password', {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify(payload),
    }),
  getNotifications: (userId?: string) => {
    const q = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return apiJson<NotificationItem[]>(`/api/notifications${q}`, { skipAuthHandler: true });
  },
  markAllNotificationsRead: () =>
    apiJson('/api/notifications/read-all', { method: 'PUT', skipAuthHandler: true }),
};
