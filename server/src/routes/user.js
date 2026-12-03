/** Registration, login/logout, presence and signed-in learner endpoints. */
const express = require('express');
const bcrypt = require('bcryptjs');
const config = require('../config');
const {
  all, get, run, nowIso, dayKey, withinLoginLimit, recordLoginAttempt,
} = require('../db');
const { t } = require('../i18n');
const {
  validateRegister, validateLogin, rejectIfInvalid,
} = require('../validation');
const {
  setUserCookie, clearUserCookie, requireUser, hashIp, clientKey,
} = require('../security');

const router = express.Router();
const safe = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const DUMMY_HASH = bcrypt.hashSync('worthub-unused-dummy-password', 12);
const num = (value, fallback = 0) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

async function event(userId, name, req) {
  await run('INSERT INTO auth_events (user_id, event, ip_hash, user_agent) VALUES (?, ?, ?, ?)',
    userId || null, name, hashIp(req), String(req.get('user-agent') || '').slice(0, 300));
}

async function touchActivity(userId) {
  const today = dayKey();
  const stats = await get('SELECT * FROM user_stats WHERE user_id = ?', userId);
  if (!stats) {
    await run('INSERT INTO user_stats (user_id, last_active_date, streak_days, longest_streak) VALUES (?, ?, 1, 1)', userId, today);
    return;
  }
  if (stats.last_active_date === today) return;
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  const streak = stats.last_active_date === yesterday ? Number(stats.streak_days || 0) + 1 : 1;
  await run('UPDATE user_stats SET streak_days = ?, longest_streak = MAX(longest_streak, ?), last_active_date = ? WHERE user_id = ?',
    streak, streak, today, userId);
}

async function profile(userId) {
  const user = await get('SELECT id, name, username, email, role, created_at FROM users WHERE id = ?', userId);
  const stats = await get('SELECT * FROM user_stats WHERE user_id = ?', userId) || {};
  return {
    user,
    stats: {
      ...stats,
      level: Math.floor(Number(stats.xp || 0) / 120) + 1,
      streak_days: Number(stats.streak_days || 0),
      xp: Number(stats.xp || 0),
      words_learned: Number(stats.words_learned || 0),
      daily_goal: Number(stats.daily_goal || 15),
    },
  };
}

async function award(userId, amount) {
  await run(`UPDATE user_stats SET xp = xp + ?, level = CAST((xp + ?) / 120 AS INTEGER) + 1 WHERE user_id = ?`,
    amount, amount, userId);
}

// ---------------------------------------------------------------------------
// Public auth endpoints
// ---------------------------------------------------------------------------
router.post('/auth/register', safe(async (req, res) => {
  const check = validateRegister(req.body || {});
  if (rejectIfInvalid(res, check)) return;
  const { name, username, email, password } = check.value;
  if (await get('SELECT id FROM users WHERE username = ? OR email = ?', username, email)) {
    return res.status(400).json({ error: t('validation.duplicate') });
  }
  const hash = await bcrypt.hash(password, 12);
  const info = await run('INSERT INTO users (name, username, email, password_hash) VALUES (?, ?, ?, ?)',
    name, username, email, hash);
  const id = Number(info.lastInsertRowid);
  await run('INSERT INTO user_stats (user_id, last_active_date, streak_days, longest_streak) VALUES (?, ?, 1, 1)', id, dayKey());
  await touchActivity(id);
  await event(id, 'register', req);
  setUserCookie(res, { id, role: 'user' });
  res.status(201).json({ ...(await profile(id)), message: t('notify.registered') });
}));

router.post('/auth/login', safe(async (req, res) => {
  const check = validateLogin(req.body || {});
  if (rejectIfInvalid(res, check)) return;
  const { identifier, password } = check.value;
  const key = clientKey(req);
  if (!(await withinLoginLimit(key, config.login.windowMs, config.login.max))) {
    return res.status(429).json({ error: t('validation.rateLimited') });
  }
  await recordLoginAttempt(key);

  const user = await get('SELECT * FROM users WHERE username = ? OR email = ?', identifier, identifier);
  const now = Date.now();
  if (user?.locked_until && user.locked_until > now) {
    return res.status(423).json({ error: t('validation.locked', { minutes: Math.max(1, Math.ceil((user.locked_until - now) / 60000)) }) });
  }
  if (user?.locked_until && user.locked_until <= now) {
    await run('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?', user.id);
  }
  if (!user || user.blocked) {
    await event(user?.id, 'failed_login', req);
    return res.status(401).json({ error: t('validation.loginFailed') });
  }
  const valid = await bcrypt.compare(password, user.password_hash || DUMMY_HASH);
  if (!valid) {
    const attempts = Number(user.failed_attempts || 0) + 1;
    if (attempts >= config.login.threshold) {
      await run('UPDATE users SET failed_attempts = 0, locked_until = ? WHERE id = ?', now + config.login.lockoutMs, user.id);
    } else {
      await run('UPDATE users SET failed_attempts = ? WHERE id = ?', attempts, user.id);
    }
    await event(user.id, 'failed_login', req);
    return res.status(401).json({ error: t('validation.loginFailed') });
  }

  await run('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?', user.id);
  await run('INSERT INTO presence (user_id, last_seen_at) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET last_seen_at = excluded.last_seen_at',
    user.id, nowIso());
  await touchActivity(user.id);
  await event(user.id, 'login', req);
  setUserCookie(res, user);
  res.json({ ...(await profile(user.id)), message: t('notify.loggedIn') });
}));

router.post('/auth/logout', safe(async (req, res) => {
  if (req.user) await event(req.user.id, 'logout', req);
  clearUserCookie(res);
  res.json({ message: t('notify.loggedOut') });
}));

router.get('/auth/me', safe(async (req, res) => {
  if (!req.user) return res.json({ user: null, stats: null });
  res.json(await profile(req.user.id));
}));

router.post('/auth/presence', requireUser, safe(async (req, res) => {
  await run('INSERT INTO presence (user_id, last_seen_at) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET last_seen_at = excluded.last_seen_at',
    req.user.id, nowIso());
  res.json({ ok: true });
}));

// ---------------------------------------------------------------------------
// Learner endpoints — all require a session
// ---------------------------------------------------------------------------
router.get('/me/progress', requireUser, safe(async (req, res) => {
  const rows = await all('SELECT * FROM user_progress WHERE user_id = ?', req.user.id);
  res.json(Object.fromEntries(rows.map((row) => [Number(row.word_id), row])));
}));

router.post('/me/progress', requireUser, safe(async (req, res) => {
  const wordId = num(req.body?.wordId ?? req.body?.word_id);
  const status = ['new', 'learning', 'known'].includes(req.body?.status) ? req.body.status : 'learning';
  if (!wordId || !(await get('SELECT id FROM words WHERE id = ?', wordId))) {
    return res.status(404).json({ error: t('validation.notFound') });
  }
  const correct = req.body?.correct === true ? 1 : 0;
  const box = status === 'known' ? 5 : status === 'learning' ? Math.min(4, Math.max(1, num(req.body?.box, 1))) : 0;
  const intervalDays = [0, 1, 2, 4, 7, 15][box] ?? 15;
  const next = new Date(Date.now() + intervalDays * 86400000).toISOString();
  await run(`INSERT INTO user_progress (user_id, word_id, status, box, next_review_at, correct_count, wrong_count, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, word_id) DO UPDATE SET
      status = excluded.status, box = excluded.box, next_review_at = excluded.next_review_at,
      correct_count = user_progress.correct_count + excluded.correct_count,
      wrong_count = user_progress.wrong_count + excluded.wrong_count, updated_at = excluded.updated_at`,
    req.user.id, wordId, status, box, next, correct, correct ? 0 : 1, nowIso());
  if (status === 'known') {
    const known = await countKnown(req.user.id);
    await run('UPDATE user_stats SET words_learned = ? WHERE user_id = ?', known, req.user.id);
    await award(req.user.id, 10);
  }
  res.json({ ok: true, status, box, next_review_at: next });
}));

async function countKnown(userId) {
  return Number((await get("SELECT COUNT(*) AS total FROM user_progress WHERE user_id = ? AND status = 'known'", userId))?.total || 0);
}

router.get('/me/review', requireUser, safe(async (req, res) => {
  const rows = await all(`
    SELECT w.*, p.box, p.status, p.next_review_at, p.correct_count, p.wrong_count
    FROM user_progress p JOIN words w ON w.id = p.word_id
    WHERE p.user_id = ? AND p.status != 'new'
      AND (p.next_review_at IS NULL OR p.next_review_at <= ?)
    ORDER BY p.box ASC, p.wrong_count DESC LIMIT 40`, req.user.id, nowIso());
  res.json({ items: rows, due: rows.length });
}));

router.get('/me/favorites', requireUser, safe(async (req, res) => {
  res.json(await all(`SELECT w.* FROM favorites f JOIN words w ON w.id = f.word_id
    WHERE f.user_id = ? ORDER BY f.created_at DESC`, req.user.id));
}));

router.post('/me/favorites/:wordId', requireUser, safe(async (req, res) => {
  const wordId = num(req.params.wordId);
  if (!(await get('SELECT id FROM words WHERE id = ?', wordId))) return res.status(404).json({ error: t('validation.notFound') });
  await run('INSERT OR IGNORE INTO favorites (user_id, word_id) VALUES (?, ?)', req.user.id, wordId);
  res.json({ ok: true, favorite: true });
}));

router.delete('/me/favorites/:wordId', requireUser, safe(async (req, res) => {
  await run('DELETE FROM favorites WHERE user_id = ? AND word_id = ?', req.user.id, num(req.params.wordId));
  res.json({ ok: true, favorite: false });
}));

router.post('/me/scores', requireUser, safe(async (req, res) => {
  const game = String(req.body?.game || '').slice(0, 40);
  const score = Math.max(0, Math.min(100000, num(req.body?.score)));
  const lessonId = req.body?.lessonId ? num(req.body.lessonId) : null;
  if (!game) return res.status(400).json({ error: t('validation.generic') });
  await run('INSERT INTO game_scores (user_id, game, score, lesson_id) VALUES (?, ?, ?, ?)', req.user.id, game, score, lessonId);
  await touchActivity(req.user.id);
  const reward = Math.max(5, Math.min(80, Math.round(score / 5) + 5));
  await award(req.user.id, reward);
  res.json({ ok: true, xp: reward });
}));

router.post('/me/goal', requireUser, safe(async (req, res) => {
  const dailyGoal = Math.min(100, Math.max(1, num(req.body?.dailyGoal, 15)));
  await run('UPDATE user_stats SET daily_goal = ? WHERE user_id = ?', dailyGoal, req.user.id);
  res.json({ ok: true, daily_goal: dailyGoal });
}));

router.get('/me/dashboard', requireUser, safe(async (req, res) => {
  const userProfile = await profile(req.user.id);
  const [weakest, scores, favorites, learnedDays, todayCount] = await Promise.all([
    all(`SELECT w.id, w.german, w.lemma, w.article, w.uzbek, p.wrong_count, p.box, p.status
      FROM user_progress p JOIN words w ON w.id = p.word_id
      WHERE p.user_id = ? AND p.wrong_count > 0 ORDER BY p.wrong_count DESC, p.box ASC LIMIT 10`, req.user.id),
    all(`SELECT game, MAX(score) AS best, COUNT(*) AS plays FROM game_scores
      WHERE user_id = ? GROUP BY game ORDER BY best DESC`, req.user.id),
    get('SELECT COUNT(*) AS total FROM favorites WHERE user_id = ?', req.user.id),
    all(`SELECT substr(updated_at, 1, 10) AS day, COUNT(*) AS total FROM user_progress
      WHERE user_id = ? AND status = 'known' AND updated_at >= date('now', '-13 days')
      GROUP BY day ORDER BY day`, req.user.id),
    get("SELECT COUNT(*) AS total FROM user_progress WHERE user_id = ? AND status = 'known' AND date(updated_at) = date('now')", req.user.id),
  ]);
  const badges = [
    { id: 'first', label: 'Ilk qadam', icon: 'sparkles', earned: userProfile.stats.words_learned >= 1 },
    { id: 'ten', label: '10 ta so‘z', icon: 'book', earned: userProfile.stats.words_learned >= 10 },
    { id: 'fifty', label: '50 ta so‘z', icon: 'award', earned: userProfile.stats.words_learned >= 50 },
    { id: 'streak7', label: '7 kunlik streak', icon: 'flame', earned: userProfile.stats.streak_days >= 7 },
    { id: 'master', label: 'Der-Die-Das ustasi', icon: 'crown', earned: scores.some((s) => s.game === 'article' && s.best >= 80) },
    { id: 'daily', label: 'Kunlik chaqiriq', icon: 'target', earned: scores.some((s) => s.game === 'daily') },
  ];
  res.json({
    ...userProfile,
    weakest,
    scores,
    badges,
    favorites: Number(favorites?.total || 0),
    todayCount: Number(todayCount?.total || 0),
    chart: learnedDays,
  });
}));

// ---------------------------------------------------------------------------
// Privacy: export/delete learning data and close the account
// ---------------------------------------------------------------------------
router.post('/me/delete-data', requireUser, safe(async (req, res) => {
  const userId = req.user.id;
  await run('DELETE FROM ai_messages WHERE session_id IN (SELECT id FROM ai_sessions WHERE user_id = ?)', userId);
  await run('DELETE FROM certificates WHERE user_id = ?', userId);
  await run('DELETE FROM attempt_questions WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id = ?)', userId);
  await run('DELETE FROM attempt_answers WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id = ?)', userId);
  await run('DELETE FROM attempts WHERE user_id = ?', userId);
  await run('DELETE FROM ai_sessions WHERE user_id = ?', userId);
  await run('DELETE FROM ai_usage WHERE user_id = ?', userId);
  await run('DELETE FROM game_scores WHERE user_id = ?', userId);
  await run('DELETE FROM daily_results WHERE user_id = ?', userId);
  await run('DELETE FROM favorites WHERE user_id = ?', userId);
  await run('DELETE FROM user_progress WHERE user_id = ?', userId);
  await run("UPDATE user_stats SET xp = 0, level = 1, words_learned = 0, streak_days = 0, longest_streak = 0, last_active_date = date('now') WHERE user_id = ?", userId);
  res.json({ ok: true, message: 'O‘quv natijalari, AI suhbatlari va sertifikatlar o‘chirildi.' });
}));

router.delete('/me/account', requireUser, safe(async (req, res) => {
  const userId = req.user.id;
  if (req.user.role === 'admin') return res.status(400).json({ error: 'Administrator hisobini bu yerda o‘chirib bo‘lmaydi.' });
  await run('DELETE FROM users WHERE id = ?', userId);
  clearUserCookie(res);
  res.json({ ok: true, message: 'Hisob va unga tegishli barcha ma’lumotlar o‘chirildi.' });
}));

module.exports = router;
