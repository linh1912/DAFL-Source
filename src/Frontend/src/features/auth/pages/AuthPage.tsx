import React from 'react';
import { AuthModal } from '../../../../../Shared/components/auth/AuthModal';
import { RegisterFieldErrors, RegisterFormValues } from '../types/auth.types';

export interface CommonAuthProps {
  authError: string | null;
  authLoading: boolean;
  loginEmail: string;
  setLoginEmail: (value: string) => void;
  loginPassword: string;
  setLoginPassword: (value: string) => void;
  loginEmailError: string | null;
  loginPasswordError: string | null;
  registerName: string;
  setRegisterName: (value: string) => void;
  registerEmail: string;
  setRegisterEmail: (value: string) => void;
  registerPassword: string;
  setRegisterPassword: (value: string) => void;
  registerConfirmPassword: string;
  setRegisterConfirmPassword: (value: string) => void;
  registerPhone: string;
  setRegisterPhone: (value: string) => void;
  registerFieldErrors: RegisterFieldErrors;
  registerSuccess: boolean;
  sessionExpired: boolean;
  onLogin: (e: React.FormEvent, values?: { email: string; password: string }) => void;
  onRegister: (e: React.FormEvent, values?: RegisterFormValues) => void;
  onClearAuthErrors: () => void;
}

interface AuthPageProps {
  mode: 'login' | 'register';
  commonAuthProps: CommonAuthProps;
  onClose: () => void;
  onSwitchTab: (tab: 'login' | 'register') => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  mode,
  commonAuthProps,
  onClose,
  onSwitchTab,
}) => {
  return (
    <AuthModal
      {...commonAuthProps}
      isOpen={true}
      isModal={false}
      onClose={onClose}
      authTab={mode}
      setAuthTab={onSwitchTab}
    />
  );
};
