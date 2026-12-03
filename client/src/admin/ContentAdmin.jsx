/** O‘qish va tinglash kontent menejeri. */
import { useCallback, useEffect, useState } from 'react';
import { FilePlus2, Headphones, Pencil, Trash2, BookOpen } from 'lucide-react';
import { api } from '../api';
import { AdminTable, Field, PageHeader, useToast } from './AdminUI';

const EMPTY = { slug: '', title: '', level_id: '', body_de: '', minutes: 4, voice: 'de-DE', speed: 1, status: 'draft' };

export default function ContentAdmin() {
  const notify = useToast();
  const [type, setType] = useState('reading');
  const [rows, setRows] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [glossary, setGlossary] = useState('[]');
  const [questions, setQuestions] = useState('[]');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [content, levelRows] = await Promise.all([api.get(`/admin/content/${type}`), api.get('/admin/levels')]);
      setRows(Array.isArray(content) ? content : []);
      setLevels(Array.isArray(levelRows) ? levelRows : []);
    } catch (error) { notify(error.message, 'error'); }
    finally { setLoading(false); }
  }, [type, notify]);

  useEffect(() => { load(); }, [load]);

  const label = type === 'reading' ? 'O‘qish matni' : 'Tinglash materiali';
  const bodyKey = type === 'reading' ? 'body_de' : 'script_de';

  function setValue(key, value) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  }

  function openCreate() {
    setForm({ ...EMPTY, level_id: levels[0]?.id || '' });
    setGlossary('[]');
    setQuestions('[]');
  }

  async function openEdit(id) {
    try {
      const item = await api.get(`/admin/content/${type}/${id}`);
      setForm({ ...item, level_id: item.level_id || '' });
      setGlossary(JSON.stringify(item.glossary || [], null, 2));
      setQuestions(JSON.stringify(item.questions || [], null, 2));
    } catch (error) { notify(error.message, 'error'); }
  }

  async function save(event) {
    event.preventDefault();
    let parsedGlossary;
    let parsedQuestions;
    try {
      parsedGlossary = JSON.parse(glossary || '[]');
      parsedQuestions = JSON.parse(questions || '[]');
    } catch { return notify('Glossary yoki savollar JSON formati xato.', 'error'); }
    setBusy(true);
    try {
      const payload = { ...form, level_id: form.level_id || null, glossary: parsedGlossary, questions: parsedQuestions };
      if (form.id) await api.put(`/admin/content/${type}/${form.id}`, payload);
      else await api.post(`/admin/content/${type}`, payload);
      notify(`${label} saqlandi.`);
      setForm(null);
      load();
    } catch (error) { notify(error.message, 'error'); }
    finally { setBusy(false); }
  }

  async function remove(id) {
    if (!window.confirm(`${label} o‘chiriladi. Davom etasizmi?`)) return;
    try { await api.delete(`/admin/content/${type}/${id}`); notify('O‘chirildi.'); load(); }
    catch (error) { notify(error.message, 'error'); }
  }

  if (form) {
    return (
      <form className="stack" onSubmit={save}>
        <PageHeader
          title={form.id ? `${label}ni tahrirlash` : `Yangi ${label.toLowerCase()}`}
          subtitle="Glossary: [{ de, uz }], savollar: [{ type, prompt, options, answer, explanation }]."
          actions={<>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm(null)}>Bekor qilish</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>
          </>}
        />
        <section className="card stack">
          <div className="grid grid-2">
            <Field label="Slug"><input value={form.slug} onChange={(event) => setValue('slug', event.target.value)} required /></Field>
            <Field label="Sarlavha"><input value={form.title} onChange={(event) => setValue('title', event.target.value)} required /></Field>
            <Field label="Daraja">
              <select value={form.level_id} onChange={(event) => setValue('level_id', event.target.value)}>
                <option value="">—</option>
                {levels.map((level) => <option key={level.id} value={level.id}>{level.title}</option>)}
              </select>
            </Field>
            <Field label="Holat">
              <select value={form.status} onChange={(event) => setValue('status', event.target.value)}>
                <option value="draft">Qoralama</option>
                <option value="published">Chop etilgan</option>
              </select>
            </Field>
            {type === 'reading' ? (
              <Field label="O‘qish vaqti (daqiqa)"><input type="number" min="1" value={form.minutes ?? 4} onChange={(event) => setValue('minutes', event.target.value)} /></Field>
            ) : (
              <>
                <Field label="Ovoz"><input value={form.voice || 'de-DE'} onChange={(event) => setValue('voice', event.target.value)} /></Field>
                <Field label="Tezlik"><input type="number" min="0.5" max="2" step="0.05" value={form.speed ?? 1} onChange={(event) => setValue('speed', event.target.value)} /></Field>
              </>
            )}
          </div>
          <Field label={type === 'reading' ? 'Nemischa matn' : 'Nemischa skript'}>
            <textarea rows={12} value={form[bodyKey] || ''} onChange={(event) => setValue(bodyKey, event.target.value)} required />
          </Field>
        </section>
        <section className="card stack">
          <h3 style={{ margin: 0 }}>Glossary (JSON)</h3>
          <textarea className="code-input" rows={8} value={glossary} spellCheck={false} onChange={(event) => setGlossary(event.target.value)} />
        </section>
        <section className="card stack">
          <h3 style={{ margin: 0 }}>Savollar (JSON)</h3>
          <textarea className="code-input" rows={12} value={questions} spellCheck={false} onChange={(event) => setQuestions(event.target.value)} />
        </section>
      </form>
    );
  }

  return (
    <div className="stack">
      <PageHeader
        title="Kontent menejeri"
        subtitle="O‘qish matnlari va tinglash skriptlari. AI yaratgan kontent qoralama sifatida tekshiruv navbatiga tushadi."
        actions={<>
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className={`btn btn-sm ${type === 'reading' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setType('reading')}><BookOpen size={14} /> O‘qish</button>
            <button type="button" className={`btn btn-sm ${type === 'listening' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setType('listening')}><Headphones size={14} /> Tinglash</button>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}><FilePlus2 size={14} /> Yangi</button>
        </>}
      />
      <AdminTable
        loading={loading}
        rows={rows}
        rowKey={(row) => row.id}
        empty="Kontent topilmadi."
        columns={[
          { label: 'Sarlavha', render: (row) => <div><strong>{row.title}</strong><div className="small muted">{row.slug}</div></div> },
          { label: 'Daraja', key: 'level_title' },
          { label: 'Holat', render: (row) => <span className={`pill${row.status === 'published' ? ' pill-teal' : ''}`}>{row.status === 'published' ? 'Chop etilgan' : 'Qoralama'}</span> },
          { label: 'Yangilangan', render: (row) => <span className="small muted">{String(row.updated_at || row.created_at || '').slice(0, 10)}</span> },
          { label: 'Amallar', render: (row) => (
            <div className="row" style={{ gap: 6 }}>
              <button type="button" className="icon-btn" title="Tahrirlash" onClick={() => openEdit(row.id)}><Pencil size={15} /></button>
              <button type="button" className="icon-btn" title="O‘chirish" onClick={() => remove(row.id)}><Trash2 size={15} /></button>
            </div>
          ) },
        ]}
      />
    </div>
  );
}
