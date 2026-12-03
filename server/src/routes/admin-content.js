/** Admin content studio: tests, grammar, reading/listening, certificates, AI and SEO. */
const express = require('express');
const { all, get, run } = require('../db');
const ai = require('../ai');
const { adminRequired } = require('../security');
const { t } = require('../i18n');

const router = express.Router();
const safe = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const num = (value, fallback = 0) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const parse = (value, fallback) => {
  try { return JSON.parse(value); } catch { return fallback; }
};
const clean = (value, max = 10000) => String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').trim().slice(0, max);
const slugOk = (value) => /^[a-z0-9][a-z0-9-]{1,90}$/.test(String(value || ''));

router.use(safe(adminRequired));

const dbError = (res, error) => {
  if (String(error?.message || '').includes('UNIQUE constraint failed')) {
    return res.status(400).json({ error: t('validation.duplicate') });
  }
  return res.status(500).json({ error: t('notify.saveError') });
};

// ---------------------------------------------------------------------------
// Test Builder
// ---------------------------------------------------------------------------
function serializeQuestion(question) {
  return {
    id: question.id ? Number(question.id) : undefined,
    type: question.type || 'mcq',
    prompt: question.prompt || '',
    data: question.data || parse(question.data_json, {}),
    answer: question.answer !== undefined ? question.answer : parse(question.answer_json, null),
    explanation_uz: question.explanation_uz || question.explanation || '',
    points: Math.max(1, Number(question.points || 1)),
    skill: question.skill || '',
    topic: question.topic || '',
  };
}

async function writeParts(testId, parts = []) {
  await run('DELETE FROM test_parts WHERE test_id = ?', testId);
  let order = 0;
  for (const part of parts) {
    const info = await run(`INSERT INTO test_parts
      (test_id, skill, title, instructions, minutes, audio_script, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
    testId, clean(part.skill || 'lesen', 30), clean(part.title || 'Bo‘lim', 160),
    clean(part.instructions, 3000), Math.max(1, num(part.minutes, 10)), clean(part.audio_script, 12000), order);
    let qOrder = 0;
    for (const raw of part.questions || []) {
      const question = serializeQuestion(raw);
      if (!question.prompt) continue;
      await run(`INSERT INTO questions
        (part_id, type, prompt, data_json, answer_json, explanation_uz, points, sort_order, skill, level_id, topic)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      Number(info.lastInsertRowid), clean(question.type, 30), clean(question.prompt, 4000),
      JSON.stringify(question.data ?? {}), JSON.stringify(question.answer ?? null),
      clean(question.explanation_uz, 3000), question.points, qOrder,
      clean(question.skill || part.skill || 'reading', 30), part.level_id || null, clean(question.topic, 80));
      qOrder += 1;
    }
    order += 1;
  }
}

async function testDocument(id) {
  const test = await get(`SELECT t.*, l.title AS level_title, f.name AS family_name FROM tests t
    LEFT JOIN levels l ON l.id = t.level_id LEFT JOIN exam_families f ON f.id = t.family_id WHERE t.id = ?`, id);
  if (!test) return null;
  const parts = await all('SELECT * FROM test_parts WHERE test_id = ? ORDER BY sort_order, id', test.id);
  const result = [];
  for (const part of parts) {
    const questions = await all('SELECT * FROM questions WHERE part_id = ? ORDER BY sort_order, id', part.id);
    result.push({ ...part, questions: questions.map(serializeQuestion) });
  }
  return { ...test, config: parse(test.config_json, {}), parts: result };
}

router.get('/tests', safe(async (_req, res) => {
  const rows = await all(`SELECT t.*, l.title AS level_title, f.name AS family_name,
      (SELECT COUNT(*) FROM test_parts p WHERE p.test_id=t.id) AS part_count,
      (SELECT COUNT(*) FROM questions q JOIN test_parts p ON p.id=q.part_id WHERE p.test_id=t.id) AS question_count
    FROM tests t LEFT JOIN levels l ON l.id=t.level_id LEFT JOIN exam_families f ON f.id=t.family_id
    ORDER BY t.id DESC`);
  res.json(rows);
}));

router.get('/families', safe(async (_req, res) => {
  res.json(await all('SELECT id, slug, name FROM exam_families ORDER BY sort_order, id'));
}));

router.get('/tests/:id', safe(async (req, res) => {
  const document = await testDocument(num(req.params.id));
  if (!document) return res.status(404).json({ error: t('validation.notFound') });
  res.json(document);
}));

router.post('/tests', safe(async (req, res) => {
  const body = req.body || {};
  if (!slugOk(body.slug) || !String(body.title || '').trim()) {
    return res.status(400).json({ error: 'Slug va sarlavha majburiy.' });
  }
  try {
    const info = await run(`INSERT INTO tests
      (family_id, level_id, slug, title, kind, description, duration_minutes, pass_score, config_json, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    body.family_id || null, body.level_id || null, body.slug, clean(body.title, 200),
    body.kind === 'level' ? 'level' : 'practice', clean(body.description, 3000),
    Math.max(1, num(body.duration_minutes, 40)), Math.max(1, Math.min(100, num(body.pass_score, 70))),
    JSON.stringify(body.config || {}), body.status === 'published' ? 'published' : 'draft');
    await writeParts(Number(info.lastInsertRowid), body.parts || []);
    res.status(201).json(await testDocument(Number(info.lastInsertRowid)));
  } catch (error) { dbError(res, error); }
}));

router.put('/tests/:id', safe(async (req, res) => {
  const id = num(req.params.id);
  const existing = await get('SELECT id FROM tests WHERE id = ?', id);
  if (!existing) return res.status(404).json({ error: t('validation.notFound') });
  const body = req.body || {};
  try {
    await run(`UPDATE tests SET family_id=?, level_id=?, slug=?, title=?, kind=?, description=?,
      duration_minutes=?, pass_score=?, config_json=?, status=?, updated_at=datetime('now') WHERE id=?`,
    body.family_id || null, body.level_id || null, clean(body.slug, 90), clean(body.title, 200),
    body.kind === 'level' ? 'level' : 'practice', clean(body.description, 3000),
    Math.max(1, num(body.duration_minutes, 40)), Math.max(1, Math.min(100, num(body.pass_score, 70))),
    JSON.stringify(body.config || {}), body.status === 'published' ? 'published' : 'draft', id);
    if (Array.isArray(body.parts)) await writeParts(id, body.parts);
    res.json(await testDocument(id));
  } catch (error) { dbError(res, error); }
}));

router.delete('/tests/:id', safe(async (req, res) => {
  await run('DELETE FROM tests WHERE id = ?', num(req.params.id));
  res.json({ ok: true });
}));

router.post('/tests/:id/publish', safe(async (req, res) => {
  await run("UPDATE tests SET status=?, updated_at=datetime('now') WHERE id=?", req.body?.published === false ? 'draft' : 'published', num(req.params.id));
  res.json({ ok: true });
}));

router.get('/tests/:id/export', safe(async (req, res) => {
  const document = await testDocument(num(req.params.id));
  if (!document) return res.status(404).json({ error: t('validation.notFound') });
  res.setHeader('Content-Disposition', `attachment; filename="worthub-test-${document.slug}.json"`);
  res.json({ tests: [document] });
}));

router.post('/tests/import', safe(async (req, res) => {
  const tests = Array.isArray(req.body?.tests) ? req.body.tests : [];
  let created = 0;
  for (const item of tests.slice(0, 30)) {
    if (!slugOk(item.slug) || !String(item.title || '').trim()) continue;
    const exists = await get('SELECT id FROM tests WHERE slug = ?', item.slug);
    let id = exists?.id;
    if (id) {
      await run(`UPDATE tests SET title=?, description=?, kind=?, duration_minutes=?, pass_score=?, status=?, updated_at=datetime('now') WHERE id=?`,
        clean(item.title, 200), clean(item.description, 3000), item.kind === 'level' ? 'level' : 'practice',
        Math.max(1, num(item.duration_minutes, 40)), Math.max(1, num(item.pass_score, 70)),
        item.status === 'published' ? 'published' : 'draft', id);
    } else {
      const info = await run(`INSERT INTO tests (slug, title, kind, description, duration_minutes, pass_score, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)`, item.slug, clean(item.title, 200), item.kind === 'level' ? 'level' : 'practice',
      clean(item.description, 3000), Math.max(1, num(item.duration_minutes, 40)), Math.max(1, num(item.pass_score, 70)),
      item.status === 'published' ? 'published' : 'draft');
      id = Number(info.lastInsertRowid);
    }
    if (Array.isArray(item.parts)) await writeParts(id, item.parts);
    created += 1;
  }
  res.json({ ok: true, imported: created });
}));

// ---------------------------------------------------------------------------
// Grammar + exercises
// ---------------------------------------------------------------------------
router.get('/grammar', safe(async (_req, res) => {
  res.json(await all(`SELECT g.*, l.title AS level_title,
      (SELECT COUNT(*) FROM exercises e WHERE e.grammar_lesson_id=g.id) AS exercise_count
    FROM grammar_lessons g JOIN levels l ON l.id=g.level_id ORDER BY l.sort_order, g.sort_order`));
}));

router.get('/grammar/:id', safe(async (req, res) => {
  const lesson = await get('SELECT * FROM grammar_lessons WHERE id = ?', num(req.params.id));
  if (!lesson) return res.status(404).json({ error: t('validation.notFound') });
  const exercises = await all('SELECT * FROM exercises WHERE grammar_lesson_id = ? ORDER BY sort_order, id', lesson.id);
  res.json({
    ...lesson,
    sections: parse(lesson.sections_json, []), tips: parse(lesson.tips_json, []),
    mistakes: parse(lesson.mistakes_json, []),
    exercises: exercises.map((row) => ({ ...row, data: parse(row.data_json, {}), answer: parse(row.answer_json, null) })),
  });
}));

async function writeGrammar(id, body) {
  await run(`UPDATE grammar_lessons SET level_id=?, slug=?, title=?, summary=?, sections_json=?, tips_json=?,
    mistakes_json=?, sort_order=?, status=?, updated_at=datetime('now') WHERE id=?`,
  body.level_id || null, clean(body.slug, 90), clean(body.title, 200), clean(body.summary, 600),
  JSON.stringify(body.sections || []), JSON.stringify(body.tips || []), JSON.stringify(body.mistakes || []),
  num(body.sort_order), body.status === 'draft' ? 'draft' : 'published', id);
  if (Array.isArray(body.exercises)) {
    await run('DELETE FROM exercises WHERE grammar_lesson_id = ?', id);
    let order = 0;
    for (const exercise of body.exercises) {
      if (!String(exercise.prompt || '').trim()) continue;
      await run(`INSERT INTO exercises (grammar_lesson_id, level_id, type, prompt, data_json, answer_json,
        explanation_uz, skill, topic, sort_order, source, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'grammar', ?, ?, 'admin', ?)`,
      id, body.level_id || null, clean(exercise.type, 30), clean(exercise.prompt, 4000),
      JSON.stringify(exercise.data || {}), JSON.stringify(exercise.answer ?? null),
      clean(exercise.explanation_uz || exercise.explanation, 3000), clean(exercise.topic || body.slug, 80),
      order, exercise.status === 'draft' ? 'draft' : 'published');
      order += 1;
    }
  }
}

router.post('/grammar', safe(async (req, res) => {
  const body = req.body || {};
  if (!slugOk(body.slug) || !String(body.title || '').trim()) return res.status(400).json({ error: 'Slug va sarlavha majburiy.' });
  try {
    const info = await run(`INSERT INTO grammar_lessons (level_id, slug, title, summary, sections_json, tips_json,
      mistakes_json, sort_order, status) VALUES (?, ?, ?, ?, '[]', '[]', '[]', ?, ?)`,
    body.level_id || null, body.slug, clean(body.title, 200), clean(body.summary, 600), num(body.sort_order),
    body.status === 'draft' ? 'draft' : 'published');
    await writeGrammar(Number(info.lastInsertRowid), body);
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  } catch (error) { dbError(res, error); }
}));

router.put('/grammar/:id', safe(async (req, res) => {
  await writeGrammar(num(req.params.id), req.body || {});
  res.json({ ok: true });
}));

router.delete('/grammar/:id', safe(async (req, res) => {
  await run('DELETE FROM grammar_lessons WHERE id = ?', num(req.params.id));
  res.json({ ok: true });
}));

// ---------------------------------------------------------------------------
// Reading & listening manager + AI review queue
// ---------------------------------------------------------------------------
const CONTENT_TABLES = {
  reading: { table: 'reading_texts', body: 'body_de', extra: 'minutes' },
  listening: { table: 'listening_items', body: 'script_de', extra: 'speed' },
};

router.get('/content/:type', safe(async (req, res) => {
  const config = CONTENT_TABLES[req.params.type];
  if (!config) return res.status(404).json({ error: t('validation.notFound') });
  res.json(await all(`SELECT x.*, l.title AS level_title FROM ${config.table} x LEFT JOIN levels l ON l.id=x.level_id
    ORDER BY x.id DESC LIMIT 200`));
}));

router.get('/content/:type/:id', safe(async (req, res) => {
  const config = CONTENT_TABLES[req.params.type];
  if (!config) return res.status(404).json({ error: t('validation.notFound') });
  const row = await get(`SELECT * FROM ${config.table} WHERE id = ?`, num(req.params.id));
  if (!row) return res.status(404).json({ error: t('validation.notFound') });
  res.json({ ...row, glossary: parse(row.glossary_json, []), questions: parse(row.questions_json, []) });
}));

function contentArgs(type, body) {
  const base = [
    body.level_id || null, body.slug, clean(body.title, 200), clean(body[type === 'reading' ? 'body_de' : 'script_de'], 16000),
    JSON.stringify(body.glossary || []), JSON.stringify(body.questions || []), body.status === 'published' ? 'published' : 'draft',
  ];
  return type === 'reading'
    ? [...base, Math.max(1, num(body.minutes, 4))]
    : [...base, String(body.voice || 'de-DE').slice(0, 20), Math.max(0.5, Math.min(2, Number(body.speed || 1)))];
}

router.post('/content/:type', safe(async (req, res) => {
  const type = req.params.type;
  if (!CONTENT_TABLES[type]) return res.status(404).json({ error: t('validation.notFound') });
  const body = req.body || {};
  if (!slugOk(body.slug) || !String(body.title || '').trim()) return res.status(400).json({ error: 'Slug va sarlavha majburiy.' });
  const args = contentArgs(type, body);
  try {
    const sql = type === 'reading'
      ? `INSERT INTO reading_texts (level_id, slug, title, body_de, glossary_json, questions_json, status, minutes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      : `INSERT INTO listening_items (level_id, slug, title, script_de, glossary_json, questions_json, status, voice, speed)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const info = await run(sql, ...args);
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  } catch (error) { dbError(res, error); }
}));

router.put('/content/:type/:id', safe(async (req, res) => {
  const type = req.params.type;
  const config = CONTENT_TABLES[type];
  if (!config) return res.status(404).json({ error: t('validation.notFound') });
  const body = req.body || {};
  const args = contentArgs(type, body);
  const sql = type === 'reading'
    ? `UPDATE reading_texts SET level_id=?, slug=?, title=?, body_de=?, glossary_json=?, questions_json=?, status=?, minutes=?,
       updated_at=datetime('now') WHERE id=?`
    : `UPDATE listening_items SET level_id=?, slug=?, title=?, script_de=?, glossary_json=?, questions_json=?, status=?, voice=?, speed=?,
       updated_at=datetime('now') WHERE id=?`;
  try {
    await run(sql, ...args, num(req.params.id));
    res.json({ ok: true });
  } catch (error) { dbError(res, error); }
}));

router.delete('/content/:type/:id', safe(async (req, res) => {
  const config = CONTENT_TABLES[req.params.type];
  if (!config) return res.status(404).json({ error: t('validation.notFound') });
  await run(`DELETE FROM ${config.table} WHERE id = ?`, num(req.params.id));
  res.json({ ok: true });
}));

router.get('/review', safe(async (_req, res) => {
  const [reading, listening] = await Promise.all([
    all(`SELECT id, 'reading' AS kind, title, slug, body_de AS body, created_at, level_id FROM reading_texts WHERE status='draft' ORDER BY id DESC LIMIT 100`),
    all(`SELECT id, 'listening' AS kind, title, slug, script_de AS body, created_at, level_id FROM listening_items WHERE status='draft' ORDER BY id DESC LIMIT 100`),
  ]);
  res.json([...reading, ...listening]);
}));

router.post('/review/:type/:id', safe(async (req, res) => {
  const config = CONTENT_TABLES[req.params.type];
  if (!config) return res.status(404).json({ error: t('validation.notFound') });
  const action = req.body?.action;
  if (action === 'reject') await run(`DELETE FROM ${config.table} WHERE id = ?`, num(req.params.id));
  else await run(`UPDATE ${config.table} SET status='published', updated_at=datetime('now') WHERE id = ?`, num(req.params.id));
  res.json({ ok: true });
}));

// ---------------------------------------------------------------------------
// Certificates
// ---------------------------------------------------------------------------
router.get('/certificates', safe(async (_req, res) => {
  res.json(await all(`SELECT c.*, u.username, u.name AS user_name, l.title AS level_title FROM certificates c
    LEFT JOIN users u ON u.id=c.user_id LEFT JOIN levels l ON l.id=c.level_id ORDER BY c.id DESC LIMIT 300`));
}));

router.post('/certificates/:id/revoke', safe(async (req, res) => {
  await run("UPDATE certificates SET revoked=1, revoked_at=datetime('now') WHERE id=?", num(req.params.id));
  res.json({ ok: true });
}));

// ---------------------------------------------------------------------------
// AI usage + SEO overrides
// ---------------------------------------------------------------------------
router.get('/ai-usage', safe(async (_req, res) => {
  res.json(await ai.usageSummary());
}));

router.get('/seo', safe(async (_req, res) => {
  const [overrides, counts] = await Promise.all([
    all('SELECT * FROM seo_overrides ORDER BY path'),
    Promise.all(['words', 'lessons', 'grammar_lessons', 'reading_texts', 'listening_items', 'tests', 'blog_posts']
      .map(async (table) => ({ table, total: Number((await get(`SELECT COUNT(*) AS total FROM ${table}`))?.total || 0) }))),
  ]);
  res.json({ overrides, counts });
}));

router.put('/seo', safe(async (req, res) => {
  const path = `/${String(req.body?.path || '').replace(/^\/+/, '')}`.slice(0, 200);
  if (path === '/') return res.status(400).json({ error: 'Yo‘l majburiy.' });
  const body = req.body || {};
  await run(`INSERT INTO seo_overrides (path, title, description, og_image, noindex, updated_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(path) DO UPDATE SET title=excluded.title, description=excluded.description,
      og_image=excluded.og_image, noindex=excluded.noindex, updated_at=datetime('now')`,
  path, clean(body.title, 200), clean(body.description, 400), clean(body.og_image, 400), body.noindex ? 1 : 0);
  res.json({ ok: true });
}));

router.delete('/seo', safe(async (req, res) => {
  await run('DELETE FROM seo_overrides WHERE path = ?', `/${String(req.query.path || '').replace(/^\/+/, '')}`.slice(0, 200));
  res.json({ ok: true });
}));

router.put('/seo/:path', safe(async (req, res) => {
  const path = `/${String(req.params.path || '').replace(/^\/+/, '')}`.slice(0, 200);
  const body = req.body || {};
  await run(`INSERT INTO seo_overrides (path, title, description, og_image, noindex, updated_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(path) DO UPDATE SET title=excluded.title, description=excluded.description,
      og_image=excluded.og_image, noindex=excluded.noindex, updated_at=datetime('now')`,
  path, clean(body.title, 200), clean(body.description, 400), clean(body.og_image, 400), body.noindex ? 1 : 0);
  res.json({ ok: true });
}));

router.delete('/seo/:path', safe(async (req, res) => {
  await run('DELETE FROM seo_overrides WHERE path = ?', `/${String(req.params.path || '').replace(/^\/+/, '')}`.slice(0, 200));
  res.json({ ok: true });
}));

module.exports = router;
