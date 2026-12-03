/** Grammatika va mashqlar muharriri. */
import { useCallback, useEffect, useState } from 'react';
import { FilePlus2, Pencil, Trash2 } from 'lucide-react';
import { api } from '../api';
import { AdminTable, Field, PageHeader, useToast } from './AdminUI';

const EMPTY = {
  slug: '', title: '', summary: '', level_id: '', sort_order: 0, status: 'published',
  sections: [], tips: [], mistakes: [], exercises: [],
};

export default function GrammarAdmin() {
  const notify = useToast();
  const [lessons, setLessons] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [json, setJson] = useState({ sections: '[]', tips: '[]', mistakes: '[]', exercises: '[]' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rows, levelRows] = await Promise.all([api.get('/admin/grammar'), api.get('/admin/levels')]);
      setLessons(Array.isArray(rows) ? rows : []);
      setLevels(Array.isArray(levelRows) ? levelRows : []);
    } catch (error) { notify(error.message, 'error'); }
    finally { setLoading(false); }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  function setValue(key, value) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  }

  function openCreate() {
    setForm({ ...EMPTY, level_id: levels[0]?.id || '' });
    setJson({ sections: '[]', tips: '[]', mistakes: '[]', exercises: '[]' });
  }

  async function openEdit(id) {
    try {
      const lesson = await api.get(`/admin/grammar/${id}`);
      setForm({ ...lesson, level_id: lesson.level_id || '' });
      setJson({
        sections: JSON.stringify(lesson.sections || [], null, 2),
        tips: JSON.stringify(lesson.tips || [], null, 2),
        mistakes: JSON.stringify(lesson.mistakes || [], null, 2),
        exercises: JSON.stringify(lesson.exercises || [], null, 2),
      });
    } catch (error) { notify(error.message, 'error'); }
  }

  async function save(event) {
    event.preventDefault();
    let parsed;
    try {
      parsed = Object.fromEntries(Object.entries(json).map(([key, value]) => [key, JSON.parse(value || '[]')]));
    } catch { return notify('JSON maydonlaridan biri xato.', 'error'); }
    setBusy(true);
    try {
      const payload = { ...form, ...parsed, level_id: form.level_id || null };
      if (form.id) await api.put(`/admin/grammar/${form.id}`, payload);
      else await api.post('/admin/grammar', payload);
      notify('Grammatika darsi saqlandi.');
      setForm(null);
      load();
    } catch (error) { notify(error.message, 'error'); }
    finally { setBusy(false); }
  }

  async function remove(id) {
    if (!window.confirm('Dars va mashqlari o‘chiriladi. Davom etasizmi?')) return;
    try { await api.delete(`/admin/grammar/${id}`); notify('Dars o‘chirildi.'); load(); }
    catch (error) { notify(error.message, 'error'); }
  }

  if (form) {
    return (
      <form className="stack" onSubmit={save}>
        <PageHeader
          title={form.id ? 'Grammatika darsini tahrirlash' : 'Yangi grammatika darsi'}
          subtitle="Bo‘limlar: [{ heading, body, table, examples }], mashqlar: [{ type, prompt, data, answer, explanation_uz }]."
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
            <Field label="Tartib"><input type="number" value={form.sort_order || 0} onChange={(event) => setValue('sort_order', event.target.value)} /></Field>
            <Field label="Holat">
              <select value={form.status} onChange={(event) => setValue('status', event.target.value)}>
                <option value="published">Chop etilgan</option>
                <option value="draft">Qoralama</option>
              </select>
            </Field>
          </div>
          <Field label="Qisqa izoh"><textarea rows={2} value={form.summary || ''} onChange={(event) => setValue('summary', event.target.value)} /></Field>
        </section>
        {[
          ['sections', 'Bo‘limlar (sections)'],
          ['tips', 'Diqqat! maslahatlari (tips)'],
          ['mistakes', 'O‘zbek tilida so‘zlashuvchilar xatolari (mistakes)'],
          ['exercises', 'Mashqlar (exercises)'],
        ].map(([key, label]) => (
          <section className="card stack" key={key}>
            <h3 style={{ margin: 0 }}>{label}</h3>
            <textarea className="code-input" rows={key === 'sections' || key === 'exercises' ? 16 : 8} value={json[key]} spellCheck={false}
              onChange={(event) => setJson((current) => ({ ...current, [key]: event.target.value }))} />
          </section>
        ))}
      </form>
    );
  }

  return (
    <div className="stack">
      <PageHeader
        title="Grammatika muharriri"
        subtitle="Daraja bo‘yicha grammatika darslari, jadvallar va avtomatik tekshiriladigan mashqlar."
        actions={<button type="button" className="btn btn-primary btn-sm" onClick={openCreate}><FilePlus2 size={14} /> Yangi dars</button>}
      />
      <AdminTable
        loading={loading}
        rows={lessons}
        rowKey={(row) => row.id}
        empty="Grammatika darslari topilmadi."
        columns={[
          { label: 'Sarlavha', render: (row) => <div><strong>{row.title}</strong><div className="small muted">{row.slug}</div></div> },
          { label: 'Daraja', key: 'level_title' },
          { label: 'Mashqlar', key: 'exercise_count' },
          { label: 'Holat', render: (row) => <span className={`pill${row.status === 'published' ? ' pill-teal' : ''}`}>{row.status === 'published' ? 'Chop etilgan' : 'Qoralama'}</span> },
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
