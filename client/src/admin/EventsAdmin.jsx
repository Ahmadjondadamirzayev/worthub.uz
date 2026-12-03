/** Authentication log with CSV export and a live presence panel. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { api } from '../api';
import { useDebounced } from '../lib/utils';
import { AdminTable, Field, PageHeader, Pagination, useToast } from './AdminUI';

const EVENT_TYPES = [
  { value: '', label: 'Barcha hodisalar' },
  { value: 'register', label: 'Ro‘yxatdan o‘tish' },
  { value: 'login', label: 'Kirish' },
  { value: 'logout', label: 'Chiqish' },
  { value: 'failed_login', label: 'Muvaffaqiyatsiz kirish' },
];
const EVENT_LABELS = Object.fromEntries(EVENT_TYPES.map((item) => [item.value, item.label]));

function formatSeen(value) {
  if (!value) return '—';
  const raw = String(value);
  const date = new Date(raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`);
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleTimeString('uz-UZ');
}

export default function EventsAdmin() {
  const notify = useToast();
  const errorShownRef = useRef(false);
  const [event, setEvent] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search, 300);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [presence, setPresence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => { setPage(1); }, [event, debouncedSearch]);

  const load = useCallback(async () => {
    let active = true;
    const params = new URLSearchParams();
    if (event) params.set('event', event);
    if (debouncedSearch) params.set('search', debouncedSearch);
    params.set('page', String(page));
    params.set('limit', '25');
    setLoading(true);
    try {
      const result = await api.get(`/admin/events?${params.toString()}`);
      if (active) setData(result);
    } catch (errorItem) {
      if (active) notify(errorItem.message, 'error');
    } finally {
      if (active) setLoading(false);
    }
    return () => { active = false; };
  }, [event, debouncedSearch, page, reload, notify]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    let active = true;
    const tick = () => api.get('/admin/presence')
      .then((rows) => {
        if (!active) return;
        errorShownRef.current = false;
        setPresence(Array.isArray(rows) ? rows : []);
      })
      .catch((error) => {
        if (active && !errorShownRef.current) {
          errorShownRef.current = true;
          notify(error.message, 'error');
        }
      });
    tick();
    const timer = setInterval(tick, 30000);
    return () => { active = false; clearInterval(timer); };
  }, [notify]);

  async function downloadCsv() {
    setDownloading(true);
    try {
      const response = await fetch('/api/admin/events/export', { credentials: 'include' });
      if (!response.ok) {
        let message = 'CSV faylini olish muvaffaqiyatsiz.';
        try {
          const body = await response.json();
          if (body?.error) message = body.error;
        } catch { /* non-JSON error */ }
        throw new Error(message);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'worthub-kirish-jurnali.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify('CSV fayli yuklab olindi.');
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setDownloading(false);
    }
  }

  const columns = [
    {
      key: 'created_at', label: 'Vaqt',
      render: (row) => <span className="small muted">{formatSeen(row.created_at)}<br />{String(row.created_at || '').slice(0, 10)}</span>,
    },
    {
      key: 'event', label: 'Hodisa',
      render: (row) => {
        const style = row.event === 'failed_login' ? 'admin' : row.event === 'logout' ? '' : 'online';
        return <span className={`badge ${style}`}>{EVENT_LABELS[row.event] || row.event || '—'}</span>;
      },
    },
    {
      key: 'user', label: 'Foydalanuvchi',
      render: (row) => row.user_id ? <span><strong>{row.name || row.username || '—'}</strong><div className="small muted">@{row.username || '—'}</div></span> : <span className="muted">Tizim</span>,
    },
    { key: 'ip_hash', label: 'IP (hash)', render: (row) => <span className="small mono-num">{row.ip_hash || '—'}</span> },
    {
      key: 'user_agent', label: 'Qurilma',
      render: (row) => <span className="small muted" title={row.user_agent || ''}>{row.user_agent ? String(row.user_agent).slice(0, 60) : '—'}</span>,
    },
  ];

  return (
    <div className="stack">
      <PageHeader
        title="Kirish/chiqish jurnali"
        subtitle={`Jami ${data.total || 0} ta hodisa qayd etilgan.`}
        actions={
          <button type="button" className="btn btn-primary btn-sm" onClick={downloadCsv} disabled={downloading}>
            <Download size={15} /> {downloading ? 'Yuklanmoqda…' : 'CSV yuklab olish'}
          </button>
        }
      />

      <div className="grid grid-2">
        <section className="card stack">
          <div className="spread">
            <h3 style={{ margin: 0 }}>Hozir onlayn</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReload((value) => value + 1)} title="Yangilash"><RefreshCw size={14} /></button>
          </div>
          {presence.length ? presence.map((user) => (
            <div className="spread" key={user.id}>
              <span><strong>{user.name || user.username}</strong><div className="small muted">@{user.username || '—'}</div></span>
              <div className="row">
                <span className="badge online">Onlayn</span>
                <span className="small muted">{formatSeen(user.last_seen_at)}</span>
              </div>
            </div>
          )) : <div className="empty-state"><p>Hozir hech kim onlayn emas.</p></div>}
        </section>

        <section className="card stack">
          <h3 style={{ margin: 0 }}>Filtrlar</h3>
          <div className="filter-bar" style={{ border: 0, padding: 0 }}>
            <Field label="Hodisa turi">
              <select value={event} onChange={(changeEvent) => setEvent(changeEvent.target.value)}>
                {EVENT_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </Field>
            <Field label="Qidiruv">
              <input type="search" value={search} onChange={(changeEvent) => setSearch(changeEvent.target.value)} placeholder="Nom, login yoki IP" />
            </Field>
          </div>
          <p className="small muted" style={{ margin: 0 }}>Onlayn ro‘yxati har 30 soniyada avtomatik yangilanadi.</p>
        </section>
      </div>

      <AdminTable columns={columns} rows={data.items} rowKey={(row) => row.id} loading={loading} empty="Hodisalar topilmadi." />
      <Pagination page={data.page} pages={data.pages} onPage={setPage} />
    </div>
  );
}
