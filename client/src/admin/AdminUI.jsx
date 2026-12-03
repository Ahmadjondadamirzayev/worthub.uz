/** Small shared building blocks for the private admin area. */
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';

/** Convenience wrapper around the global Uzbek toast system. */
export function useToast() {
  const { notify } = useApp();
  return notify;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="admin-top">
      <div>
        <h2 style={{ marginBottom: subtitle ? 6 : 0 }}>{title}</h2>
        {subtitle ? <p className="muted small" style={{ margin: 0 }}>{subtitle}</p> : null}
      </div>
      {actions ? <div className="row row-wrap">{actions}</div> : null}
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}

export function ConfirmDialog({ message, onConfirm, onCancel, confirmLabel = 'Tasdiqlash' }) {
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onCancel}>
      <div className="modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <h3 style={{ marginBottom: 10 }}>Ishni tasdiqlang</h3>
        <p className="muted" style={{ marginBottom: 22 }}>{message}</p>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel} disabled={busy}>
            Bekor qilish
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={confirm} disabled={busy}>
            {busy ? 'Bajarilmoqda…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Pagination({ page, pages, onPage }) {
  const total = Math.max(1, Number(pages) || 1);
  const current = Math.max(1, Number(page) || 1);
  if (total <= 1) return null;

  const start = Math.max(1, Math.min(current - 2, total - 4));
  const end = Math.min(total, start + 4);
  const numbers = [];
  for (let value = start; value <= end; value += 1) numbers.push(value);

  return (
    <div className="pagination">
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => onPage(current - 1)} disabled={current <= 1}>
        <ChevronLeft size={15} /> Oldingi
      </button>
      {numbers.map((value) => (
        <button
          key={value}
          type="button"
          className={`btn btn-sm ${value === current ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => onPage(value)}
          aria-current={value === current ? 'page' : undefined}
        >
          {value}
        </button>
      ))}
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => onPage(current + 1)} disabled={current >= total}>
        Keyingi <ChevronRight size={15} />
      </button>
      <span className="small muted">Sahifa {current} / {total}</span>
    </div>
  );
}

export function AdminTable({ columns, rows, rowKey, empty = "Hozircha ma'lumot yo'q", loading = false }) {
  if (loading) {
    return <div className="empty-state"><div className="big">…</div><p>Ma'lumotlar yuklanmoqda</p></div>;
  }
  if (!rows.length) {
    return <div className="empty-state"><div className="big">∅</div><p>{empty}</p></div>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key || column.label} className={column.className}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey ? rowKey(row) : (row.id ?? index)}>
              {columns.map((column) => (
                <td key={column.key || column.label} className={column.className}>
                  {column.render ? column.render(row) : (row[column.key] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
