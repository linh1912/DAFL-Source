import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthModal } from '../../../../../Shared/components/auth/AuthModal';
import type { AuthResult } from '../../../../../Shared/types';
import { apiJson, setToken } from '../../../../../Shared/utils/api';

export function AdminLoginPage({
  sessionExpired,
  onClearSessionExpired,
}: {
  sessionExpired: boolean;
  onClearSessionExpired: () => void;
}) {
  const navigate = useNavigate();
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginEmailError, setLoginEmailError] = useState<string | null>(null);
  const [loginPasswordError, setLoginPasswordError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const clearAuthErrors = () => {
    setAuthError(null);
    setLoginEmailError(null);
    setLoginPasswordError(null);
  };

  const updateLoginEmail = (value: string) => {
    setLoginEmail(value);
    if (loginEmailError) setLoginEmailError(null);
  };

  const updateLoginPassword = (value: string) => {
    setLoginPassword(value);
    if (loginPasswordError) setLoginPasswordError(null);
  };

  const handleLogin = async (e: React.FormEvent, values?: { email: string; password: string }) => {
    e.preventDefault();
    clearAuthErrors();

    const rawEmail = (values?.email ?? loginEmail).trim().toLowerCase();
    const email = rawEmail === 'admin' ? 'admin@dafl.vn' : rawEmail;
    const password = values?.password ?? loginPassword;
    if (email !== loginEmail) setLoginEmail(email);

    if (!email) {
      setLoginEmailError('Email không được để trống.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLoginEmailError('Email không đúng định dạng.');
      return;
    }
    if (!password) {
      setLoginPasswordError('Mật khẩu không được để trống.');
      return;
    }

    setAuthLoading(true);
    try {
      const { body } = await apiJson<AuthResult>('/api/auth/login', {
        method: 'POST',
        skipAuthHandler: true,
        body: JSON.stringify({ email, password }),
      });
      if (body?.success && body.data && body.data.token && body.data.user) {
        setToken(body.data.token);
        onClearSessionExpired();
        clearAuthErrors();
        navigate('/admin');
      } else {
        setLoginPasswordError(body?.message || 'Email hoặc mật khẩu không đúng');
      }
    } catch {
      setAuthError('Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng và thử lại sau.');
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <AuthModal
      isOpen={true}
      isModal={false}
      adminOnly
      onClose={() => navigate('/admin')}
      authTab="login"
      setAuthTab={() => {}}
      authError={authError}
      authLoading={authLoading}
      loginEmail={loginEmail}
      setLoginEmail={updateLoginEmail}
      loginPassword={loginPassword}
      setLoginPassword={updateLoginPassword}
      registerName=""
      setRegisterName={() => {}}
      registerEmail=""
      setRegisterEmail={() => {}}
      registerPassword=""
      setRegisterPassword={() => {}}
      registerPhone=""
      setRegisterPhone={() => {}}
      onLogin={handleLogin}
      onRegister={() => {}}
      onClearAuthErrors={clearAuthErrors}
      loginEmailError={loginEmailError}
      loginPasswordError={loginPasswordError}
      sessionExpired={sessionExpired}
    />
  );
}
