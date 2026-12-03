/** Practice-test engine: attempts, autosave, server-side grading and readiness. */
const express = require('express');
const crypto = require('node:crypto');
const {
  all, get, run, getSettings, dayKey,
} = require('../db');
const { fold } = require('../vocab');
const { t } = require('../i18n');
const { requireUser } = require('../security');

const router = express.Router();
const safe = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const num = (value, fallback = 0) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const parse = (value, fallback) => {
  try { return JSON.parse(value); } catch { return fallback; }
};
const clean = (value, max = 5000) => String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').trim().slice(0, max);
const wordCount = (text) => String(text || '').trim().split(/\s+/).filter(Boolean).length;

function sameText(a, b) {
  return fold(a) === fold(b);
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  return value === undefined || value === null || value === '' ? [] : [value];
}

function accepted(value, expected) {
  const targets = asArray(expected).map((item) => fold(item));
  if (Array.isArray(value)) return value.every((item) => targets.includes(fold(item)));
  return targets.includes(fold(value)) || targets.some((target) => fold(value).includes(target)) && fold(value).length > 0;
}

function gradeQuestion(question, rawAnswer) {
  const answer = parse(question.answer_json, null);
  const data = parse(question.data_json, {});
  const points = Math.max(1, Number(question.points || 1));
  const type = question.type;
  const value = rawAnswer?.answer ?? rawAnswer;
  let correct = false;
  let pointsEarned = 0;
  if (type === 'mcq') {
    correct = Number(value) === Number(answer);
    pointsEarned = correct ? points : 0;
  } else if (type === 'true_false') {
    correct = Boolean(value) === Boolean(answer) || String(value) === String(answer);
    pointsEarned = correct ? points : 0;
  } else if (type === 'gap_fill' || type === 'short_answer') {
    correct = accepted(value, answer);
    pointsEarned = correct ? points : 0;
  } else if (type === 'ordering') {
    const items = asArray(value).map(fold);
    const expected = asArray(answer).map(fold);
    correct = items.length === expected.length && items.every((item, index) => item === expected[index]);
    pointsEarned = correct ? points : 0;
  } else if (type === 'matching') {
    const expected = answer && typeof answer === 'object' ? answer : {};
    const supplied = value && typeof value === 'object' ? value : {};
    const keys = Object.keys(expected);
    const matched = keys.filter((key) => fold(supplied[key]) === fold(expected[key])).length;
    correct = keys.length > 0 && matched === keys.length;
    pointsEarned = keys.length ? Math.round((matched / keys.length) * points) : 0;
  } else if (type === 'error_spotting') {
    const expected = answer && typeof answer === 'object' ? answer : {};
    const supplied = value && typeof value === 'object' ? value : {};
    const indexOk = Number(supplied.index) === Number(expected.index);
    const correctionOk = !expected.correction || sameText(supplied.correction, expected.correction);
    correct = indexOk && correctionOk;
    pointsEarned = correct ? points : 0;
  } else if (type === 'writing') {
    const minWords = Number(data.min_words || answer?.min_words || 40);
    const count = wordCount(value);
    const ratio = minWords ? Math.min(1, count / minWords) : 1;
    pointsEarned = Math.round(ratio * points);
    correct = count >= minWords;
  } else if (type === 'speaking') {
    const checked = asArray(value?.checked || value);
    const minItems = Number(answer?.min_items || data.checklist?.length || 2);
    correct = checked.filter(Boolean).length >= minItems;
    pointsEarned = correct ? points : Math.round((checked.filter(Boolean).length / Math.max(1, minItems)) * points);
  } else {
    correct = sameText(value, answer);
    pointsEarned = correct ? points : 0;
  }
  return { correct, points: Math.min(points, Math.max(0, pointsEarned)) };
}

function estimateCefr(levelTitle, percent) {
  const base = String(levelTitle || 'A1').match(/^(A1|A2|B1|B2|C1)/i)?.[1]?.toUpperCase() || 'A1';
  const order = ['A1', 'A2', 'B1', 'B2', 'C1'];
  const index = order.indexOf(base);
  if (percent >= 85 && index < order.length - 1) return order[index + 1];
  if (percent >= 70) return base;
  if (percent >= 50) return order[Math.max(0, index - 1)] || base;
  return index > 0 ? order[index - 1] : 'A1';
}

/** Every finished practice/exam attempt feeds XP and the daily streak. */
async function rewardAttempt(userId, score, maxScore) {
  const percent = maxScore ? Math.round((score / maxScore) * 100) : 0;
  const xp = Math.max(5, Math.min(120, Math.round(percent / 5) + Math.round(score)));
  const today = dayKey();
  const stats = await get('SELECT * FROM user_stats WHERE user_id = ?', userId);
  if (!stats) {
    await run('INSERT INTO user_stats (user_id, last_active_date, streak_days, longest_streak, xp, level) VALUES (?, ?, 1, 1, ?, 1)',
      userId, today, xp);
    return xp;
  }
  if (stats.last_active_date !== today) {
    const yesterday = dayKey(new Date(Date.now() - 86400000));
    const streak = stats.last_active_date === yesterday ? Number(stats.streak_days || 0) + 1 : 1;
    await run('UPDATE user_stats SET streak_days = ?, longest_streak = MAX(longest_streak, ?) WHERE user_id = ?', streak, streak, userId);
  }
  await run(`UPDATE user_stats SET xp = xp + ?, level = CAST((xp + ?) / 120 AS INTEGER) + 1,
    last_active_date = ? WHERE user_id = ?`, xp, xp, today, userId);
  return xp;
}

async function saveSrsFromQuestion(userId, question, data) {
  for (const word of [data?.word, data?.german].filter(Boolean)) {
    const row = await get(`SELECT id FROM words WHERE german_fold = ? OR german_fold_ae = ? LIMIT 1`, fold(word), fold(word));
    if (row) {
      await run(`INSERT INTO user_progress (user_id, word_id, status, box, next_review_at, wrong_count, updated_at)
        VALUES (?, ?, 'learning', 1, datetime('now'), 1, datetime('now'))
        ON CONFLICT(user_id, word_id) DO UPDATE SET wrong_count = user_progress.wrong_count + 1,
          status = 'learning', updated_at = datetime('now')`,
      userId, row.id);
    }
  }
  void question;
}

async function loadAttempt(userId, attemptId) {
  return get(`SELECT a.*, t.title AS test_title, t.slug AS test_slug, t.kind, t.pass_score,
      l.title AS level_title, f.name AS family_name
    FROM attempts a JOIN tests t ON t.id = a.test_id LEFT JOIN levels l ON l.id = t.level_id
    LEFT JOIN exam_families f ON f.id = t.family_id WHERE a.id = ? AND a.user_id = ?`,
  attemptId, userId);
}

/** Fisher–Yates shuffle, so a test attempt gets its own stable question order. */
function shuffled(rows) {
  const copy = [...rows];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = crypto.randomInt(index + 1);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

/**
 * Every attempt keeps its randomized question order in attempt_questions.
 * Older in-progress attempts are backfilled unshuffled so saved answers stay valid.
 */
async function ensureAttemptQuestions(attempt) {
  const stored = await get('SELECT COUNT(*) AS total FROM attempt_questions WHERE attempt_id = ?', attempt.id);
  if (Number(stored?.total || 0) > 0) return;
  const parts = await all('SELECT * FROM test_parts WHERE test_id = ? ORDER BY sort_order, id', attempt.test_id);
  let order = 0;
  for (const part of parts) {
    const rows = await all('SELECT id FROM questions WHERE part_id = ? ORDER BY sort_order, id', part.id);
    for (const row of rows) {
      await run(`INSERT OR IGNORE INTO attempt_questions (attempt_id, question_id, part_id, sort_order)
        VALUES (?, ?, ?, ?)`, attempt.id, row.id, part.id, order);
      order += 1;
    }
  }
}

async function attemptParts(attempt) {
  await ensureAttemptQuestions(attempt);
  const parts = await all('SELECT * FROM test_parts WHERE test_id = ? ORDER BY sort_order, id', attempt.test_id);
  const result = [];
  for (const part of parts) {
    const questions = await all(`SELECT q.id, q.type, q.prompt, q.data_json, q.answer_json, q.explanation_uz,
        q.points, q.skill, q.topic
      FROM attempt_questions aq JOIN questions q ON q.id = aq.question_id
      WHERE aq.attempt_id = ? AND aq.part_id = ? ORDER BY aq.sort_order, q.id`, attempt.id, part.id);
    result.push({ ...part, questions });
  }
  return result;
}

router.get('/me/exam-readiness', requireUser, safe(async (req, res) => {
  const [attempts, certificates, due] = await Promise.all([
    all(`SELECT a.*, t.kind, t.pass_score, l.title AS level_title FROM attempts a
      JOIN tests t ON t.id = a.test_id LEFT JOIN levels l ON l.id = t.level_id
      WHERE a.user_id = ? AND a.submitted_at IS NOT NULL ORDER BY a.id DESC LIMIT 30`, req.user.id),
    get('SELECT COUNT(*) AS total FROM certificates WHERE user_id = ? AND revoked = 0', req.user.id),
    get(`SELECT COUNT(*) AS total FROM user_progress WHERE user_id = ? AND status != 'new'
      AND (next_review_at IS NULL OR next_review_at <= datetime('now'))`, req.user.id),
  ]);
  const bestLevel = attempts.find((row) => row.kind === 'level');
  const bestPractice = attempts.find((row) => row.kind === 'practice');
  const best = bestLevel || bestPractice;
  const percent = best && Number(best.max_score) ? Math.round((Number(best.score) / Number(best.max_score)) * 100) : 0;
  const value = Math.min(100, Math.round(percent * 0.8 + Math.min(20, attempts.length * 3)));
  res.json({
    value,
    label: !attempts.length ? 'Boshlanmagan' : value >= 80 ? 'Yaxshi tayyor' : value >= 60 ? 'O‘rtacha tayyor' : 'Mashq kerak',
    attempts: attempts.length,
    best_percent: percent,
    level: best?.level_title || '',
    certificates: Number(certificates?.total || 0),
    due_reviews: Number(due?.total || 0),
    note: 'Bu ko‘rsatkich faqat sizning mashq natijalaringizga asoslanadi. Imtihondan o‘tishga kafolat emas.',
    history: attempts.slice(0, 8),
  });
}));

router.post('/tests/:slug/start', requireUser, safe(async (req, res) => {
  const test = await get("SELECT * FROM tests WHERE slug = ? AND status = 'published'", String(req.params.slug).slice(0, 100));
  if (!test) return res.status(404).json({ error: t('validation.notFound') });
  const mode = req.body?.mode === 'exam' ? 'exam' : 'practice';
  const info = await run("INSERT INTO attempts (user_id, test_id, mode, status) VALUES (?, ?, ?, 'in_progress')",
    req.user.id, test.id, mode);
  const attemptId = Number(info.lastInsertRowid);
  const parts = await all('SELECT * FROM test_parts WHERE test_id = ? ORDER BY sort_order, id', test.id);
  const result = [];
  let order = 0;
  for (const part of parts) {
    const rows = await all(`SELECT id, type, prompt, data_json, points, skill, topic FROM questions
      WHERE part_id = ? ORDER BY sort_order, id`, part.id);
    const questions = shuffled(rows);
    for (const row of questions) {
      await run(`INSERT INTO attempt_questions (attempt_id, question_id, part_id, sort_order)
        VALUES (?, ?, ?, ?)`, attemptId, row.id, part.id, order);
      order += 1;
    }
    result.push({
      ...part,
      questions: questions.map((row) => ({
        id: Number(row.id), type: row.type, prompt: row.prompt, data: parse(row.data_json, {}),
        points: Number(row.points), skill: row.skill, topic: row.topic,
      })),
    });
  }
  res.status(201).json({
    attempt: { id: attemptId, mode, started_at: new Date().toISOString(), test_id: test.id },
    test: {
      id: test.id, slug: test.slug, title: test.title, kind: test.kind,
      duration_minutes: test.duration_minutes, pass_score: test.pass_score, parts: result,
    },
  });
}));

router.get('/attempts/:id', requireUser, safe(async (req, res) => {
  const attempt = await loadAttempt(req.user.id, num(req.params.id));
  if (!attempt) return res.status(404).json({ error: t('validation.notFound') });
  const partRows = await attemptParts(attempt);
  const answers = await all(`SELECT aa.*, q.type, q.prompt, q.data_json, q.answer_json, q.explanation_uz, q.skill, q.topic, q.points
    FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id WHERE aa.attempt_id = ?`, attempt.id);
  const answerMap = Object.fromEntries(answers.map((row) => [Number(row.question_id), row]));
  const result = partRows.map((part) => ({
    ...part,
    questions: part.questions.map((row) => {
      const saved = answerMap[Number(row.id)];
      const base = {
        id: Number(row.id), type: row.type, prompt: row.prompt, data: parse(row.data_json, {}),
        points: Number(row.points), skill: row.skill, topic: row.topic,
        answer: saved ? parse(saved.answer_json, null) : null,
        flagged: Boolean(saved?.flagged),
      };
      if (attempt.status !== 'in_progress') {
        base.correct_answer = parse(row.answer_json, null);
        base.correct = Boolean(saved?.correct);
        base.earned = Number(saved?.points || 0);
        base.explanation = row.explanation_uz;
      }
      return base;
    }),
  }));
  res.json({ ...attempt, per_skill: parse(attempt.per_skill_json, {}), parts: result });
}));

router.patch('/attempts/:id', requireUser, safe(async (req, res) => {
  const attempt = await loadAttempt(req.user.id, num(req.params.id));
  if (!attempt) return res.status(404).json({ error: t('validation.notFound') });
  if (attempt.status !== 'in_progress') return res.status(400).json({ error: 'Bu urinish allaqachon yakunlangan.' });
  const questionId = num(req.body?.question_id);
  const question = await get('SELECT id FROM questions WHERE id = ?', questionId);
  if (!question) return res.status(404).json({ error: t('validation.notFound') });
  const answer = req.body?.answer ?? null;
  const flagged = req.body?.flagged ? 1 : 0;
  await run(`INSERT INTO attempt_answers (attempt_id, question_id, answer_json, flagged)
    VALUES (?, ?, ?, ?) ON CONFLICT(attempt_id, question_id) DO UPDATE SET
      answer_json = excluded.answer_json, flagged = excluded.flagged`,
  attempt.id, questionId, JSON.stringify(answer), flagged);
  res.json({ ok: true, saved_at: new Date().toISOString() });
}));

router.post('/attempts/:id/submit', requireUser, safe(async (req, res) => {
  const attempt = await loadAttempt(req.user.id, num(req.params.id));
  if (!attempt) return res.status(404).json({ error: t('validation.notFound') });
  if (attempt.status !== 'in_progress') return res.status(400).json({ error: 'Bu urinish allaqachon yakunlangan.' });
  const submitted = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
  const parts = await attemptParts(attempt);
  const perSkill = {};
  const recommendations = [];
  let score = 0;
  let maxScore = 0;

  for (const part of parts) {
    const questions = part.questions;
    const skill = part.skill || 'reading';
    perSkill[skill] = perSkill[skill] || { score: 0, max: 0, correct: 0, total: 0 };
    for (const question of questions) {
      const raw = submitted[question.id] ?? submitted[String(question.id)];
      let answer = raw;
      if (raw === undefined) {
        const stored = await get('SELECT answer_json FROM attempt_answers WHERE attempt_id = ? AND question_id = ?', attempt.id, question.id);
        answer = stored ? parse(stored.answer_json, null) : null;
      }
      const graded = gradeQuestion(question, answer);
      const points = Math.max(1, Number(question.points || 1));
      score += graded.points;
      maxScore += points;
      perSkill[skill].score += graded.points;
      perSkill[skill].max += points;
      perSkill[skill].total += 1;
      if (graded.correct) perSkill[skill].correct += 1;
      await run(`INSERT INTO attempt_answers (attempt_id, question_id, answer_json, correct, points, flagged)
        VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(attempt_id, question_id) DO UPDATE SET
          answer_json = excluded.answer_json, correct = excluded.correct, points = excluded.points`,
      attempt.id, question.id, JSON.stringify(answer ?? null), graded.correct ? 1 : 0, graded.points,
      req.body?.flags?.[question.id] ? 1 : 0);
      if (!graded.correct) {
        const data = parse(question.data_json, {});
        await saveSrsFromQuestion(req.user.id, question, data);
        const topic = question.topic || data.topic || '';
        if (topic && !recommendations.some((row) => row.topic === topic)) {
          recommendations.push({
            topic,
            skill,
            title: topic.replace(/-/g, ' '),
            text: 'Bu mavzuni grammatika darsida takrorlang va 5 ta mashq bajaring.',
          });
        }
      }
    }
  }

  const percent = maxScore ? Math.round((score / maxScore) * 100) : 0;
  const cefr = estimateCefr(attempt.level_title, percent);
  const settings = await getSettings();
  await run(`UPDATE attempts SET submitted_at = datetime('now'), score = ?, max_score = ?, per_skill_json = ?,
    cefr_estimate = ?, duration_seconds = ?, status = 'submitted' WHERE id = ?`,
  score, maxScore, JSON.stringify(perSkill), cefr, Math.max(0, num(req.body?.duration_seconds)), attempt.id);
  const threshold = Number(settings.certificate_threshold || 70);
  const eligible = attempt.kind === 'level' && percent >= threshold;
  const xpEarned = await rewardAttempt(req.user.id, score, maxScore);
  res.json({
    ok: true,
    attempt_id: attempt.id,
    score,
    max_score: maxScore,
    percent,
    cefr_estimate: cefr,
    per_skill: perSkill,
    passed: percent >= Number(attempt.pass_score || 60),
    certificate_eligible: eligible,
    threshold,
    xp_earned: xpEarned,
    recommendations,
    note: 'Bu natija mashq uchun mo‘ljallangan taxminiy baho. Rasmiy imtihon natijasi emas.',
  });
}));

router.get('/me/attempts', requireUser, safe(async (req, res) => {
  const rows = await all(`SELECT a.*, t.title, t.slug, t.kind, t.pass_score,
      l.title AS level_title, f.name AS family_name
    FROM attempts a JOIN tests t ON t.id = a.test_id LEFT JOIN levels l ON l.id = t.level_id
    LEFT JOIN exam_families f ON f.id = t.family_id
    WHERE a.user_id = ? AND a.status = 'submitted' ORDER BY a.id DESC LIMIT 80`, req.user.id);
  res.json(rows.map((row) => ({
    ...row,
    percent: Number(row.max_score) ? Math.round((Number(row.score) / Number(row.max_score)) * 100) : 0,
    per_skill: parse(row.per_skill_json, {}),
  })));
}));

router.delete('/attempts/:id', requireUser, safe(async (req, res) => {
  const attempt = await loadAttempt(req.user.id, num(req.params.id));
  if (!attempt) return res.status(404).json({ error: t('validation.notFound') });
  const certificate = await get('SELECT id FROM certificates WHERE attempt_id = ? AND revoked = 0', attempt.id);
  if (certificate) return res.status(400).json({ error: 'Bu urinishga sertifikat berilgan. Avval sertifikatni o‘chiring.' });
  await run('DELETE FROM attempt_questions WHERE attempt_id = ?', attempt.id);
  await run('DELETE FROM attempt_answers WHERE attempt_id = ?', attempt.id);
  await run('DELETE FROM attempts WHERE id = ?', attempt.id);
  res.json({ ok: true });
}));

module.exports = router;
module.exports.gradeQuestion = gradeQuestion;
module.exports.estimateCefr = estimateCefr;
module.exports.wordCount = wordCount;
