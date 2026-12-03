/** Browser-side PDF / pasted-text importer with editable rows and duplicate checks. */
import { useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ArrowRightLeft, FileText, FileUp, Trash2, UploadCloud } from 'lucide-react';
import { api } from '../api';
import { useDebounced } from '../lib/utils';
import { Field, PageHeader, useToast } from './AdminUI';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const MAX_FILES = 15;
const MAX_BYTES = 15 * 1024 * 1024;
let rowSequence = 0;
const nextRowId = () => `row-${++rowSequence}`;

function normalizeGerman(value) {
  return String(value || '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[\u2018\u2019\u02bc`´]/g, '')
    .toLowerCase()
    .replace(/^(der|die|das)\s+/, '')
    .split(',')[0]
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function isSkipLine(value) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (!text) return true;
  if (/^\d{1,4}$/.test(text)) return true;
  if (/^(deutsch|german|o['’‘]?zbekcha|uzbek|seite|sahifa)\s*\d*$/i.test(text)) return true;
  if (/^lektion\s*\d+$/i.test(text)) return true;
  return /^[A-Z][12]$/.test(text);
}

function joinText(parts) {
  return parts.map((part) => String(part || '').trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

/** Turn visual/text lines into editable word rows, merging continuation lines. */
function rowsFromLines(lines) {
  const rows = [];
  let pending = [];

  const pushRow = (de, uz, hasEq, twoColumn) => {
    const prefix = pending;
    pending = [];
    rows.push({
      id: nextRowId(),
      de: joinText([...prefix.map((item) => item.de), de]),
      uz: joinText([...prefix.map((item) => item.uz), uz]),
      hasEq,
      twoColumn,
      merged: prefix.length > 0,
    });
  };

  lines.forEach((line) => {
    let left = String(line.left || '').trim();
    let right = String(line.right || '').trim();
    if (isSkipLine(left)) left = '';
    if (isSkipLine(right)) right = '';
    if (!left && !right) return;

    let hasEq = Boolean(line.hasEq);
    let twoColumn = Boolean(line.twoColumn);
    if (!right && left.includes('=')) {
      const index = left.indexOf('=');
      right = left.slice(index + 1).trim();
      left = left.slice(0, index).trim();
      hasEq = true;
      twoColumn = false;
    } else if (!left && right.includes('=')) {
      const index = right.indexOf('=');
      left = right.slice(0, index).trim();
      right = right.slice(index + 1).trim();
      hasEq = true;
      twoColumn = false;
    } else if (left.includes('=') && right) {
      left = left.slice(0, left.indexOf('=')).trim();
      hasEq = true;
    }

    if (!left && !right) return;
    if (twoColumn || hasEq) {
      pushRow(left, right, hasEq, twoColumn);
    } else if (rows.length) {
      const last = rows[rows.length - 1];
      if (left) last.de = joinText([last.de, left]);
      if (right) last.uz = joinText([last.uz, right]);
      last.merged = true;
      last.noEquals = true;
    } else {
      pending.push({ de: left, uz: right });
    }
  });

  return rows;
}

function rowsFromText(text) {
  const lines = String(text || '').split(/\r?\n/).map((raw) => {
    const value = raw.trim();
    if (!value || isSkipLine(value)) return null;
    const equals = value.indexOf('=');
    if (equals > 0) {
      return { left: value.slice(0, equals), right: value.slice(equals + 1), hasEq: true, twoColumn: false };
    }
    const parts = value.split(/[\t;]/).map((part) => part.trim()).filter(Boolean);
    if (parts.length > 1) {
      return { left: parts[0], right: parts.slice(1).join(' '), hasEq: true, twoColumn: false };
    }
    return { left: value, right: '', hasEq: false, twoColumn: false };
  }).filter(Boolean);
  return rowsFromLines(lines);
}

async function rowsFromPdf(document) {
  const collected = [];
  for (let number = 1; number <= document.numPages; number += 1) {
    const page = await document.getPage(number);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const items = content.items
      .map((item) => ({
        text: String(item.str || '').trim(),
        x: Number(item.transform?.[4] || 0),
        y: Number(item.transform?.[5] || 0),
      }))
      .filter((item) => item.text);
    page.cleanup?.();

    const groups = [];
    items.forEach((item) => {
      const group = groups.find((entry) => Math.abs(entry.y - item.y) <= 3);
      if (group) group.items.push(item);
      else groups.push({ y: item.y, items: [item] });
    });
    groups.sort((a, b) => b.y - a.y);

    const midpoint = viewport.width / 2;
    const lines = groups.map((group) => {
      group.items.sort((a, b) => a.x - b.x);
      const left = joinText(group.items.filter((item) => item.x < midpoint).map((item) => item.text));
      const right = joinText(group.items.filter((item) => item.x >= midpoint).map((item) => item.text));
      return { left, right, hasEq: false, twoColumn: Boolean(left && right) };
    });
    collected.push(...rowsFromLines(lines));
  }
  return collected;
}

function matchLesson(fileName, lessons) {
  const match = String(fileName || '').match(/Lektion[\s_-]*(\d+)/i);
  if (!match) return null;
  const number = Number(match[1]);
  return lessons.find((lesson) => Number(lesson.number) === number)
    || lessons.find((lesson) => String(lesson.title).toLowerCase().includes(`lektion ${number}`))
    || null;
}

function isSuspicious(row) {
  return Boolean(row.merged || row.noEquals || (!row.hasEq && !row.twoColumn)
    || String(row.de || '').trim().length < 3 || !String(row.uz || '').trim());
}

export default function PdfImport() {
  const notify = useToast();
  const mountedRef = useRef(true);
  const busyRef = useRef(false);
  const filesRef = useRef([]);
  const [files, setFiles] = useState([]);
  const [levels, setLevels] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [levelId, setLevelId] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [autoLesson, setAutoLesson] = useState(true);
  const [tab, setTab] = useState('pdf');
  const [pasted, setPasted] = useState('');
  const [hover, setHover] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiDuplicates, setApiDuplicates] = useState(() => new Set());

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => { filesRef.current = files; }, [files]);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/admin/levels'), api.get('/admin/lessons')])
      .then(([levelRows, lessonRows]) => {
        if (!active) return;
        setLevels(Array.isArray(levelRows) ? levelRows : []);
        setLessons(Array.isArray(lessonRows) ? lessonRows : []);
      })
      .catch((error) => { if (active) notify(error.message, 'error'); });
    return () => { active = false; };
  }, [notify]);

  useEffect(() => {
    setFiles((current) => current.map((file) => {
      if (!autoLesson) return { ...file, lessonId: '' };
      const match = matchLesson(file.name, lessons);
      return { ...file, lessonId: match?.id || '', detectedLesson: match?.title || file.detectedLesson };
    }));
  }, [autoLesson, lessons]);

  const allRows = useMemo(
    () => files.flatMap((file) => file.rows.map((row) => ({ ...row, fileId: file.id, lesson_id: file.lessonId }))),
    [files],
  );

  const duplicateKeys = useMemo(() => {
    const counts = new Map();
    allRows.forEach((row) => {
      const key = normalizeGerman(row.de);
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    });
    return new Set([...counts.entries()].filter(([, count]) => count > 1).map(([key]) => key));
  }, [allRows]);

  const keyLine = useMemo(
    () => [...new Set(allRows.map((row) => normalizeGerman(row.de)).filter(Boolean))].slice(0, 40).join('\n'),
    [allRows],
  );
  const debouncedKeys = useDebounced(keyLine, 500);

  useEffect(() => {
    let active = true;
    const keys = debouncedKeys.split('\n').filter(Boolean);
    if (!keys.length) { setApiDuplicates(new Set()); return () => { active = false; }; }
    Promise.allSettled(keys.map((key) => api.get(`/words?search=${encodeURIComponent(key)}&limit=5`)
      .then((result) => (Array.isArray(result?.items) ? result.items : []))))
      .then((results) => {
        if (!active) return;
        const found = new Set();
        results.forEach((result) => {
          if (result.status === 'fulfilled') {
            result.value.forEach((word) => found.add(normalizeGerman(word.german)));
          }
        });
        setApiDuplicates(found);
      });
    return () => { active = false; };
  }, [debouncedKeys]);

  async function addFiles(list) {
    if (busyRef.current) return;
    const incoming = Array.from(list || []).filter((file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name));
    if (!incoming.length) { notify('Faqat PDF fayllari qabul qilinadi.', 'error'); return; }
    if (filesRef.current.length + incoming.length > MAX_FILES) {
      notify(`Bir marta eng ko‘pi bilan ${MAX_FILES} ta PDF faylini yuklash mumkin.`, 'error');
      return;
    }
    const oversized = incoming.find((file) => file.size > MAX_BYTES);
    if (oversized) {
      notify(`«${oversized.name}» 15 MB dan katta.`, 'error');
      return;
    }

    busyRef.current = true;
    setBusy(true);
    const results = await Promise.allSettled(incoming.map(async (file) => {
      const buffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
      const rows = await rowsFromPdf(pdf);
      await pdf.destroy?.();
      const lesson = autoLesson ? matchLesson(file.name, lessons) : null;
      return {
        id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        size: file.size,
        rows,
        lessonId: lesson?.id || '',
        detectedLesson: lesson?.title || '',
        error: rows.length ? '' : 'Fayldan so‘zlar topilmadi',
      };
    }));

    if (mountedRef.current) {
      const parsed = results.map((result, index) => (result.status === 'fulfilled' ? result.value : {
        id: `file-${Date.now()}-${index}`,
        name: incoming[index].name,
        size: incoming[index].size,
        rows: [],
        lessonId: '',
        detectedLesson: '',
        error: result.reason?.message || 'Fayl o‘qilmadi',
      }));
      setFiles((current) => [...current, ...parsed]);
      setBusy(false);
    }
    busyRef.current = false;
  }

  function parsePastedText() {
    if (!pasted.trim()) { notify('Avval matn yoki CSV satirlarini kiriting.', 'error'); return; }
    if (filesRef.current.length >= MAX_FILES) {
      notify(`Eng ko‘pi bilan ${MAX_FILES} ta fayl bo‘lishi mumkin.`, 'error');
      return;
    }
    const rows = rowsFromText(pasted);
    if (!rows.length) { notify('So‘z topilmadi. «Nemischa = O‘zbekcha» ko‘rinishida yozing.', 'error'); return; }
    setFiles((current) => [...current, {
      id: `text-${Date.now()}`,
      name: 'Matndan kiritish',
      size: 0,
      rows,
      lessonId: '',
      detectedLesson: '',
      error: '',
    }]);
    setPasted('');
    notify(`${rows.length} ta satir tahlil qilindi.`);
  }

  function updateRow(fileId, rowId, patch) {
    setFiles((current) => current.map((file) => file.id === fileId
      ? { ...file, rows: file.rows.map((row) => row.id === rowId ? { ...row, ...patch } : row) }
      : file));
  }

  function removeRow(fileId, rowId) {
    setFiles((current) => current.map((file) => file.id === fileId
      ? { ...file, rows: file.rows.filter((row) => row.id !== rowId) }
      : file));
  }

  function mergeRow(fileId, rowId) {
    setFiles((current) => current.map((file) => {
      if (file.id !== fileId) return file;
      const index = file.rows.findIndex((row) => row.id === rowId);
      if (index < 0 || index === file.rows.length - 1) return file;
      const rows = [...file.rows];
      const next = rows[index + 1];
      rows[index] = {
        ...rows[index],
        de: joinText([rows[index].de, next.de]),
        uz: joinText([rows[index].uz, next.uz]),
        merged: true,
      };
      rows.splice(index + 1, 1);
      return { ...file, rows };
    }));
  }

  function removeFile(fileId) {
    setFiles((current) => current.filter((file) => file.id !== fileId));
  }

  async function confirmImport() {
    const rows = allRows
      .filter((row) => String(row.de || '').trim() && String(row.uz || '').trim())
      .map((row) => ({
        german: row.de.trim(),
        uzbek: row.uz.trim(),
        level_id: Number(levelId),
        lesson_id: row.lesson_id || lessonId ? Number(row.lesson_id || lessonId) : null,
      }));
    if (!rows.length) { notify('Yuborish uchun so‘zlar qolmadi.', 'error'); return; }
    if (!levelId) { notify('Avval maqsad darajani tanlang.', 'error'); return; }
    if (rows.length > 500) { notify('Bir marta eng ko‘pi bilan 500 ta so‘z yuboriladi.', 'error'); return; }

    setSaving(true);
    try {
      const result = await api.post('/admin/words/bulk', { words: rows });
      notify(result?.message || `${result?.inserted || 0} ta so‘z qo‘shildi.`);
      setFiles([]);
      setPasted('');
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack">
      <PageHeader
        title="PDF orqali qo‘shish"
        subtitle="Fayllar brauzerda tahlil qilinadi; serverga faqat tasdiqlangan so‘zlar yuboriladi."
      />

      <section className="card stack">
        <div className="row row-wrap">
          <button type="button" className={`btn btn-sm ${tab === 'pdf' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('pdf')}>PDF fayllar</button>
          <button type="button" className={`btn btn-sm ${tab === 'text' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('text')}>Matn yoki CSV</button>
        </div>

        {tab === 'pdf' ? (
          <div
            className={`dropzone ${hover ? 'hover' : ''}`}
            onDragOver={(event) => { event.preventDefault(); setHover(true); }}
            onDragLeave={() => setHover(false)}
            onDrop={(event) => { event.preventDefault(); setHover(false); addFiles(event.dataTransfer.files); }}
          >
            <UploadCloud size={34} className="muted" />
            <h3 style={{ marginTop: 12 }}>PDF fayllarni shu yerga tashlang</h3>
            <p className="muted small" style={{ marginBottom: 16 }}>
              Eng ko‘pi bilan {MAX_FILES} ta fayl, har biri 15 MB gacha.
            </p>
            <label htmlFor="admin-pdf-input" className="btn btn-primary btn-sm">
              <FileUp size={15} /> Fayl tanlash
            </label>
            <input
              id="admin-pdf-input"
              className="visually-hidden"
              type="file"
              accept="application/pdf"
              multiple
              disabled={busy}
              onChange={(event) => { addFiles(event.target.files); event.target.value = ''; }}
            />
            {busy ? <p className="small muted" style={{ marginTop: 14 }}>Fayllar o‘qilmoqda…</p> : null}
          </div>
        ) : (
          <div className="stack">
            <Field label="Matn yoki CSV satirlari">
              <textarea
                rows={10}
                value={pasted}
                onChange={(event) => setPasted(event.target.value)}
                placeholder={'der Arzt = shifokor\ndie Mutter = ona\nLektion 3 = 3-dars'}
              />
            </Field>
            <p className="small muted" style={{ margin: 0 }}>Har bir satir «Nemischa = O‘zbekcha» ko‘rinishida bo‘lsin. Bo‘sh qatorlar tashlab yuboriladi.</p>
            <div><button type="button" className="btn btn-primary btn-sm" onClick={parsePastedText}>Tahlil qilish</button></div>
          </div>
        )}
      </section>

      {files.length ? (
        <section className="card stack">
          <div className="row row-wrap">
            {files.map((file) => (
              <span className="pill admin-file-chip" key={file.id}>
                <FileText size={13} /> {file.name} · {file.rows.length} ta
                {file.detectedLesson ? ` · ${file.detectedLesson}` : ''}
                <button type="button" onClick={() => removeFile(file.id)} aria-label={`${file.name} ni olib tashlash`}>×</button>
              </span>
            ))}
          </div>

          <div className="grid grid-3">
            <Field label="Maqsad darajasi">
              <select value={levelId} onChange={(event) => setLevelId(event.target.value)}>
                <option value="">Tanlang</option>
                {levels.map((level) => <option key={level.id} value={level.id}>{level.title}</option>)}
              </select>
            </Field>
            <Field label="Maqsad darsi">
              <select value={lessonId} onChange={(event) => setLessonId(event.target.value)}>
                <option value="">Dars tanlanmagan</option>
                {lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.level_title}: {lesson.number}. {lesson.title}</option>)}
              </select>
            </Field>
            <div className="field">
              <label>Fayl nomidan dars</label>
              <label className="admin-toggle">
                <input type="checkbox" checked={autoLesson} onChange={(event) => setAutoLesson(event.target.checked)} />
                Lektion_3.pdf → Lektion 3
              </label>
            </div>
          </div>
          <p className="small muted" style={{ margin: 0 }}>Agar fayl nomidan dars topilsa, u umumiy dars o‘rniga ishlatiladi. Bir marta 500 tagacha so‘z yuboriladi.</p>

          {files.map((file) => (
            <div className="card stack" key={file.id} style={{ boxShadow: 'none' }}>
              <div className="spread">
                <div>
                  <strong>{file.name}</strong>
                  <div className="small muted">{file.rows.length} ta so‘z tahlil qilindi</div>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeFile(file.id)}><Trash2 size={14} /> Faylni olib tashlash</button>
              </div>
              {file.error ? <div className="toast error" role="alert">{file.error}</div> : null}
              {file.rows.length ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>Nemischa</th><th>O‘zbekcha</th><th>Belgilar</th><th>Harakatlar</th></tr>
                    </thead>
                    <tbody>
                      {file.rows.map((row) => {
                        const key = normalizeGerman(row.de);
                        const duplicate = Boolean(key) && (duplicateKeys.has(key) || apiDuplicates.has(key));
                        const suspicious = isSuspicious(row);
                        return (
                          <tr key={row.id} className={`${duplicate ? 'admin-row-dup' : ''} ${suspicious ? 'admin-row-suspect' : ''}`}>
                            <td>
                              <input
                                type="text"
                                className="admin-preview-input"
                                value={row.de}
                                onChange={(event) => updateRow(file.id, row.id, { de: event.target.value })}
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                className="admin-preview-input"
                                value={row.uz}
                                onChange={(event) => updateRow(file.id, row.id, { uz: event.target.value })}
                              />
                            </td>
                            <td>
                              <div className="row row-wrap">
                                {duplicate ? <span className="badge admin">Takror</span> : null}
                                {suspicious ? <span className="badge">Shubhali</span> : null}
                                {!duplicate && !suspicious ? <span className="muted small">OK</span> : null}
                              </div>
                            </td>
                            <td>
                              <div className="table-actions">
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  title="Keyingi satir bilan birlashtirish"
                                  onClick={() => mergeRow(file.id, row.id)}
                                >
                                  <ArrowRightLeft size={14} />
                                </button>
                                <button type="button" className="btn btn-ghost btn-sm" title="Satirni o‘chirish" onClick={() => removeRow(file.id, row.id)}>
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          ))}

          <div className="spread row-wrap">
            <span className="small muted">{allRows.length} ta so‘z yuborishga tayyor</span>
            <button type="button" className="btn btn-primary btn-sm" onClick={confirmImport} disabled={saving || !allRows.length}>
              {saving ? 'Yuborilmoqda…' : 'Barchasini qo‘shish'}
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
