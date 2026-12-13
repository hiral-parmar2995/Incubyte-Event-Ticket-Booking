import { useCallback, useEffect, useState } from 'react';

export interface ToastMessage {
  type: 'success' | 'error';
  message: string;
}

export function useToast(durationMs = 4000) {
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: ToastMessage['type'], message: string) => {
    setToast({ type, message });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), durationMs);
    return () => window.clearTimeout(timer);
  }, [toast, durationMs]);

  return { toast, showToast, dismissToast };
}
