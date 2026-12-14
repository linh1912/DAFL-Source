import React from 'react';
import { Sparkles } from 'lucide-react';
import { ToastAlertState } from '../../hooks/useToast';

interface ToastAlertBannerProps {
  toastAlert: ToastAlertState | null;
}

export const ToastAlertBanner: React.FC<ToastAlertBannerProps> = ({ toastAlert }) => {
  if (!toastAlert) return null;

  return (
    <div className="toast-container">
      <div className="toast-alert" data-testid={toastAlert.testId}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <Sparkles size={16} color="#d81b60" />
          <strong style={{ fontSize: '0.875rem', color: 'var(--text-main)' }}>{toastAlert.title}</strong>
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{toastAlert.message}</p>
      </div>
    </div>
  );
};
