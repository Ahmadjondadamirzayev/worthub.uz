/** CRUD for levels and lessons, including simple sort-order swaps. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../api';
import { ConfirmDialog, Field, PageHeader, useToast } from './AdminUI';

const LEVEL_BLANK = { title: '', slug: '', description: '', image_query: '', sort_order: 0 };
const LESSON_BLANK = { level_id: '', number: '', title: '', sort_order: '' };

function slugify(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function levelPayload(form) {
  return {
    title: form.title, slug: form.slug, description: form.description,
    image_query: form.image_query, sort_order: Number(form.sort_order) || 0,
  };
}

function lessonPayload(form) {
  const number = Number(form.number) || 1;
  return {
    level_id: Number(form.level_id), number,
    title: form.title, sort_order: Number(form.sort_order) || number,
  };
}

export default function StructureAdmin() {
  const notify = useToast();
  const mountedRef = useRef(true);
  const [tab, setTab] = useState('levels');
  const [levels, setLevels] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [filterLevel, setFilterLevel] = useState('');
  const [loading, setLoading] = useState(true);
  const [editor, setEditor] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [levelRows, lessonRows] = await Promise.all([api.get('/admin/levels'), api.get('/admin/lessons')]);
      if (!mountedRef.current) return;
      setLevels(Array.isArray(levelRows) ? levelRows : []);
      setLessons(Array.isArray(lessonRows) ? lessonRows : []);
    } catch (error) {
      if (mountedRef.current) notify(error.message, 'error');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  const visibleLessons = filterLevel
    ? lessons.filter((lesson) => Number(lesson.level_id) === Number(filterLevel))
    : lessons;

  function openEditor(type, item) {
    if (type === 'levels') {
      setEditor({
        type,
        id: item?.id || null,
        form: item ? levelPayload(item) : { ...LEVEL_BLANK, sort_order: levels.length + 1 },
      });
    } else {
      setEditor({
        type,
        id: item?.id || null,
        form: item ? lessonPayload(item) : {
          ...LESSON_BLANK,
          level_id: filterLevel || levels[0]?.id || '',
          sort_order: visibleLessons.length + 1,
        },
      });
    }
  }

  function changeForm(key, value) {
    setEditor((current) => {
      if (!current) return current;
      const form = { ...current.form, [key]: value };
      if (current.type === 'levels' && key === 'title' && !current.id) form.slug = slugify(value);
      if (current.type === 'lessons' && key === 'number' && !form.sort_order) form.sort_order = Number(value) || '';
      return { ...current, form };
    });
  }

  async function save(event) {
    event.preventDefault();
    if (!editor) return;
    const path = editor.type === 'levels' ? '/admin/levels' : '/admin/lessons';
    const payload = editor.type === 'levels' ? levelPayload(editor.form) : lessonPayload(editor.form);
    if (!payload.title || (editor.type === 'levels' && !payload.slug)) {
      notify('Nom va slug ni to‘ldiring.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editor.id) await api.put(`${path}/${editor.id}`, payload);
      else await api.post(path, payload);
      notify(editor.id ? 'O‘zgarishlar saqlandi.' : 'Yangi yozuv qo‘shildi.');
      setEditor(null);
      await load();
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function move(item, direction) {
    const list = tab === 'levels' ? levels : visibleLessons;
    const index = list.findIndex((entry) => entry.id === item.id);
    const neighbour = list[index + direction];
    if (index < 0 || !neighbour) return;
    const type = tab;
    const path = type === 'levels' ? '/admin/levels' : '/admin/lessons';
    const toPayload = type === 'levels' ? levelPayload : lessonPayload;
    try {
      await api.put(`${path}/${item.id}`, { ...toPayload(item), sort_order: Number(neighbour.sort_order) || 0 });
      await api.put(`${path}/${neighbour.id}`, { ...toPayload(neighbour), sort_order: Number(item.sort_order) || 0 });
      notify('Tartib yangilandi.');
      await load();
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  function askDelete(item) {
    setConfirm({
      message: `«${item.title}» yozuvini o‘chirishni tasdiqlaysizmi?`,
      action: async () => {
        try {
          const path = tab === 'levels' ? '/admin/levels' : '/admin/lessons';
          await api.delete(`${path}/${item.id}`);
          notify('Yozuv o‘chirildi.');
          setConfirm(null);
          await load();
        } catch (error) {
          notify(error.message, 'error');
        }
      },
    });
  }

  return (
    <div className="stack">
      <PageHeader
        title="Darslar va darajalar"
        subtitle="O‘quv tuzilmasini boshqaring: darajalar, darslar va ularning tartibi."
        actions={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => openEditor(tab, null)}>
            <Plus size={16} /> {tab === 'levels' ? 'Yangi daraja' : 'Yangi dars'}
          </button>
        }
      />

      <div className="row row-wrap">
        <button type="button" className={`btn btn-sm ${tab === 'levels' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('levels')}>Darajalar</button>
        <button type="button" className={`btn btn-sm ${tab === 'lessons' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('lessons')}>Darslar</button>
      </div>

      {tab === 'lessons' ? (
        <div className="filter-bar">
          <Field label="Daraja bo‘yicha">
            <select value={filterLevel} onChange={(event) => setFilterLevel(event.target.value)}>
              <option value="">Barcha darajalar</option>
              {levels.map((level) => <option key={level.id} value={level.id}>{level.title}</option>)}
            </select>
          </Field>
        </div>
      ) : null}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {tab === 'levels' ? (
                <><th>Tartib</th><th>Daraja</th><th>Slug</th><th>Tavsif</th><th>Darslar</th><th>So‘zlar</th><th>Harakatlar</th></>
              ) : (
                <><th>Tartib</th><th>Dars</th><th>Daraja</th><th>Raqam</th><th>So‘zlar</th><th>Harakatlar</th></>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="center muted">Yuklanmoqda…</td></tr>
            ) : tab === 'levels' ? levels.map((level, index) => (
              <tr key={level.id}>
                <td className="mono-num">{level.sort_order}</td>
                <td><strong>{level.title}</strong></td>
                <td><span className="badge">{level.slug}</span></td>
                <td className="small muted">{level.description || '—'}</td>
                <td>{level.lesson_count ?? 0}</td>
                <td>{level.word_count ?? 0}</td>
                <td>
                  <div className="table-actions">
                    <button type="button" className="btn btn-ghost btn-sm" disabled={index === 0} onClick={() => move(level, -1)} title="Yuqoriga"><ArrowUp size={14} /></button>
                    <button type="button" className="btn btn-ghost btn-sm" disabled={index === levels.length - 1} onClick={() => move(level, 1)} title="Pastga"><ArrowDown size={14} /></button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEditor('levels', level)} title="Tahrirlash"><Pencil size={14} /></button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => askDelete(level)} title="O‘chirish"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            )) : visibleLessons.map((lesson, index) => (
              <tr key={lesson.id}>
                <td className="mono-num">{lesson.sort_order}</td>
                <td><strong>{lesson.title}</strong></td>
                <td><span className="badge">{lesson.level_title || '—'}</span></td>
                <td className="mono-num">{lesson.number}</td>
                <td>{lesson.word_count ?? 0}</td>
                <td>
                  <div className="table-actions">
                    <button type="button" className="btn btn-ghost btn-sm" disabled={index === 0} onClick={() => move(lesson, -1)} title="Yuqoriga"><ArrowUp size={14} /></button>
                    <button type="button" className="btn btn-ghost btn-sm" disabled={index === visibleLessons.length - 1} onClick={() => move(lesson, 1)} title="Pastga"><ArrowDown size={14} /></button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEditor('lessons', lesson)} title="Tahrirlash"><Pencil size={14} /></button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => askDelete(lesson)} title="O‘chirish"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && (tab === 'levels' ? levels : visibleLessons).length === 0 ? (
              <tr><td colSpan={7} className="center muted">Hozircha yozuvlar yo‘q.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {editor ? (
        <div className="modal-backdrop" onMouseDown={() => setEditor(null)}>
          <form className="modal stack" onSubmit={save} onMouseDown={(event) => event.stopPropagation()}>
            <div className="spread">
              <h3 style={{ margin: 0 }}>{editor.id ? 'Tahrirlash' : 'Yangi qo‘shish'}</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditor(null)}>Yopish</button>
            </div>
            {editor.type === 'levels' ? (
              <div className="grid grid-2">
                <Field label="Nom"><input type="text" value={editor.form.title} onChange={(event) => changeForm('title', event.target.value)} required /></Field>
                <Field label="Slug"><input type="text" value={editor.form.slug} onChange={(event) => changeForm('slug', event.target.value)} required /></Field>
                <Field label="Tartib raqami"><input type="number" value={editor.form.sort_order} onChange={(event) => changeForm('sort_order', event.target.value)} /></Field>
                <Field label="Rasm so‘rovi"><input type="text" value={editor.form.image_query} onChange={(event) => changeForm('image_query', event.target.value)} /></Field>
                <div className="field" style={{ gridColumn: '1 / -1' }}>
                  <label>Tavsif</label>
                  <textarea rows={3} value={editor.form.description} onChange={(event) => changeForm('description', event.target.value)} />
                </div>
              </div>
            ) : (
              <div className="grid grid-2">
                <Field label="Daraja">
                  <select value={editor.form.level_id} onChange={(event) => changeForm('level_id', event.target.value)} required>
                    <option value="">Tanlang</option>
                    {levels.map((level) => <option key={level.id} value={level.id}>{level.title}</option>)}
                  </select>
                </Field>
                <Field label="Dars raqami"><input type="number" min="1" value={editor.form.number} onChange={(event) => changeForm('number', event.target.value)} required /></Field>
                <Field label="Dars nomi"><input type="text" value={editor.form.title} onChange={(event) => changeForm('title', event.target.value)} required /></Field>
                <Field label="Tartib raqami"><input type="number" value={editor.form.sort_order} onChange={(event) => changeForm('sort_order', event.target.value)} /></Field>
              </div>
            )}
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditor(null)}>Bekor qilish</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saqlanmoqda…' : 'Saqlash'}</button>
            </div>
          </form>
        </div>
      ) : null}

      {confirm ? <ConfirmDialog message={confirm.message} onConfirm={confirm.action} onCancel={() => setConfirm(null)} /> : null}
    </div>
  );
}
