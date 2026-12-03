import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToast, useToastList } from '../hooks/useToast';

export default function ToastContainer() {
  const toasts = useToastList();
  const { removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;
        const color =
          toast.type === 'success' ? 'var(--success)' : toast.type === 'error' ? 'var(--danger)' : 'var(--primary)';

        return (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <Icon size={18} color={color} style={{ flexShrink: 0, marginTop: 2 }} />
            <span style={{ flex: 1 }}>{toast.message}</span>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              style={{ border: 'none', cursor: 'pointer', padding: 2 }}
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
