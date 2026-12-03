/** Sertifikatlar: berilgan ro‘yxat, PDF/tekshiruv havolalari va bekor qilish. */
import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, ShieldOff } from 'lucide-react';
import { api } from '../api';
import { AdminTable, PageHeader, useToast } from './AdminUI';

export default function CertificatesAdmin() {
  const notify = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get('/admin/certificates');
      setRows(Array.isArray(data) ? data : []);
    } catch (error) { notify(error.message, 'error'); }
    finally { setLoading(false); }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  async function revoke(row) {
    if (!window.confirm(`${row.code} sertifikatini bekor qilmoqchimisiz?`)) return;
    try { await api.post(`/admin/certificates/${row.id}/revoke`, {}); notify('Sertifikat bekor qilindi.'); load(); }
    catch (error) { notify(error.message, 'error'); }
  }

  return (
    <div className="stack">
      <PageHeader
        title="Sertifikatlar"
        subtitle="Worthub o‘quv sertifikatlari ro‘yxati. Bu hujjat rasmiy Goethe, telc yoki TestDaF sertifikati emas."
        actions={<button type="button" className="btn btn-ghost btn-sm" onClick={load}>Yangilash</button>}
      />
      <AdminTable
        loading={loading}
        rows={rows}
        rowKey={(row) => row.id}
        empty="Hali sertifikat berilmagan."
        columns={[
          { label: 'Egasi', render: (row) => <div><strong>{row.name}</strong><div className="small muted">{row.username || row.user_name || '—'}</div></div> },
          { label: 'Daraja', key: 'level_title' },
          { label: 'Natija', render: (row) => `${row.score}% / ${row.threshold}%` },
          { label: 'Kod', render: (row) => <span className="mono-num small">{row.code}</span> },
          { label: 'Sana', render: (row) => String(row.issued_at).slice(0, 10) },
          { label: 'Holat', render: (row) => <span className={`pill${row.revoked ? '' : ' pill-teal'}`}>{row.revoked ? 'Bekor qilingan' : 'Haqiqiy'}</span> },
          { label: 'Amallar', render: (row) => (
            <div className="row" style={{ gap: 6 }}>
              <a className="icon-btn" title="Tekshirish sahifasi" href={`/sertifikat/tekshirish/${row.code}`} target="_blank" rel="noreferrer"><ExternalLink size={15} /></a>
              {!row.revoked && <button type="button" className="icon-btn" title="Bekor qilish" onClick={() => revoke(row)}><ShieldOff size={15} /></button>}
            </div>
          ) },
        ]}
      />
    </div>
  );
}
