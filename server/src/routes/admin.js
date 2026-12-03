/** Protected admin API: words, levels, users, security log and settings. */
const express = require('express');
const bcrypt = require('bcryptjs');
const config = require('../config');
const {
  all, get, run, count, getSettings, saveSettings, insertWords,
  withinLoginLimit, recordLoginAttempt, nowIso,
} = require('../db');
const { parseGerman } = require('../vocab');
const { t } = require('../i18n');
const {
  adminRequired, optionalAdmin, setAdminCookie, clearAdminCookie, hashIp, clientKey,
} = require('../security');
const {
  clean, validateLogin, validatePasswordChange, validateWord, validateLesson,
  validateLevel, validateSettings, rejectIfInvalid,
} = require('../validation');

const router = express.Router();
const safe = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const DUMMY_HASH = bcrypt.hashSync('worthub-unused-admin-password', 12);
const num = (value, fallback = 0) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const dbError = (res, error) => {
  const message = String(error?.message || '');
  if (message.includes('UNIQUE constraint failed')) return res.status(400).json({ error: t('validation.duplicate') });
  if (message.includes('FOREIGN KEY constraint failed')) return res.status(400).json({ error: t('validation.generic') });
  return res.status(500).json({ error: t('notify.saveError') });
};

async function logEvent(userId, name, req) {
  await run('INSERT INTO auth_events (user_id, event, ip_hash, user_agent) VALUES (?, ?, ?, ?)',
    userId || null, name, hashIp(req), String(req.get('user-agent') || '').slice(0, 300));
}

// ---------------------------------------------------------------------------
// Admin authentication — separate from the public user session
// ---------------------------------------------------------------------------
router.post('/login', safe(async (req, res) => {
  const check = validateLogin(req.body || {});
  if (rejectIfInvalid(res, check)) return;
  const { identifier, password } = check.value;
  const key = `admin:${clientKey(req)}`;
  if (!(await withinLoginLimit(key, config.login.windowMs, config.login.max))) {
    return res.status(429).json({ error: t('validation.rateLimited') });
  }
  await recordLoginAttempt(key);

  const admin = await get("SELECT * FROM users WHERE (username = ? OR email = ?) AND role = 'admin'", identifier, identifier);
  const now = Date.now();
  if (admin?.locked_until && admin.locked_until > now) {
    return res.status(423).json({ error: t('validation.locked', { minutes: Math.max(1, Math.ceil((admin.locked_until - now) / 60000)) }) });
  }
  const valid = await bcrypt.compare(password, admin?.password_hash || DUMMY_HASH);
  if (!admin || !valid || admin.blocked) {
    if (admin) {
      const attempts = Number(admin.failed_attempts || 0) + 1;
      if (attempts >= config.login.threshold) {
        await run('UPDATE users SET failed_attempts = 0, locked_until = ? WHERE id = ?', now + config.login.lockoutMs, admin.id);
      } else {
        await run('UPDATE users SET failed_attempts = ? WHERE id = ?', attempts, admin.id);
      }
    }
    await logEvent(admin?.id, 'failed_login', req);
    return res.status(401).json({ error: t('validation.loginFailed') });
  }
  await run('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?', admin.id);
  await logEvent(admin.id, 'login', req);
  setAdminCookie(res, admin);
  res.json({ id: admin.id, name: admin.name, username: admin.username, role: admin.role });
}));

// Session probe stays public so the panel can render its login form without a
// browser-visible 401; it returns null for guests.
router.get('/me', safe(optionalAdmin), (req, res) => res.json(req.admin || null));

// Everything below this line requires a valid admin JWT cookie with role=admin.
router.use(safe(adminRequired));

router.post('/logout', safe(async (req, res) => {
  await logEvent(req.admin.id, 'logout', req);
  clearAdminCookie(res);
  res.json({ message: t('notify.loggedOut') });
}));

router.post('/change-password', safe(async (req, res) => {
  const check = validatePasswordChange(req.body || {});
  if (rejectIfInvalid(res, check)) return;
  const row = await get('SELECT password_hash FROM users WHERE id = ?', req.admin.id);
  if (!(await bcrypt.compare(check.value.currentPassword, row.password_hash))) {
    return res.status(400).json({ error: t('validation.loginFailed') });
  }
  const hash = await bcrypt.hash(check.value.newPassword, 12);
  await run('UPDATE users SET password_hash = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?', hash, req.admin.id);
  res.json({ message: t('notify.passwordChanged') });
}));

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
router.get('/dashboard', safe(async (_req, res) => {
  const [
    wordsByLevel, totalUsers, gamesToday, onlineNow, registrations, mostFailed,
    totalWords, totalLessons, levelRows,
  ] = await Promise.all([
    all(`SELECT l.title, COUNT(w.id) AS total FROM levels l LEFT JOIN words w ON w.level_id = l.id GROUP BY l.id ORDER BY l.sort_order`),
    get("SELECT COUNT(*) AS total FROM users WHERE role = 'user'"),
    get("SELECT COUNT(*) AS total FROM game_scores WHERE date(created_at) = date('now')"),
    get("SELECT COUNT(*) AS total FROM presence WHERE last_seen_at >= datetime('now', '-2 minutes')"),
    all("SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS total FROM users WHERE role = 'user' AND created_at >= date('now', '-13 days') GROUP BY day ORDER BY day"),
    all(`SELECT w.id, w.german, w.uzbek, SUM(p.wrong_count) AS wrong FROM user_progress p
      JOIN words w ON w.id = p.word_id GROUP BY w.id ORDER BY wrong DESC LIMIT 8`),
    get('SELECT COUNT(*) AS total FROM words'),
    get('SELECT COUNT(*) AS total FROM lessons'),
    all('SELECT id, title, slug FROM levels ORDER BY sort_order'),
  ]);
  res.json({
    wordsByLevel,
    totalUsers: Number(totalUsers?.total || 0),
    gamesToday: Number(gamesToday?.total || 0),
    onlineNow: Number(onlineNow?.total || 0),
    registrations,
    mostFailed,
    totalWords: Number(totalWords?.total || 0),
    totalLessons: Number(totalLessons?.total || 0),
    levels: levelRows,
  });
}));

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------
router.get('/words', safe(async (req, res) => {
  const conditions = [];
  const params = [];
  if (req.query.search) { conditions.push('(german LIKE ? OR uzbek LIKE ? OR lemma LIKE ?)'); const q = `%${clean(req.query.search, 80)}%`; params.push(q, q, q); }
  if (req.query.level_id) { conditions.push('level_id = ?'); params.push(num(req.query.level_id)); }
  if (req.query.lesson_id) { conditions.push('lesson_id = ?'); params.push(num(req.query.lesson_id)); }
  if (req.query.kind) { conditions.push('kind = ?'); params.push(clean(req.query.kind, 20)); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = Math.max(1, num(req.query.page, 1));
  const limit = Math.min(100, Math.max(5, num(req.query.limit, 25)));
  const total = Number((await get(`SELECT COUNT(*) AS total FROM words ${where}`, ...params))?.total || 0);
  const rows = await all(`SELECT w.*, ls.title AS lesson_title, l.title AS level_title
    FROM words w LEFT JOIN lessons ls ON ls.id = w.lesson_id LEFT JOIN levels l ON l.id = w.level_id
    ${where} ORDER BY w.id DESC LIMIT ? OFFSET ?`, ...params, limit, (page - 1) * limit);
  res.json({ items: rows, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

router.post('/words', safe(async (req, res) => {
  const check = validateWord(req.body || {});
  if (rejectIfInvalid(res, check)) return;
  const v = check.value;
  const parsed = parseGerman(v.german);
  try {
    const info = await run(`INSERT INTO words
      (lesson_id, level_id, german, lemma, article, plural_ending, kind, uzbek, example_de, example_uz, image_query, german_fold, german_fold_ae, uzbek_fold)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    v.lesson_id, v.level_id, v.german, parsed.lemma, parsed.article, parsed.pluralEnding,
    v.kind, v.uzbek, v.example_de, v.example_uz, v.image_query || parsed.imageQuery,
    parsed.germanFold, parsed.germanFoldAe, require('../vocab').fold(v.uzbek));
    res.status(201).json({ id: Number(info.lastInsertRowid), message: t('notify.saved') });
  } catch (error) { dbError(res, error); }
}));

router.put('/words/:id', safe(async (req, res) => {
  const id = num(req.params.id);
  if (!(await get('SELECT id FROM words WHERE id = ?', id))) return res.status(404).json({ error: t('validation.notFound') });
  const check = validateWord(req.body || {});
  if (rejectIfInvalid(res, check)) return;
  const v = check.value;
  const parsed = parseGerman(v.german);
  try {
    await run(`UPDATE words SET lesson_id = ?, level_id = ?, german = ?, lemma = ?, article = ?, plural_ending = ?,
      kind = ?, uzbek = ?, example_de = ?, example_uz = ?, image_query = ?, german_fold = ?, german_fold_ae = ?, uzbek_fold = ?
      WHERE id = ?`,
    v.lesson_id, v.level_id, v.german, parsed.lemma, parsed.article, parsed.pluralEnding, v.kind,
    v.uzbek, v.example_de, v.example_uz, v.image_query || parsed.imageQuery,
    parsed.germanFold, parsed.germanFoldAe, require('../vocab').fold(v.uzbek), id);
    res.json({ message: t('notify.saved') });
  } catch (error) { dbError(res, error); }
}));

router.delete('/words/:id', safe(async (req, res) => {
  const info = await run('DELETE FROM words WHERE id = ?', num(req.params.id));
  if (!info.changes) return res.status(404).json({ error: t('validation.notFound') });
  res.json({ message: t('notify.deleted') });
}));

router.post('/words/bulk', safe(async (req, res) => {
  const rows = Array.isArray(req.body?.words) ? req.body.words.slice(0, 2000) : [];
  if (!rows.length) return res.status(400).json({ error: t('validation.generic') });
  const prepared = rows
    .filter((row) => row?.german && row?.uzbek)
    .map((row) => ({
      ...row,
      level_id: num(row.level_id),
      lesson_id: row.lesson_id ? num(row.lesson_id) : null,
    }))
    .filter((row) => row.level_id);
  if (!prepared.length) return res.status(400).json({ error: t('validation.generic') });
  const summary = await insertWords(prepared);
  res.status(201).json({ ...summary, message: `${summary.inserted} ta qo‘shildi, ${summary.skipped} ta takror o‘tkazib yuborildi` });
}));

router.post('/words/bulk-delete', safe(async (req, res) => {
  const ids = (Array.isArray(req.body?.ids) ? req.body.ids : []).map(num).filter(Boolean).slice(0, 500);
  if (!ids.length) return res.status(400).json({ error: t('validation.generic') });
  await clientBatchDelete(ids);
  res.json({ message: `${ids.length} ta so‘z o‘chirildi` });
}));

async function clientBatchDelete(ids) {
  const { client } = require('../db');
  await client.batch(ids.map((id) => ({ sql: 'DELETE FROM words WHERE id = ?', args: [id] })), 'write');
}

// ---------------------------------------------------------------------------
// Levels and lessons
// ---------------------------------------------------------------------------
router.get('/levels', safe(async (_req, res) => {
  res.json(await all(`SELECT l.*, (SELECT COUNT(*) FROM words w WHERE w.level_id = l.id) AS word_count,
    (SELECT COUNT(*) FROM lessons ls WHERE ls.level_id = l.id) AS lesson_count
    FROM levels l ORDER BY l.sort_order, l.id`));
}));

router.post('/levels', safe(async (req, res) => {
  const check = validateLevel(req.body || {});
  if (rejectIfInvalid(res, check)) return;
  const v = check.value;
  try {
    const info = await run('INSERT INTO levels (slug, title, description, sort_order, image_query) VALUES (?, ?, ?, ?, ?)',
      v.slug, v.title, v.description, v.sort_order, v.image_query);
    res.status(201).json({ id: Number(info.lastInsertRowid), message: t('notify.saved') });
  } catch (error) { dbError(res, error); }
}));

router.put('/levels/:id', safe(async (req, res) => {
  const id = num(req.params.id);
  if (!(await get('SELECT id FROM levels WHERE id = ?', id))) return res.status(404).json({ error: t('validation.notFound') });
  const check = validateLevel(req.body || {});
  if (rejectIfInvalid(res, check)) return;
  const v = check.value;
  try {
    await run('UPDATE levels SET slug = ?, title = ?, description = ?, sort_order = ?, image_query = ? WHERE id = ?',
      v.slug, v.title, v.description, v.sort_order, v.image_query, id);
    res.json({ message: t('notify.saved') });
  } catch (error) { dbError(res, error); }
}));

router.delete('/levels/:id', safe(async (req, res) => {
  const info = await run('DELETE FROM levels WHERE id = ?', num(req.params.id));
  if (!info.changes) return res.status(404).json({ error: t('validation.notFound') });
  res.json({ message: t('notify.deleted') });
}));

router.get('/lessons', safe(async (req, res) => {
  const where = req.query.level_id ? 'WHERE level_id = ?' : '';
  const rows = await all(`SELECT ls.*, l.title AS level_title,
    (SELECT COUNT(*) FROM words w WHERE w.lesson_id = ls.id) AS word_count
    FROM lessons ls JOIN levels l ON l.id = ls.level_id ${where}
    ORDER BY ls.level_id, ls.sort_order, ls.number`, ...(req.query.level_id ? [num(req.query.level_id)] : []));
  res.json(rows);
}));

router.post('/lessons', safe(async (req, res) => {
  const check = validateLesson(req.body || {});
  if (rejectIfInvalid(res, check)) return;
  const v = check.value;
  try {
    const info = await run('INSERT INTO lessons (level_id, number, title, sort_order) VALUES (?, ?, ?, ?)',
      v.level_id, v.number, v.title, v.sort_order);
    res.status(201).json({ id: Number(info.lastInsertRowid), message: t('notify.saved') });
  } catch (error) { dbError(res, error); }
}));

router.put('/lessons/:id', safe(async (req, res) => {
  const id = num(req.params.id);
  if (!(await get('SELECT id FROM lessons WHERE id = ?', id))) return res.status(404).json({ error: t('validation.notFound') });
  const check = validateLesson(req.body || {});
  if (rejectIfInvalid(res, check)) return;
  const v = check.value;
  try {
    await run('UPDATE lessons SET level_id = ?, number = ?, title = ?, sort_order = ? WHERE id = ?',
      v.level_id, v.number, v.title, v.sort_order, id);
    res.json({ message: t('notify.saved') });
  } catch (error) { dbError(res, error); }
}));

router.delete('/lessons/:id', safe(async (req, res) => {
  const info = await run('DELETE FROM lessons WHERE id = ?', num(req.params.id));
  if (!info.changes) return res.status(404).json({ error: t('validation.notFound') });
  res.json({ message: t('notify.deleted') });
}));

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------
router.get('/users', safe(async (req, res) => {
  const conditions = [];
  const params = [];
  if (req.query.search) { conditions.push('(name LIKE ? OR username LIKE ? OR email LIKE ?)'); const q = `%${clean(req.query.search, 80)}%`; params.push(q, q, q); }
  if (req.query.role) { conditions.push('role = ?'); params.push(clean(req.query.role, 10)); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = Math.max(1, num(req.query.page, 1));
  const limit = Math.min(100, Math.max(5, num(req.query.limit, 25)));
  const total = Number((await get(`SELECT COUNT(*) AS total FROM users ${where}`, ...params))?.total || 0);
  const rows = await all(`SELECT u.id, u.name, u.username, u.email, u.role, u.blocked, u.created_at,
    s.xp, s.words_learned, s.streak_days,
    (SELECT last_seen_at FROM presence p WHERE p.user_id = u.id) AS last_seen
    FROM users u LEFT JOIN user_stats s ON s.user_id = u.id ${where}
    ORDER BY u.id DESC LIMIT ? OFFSET ?`, ...params, limit, (page - 1) * limit);
  res.json({ items: rows, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

router.patch('/users/:id', safe(async (req, res) => {
  const id = num(req.params.id);
  const user = await get('SELECT id, role FROM users WHERE id = ?', id);
  if (!user) return res.status(404).json({ error: t('validation.notFound') });
  if (req.body?.blocked !== undefined) {
    await run('UPDATE users SET blocked = ? WHERE id = ?', req.body.blocked ? 1 : 0, id);
    return res.json({ message: t('notify.blockUpdated') });
  }
  if (req.body?.role && ['user', 'admin'].includes(req.body.role)) {
    if (id === req.admin.id && req.body.role !== 'admin') return res.status(400).json({ error: t('validation.generic') });
    await run('UPDATE users SET role = ? WHERE id = ?', req.body.role, id);
    return res.json({ message: t('notify.roleUpdated') });
  }
  res.status(400).json({ error: t('validation.generic') });
}));

router.post('/users/:id/reset-progress', safe(async (req, res) => {
  const id = num(req.params.id);
  if (!(await get('SELECT id FROM users WHERE id = ?', id))) return res.status(404).json({ error: t('validation.notFound') });
  const { client } = require('../db');
  await client.batch(['user_progress', 'game_scores', 'daily_results', 'favorites'].map((table) => ({
    sql: `DELETE FROM ${table} WHERE user_id = ?`, args: [id],
  })), 'write');
  await run('UPDATE user_stats SET xp = 0, level = 1, words_learned = 0 WHERE user_id = ?', id);
  res.json({ message: t('notify.progressReset') });
}));

router.delete('/users/:id', safe(async (req, res) => {
  const id = num(req.params.id);
  if (id === req.admin.id) return res.status(400).json({ error: t('validation.generic') });
  const info = await run('DELETE FROM users WHERE id = ?', id);
  if (!info.changes) return res.status(404).json({ error: t('validation.notFound') });
  res.json({ message: t('notify.deleted') });
}));

// ---------------------------------------------------------------------------
// Login/logout log and live presence
// ---------------------------------------------------------------------------
router.get('/events', safe(async (req, res) => {
  const conditions = [];
  const params = [];
  if (req.query.event) { conditions.push('e.event = ?'); params.push(clean(req.query.event, 20)); }
  if (req.query.search) {
    conditions.push('(u.name LIKE ? OR u.username LIKE ? OR e.ip_hash LIKE ?)');
    const q = `%${clean(req.query.search, 80)}%`;
    params.push(q, q, q);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = Math.max(1, num(req.query.page, 1));
  const limit = Math.min(100, Math.max(5, num(req.query.limit, 25)));
  const total = Number((await get(`SELECT COUNT(*) AS total FROM auth_events e LEFT JOIN users u ON u.id = e.user_id ${where}`, ...params))?.total || 0);
  const rows = await all(`SELECT e.*, u.name, u.username FROM auth_events e LEFT JOIN users u ON u.id = e.user_id
    ${where} ORDER BY e.id DESC LIMIT ? OFFSET ?`, ...params, limit, (page - 1) * limit);
  res.json({ items: rows, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

router.get('/events/export', safe(async (req, res) => {
  const rows = await all(`SELECT e.id, e.event, e.ip_hash, e.user_agent, e.created_at, u.name, u.username
    FROM auth_events e LEFT JOIN users u ON u.id = e.user_id ORDER BY e.id DESC LIMIT 5000`);
  const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const csv = ['ID,Foydalanuvchi,Login,Hodisa,Vaqt,IP (hash),Qurilma',
    ...rows.map((row) => [row.id, row.username || '', row.name || '', row.event, row.created_at, row.ip_hash, row.user_agent].map(escape).join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="worthub-login-log.csv"');
  res.send(`\uFEFF${csv}`);
}));

router.get('/presence', safe(async (_req, res) => {
  res.json(await all(`SELECT u.id, u.name, u.username, u.role, p.last_seen_at FROM presence p
    JOIN users u ON u.id = p.user_id WHERE p.last_seen_at >= datetime('now', '-2 minutes')
    ORDER BY p.last_seen_at DESC`));
}));

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
router.get('/settings', safe(async (_req, res) => res.json(await getSettings())));
router.put('/settings', safe(async (req, res) => {
  const check = validateSettings(req.body || {});
  if (rejectIfInvalid(res, check)) return;
  res.json({ ...(await saveSettings(check.value)), message: t('notify.saved') });
}));

module.exports = router;
