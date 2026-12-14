import { useCallback, useRef, useState } from 'react';

export interface ToastAlertState {
  title: string;
  message: string;
  type: string;
  testId?: string;
}

export function useToast() {
  const [toastAlert, setToastAlert] = useState<ToastAlertState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((title: string, message: string, type: string, testId?: string) => {
    setToastAlert({ title, message, type, testId });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastAlert(null);
    }, 5000);
  }, []);

  return { toastAlert, showToast };
}
