/** Public read-only API plus Unsplash proxy and leaderboards. */
const express = require('express');
const crypto = require('node:crypto');
const {
  all, get, run, count, getSettings, dayKey,
} = require('../db');
const { fold, foldAe } = require('../vocab');
const { t } = require('../i18n');
const { searchImage, trackDownload } = require('../images');

const router = express.Router();
const safe = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
const num = (value, fallback = 0) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

/** Progress map for a signed-in visitor; empty object for guests. */
async function progressMap(userId, wordIds = []) {
  if (!userId || !wordIds.length) return {};
  const placeholders = wordIds.map(() => '?').join(',');
  const rows = await all(
    `SELECT word_id, status, box, correct_count, wrong_count FROM user_progress
     WHERE user_id = ? AND word_id IN (${placeholders})`, userId, ...wordIds
  );
  return Object.fromEntries(rows.map((row) => [Number(row.word_id), row]));
}

router.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

router.get('/site/settings', safe(async (_req, res) => res.json(await getSettings())));

router.post('/contact', safe(async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 80);
  const email = String(req.body?.email || '').trim().slice(0, 160);
  const subject = String(req.body?.subject || '').trim().slice(0, 160);
  const message = String(req.body?.message || '').trim().slice(0, 4000);
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
    return res.status(400).json({ error: t('validation.generic') });
  }
  const info = await run('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
    name, email, subject, message);
  res.status(201).json({ id: Number(info.lastInsertRowid), message: 'Xabaringiz yuborildi. Tez orada javob beramiz.' });
}));

router.get('/levels', safe(async (req, res) => {
  const rows = await all(`
    SELECT l.*,
      (SELECT COUNT(*) FROM lessons ls WHERE ls.level_id = l.id) AS lesson_count,
      (SELECT COUNT(*) FROM words w WHERE w.level_id = l.id) AS word_count
    FROM levels l ORDER BY l.sort_order, l.id`);
  let learnedMap = {};
  if (req.user) {
    const learned = await all(`
      SELECT w.level_id, COUNT(*) AS total FROM user_progress p
      JOIN words w ON w.id = p.word_id
      WHERE p.user_id = ? AND p.status = 'known' GROUP BY w.level_id`, req.user.id);
    learnedMap = Object.fromEntries(learned.map((row) => [Number(row.level_id), Number(row.total)]));
  }
  res.json(rows.map((row) => ({
    ...row,
    word_count: Number(row.word_count),
    lesson_count: Number(row.lesson_count),
    learned_count: learnedMap[Number(row.id)] || 0,
  })));
}));

router.get('/levels/:slug', safe(async (req, res) => {
  const level = await get('SELECT * FROM levels WHERE slug = ?', String(req.params.slug).slice(0, 40));
  if (!level) return res.status(404).json({ error: t('validation.notFound') });
  const lessons = await all(`
    SELECT ls.*,
      COUNT(w.id) AS word_count,
      SUM(CASE WHEN w.id IS NOT NULL THEN 1 ELSE 0 END) AS total
    FROM lessons ls LEFT JOIN words w ON w.lesson_id = ls.id
    WHERE ls.level_id = ? GROUP BY ls.id ORDER BY ls.sort_order, ls.number`, level.id);
  let learnedByLesson = {};
  if (req.user) {
    const learned = await all(`
      SELECT w.lesson_id, COUNT(*) AS total FROM user_progress p
      JOIN words w ON w.id = p.word_id
      WHERE p.user_id = ? AND p.status = 'known' GROUP BY w.lesson_id`, req.user.id);
    learnedByLesson = Object.fromEntries(learned.map((row) => [Number(row.lesson_id), Number(row.total)]));
  }
  const mappedLessons = lessons.map((lesson) => ({
    ...lesson,
    word_count: Number(lesson.word_count),
    learned_count: learnedByLesson[Number(lesson.id)] || 0,
  }));
  const wordCount = mappedLessons.reduce((sum, lesson) => sum + lesson.word_count, 0);
  const learnedCount = mappedLessons.reduce((sum, lesson) => sum + lesson.learned_count, 0);
  res.json({
    ...level,
    word_count: wordCount,
    learned_count: learnedCount,
    lesson_count: mappedLessons.length,
    lessons: mappedLessons,
  });
}));

/** Lessons for filter dropdowns (dictionary, games, review). */
router.get('/lessons', safe(async (req, res) => {
  const conditions = [];
  const params = [];
  if (req.query.level_id) {
    conditions.push('ls.level_id = ?');
    params.push(num(req.query.level_id));
  }
  if (req.query.level) {
    conditions.push('ls.level_id IN (SELECT id FROM levels WHERE slug = ?)');
    params.push(String(req.query.level).slice(0, 40));
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = await all(`
    SELECT ls.*, l.title AS level_title, l.slug AS level_slug,
      (SELECT COUNT(*) FROM words w WHERE w.lesson_id = ls.id) AS word_count
    FROM lessons ls JOIN levels l ON l.id = ls.level_id
    ${where} ORDER BY l.sort_order, ls.sort_order, ls.number`, ...params);
  res.json(rows.map((row) => ({ ...row, word_count: Number(row.word_count) })));
}));

router.get('/lessons/:id', safe(async (req, res) => {
  const id = num(req.params.id);
  const lesson = await get(`
    SELECT ls.*, l.slug AS level_slug, l.title AS level_title
    FROM lessons ls JOIN levels l ON l.id = ls.level_id WHERE ls.id = ?`, id);
  if (!lesson) return res.status(404).json({ error: t('validation.notFound') });
  const words = await all('SELECT * FROM words WHERE lesson_id = ? ORDER BY id', id);
  const progress = await progressMap(req.user?.id, words.map((word) => Number(word.id)));
  res.json({ ...lesson, words: words.map((word) => ({ ...word, progress: progress[Number(word.id)] || null })) });
}));

/** Instant dictionary search: both directions, umlaut/apostrophe tolerant. */
router.get('/words', safe(async (req, res) => {
  const conditions = [];
  const params = [];
  const search = String(req.query.search || '').trim().slice(0, 100);

  if (search) {
    const q1 = `%${fold(search)}%`;
    const q2 = `%${foldAe(search)}%`;
    conditions.push(`(german_fold LIKE ? OR german_fold_ae LIKE ? OR uzbek_fold LIKE ?
      OR german_fold LIKE ? OR german_fold_ae LIKE ?)`);
    params.push(q1, q2, q1, q2, q1);
  }
  if (req.query.level) {
    conditions.push('level_id IN (SELECT id FROM levels WHERE slug = ?)');
    params.push(String(req.query.level).slice(0, 40));
  }
  if (req.query.lesson_id || req.query.lesson) {
    conditions.push('lesson_id = ?');
    params.push(num(req.query.lesson_id || req.query.lesson));
  }
  if (req.query.kind) {
    conditions.push('kind = ?');
    params.push(String(req.query.kind).slice(0, 20));
  }
  if (req.query.article) {
    conditions.push('article = ?');
    params.push(String(req.query.article).slice(0, 3).toLowerCase());
  }
  if (req.query.letter) {
    const letter = String(req.query.letter).slice(0, 1).toUpperCase().replace(/[^A-ZÄÖÜ]/g, '');
    if (letter) {
      conditions.push('(lemma LIKE ? OR lemma LIKE ? OR lemma LIKE ?)');
      params.push(`${letter}%`, `${letter.toLowerCase()}%`, `${letter.normalize('NFD').replace(/[\u0300-\u036f]/g, '')}%`);
    }
  }
  if (req.query.ids) {
    const ids = String(req.query.ids).split(',').map((v) => num(v)).filter(Boolean).slice(0, 200);
    if (ids.length) {
      conditions.push(`id IN (${ids.map(() => '?').join(',')})`);
      params.push(...ids);
    }
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const total = Number((await get(`SELECT COUNT(*) AS total FROM words ${where}`, ...params))?.total || 0);
  const page = Math.max(1, num(req.query.page, 1));
  const limit = Math.min(100, Math.max(1, num(req.query.limit, 24)));
  let order = 'id ASC';
  if (req.query.sort === 'german') order = 'lemma COLLATE NOCASE ASC';
  if (req.query.sort === 'uzbek') order = 'uzbek COLLATE NOCASE ASC';
  if (req.query.direction === 'de-uz') order = 'lemma COLLATE NOCASE ASC';
  if (req.query.direction === 'uz-de') order = 'uzbek COLLATE NOCASE ASC';
  const rows = await all(`SELECT * FROM words ${where} ORDER BY ${order} LIMIT ? OFFSET ?`,
    ...params, limit, (page - 1) * limit);
  const progress = await progressMap(req.user?.id, rows.map((row) => Number(row.id)));
  res.json({
    items: rows.map((row) => ({ ...row, progress: progress[Number(row.id)] || null })),
    total, page, pages: Math.max(1, Math.ceil(total / limit)), limit,
  });
}));

router.get('/words/daily', safe(async (_req, res) => {
  const total = await count('words');
  if (!total) return res.status(404).json({ error: t('validation.notFound') });
  const seed = Number.parseInt(crypto.createHash('sha256').update(dayKey()).digest('hex').slice(0, 8), 16);
  const row = await get('SELECT * FROM words ORDER BY id LIMIT 1 OFFSET ?', seed % total);
  res.json(row || null);
}));

router.get('/words/for-game', safe(async (req, res) => {
  const conditions = [];
  const params = [];
  if (req.query.level) { conditions.push('level_id IN (SELECT id FROM levels WHERE slug = ?)'); params.push(String(req.query.level).slice(0, 40)); }
  if (req.query.lesson_id || req.query.lesson) { conditions.push('lesson_id = ?'); params.push(num(req.query.lesson_id || req.query.lesson)); }
  if (req.query.kind) { conditions.push('kind = ?'); params.push(String(req.query.kind).slice(0, 20)); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  let rows;
  if (req.query.difficult === '1' && req.user) {
    rows = await all(`
      SELECT w.*, p.wrong_count, p.box FROM words w
      JOIN user_progress p ON p.word_id = w.id AND p.user_id = ?
      ${where ? `${where} AND` : 'WHERE'} (p.wrong_count > 0 OR p.status = 'learning')
      ORDER BY p.wrong_count DESC, p.box ASC LIMIT 60`, req.user.id, ...params);
  } else {
    rows = await all(`SELECT * FROM words ${where} ORDER BY RANDOM() LIMIT ?`, ...params, 60);
  }
  res.json(rows);
}));

router.get('/words/:id', safe(async (req, res) => {
  const row = await get('SELECT * FROM words WHERE id = ?', num(req.params.id));
  if (!row) return res.status(404).json({ error: t('validation.notFound') });
  const related = await all('SELECT * FROM words WHERE lesson_id = ? AND id != ? ORDER BY RANDOM() LIMIT 6', row.lesson_id, row.id);
  const progress = await progressMap(req.user?.id, [Number(row.id)]);
  res.json({ ...row, related, progress: progress[Number(row.id)] || null });
}));

router.get('/images', safe(async (req, res) => {
  res.json(await searchImage(req.query.query));
}));

router.post('/images/track', safe(async (req, res) => {
  await trackDownload(String(req.body?.id || '').slice(0, 120));
  res.json({ ok: true });
}));

router.get('/games/leaderboard', safe(async (req, res) => {
  const days = req.query.period === 'month' ? 30 : 7;
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const rows = await all(`
    SELECT u.id, u.name, u.username, COUNT(*) AS games, SUM(s.score) AS total
    FROM game_scores s JOIN users u ON u.id = s.user_id
    WHERE s.game = 'daily' AND s.created_at >= ? AND u.blocked = 0
    GROUP BY u.id ORDER BY total DESC, games DESC LIMIT 20`, since);
  res.json(rows);
}));

router.get('/games/daily-challenge', safe(async (_req, res) => {
  const day = dayKey();
  const ids = (await all('SELECT id FROM words ORDER BY id')).map((row) => Number(row.id));
  const picked = [];
  const used = new Set();
  for (let i = 0; i < Math.min(10, ids.length) * 4 && picked.length < Math.min(10, ids.length); i += 1) {
    const hash = crypto.createHash('sha256').update(`${day}:${i}:worthub`).digest('hex');
    const index = Number.parseInt(hash.slice(0, 8), 16) % ids.length;
    if (used.has(ids[index])) continue;
    used.add(ids[index]);
    picked.push(ids[index]);
  }
  const words = [];
  for (const id of picked) {
    const row = await get('SELECT id, german, lemma, article, uzbek, kind FROM words WHERE id = ?', id);
    if (row) words.push(row);
  }
  res.json({ day, words });
}));

module.exports = router;
