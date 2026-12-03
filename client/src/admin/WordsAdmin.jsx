/** Searchable, sortable word manager with inline editing and bulk delete. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../api';
import { useDebounced } from '../lib/utils';
import { ConfirmDialog, Field, PageHeader, Pagination, useToast } from './AdminUI';

const LIMIT = 25;
const KINDS = [
  { value: '', label: 'Barcha turlar' },
  { value: 'noun', label: 'Ot' },
  { value: 'verb', label: 'Fe\'l' },
  { value: 'adjective', label: 'Sifat' },
  { value: 'phrase', label: 'Ibora' },
  { value: 'other', label: 'Boshqa' },
];
const KIND_LABELS = Object.fromEntries(KINDS.map((item) => [item.value, item.label]));

function parseGermanPreview(raw) {
  const german = String(raw || '').trim();
  const articleMatch = german.match(/^(der|die|das)\s+/i);
  const article = articleMatch ? articleMatch[1].toLowerCase() : '';
  let rest = articleMatch ? german.slice(articleMatch[0].length) : german;
  let pluralEnding = '';
  const comma = rest.indexOf(',');
  if (comma > -1) {
    const candidate = rest.slice(comma + 1).split('/')[0].trim();
    if (/^[¨-]?-{1,2}[a-zäöüß]*$|^[A-Za-zäöüß]+(?:n|en|er|s|ien|nen)$/i.test(candidate)) {
      pluralEnding = candidate;
      if (articleMatch) rest = rest.slice(0, comma).trim();
    }
  }
  const lemma = rest.replace(/\((?:Pl\.|Sg\.|LG)\)/gi, '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
  return { article, pluralEnding, lemma };
}

function blankForm(levels) {
  return {
    german: '', uzbek: '', level_id: levels[0]?.id || '', lesson_id: '',
    kind: 'other', article: '', plural_ending: '', lemma: '',
    example_de: '', example_uz: '', image_query: '',
  };
}

export default function WordsAdmin() {
  const notify = useToast();
  const [levels, setLevels] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search, 300);
  const [levelId, setLevelId] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ key: 'id', dir: 'desc' });
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState([]);
  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/admin/levels'), api.get('/admin/lessons')])
      .then(([levelRows, lessonRows]) => {
        if (!active) return;
        setLevels(Array.isArray(levelRows) ? levelRows : []);
        setLessons(Array.isArray(lessonRows) ? lessonRows : []);
      })
      .catch((requestError) => { if (active) notify(requestError.message, 'error'); });
    return () => { active = false; };
  }, [notify]);

  useEffect(() => { setPage(1); }, [debouncedSearch, levelId, lessonId, kind]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (levelId) params.set('level_id', levelId);
    if (lessonId) params.set('lesson_id', lessonId);
    if (kind) params.set('kind', kind);
    params.set('page', String(page));
    params.set('limit', String(LIMIT));

    setLoading(true);
    setError('');
    api.get(`/admin/words?${params.toString()}`)
      .then((result) => {
        if (!active) return;
        setData(result);
        setSelected([]);
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.message);
        notify(requestError.message, 'error');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [debouncedSearch, levelId, lessonId, kind, page, reload, notify]);

  const lessonOptions = useMemo(
    () => lessons.filter((item) => !levelId || Number(item.level_id) === Number(levelId)),
    [lessons, levelId],
  );

  const sortedItems = useMemo(() => {
    const rows = [...(data.items || [])];
    const multiplier = sort.dir === 'asc' ? 1 : -1;
    rows.sort((a, b) => {
      if (sort.key === 'id') return (Number(a.id) - Number(b.id)) * multiplier;
      const left = String(a[sort.key] ?? '').toLocaleLowerCase('de');
      const right = String(b[sort.key] ?? '').toLocaleLowerCase('de');
      return left.localeCompare(right, 'de') * multiplier;
    });
    return rows;
  }, [data.items, sort]);

  const allSelected = sortedItems.length > 0 && sortedItems.every((row) => selected.includes(row.id));

  function toggleSort(key) {
    setSort((current) => current.key === key
      ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
      : { key, dir: 'asc' });
  }

  function toggleAll() {
    setSelected(allSelected ? [] : sortedItems.map((row) => row.id));
  }

  function toggleOne(id) {
    setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  function openEditor(word) {
    if (!levels.length && !word) {
      notify('Avval daraja yarating.', 'error');
      return;
    }
    const form = word
      ? {
        german: word.german || '', uzbek: word.uzbek || '',
        level_id: word.level_id || '', lesson_id: word.lesson_id || '',
        kind: word.kind || 'other', article: word.article || '',
        plural_ending: word.plural_ending || '', lemma: word.lemma || '',
        example_de: word.example_de || '', example_uz: word.example_uz || '',
        image_query: word.image_query || '',
      }
      : blankForm(levels);
    setEditing({ id: word?.id || null, form });
  }

  function changeForm(key, value) {
    setEditing((current) => {
      if (!current) return current;
      const next = { ...current.form, [key]: value };
      if (key === 'german') {
        const parsed = parseGermanPreview(value);
        next.article = parsed.article;
        next.plural_ending = parsed.pluralEnding;
        next.lemma = parsed.lemma;
      }
      if (key === 'level_id') next.lesson_id = '';
      return { ...current, form: next };
    });
  }

  async function saveWord(event) {
    event.preventDefault();
    if (!editing) return;
    const form = editing.form;
    if (!form.german.trim() || !form.uzbek.trim() || !form.level_id) {
      notify('Nemischa so‘z, tarjima va darajani to‘ldiring.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        german: form.german.trim(), uzbek: form.uzbek.trim(),
        level_id: Number(form.level_id), lesson_id: form.lesson_id ? Number(form.lesson_id) : null,
        kind: form.kind, article: form.article || null, plural_ending: form.plural_ending || null,
        lemma: form.lemma || form.german.trim(), example_de: form.example_de,
        example_uz: form.example_uz, image_query: form.image_query || null,
      };
      if (editing.id) await api.put(`/admin/words/${editing.id}`, payload);
      else await api.post('/admin/words', payload);
      notify(editing.id ? 'So‘z yangilandi.' : 'So‘z qo‘shildi.');
      setEditing(null);
      setReload((value) => value + 1);
    } catch (requestError) {
      notify(requestError.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function askDelete(ids, message) {
    setConfirm({
      message,
      action: async () => {
        try {
          if (ids.length === 1) await api.delete(`/admin/words/${ids[0]}`);
          else await api.post('/admin/words/bulk-delete', { ids });
          notify(ids.length === 1 ? 'So‘z o‘chirildi.' : `${ids.length} ta so‘z o‘chirildi.`);
          setSelected([]);
          setReload((value) => value + 1);
          setConfirm(null);
        } catch (requestError) {
          notify(requestError.message, 'error');
        }
      },
    });
  }

  const preview = editing ? parseGermanPreview(editing.form.german) : null;

  return (
    <div className="stack">
      <PageHeader
        title="So‘zlar"
        subtitle={`Jami ${data.total || 0} ta so‘z. Qidirish, tahrirlash va ommaviy o‘chirish.`}
        actions={<button type="button" className="btn btn-primary btn-sm" onClick={() => openEditor(null)}><Plus size={16} /> Yangi so‘z</button>}
      />

      <div className="filter-bar">
        <Field label="Qidiruv">
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nemischa yoki o‘zbekcha" />
        </Field>
        <Field label="Daraja">
          <select value={levelId} onChange={(event) => { setLevelId(event.target.value); setLessonId(''); }}>
            <option value="">Barcha darajalar</option>
            {levels.map((level) => <option key={level.id} value={level.id}>{level.title}</option>)}
          </select>
        </Field>
        <Field label="Dars">
          <select value={lessonId} onChange={(event) => setLessonId(event.target.value)}>
            <option value="">Barcha darslar</option>
            {lessonOptions.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
          </select>
        </Field>
        <Field label="So‘z turi">
          <select value={kind} onChange={(event) => setKind(event.target.value)}>
            {KINDS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </Field>
      </div>

      <div className="spread">
        <span className="small muted">{selected.length ? `${selected.length} ta so‘z tanlandi` : 'So‘zlar ro‘yxati'}</span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={!selected.length}
          onClick={() => askDelete(selected, `Tanlangan ${selected.length} ta so‘z o‘chirilsinmi?`)}
        >
          <Trash2 size={15} /> Tanlanganlarni o‘chirish
        </button>
      </div>

      {error ? <div className="toast error" role="alert">{error}</div> : null}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th><input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Barchasini tanlash" style={{ width: 'auto' }} /></th>
              <th>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleSort('id')}>
                  ID {sort.key === 'id' ? (sort.dir === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : null}
                </button>
              </th>
              <th>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleSort('german')}>
                  Nemischa {sort.key === 'german' ? (sort.dir === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : null}
                </button>
              </th>
              <th>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleSort('uzbek')}>
                  O‘zbekcha {sort.key === 'uzbek' ? (sort.dir === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : null}
                </button>
              </th>
              <th>Daraja</th>
              <th>Dars</th>
              <th>Turi</th>
              <th>Harakatlar</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="center muted">Yuklanmoqda…</td></tr>
            ) : sortedItems.length ? sortedItems.map((word) => (
              <tr key={word.id}>
                <td><input type="checkbox" checked={selected.includes(word.id)} onChange={() => toggleOne(word.id)} aria-label={`${word.german} tanlash`} style={{ width: 'auto' }} /></td>
                <td className="muted mono-num">#{word.id}</td>
                <td><strong>{word.german}</strong></td>
                <td>{word.uzbek}</td>
                <td><span className="badge">{word.level_title || '—'}</span></td>
                <td className="small">{word.lesson_title || '—'}</td>
                <td><span className="pill">{KIND_LABELS[word.kind] || 'Boshqa'}</span></td>
                <td>
                  <div className="table-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEditor(word)} aria-label="Tahrirlash"><Pencil size={14} /></button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => askDelete([word.id], `«${word.german}» so‘zini o‘chirishni tasdiqlaysizmi?`)} aria-label="O‘chirish"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            )) : (
              <tr><td colSpan={8} className="center muted">Mos keladigan so‘zlar topilmadi.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={data.page} pages={data.pages} onPage={setPage} />

      {editing ? (
        <div className="modal-backdrop" onMouseDown={() => setEditing(null)}>
          <form className="modal stack" onSubmit={saveWord} onMouseDown={(event) => event.stopPropagation()}>
            <div className="spread">
              <h3 style={{ margin: 0 }}>{editing.id ? 'So‘zni tahrirlash' : 'Yangi so‘z qo‘shish'}</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>Yopish</button>
            </div>
            <div className="grid grid-2">
              <Field label="Nemischa so‘z">
                <input type="text" value={editing.form.german} onChange={(event) => changeForm('german', event.target.value)} placeholder="der Arzt, ¨-e" required />
              </Field>
              <Field label="O‘zbekcha tarjima">
                <input type="text" value={editing.form.uzbek} onChange={(event) => changeForm('uzbek', event.target.value)} placeholder="shifokor" required />
              </Field>
              <Field label="Daraja">
                <select value={editing.form.level_id} onChange={(event) => changeForm('level_id', event.target.value)} required>
                  <option value="">Tanlang</option>
                  {levels.map((level) => <option key={level.id} value={level.id}>{level.title}</option>)}
                </select>
              </Field>
              <Field label="Dars">
                <select value={editing.form.lesson_id} onChange={(event) => changeForm('lesson_id', event.target.value)}>
                  <option value="">Dars tanlanmagan</option>
                  {lessons
                    .filter((lesson) => !editing.form.level_id || Number(lesson.level_id) === Number(editing.form.level_id))
                    .map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.number}. {lesson.title}</option>)}
                </select>
              </Field>
              <Field label="So‘z turi">
                <select value={editing.form.kind} onChange={(event) => changeForm('kind', event.target.value)}>
                  {KINDS.filter((item) => item.value).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </Field>
              <Field label="Artikl">
                <select value={editing.form.article} onChange={(event) => changeForm('article', event.target.value)}>
                  <option value="">Yo‘q</option>
                  <option value="der">der</option>
                  <option value="die">die</option>
                  <option value="das">das</option>
                </select>
              </Field>
              <Field label="Ko‘plik qo‘shimchasi">
                <input type="text" value={editing.form.plural_ending} onChange={(event) => changeForm('plural_ending', event.target.value)} placeholder="-e" />
              </Field>
              <Field label="Asosiy shakl (lemma)">
                <input type="text" value={editing.form.lemma} onChange={(event) => changeForm('lemma', event.target.value)} />
              </Field>
              <Field label="Misrol (nemischa)">
                <input type="text" value={editing.form.example_de} onChange={(event) => changeForm('example_de', event.target.value)} />
              </Field>
              <Field label="Misrol (o‘zbekcha)">
                <input type="text" value={editing.form.example_uz} onChange={(event) => changeForm('example_uz', event.target.value)} />
              </Field>
              <Field label="Rasm so‘rovi">
                <input type="text" value={editing.form.image_query} onChange={(event) => changeForm('image_query', event.target.value)} />
              </Field>
            </div>
            <div className="row row-wrap">
              <span className="badge">Topilgan artikl: {preview.article || '—'}</span>
              <span className="badge">Ko‘plik: {preview.pluralEnding || '—'}</span>
              <span className="badge">Asos: {preview.lemma || '—'}</span>
            </div>
            <p className="small muted" style={{ margin: 0 }}>Saqlashda artikl, ko‘plik va asosiy shakl nemischa yozuvdan qayta aniqlanadi.</p>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>Bekor qilish</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saqlanmoqda…' : 'Saqlash'}</button>
            </div>
          </form>
        </div>
      ) : null}

      {confirm ? <ConfirmDialog message={confirm.message} onConfirm={confirm.action} onCancel={() => setConfirm(null)} /> : null}
    </div>
  );
}
