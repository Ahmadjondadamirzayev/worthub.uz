import { CheckCircle2, X, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

/** Global toast stack; rendered by both the public layout and the private admin area. */
export default function Toasts() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type === 'error' ? 'error' : ''}`}>
          <div className="row">
            {toast.type === 'error' ? <XCircle size={18} color="var(--die)" /> : <CheckCircle2 size={18} color="var(--das)" />}
            <span>{toast.message}</span>
            <button className="icon-btn" style={{ marginLeft: 'auto', width: 28, height: 28 }} onClick={() => dismissToast(toast.id)} aria-label="Yopish"><X size={14} /></button>
          </div>
        </div>
      ))}
    </div>
  );
}
