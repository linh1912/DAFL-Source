import { ApiResponse } from '../../../../../Shared/types';
import { NotificationItem } from '../types/notifications.types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export async function fetchNotificationsApi(userId?: string): Promise<ApiResponse<NotificationItem[]>> {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : '';
  const res = await fetch(`${API_BASE}/api/notifications${query}`);
  return res.json();
}

export function markNotificationReadApi(id: string) {
  return fetch(`${API_BASE}/api/notifications/${id}/read`, { method: 'PUT' });
}

export function markAllNotificationsReadApi() {
  return fetch(`${API_BASE}/api/notifications/read-all`, { method: 'PUT' });
}
