/** Authenticated AI practice endpoints: chat, writing, tutor, word lookup, reading. */
const express = require('express');
const ai = require('../ai');
const { all, get, run } = require('../db');
const { requireUser } = require('../security');
const { t } = require('../i18n');
const { fold } = require('../vocab');

const router = express.Router();
const safe = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const num = (value, fallback = 0) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const parse = (value, fallback) => {
  try { return JSON.parse(value); } catch { return fallback; }
};

function level(value) {
  const raw = String(value || 'A1.1').toUpperCase().replace(',', '.');
  return /^(A1|A2|B1|B2|C1)(\.[12])?$/.test(raw) ? raw : 'A1.1';
}

router.post('/ai/chat', requireUser, safe(async (req, res) => {
  const result = await ai.chat({
    user: req.user,
    level: level(req.body?.level),
    scenario: String(req.body?.scenario || '').slice(0, 80),
    examMode: String(req.body?.exam_mode || '').slice(0, 60),
    messages: req.body?.messages,
    sessionId: req.body?.session_id ? num(req.body.session_id) : null,
  });
  if (!result.ok) return res.status(result.code === 'disabled' ? 503 : 429).json(result);
  res.json(result);
}));

router.post('/ai/writing', requireUser, safe(async (req, res) => {
  const result = await ai.writing({
    user: req.user,
    level: level(req.body?.level),
    task: req.body?.task || {},
    text: req.body?.text,
  });
  if (!result.ok) return res.status(result.code === 'disabled' ? 503 : result.code === 'moderation' ? 400 : 429).json(result);
  res.json(result);
}));

router.post('/ai/tutor', requireUser, safe(async (req, res) => {
  const result = await ai.tutor({
    user: req.user,
    level: level(req.body?.level),
    question: req.body?.question,
    context: req.body?.context,
  });
  if (!result.ok) return res.status(result.code === 'disabled' ? 503 : 429).json(result);
  res.json(result);
}));

router.post('/ai/word', requireUser, safe(async (req, res) => {
  const result = await ai.defineWord({ user: req.user, level: level(req.body?.level), word: req.body?.word });
  if (!result.ok) return res.status(result.code === 'disabled' ? 503 : 429).json(result);
  res.json(result);
}));

router.post('/ai/reading', requireUser, safe(async (req, res) => {
  const result = await ai.generateReading({ user: req.user, level: level(req.body?.level), topic: req.body?.topic });
  if (!result.ok) return res.status(result.code === 'disabled' ? 503 : 429).json(result);
  const settings = await require('../db').getSettings();
  const slug = `ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const status = settings.ai_auto_publish ? 'published' : 'draft';
  const info = await run(`INSERT INTO reading_texts
    (level_id, slug, title, body_de, glossary_json, questions_json, source, status, ai_generated, minutes)
    VALUES ((SELECT id FROM levels WHERE title = ? LIMIT 1), ?, ?, ?, ?, ?, 'ai', ?, 1, 4)`,
  level(req.body?.level), slug, String(result.title || 'AI matni').slice(0, 160),
  String(result.body_de || '').slice(0, 12000), JSON.stringify(result.glossary || []),
  JSON.stringify(result.questions || []), status);
  res.json({
    ...result,
    saved: true,
    reading_id: Number(info.lastInsertRowid),
    slug,
    status,
    review_note: status === 'draft' ? 'Matn ko‘rib chiqish navbatiga qo‘shildi.' : 'Matn darhol e’lon qilindi.',
  });
}));

router.get('/me/ai/sessions', requireUser, safe(async (req, res) => {
  const kind = req.query.kind === 'writing' ? 'writing' : req.query.kind === 'all' ? null : 'chat';
  const rows = await all(`SELECT s.*,
      (SELECT COUNT(*) FROM ai_messages m WHERE m.session_id = s.id) AS message_count
    FROM ai_sessions s WHERE s.user_id = ? AND s.deleted_at IS NULL ${kind ? 'AND s.kind = ?' : ''}
    ORDER BY s.id DESC LIMIT 80`, ...(kind ? [req.user.id, kind] : [req.user.id]));
  res.json(rows);
}));

router.get('/me/ai/sessions/:id', requireUser, safe(async (req, res) => {
  const session = await get('SELECT * FROM ai_sessions WHERE id = ? AND user_id = ? AND deleted_at IS NULL',
    num(req.params.id), req.user.id);
  if (!session) return res.status(404).json({ error: t('validation.notFound') });
  const messages = await all('SELECT * FROM ai_messages WHERE session_id = ? ORDER BY id', session.id);
  res.json({
    ...session,
    messages: messages.map((row) => ({ ...row, feedback: parse(row.feedback_json, null) })),
  });
}));

router.delete('/me/ai/sessions/:id', requireUser, safe(async (req, res) => {
  const session = await get('SELECT id FROM ai_sessions WHERE id = ? AND user_id = ?', num(req.params.id), req.user.id);
  if (!session) return res.status(404).json({ error: t('validation.notFound') });
  await run("UPDATE ai_sessions SET deleted_at = datetime('now') WHERE id = ?", session.id);
  res.json({ ok: true, message: 'Suhbat o‘chirildi.' });
}));

router.post('/me/ai/sessions/:id/summary', requireUser, safe(async (req, res) => {
  const session = await get('SELECT * FROM ai_sessions WHERE id = ? AND user_id = ? AND deleted_at IS NULL',
    num(req.params.id), req.user.id);
  if (!session) return res.status(404).json({ error: t('validation.notFound') });
  const messages = await all('SELECT role, content, feedback_json FROM ai_messages WHERE session_id = ? ORDER BY id', session.id);
  const words = new Set();
  let corrections = 0;
  messages.forEach((message) => {
    const feedback = parse(message.feedback_json, null);
    if (feedback?.correction) corrections += 1;
    (feedback?.new_words || []).forEach((word) => { if (word?.de) words.add(`${word.de} — ${word.uz || ''}`); });
  });
  const userMessages = messages.filter((message) => message.role === 'user').length;
  const summary = [
    `Suhbatda ${userMessages} ta xabar yozdingiz.`,
    corrections ? `${corrections} ta tuzatish ko‘rsatildi; ularni qayta ko‘rib chiqing.` : 'Javoblaringizda jiddiy xato aniqlanmadi.',
    words.size ? `Yangi so‘zlar: ${[...words].slice(0, 8).join(', ')}.` : 'Yangi so‘zlarni suhbat davomida yig‘ib boring.',
    'Keyingi qadam: shu mavzuda 3 ta yangi gap tuzib, ovoz chiqarib ayting.',
  ].join(' ');
  await run('UPDATE ai_sessions SET summary = ? WHERE id = ?', summary, session.id);
  res.json({ summary, user_messages: userMessages, corrections, new_words: [...words] });
}));

/** One-tap SRS: attach an existing dictionary word to the learner's review queue. */
router.post('/me/srs/add', requireUser, safe(async (req, res) => {
  const term = String(req.body?.word || '').slice(0, 160);
  if (!term) return res.status(400).json({ error: 'So‘z bo‘sh.' });
  let row = await get('SELECT id, german, uzbek FROM words WHERE german_fold = ? OR german_fold_ae = ? LIMIT 1', fold(term), fold(term));
  if (!row) {
    const cleaned = fold(term.replace(/^(der|die|das)\s+/i, '').replace(/,.*$/, ''));
    row = await get('SELECT id, german, uzbek FROM words WHERE german_fold = ? OR german_fold_ae = ? LIMIT 1', cleaned, cleaned);
  }
  if (!row) return res.status(404).json({ error: 'Bu so‘z hozircha lug‘atda yo‘q. Uni qo‘lda qidirib ko‘ring.' });
  await run(`INSERT INTO user_progress (user_id, word_id, status, box, next_review_at, updated_at)
    VALUES (?, ?, 'learning', 1, datetime('now'), datetime('now'))
    ON CONFLICT(user_id, word_id) DO UPDATE SET status = 'learning',
      next_review_at = datetime('now'), updated_at = datetime('now')`,
  req.user.id, row.id);
  res.json({ ok: true, word: row, message: `${row.german} takrorlash ro‘yxatiga qo‘shildi.` });
}));

module.exports = router;
