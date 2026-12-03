/** Public curriculum, reading/listening, exam and blog endpoints. */
const express = require('express');
const { all, get } = require('../db');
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
const levelSlug = (req) => String(req.query.level || '').slice(0, 20);

/** Public word detail by SEO slug (`lemma-<id>`); keeps old /words/:id intact. */
router.get('/words/slug/:slug', safe(async (req, res) => {
  const match = String(req.params.slug || '').match(/-(\d+)$/);
  const id = match ? Number(match[1]) : 0;
  const row = id ? await get('SELECT * FROM words WHERE id = ?', id) : null;
  if (!row) return res.status(404).json({ error: t('validation.notFound') });
  const related = await all('SELECT * FROM words WHERE lesson_id = ? AND id != ? ORDER BY RANDOM() LIMIT 6', row.lesson_id, row.id);
  res.json({ ...row, related });
}));

function publicQuestions(raw) {
  const rows = parse(raw, []);
  return Array.isArray(rows) ? rows.map((row) => ({
    type: row.type, prompt: row.prompt, options: row.options || row.data?.options || [],
    statement: row.statement || row.data?.statement || '', items: row.data?.items || [],
    left: row.data?.left || [], right: row.data?.right || [], hint: row.data?.hint || '',
    sentence: row.data?.sentence || '', explanation: row.explanation || '',
  })) : [];
}

// ---------------------------------------------------------------------------
// Grammar
// ---------------------------------------------------------------------------
router.get('/grammar', safe(async (req, res) => {
  const conditions = ["g.status = 'published'"];
  const params = [];
  if (req.query.level) { conditions.push('l.slug = ?'); params.push(levelSlug(req)); }
  const rows = await all(`SELECT g.id, g.slug, g.title, g.summary, g.level_id, g.sort_order,
      l.slug AS level_slug, l.title AS level_title,
      (SELECT COUNT(*) FROM exercises e WHERE e.grammar_lesson_id = g.id AND e.status = 'published') AS exercise_count
    FROM grammar_lessons g JOIN levels l ON l.id = g.level_id
    WHERE ${conditions.join(' AND ')} ORDER BY l.sort_order, g.sort_order, g.id`, ...params);
  res.json(rows.map((row) => ({ ...row, exercise_count: Number(row.exercise_count) })));
}));

router.get('/grammar/:slug', safe(async (req, res) => {
  const lesson = await get(`SELECT g.*, l.slug AS level_slug, l.title AS level_title,
      l.description AS level_description
    FROM grammar_lessons g JOIN levels l ON l.id = g.level_id
    WHERE g.slug = ? AND g.status = 'published'`, String(req.params.slug).slice(0, 80));
  if (!lesson) return res.status(404).json({ error: t('validation.notFound') });
  const exercises = await all(`SELECT id, type, prompt, data_json, answer_json, explanation_uz, topic, sort_order
    FROM exercises WHERE grammar_lesson_id = ? AND status = 'published' ORDER BY sort_order, id`, lesson.id);
  const siblings = await all(`SELECT slug, title FROM grammar_lessons
    WHERE level_id = ? AND status = 'published' AND id != ? ORDER BY sort_order LIMIT 6`, lesson.level_id, lesson.id);
  res.json({
    ...lesson,
    sections: parse(lesson.sections_json, []),
    tips: parse(lesson.tips_json, []),
    mistakes: parse(lesson.mistakes_json, []),
    exercises: exercises.map((row) => ({
      ...row,
      data: parse(row.data_json, {}),
      answer: parse(row.answer_json, null),
    })),
    siblings,
  });
}));

// ---------------------------------------------------------------------------
// Reading & listening
// ---------------------------------------------------------------------------
router.get('/reading', safe(async (req, res) => {
  const conditions = ["r.status = 'published'"];
  const params = [];
  if (req.query.level) { conditions.push('l.slug = ?'); params.push(levelSlug(req)); }
  const rows = await all(`SELECT r.id, r.slug, r.title, r.minutes, r.level_id, r.created_at,
      l.slug AS level_slug, l.title AS level_title,
      (SELECT COUNT(*) FROM reading_texts x WHERE x.id = r.id) AS item_count
    FROM reading_texts r LEFT JOIN levels l ON l.id = r.level_id
    WHERE ${conditions.join(' AND ')} ORDER BY l.sort_order, r.id`, ...params);
  res.json(rows);
}));

router.get('/reading/:slug', safe(async (req, res) => {
  const row = await get(`SELECT r.*, l.slug AS level_slug, l.title AS level_title FROM reading_texts r
    LEFT JOIN levels l ON l.id = r.level_id WHERE r.slug = ? AND r.status = 'published'`,
  String(req.params.slug).slice(0, 100));
  if (!row) return res.status(404).json({ error: t('validation.notFound') });
  res.json({
    ...row,
    glossary: parse(row.glossary_json, []),
    questions: parse(row.questions_json, []),
  });
}));

router.get('/listening', safe(async (req, res) => {
  const conditions = ["i.status = 'published'"];
  const params = [];
  if (req.query.level) { conditions.push('l.slug = ?'); params.push(levelSlug(req)); }
  const rows = await all(`SELECT i.id, i.slug, i.title, i.voice, i.speed, i.level_id,
      l.slug AS level_slug, l.title AS level_title
    FROM listening_items i LEFT JOIN levels l ON l.id = i.level_id
    WHERE ${conditions.join(' AND ')} ORDER BY l.sort_order, i.id`, ...params);
  res.json(rows);
}));

router.get('/listening/:slug', safe(async (req, res) => {
  const row = await get(`SELECT i.*, l.slug AS level_slug, l.title AS level_title FROM listening_items i
    LEFT JOIN levels l ON l.id = i.level_id WHERE i.slug = ? AND i.status = 'published'`,
  String(req.params.slug).slice(0, 100));
  if (!row) return res.status(404).json({ error: t('validation.notFound') });
  res.json({
    ...row,
    glossary: parse(row.glossary_json, []),
    questions: parse(row.questions_json, []),
  });
}));

// ---------------------------------------------------------------------------
// Exam families & sample tests
// ---------------------------------------------------------------------------
router.get('/exams', safe(async (_req, res) => {
  const families = await all("SELECT * FROM exam_families WHERE status = 'published' ORDER BY sort_order, id");
  const counts = await all(`SELECT family_id, COUNT(*) AS total FROM tests
    WHERE status = 'published' AND family_id IS NOT NULL GROUP BY family_id`);
  const countMap = Object.fromEntries(counts.map((row) => [Number(row.family_id), Number(row.total)]));
  res.json(families.map((row) => ({
    ...row,
    levels: parse(row.levels_json, []),
    parts: parse(row.parts_json, []),
    test_count: countMap[Number(row.id)] || 0,
  })));
}));

router.get('/exams/:slug', safe(async (req, res) => {
  const family = await get("SELECT * FROM exam_families WHERE slug = ? AND status = 'published'",
    String(req.params.slug).slice(0, 40));
  if (!family) return res.status(404).json({ error: t('validation.notFound') });
  const tests = await all(`SELECT t.id, t.slug, t.title, t.kind, t.duration_minutes, t.pass_score,
      l.slug AS level_slug, l.title AS level_title,
      (SELECT COUNT(*) FROM test_parts p WHERE p.test_id = t.id) AS part_count,
      (SELECT COUNT(*) FROM questions q JOIN test_parts p ON p.id = q.part_id WHERE p.test_id = t.id) AS question_count
    FROM tests t LEFT JOIN levels l ON l.id = t.level_id
    WHERE t.family_id = ? AND t.status = 'published' ORDER BY l.sort_order, t.id`, family.id);
  res.json({
    ...family,
    levels: parse(family.levels_json, []),
    parts: parse(family.parts_json, []),
    tests,
  });
}));

router.get('/tests', safe(async (req, res) => {
  const conditions = ["t.status = 'published'"];
  const params = [];
  if (req.query.level) { conditions.push('l.slug = ?'); params.push(levelSlug(req)); }
  if (req.query.kind) { conditions.push('t.kind = ?'); params.push(String(req.query.kind).slice(0, 20)); }
  if (req.query.family) { conditions.push('f.slug = ?'); params.push(String(req.query.family).slice(0, 40)); }
  const rows = await all(`SELECT t.id, t.slug, t.title, t.kind, t.description, t.duration_minutes, t.pass_score,
      t.level_id, t.family_id, l.slug AS level_slug, l.title AS level_title,
      f.slug AS family_slug, f.name AS family_name,
      (SELECT COUNT(*) FROM test_parts p WHERE p.test_id = t.id) AS part_count,
      (SELECT COUNT(*) FROM questions q JOIN test_parts p ON p.id = q.part_id WHERE p.test_id = t.id) AS question_count
    FROM tests t LEFT JOIN levels l ON l.id = t.level_id LEFT JOIN exam_families f ON f.id = t.family_id
    WHERE ${conditions.join(' AND ')} ORDER BY l.sort_order, f.sort_order, t.id`, ...params);
  res.json(rows);
}));

router.get('/tests/:slug', safe(async (req, res) => {
  const test = await get(`SELECT t.*, l.slug AS level_slug, l.title AS level_title,
      f.slug AS family_slug, f.name AS family_name, f.disclaimer
    FROM tests t LEFT JOIN levels l ON l.id = t.level_id LEFT JOIN exam_families f ON f.id = t.family_id
    WHERE t.slug = ? AND t.status = 'published'`, String(req.params.slug).slice(0, 100));
  if (!test) return res.status(404).json({ error: t('validation.notFound') });
  const parts = await all('SELECT * FROM test_parts WHERE test_id = ? ORDER BY sort_order, id', test.id);
  const result = [];
  for (const part of parts) {
    const questions = await all('SELECT id, type, prompt, data_json, points, sort_order, skill, topic FROM questions WHERE part_id = ? ORDER BY sort_order, id', part.id);
    result.push({
      ...part,
      questions: questions.map((row) => ({
        id: Number(row.id), type: row.type, prompt: row.prompt, data: parse(row.data_json, {}),
        points: Number(row.points), skill: row.skill, topic: row.topic,
      })),
    });
  }
  res.json({ ...test, config: parse(test.config_json, {}), parts: result, question_count: result.reduce((sum, part) => sum + part.questions.length, 0) });
}));

// ---------------------------------------------------------------------------
// Roadmap & blog
// ---------------------------------------------------------------------------
router.get('/roadmap', safe(async (req, res) => {
  const levels = await all(`SELECT l.*,
      (SELECT COUNT(*) FROM lessons ls WHERE ls.level_id = l.id) AS lesson_count,
      (SELECT COUNT(*) FROM words w WHERE w.level_id = l.id) AS word_count,
      (SELECT COUNT(*) FROM grammar_lessons g WHERE g.level_id = l.id AND g.status = 'published') AS grammar_count,
      (SELECT COUNT(*) FROM tests t WHERE t.level_id = l.id AND t.kind = 'level' AND t.status = 'published') AS level_tests,
      (SELECT COUNT(*) FROM certificates c WHERE c.level_id = l.id AND c.user_id = ? AND c.revoked = 0) AS certificates
    FROM levels l ORDER BY l.sort_order, l.id`, req.user?.id || 0);
  let learned = {};
  if (req.user) {
    const rows = await all(`SELECT w.level_id, COUNT(*) AS total FROM user_progress p JOIN words w ON w.id = p.word_id
      WHERE p.user_id = ? AND p.status = 'known' GROUP BY w.level_id`, req.user.id);
    learned = Object.fromEntries(rows.map((row) => [Number(row.level_id), Number(row.total)]));
  }
  const mapped = levels.map((level, index) => {
    const total = Number(level.word_count || 0);
    const known = learned[Number(level.id)] || 0;
    const percent = total ? Math.round((known / total) * 100) : 0;
    const unlocked = index === 0 || levels.slice(0, index).some((previous) => {
      const previousKnown = learned[Number(previous.id)] || 0;
      return previousKnown > 0 || Number(previous.certificates) > 0;
    }) || Number(level.certificates) > 0;
    return {
      ...level,
      lesson_count: Number(level.lesson_count),
      word_count: total,
      grammar_count: Number(level.grammar_count),
      level_tests: Number(level.level_tests),
      certificates: Number(level.certificates),
      learned_count: known,
      percent,
      unlocked,
      next_step: percent >= 70 ? 'Daraja testini topshiring' : 'Darslar va so‘zlarni davom ettiring',
    };
  });
  res.json(mapped);
}));

router.get('/blog', safe(async (_req, res) => {
  res.json(await all(`SELECT id, slug, title, description, tags_json, created_at, updated_at FROM blog_posts
    WHERE status = 'published' ORDER BY created_at DESC, id DESC`));
}));

router.get('/blog/:slug', safe(async (req, res) => {
  const row = await get("SELECT * FROM blog_posts WHERE slug = ? AND status = 'published'", String(req.params.slug).slice(0, 100));
  if (!row) return res.status(404).json({ error: t('validation.notFound') });
  res.json({ ...row, tags: parse(row.tags_json, []) });
}));

module.exports = router;
module.exports.publicQuestions = publicQuestions;
