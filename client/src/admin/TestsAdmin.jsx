/** Test Builder: original testlarni yaratish, tahrirlash, chop etish va import/export. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FilePlus2, Pencil, Send, Trash2, Upload } from 'lucide-react';
import { api } from '../api';
import { AdminTable, Field, PageHeader, useToast } from './AdminUI';

const EMPTY = {
  slug: '', title: '', kind: 'practice', family_id: '', level_id: '', description: '',
  duration_minutes: 40, pass_score: 70, status: 'draft', parts: [],
};

const PART_TEMPLATE = {
  skill: 'lesen', title: 'Lesen', instructions: '', minutes: 15, audio_script: '',
  questions: [{ type: 'mcq', prompt: '', data: { options: ['', '', '', ''] }, answer: 0, explanation_uz: '', skill: 'reading', topic: '', points: 1 }],
};

export default function TestsAdmin() {
  const notify = useToast();
  const [tests, setTests] = useState([]);
  const [families, setFamilies] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [partsText, setPartsText] = useState('[]');
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [testRows, familyRows, levelRows] = await Promise.all([
        api.get('/admin/tests'), api.get('/admin/families'), api.get('/admin/levels'),
      ]);
      setTests(Array.isArray(testRows) ? testRows : []);
      setFamilies(Array.isArray(familyRows) ? familyRows : []);
      setLevels(Array.isArray(levelRows) ? levelRows : []);
    } catch (error) { notify(error.message, 'error'); }
    finally { setLoading(false); }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  function openCreate() {
    setForm({ ...EMPTY });
    setPartsText(JSON.stringify([PART_TEMPLATE], null, 2));
  }

  async function openEdit(id) {
    try {
      const document = await api.get(`/admin/tests/${id}`);
      setForm({
        ...document,
        family_id: document.family_id || '',
        level_id: document.level_id || '',
        config: document.config || {},
      });
      setPartsText(JSON.stringify(document.parts || [], null, 2));
    } catch (error) { notify(error.message, 'error'); }
  }

  function setValue(key, value) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  }

  async function save(event) {
    event.preventDefault();
    if (!form) return;
    let parts;
    try { parts = JSON.parse(partsText || '[]'); } catch { return notify('Bo‘limlar JSON formati xato.', 'error'); }
    if (!Array.isArray(parts)) return notify('Bo‘limlar massiv bo‘lishi kerak.', 'error');
    setBusy(true);
    try {
      const payload = { ...form, family_id: form.family_id || null, level_id: form.level_id || null, parts };
      if (form.id) await api.put(`/admin/tests/${form.id}`, payload);
      else await api.post('/admin/tests', payload);
      notify('Test saqlandi.');
      setForm(null);
      load();
    } catch (error) { notify(error.message, 'error'); }
    finally { setBusy(false); }
  }

  async function remove(id) {
    if (!window.confirm('Test va uning barcha savollari o‘chiriladi. Davom etasizmi?')) return;
    try { await api.delete(`/admin/tests/${id}`); notify('Test o‘chirildi.'); load(); }
    catch (error) { notify(error.message, 'error'); }
  }

  async function togglePublish(test) {
    try {
      await api.post(`/admin/tests/${test.id}/publish`, { published: test.status !== 'published' });
      notify(test.status === 'published' ? 'Test qoralamaga o‘tkazildi.' : 'Test chop etildi.');
      load();
    } catch (error) { notify(error.message, 'error'); }
  }

  async function exportTest(test) {
    try {
      const data = await api.get(`/admin/tests/${test.id}/export`);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = `worthub-test-${test.slug}.json`; link.click();
      URL.revokeObjectURL(url);
    } catch (error) { notify(error.message, 'error'); }
  }

  async function importFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const testsPayload = Array.isArray(data) ? data : data.tests;
      const result = await api.post('/admin/tests/import', { tests: testsPayload });
      notify(`${result.imported || 0} ta test import qilindi.`);
      load();
    } catch (error) { notify(error.message || 'Import xato.', 'error'); }
  }

  if (form) {
    return (
      <form className="stack" onSubmit={save}>
        <PageHeader
          title={form.id ? 'Testni tahrirlash' : 'Yangi test'}
          subtitle="Savollar JSON ko‘rinishida: har bir bo‘lim uchun skill, title, minutes va questions."
          actions={<>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm(null)}>Bekor qilish</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>
          </>}
        />
        <section className="card stack">
          <div className="grid grid-2">
            <Field label="Slug"><input value={form.slug} onChange={(event) => setValue('slug', event.target.value)} required /></Field>
            <Field label="Sarlavha"><input value={form.title} onChange={(event) => setValue('title', event.target.value)} required /></Field>
            <Field label="Turi">
              <select value={form.kind} onChange={(event) => setValue('kind', event.target.value)}>
                <option value="practice">Amaliy test</option>
                <option value="level">Daraja testi</option>
              </select>
            </Field>
            <Field label="Holat">
              <select value={form.status} onChange={(event) => setValue('status', event.target.value)}>
                <option value="draft">Qoralama</option>
                <option value="published">Chop etilgan</option>
              </select>
            </Field>
            <Field label="Imtihon oilasi">
              <select value={form.family_id} onChange={(event) => setValue('family_id', event.target.value)}>
                <option value="">—</option>
                {families.map((family) => <option key={family.id} value={family.id}>{family.name}</option>)}
              </select>
            </Field>
            <Field label="Daraja">
              <select value={form.level_id} onChange={(event) => setValue('level_id', event.target.value)}>
                <option value="">—</option>
                {levels.map((level) => <option key={level.id} value={level.id}>{level.title}</option>)}
              </select>
            </Field>
            <Field label="Davomiylik (daqiqa)"><input type="number" min="1" value={form.duration_minutes} onChange={(event) => setValue('duration_minutes', event.target.value)} /></Field>
            <Field label="O‘tish bali (%)"><input type="number" min="1" max="100" value={form.pass_score} onChange={(event) => setValue('pass_score', event.target.value)} /></Field>
          </div>
          <Field label="Tavsif"><textarea rows={3} value={form.description || ''} onChange={(event) => setValue('description', event.target.value)} /></Field>
        </section>
        <section className="card stack">
          <div className="spread">
            <h3 style={{ margin: 0 }}>Bo‘limlar va savollar (JSON)</h3>
            <span className="small muted">Har bir savol: type, prompt, data, answer, explanation_uz, skill, topic, points</span>
          </div>
          <textarea className="code-input" rows={20} value={partsText} onChange={(event) => setPartsText(event.target.value)} spellCheck={false} />
          <div className="row row-wrap">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPartsText(JSON.stringify([...JSON.parse(partsText || '[]'), PART_TEMPLATE], null, 2))}>
              <FilePlus2 size={14} /> Bo‘lim qo‘shish
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { try { setPartsText(JSON.stringify(JSON.parse(partsText), null, 2)); notify('JSON tartibga keltirildi.'); } catch { notify('JSON xato.', 'error'); } }}>
              JSONni tartiblash
            </button>
          </div>
        </section>
      </form>
    );
  }

  return (
    <div className="stack">
      <PageHeader
        title="Test Builder"
        subtitle="Namuna testlar, daraja testlari va imtihon bo‘limlari. Javoblar faqat serverda saqlanadi."
        actions={<>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={importFile} />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}><Upload size={14} /> Import</button>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}><FilePlus2 size={14} /> Yangi test</button>
        </>}
      />
      <AdminTable
        loading={loading}
        rows={tests}
        rowKey={(row) => row.id}
        empty="Hali test yaratilmagan."
        columns={[
          { label: 'Sarlavha', render: (row) => <div><strong>{row.title}</strong><div className="small muted">{row.slug}</div></div> },
          { label: 'Turi', render: (row) => row.kind === 'level' ? 'Daraja' : 'Amaliy' },
          { label: 'Oila / Daraja', render: (row) => <span className="small">{row.family_name || '—'} · {row.level_title || '—'}</span> },
          { label: 'Bo‘lim', key: 'part_count' },
          { label: 'Savol', key: 'question_count' },
          { label: 'Holat', render: (row) => <span className={`pill${row.status === 'published' ? ' pill-teal' : ''}`}>{row.status === 'published' ? 'Chop etilgan' : 'Qoralama'}</span> },
          { label: 'Amallar', render: (row) => (
            <div className="row" style={{ gap: 6 }}>
              <button type="button" className="icon-btn" title="Tahrirlash" onClick={() => openEdit(row.id)}><Pencil size={15} /></button>
              <button type="button" className="icon-btn" title="Chop etish" onClick={() => togglePublish(row)}><Send size={15} /></button>
              <button type="button" className="icon-btn" title="Eksport" onClick={() => exportTest(row)}><Download size={15} /></button>
              <button type="button" className="icon-btn" title="O‘chirish" onClick={() => remove(row.id)}><Trash2 size={15} /></button>
            </div>
          ) },
        ]}
      />
    </div>
  );
}
