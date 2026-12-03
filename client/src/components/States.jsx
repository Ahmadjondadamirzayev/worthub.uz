import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { t } from '../i18n';

export function Loader({ label = t('states.loading'), full = false }) {
  return (
    <div className={full ? 'empty-state' : 'row'} style={{ justifyContent: 'center', padding: full ? '70px 20px' : '24px' }} role="status" aria-live="polite">
      <Loader2 size={22} className="spin" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title = t('states.empty'), text = '', action, icon: Icon = Inbox }) {
  return (
    <div className="empty-state">
      <Icon size={42} strokeWidth={1.4} />
      <div className="big">{title}</div>
      {text && <p className="muted" style={{ maxWidth: '46ch' }}>{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message = t('states.error'), onRetry }) {
  return (
    <div className="empty-state">
      <AlertTriangle size={40} />
      <h3>{t('states.error')}</h3>
      <p className="muted">{message}</p>
      {onRetry && <button className="btn btn-primary" onClick={onRetry}><RefreshCw size={16} /> {t('states.retry')}</button>}
    </div>
  );
}

export function Skeleton({ height = 18, width = '100%', count = 1, gap = 10 }) {
  return (
    <div className="stack" style={{ gap }} aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="skeleton" style={{ height, width }} />
      ))}
    </div>
  );
}

export function WordSkeleton({ count = 5 }) {
  return (
    <div className="stack" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="word-row">
          <Skeleton height={20} width="70%" />
          <Skeleton height={16} width="50%" />
          <Skeleton height={32} width={100} />
        </div>
      ))}
    </div>
  );
}
