import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import type { ToastMessage } from '../../hooks/useToast';

interface ToastBannerProps {
  toast: ToastMessage;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  const isSuccess = toast.type === 'success';

  return (
    <div
      role="status"
      className={`mb-6 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-medium ${
        isSuccess
          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
          : 'border-rose-200 bg-rose-50 text-rose-900'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isSuccess ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        ) : (
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
        )}
        <span>{toast.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="rounded p-1 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
