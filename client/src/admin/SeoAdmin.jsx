/** SEO boshqaruvi: sahifa sarlavhalari, tavsiflar, noindex va sitemap ko‘rinishi. */
import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../api';
import { AdminTable, Field, PageHeader, useToast } from './AdminUI';

const EMPTY = { path: '', title: '', description: '', og_image: '', noindex: false };

export default function SeoAdmin() {
  const notify = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await api.get('/admin/seo')); }
    catch (error) { notify(error.message, 'error'); }
    finally { setLoading(false); }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  function openCreate() { setForm({ ...EMPTY }); }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await api.put('/admin/seo', form);
      notify('SEO yozuvi saqlandi.');
      setForm(null);
      load();
    } catch (error) { notify(error.message, 'error'); }
    finally { setBusy(false); }
  }

  async function remove(path) {
    if (!window.confirm(`${path} uchun SEO yozuvi o‘chiriladi. Davom etasizmi?`)) return;
    try { await api.delete(`/admin/seo?path=${encodeURIComponent(path)}`); notify('O‘chirildi.'); load(); }
    catch (error) { notify(error.message, 'error'); }
  }

  if (form) {
    return (
      <form className="stack" onSubmit={save}>
        <PageHeader
          title="SEO yozuvi"
          subtitle="Yo‘l / bilan boshlanadi, masalan /grammatika yoki /lugat/haus."
          actions={<>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm(null)}>Bekor qilish</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>
          </>}
        />
        <section className="card stack">
          <Field label="Yo‘l"><input value={form.path} onChange={(event) => setForm({ ...form, path: event.target.value })} placeholder="/grammatika" required /></Field>
          <Field label="Sarlavha"><input value={form.title || ''} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
          <Field label="Tavsif"><textarea rows={3} value={form.description || ''} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
          <Field label="OG rasm URL"><input type="url" value={form.og_image || ''} onChange={(event) => setForm({ ...form, og_image: event.target.value })} /></Field>
          <label className="admin-toggle">
            <input type="checkbox" checked={Boolean(form.noindex)} onChange={(event) => setForm({ ...form, noindex: event.target.checked })} />
            Qidiruv tizimlaridan yashirish (noindex)
          </label>
        </section>
      </form>
    );
  }

  const overrides = data?.overrides || [];
  const counts = data?.counts || [];

  return (
    <div className="stack">
      <PageHeader
        title="SEO boshqaruvi"
        subtitle="Ommaviy sahifalar uchun sarlavha va tavsiflarni bekor qilish. Admin va o‘yin sahifalari hech qachon indekslanmaydi."
        actions={<>
          <a className="btn btn-ghost btn-sm" href="/sitemap.xml" target="_blank" rel="noreferrer"><ExternalLink size={14} /> Sitemap</a>
          <a className="btn btn-ghost btn-sm" href="/robots.txt" target="_blank" rel="noreferrer">robots.txt</a>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}><Plus size={14} /> Yangi yozuv</button>
        </>}
      />

      <section className="card stack">
        <h3 style={{ margin: 0 }}>Kontent hajmi</h3>
        <div className="grid grid-4">
          {counts.map((item) => (
            <div className="stat-card" key={item.table}>
              <span className="small muted">{item.table}</span>
              <strong className="mono-num">{item.total}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="stack">
        <h3 style={{ margin: 0 }}>Sahifa yozuvlari</h3>
        <AdminTable
          loading={loading}
          rows={overrides}
          rowKey={(row) => row.path}
          empty="Hali SEO yozuvi yo‘q. Asosiy sahifalar avtomatik meta oladi."
          columns={[
            { label: 'Yo‘l', render: (row) => <strong>{row.path}</strong> },
            { label: 'Sarlavha', render: (row) => row.title || '—' },
            { label: 'Tavsif', render: (row) => <span className="small muted">{String(row.description || '').slice(0, 90) || '—'}</span> },
            { label: 'Indeks', render: (row) => row.noindex ? 'Yashirilgan' : 'Ochiq' },
            { label: 'Amallar', render: (row) => (
              <div className="row" style={{ gap: 6 }}>
                <button type="button" className="icon-btn" title="Tahrirlash" onClick={() => setForm({ ...row, noindex: Boolean(row.noindex) })}><Pencil size={15} /></button>
                <button type="button" className="icon-btn" title="O‘chirish" onClick={() => remove(row.path)}><Trash2 size={15} /></button>
              </div>
            ) },
          ]}
        />
      </section>

      <section className="card stack">
        <h3 style={{ margin: 0 }}>Indekslash ro‘yxati</h3>
        <ol className="small muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8 }}>
          <li>Google Search Console va Yandex Webmaster’da saytni tasdiqlang (muhit o‘zgaruvchilari orqali).</li>
          <li><code>/sitemap.xml</code> manzilini ikkala panelga yuboring; u faqat ommaviy sahifalarni o‘z ichiga oladi.</li>
          <li>Muhim sahifalar uchun SEO yozuvlarini kiriting va sarlavhalarni 60 belgidan oshirmang.</li>
          <li>Yangi dars yoki matn chiqqach sitemap avtomatik yangilanadi; indekslashni “URL Inspection” orqali tekshiring.</li>
        </ol>
      </section>
    </div>
  );
}
