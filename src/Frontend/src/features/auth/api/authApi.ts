import { apiFetch, apiJson } from '../../../../../Shared/utils/api';
import { AuthResult, User } from '../types/auth.types';

export function fetchAuthMe() {
  return apiJson<User>('/api/auth/me', { skipAuthHandler: true });
}

export function fetchAdminProfile() {
  return apiJson<{ role?: string }>('/api/admin/profile', { skipAuthHandler: true });
}

export function loginApi(email: string, password: string) {
  return apiJson<AuthResult>('/api/auth/login', {
    method: 'POST',
    skipAuthHandler: true,
    body: JSON.stringify({ email, password }),
  });
}

export function registerApi(payload: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phoneNumber: string;
}) {
  return apiJson<AuthResult>('/api/auth/register', {
    method: 'POST',
    skipAuthHandler: true,
    body: JSON.stringify(payload),
  });
}

export function setPasswordApi(newPassword: string) {
  return apiJson<any>('/api/auth/set-password', {
    method: 'POST',
    body: JSON.stringify({ newPassword }),
  });
}

export function logoutApi() {
  return apiFetch('/api/auth/logout', { method: 'POST', skipAuthHandler: true });
}

export function updateProfileApi(payload: {
  fullName: string;
  phoneNumber: string;
  address?: string;
}) {
  return apiJson<User>('/api/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function changePasswordApi(payload: {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}) {
  return apiJson<any>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
