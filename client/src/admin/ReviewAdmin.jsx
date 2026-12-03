/** AI kontent tekshiruv navbati: qoralamalarni ko‘rish, chop etish yoki rad etish. */
import { useCallback, useEffect, useState } from 'react';
import { Check, ExternalLink, X } from 'lucide-react';
import { api } from '../api';
import { PageHeader, useToast } from './AdminUI';

export default function ReviewAdmin() {
  const notify = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await api.get('/admin/review');
      setItems(Array.isArray(rows) ? rows : []);
    } catch (error) { notify(error.message, 'error'); }
    finally { setLoading(false); }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  async function decide(item, action) {
    if (action === 'reject' && !window.confirm('Bu qoralama butunlay o‘chiriladi. Davom etasizmi?')) return;
    try {
      await api.post(`/admin/review/${item.kind}/${item.id}`, { action });
      notify(action === 'reject' ? 'Rad etildi.' : 'Chop etildi.');
      load();
    } catch (error) { notify(error.message, 'error'); }
  }

  return (
    <div className="stack">
      <PageHeader
        title="AI tekshiruv navbati"
        subtitle="AI yaratgan o‘qish va tinglash materiallari avtomatik chop etilmaydi. Har birini ko‘rib chiqing."
        actions={<button type="button" className="btn btn-ghost btn-sm" onClick={load}>Yangilash</button>}
      />
      {loading ? (
        <div className="empty-state"><div className="big">…</div><p>Navbat yuklanmoqda</p></div>
      ) : !items.length ? (
        <div className="empty-state"><div className="big">✓</div><p>Tekshiruv kutayotgan kontent yo‘q.</p></div>
      ) : (
        <div className="stack">
          {items.map((item) => (
            <article className="card stack" key={`${item.kind}-${item.id}`} style={{ gap: 12 }}>
              <div className="spread row-wrap">
                <div>
                  <span className="pill">{item.kind === 'reading' ? 'O‘qish' : 'Tinglash'}</span>
                  <h3 style={{ margin: '8px 0 4px' }}>{item.title}</h3>
                  <span className="small muted">{item.slug} · {String(item.created_at).slice(0, 10)}</span>
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <a className="btn btn-ghost btn-sm" href={`/${item.kind === 'reading' ? 'oqish' : 'tinglash'}/${item.slug}`} target="_blank" rel="noreferrer">
                    <ExternalLink size={14} /> Ko‘rish
                  </a>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => decide(item, 'publish')}><Check size={14} /> Chop etish</button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => decide(item, 'reject')}><X size={14} /> Rad etish</button>
                </div>
              </div>
              <p className="small" style={{ whiteSpace: 'pre-wrap', margin: 0, maxHeight: 180, overflow: 'auto' }}>{item.body}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
