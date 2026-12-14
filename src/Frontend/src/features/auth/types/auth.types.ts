export type { User, AuthResult, UserAddress } from '../../../../../Shared/types';
export type { RegisterFormValues, RegisterFieldErrors } from '../../../../../Shared/components/auth/AuthModal';

export interface ChangePasswordErrors {
  current?: string;
  next?: string;
  confirm?: string;
}
