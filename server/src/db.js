/**
 * libSQL/Turso database layer for Worthub.
 * Production: TURSO_DATABASE_URL + TURSO_AUTH_TOKEN. Development: local file.
 * Schema and SQL are identical in both modes.
 */
const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const { createClient } = require('@libsql/client');
const config = require('./config');
const { rawSeed } = require('./seed-data');
const { parseSeed, fold, foldAe } = require('./vocab');
const {
  LEVELS, LESSON_TITLES, EXTRA_WORDS, WRITING_TASKS, SPEAKING_SCENARIOS,
} = require('./curriculum');
const { GRAMMAR_LESSONS } = require('./grammar-data');
const {
  READING_TEXTS, LISTENING_ITEMS, EXAM_FAMILIES, BLOG_POSTS,
} = require('./content-data');

const CONTENT_VERSION = '2';

if (!config.database.remote) {
  fs.mkdirSync(path.dirname(config.database.localPath), { recursive: true });
}

const client = createClient({
  url: config.database.url,
  authToken: config.database.authToken,
});

const args = (params) => params.map((value) => (value === undefined ? null : value));
const all = async (sql, ...params) => (await client.execute({ sql, args: args(params) })).rows;
const get = async (sql, ...params) => (await all(sql, ...params))[0] || undefined;
const run = async (sql, ...params) => {
  const result = await client.execute({ sql, args: args(params) });
  return { lastInsertRowid: result.lastInsertRowid, changes: result.rowsAffected };
};
const count = async (table) => Number((await get(`SELECT COUNT(*) AS total FROM ${table}`))?.total || 0);

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS levels (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    slug        TEXT NOT NULL UNIQUE,
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    sort_order  INTEGER NOT NULL DEFAULT 0,
    image_query TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS lessons (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    level_id   INTEGER NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
    number     INTEGER NOT NULL,
    title      TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE(level_id, number)
  );

  CREATE TABLE IF NOT EXISTS words (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    lesson_id      INTEGER REFERENCES lessons(id) ON DELETE SET NULL,
    level_id       INTEGER NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
    german         TEXT NOT NULL,
    lemma          TEXT NOT NULL,
    article        TEXT,
    plural_ending  TEXT,
    kind           TEXT NOT NULL DEFAULT 'other',
    uzbek          TEXT NOT NULL,
    example_de     TEXT NOT NULL DEFAULT '',
    example_uz     TEXT NOT NULL DEFAULT '',
    image_query    TEXT,
    german_fold    TEXT NOT NULL DEFAULT '',
    german_fold_ae TEXT NOT NULL DEFAULT '',
    uzbek_fold     TEXT NOT NULL DEFAULT '',
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(german, level_id)
  );

  CREATE TABLE IF NOT EXISTS users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT NOT NULL,
    username        TEXT NOT NULL UNIQUE,
    email           TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    role            TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
    blocked         INTEGER NOT NULL DEFAULT 0,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until    INTEGER,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS user_stats (
    user_id         INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    xp              INTEGER NOT NULL DEFAULT 0,
    level           INTEGER NOT NULL DEFAULT 1,
    streak_days     INTEGER NOT NULL DEFAULT 0,
    longest_streak  INTEGER NOT NULL DEFAULT 0,
    last_active_date TEXT NOT NULL DEFAULT '',
    daily_goal      INTEGER NOT NULL DEFAULT 15,
    words_learned   INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS user_progress (
    user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    word_id        INTEGER NOT NULL REFERENCES words(id) ON DELETE CASCADE,
    status         TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','learning','known')),
    box            INTEGER NOT NULL DEFAULT 0,
    next_review_at TEXT,
    correct_count  INTEGER NOT NULL DEFAULT 0,
    wrong_count    INTEGER NOT NULL DEFAULT 0,
    updated_at     TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, word_id)
  );

  CREATE TABLE IF NOT EXISTS favorites (
    user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    word_id  INTEGER NOT NULL REFERENCES words(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, word_id)
  );

  CREATE TABLE IF NOT EXISTS game_scores (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game      TEXT NOT NULL,
    score     INTEGER NOT NULL DEFAULT 0,
    lesson_id INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS daily_results (
    user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day       TEXT NOT NULL,
    score     INTEGER NOT NULL DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (user_id, day)
  );

  CREATE TABLE IF NOT EXISTS auth_events (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER,
    event      TEXT NOT NULL,
    ip_hash    TEXT NOT NULL DEFAULT '',
    user_agent TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS presence (
    user_id      INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    last_seen_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS login_attempts (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    client_key   TEXT NOT NULL,
    attempted_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS images_cache (
    query            TEXT PRIMARY KEY,
    url              TEXT NOT NULL DEFAULT '',
    photographer     TEXT NOT NULL DEFAULT '',
    photographer_url TEXT NOT NULL DEFAULT '',
    unsplash_id      TEXT NOT NULL DEFAULT '',
    created_at       INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS contact_messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    subject    TEXT NOT NULL DEFAULT '',
    message    TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS grammar_lessons (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    level_id      INTEGER NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
    slug          TEXT NOT NULL UNIQUE,
    title         TEXT NOT NULL,
    summary       TEXT NOT NULL DEFAULT '',
    sections_json TEXT NOT NULL DEFAULT '[]',
    tips_json     TEXT NOT NULL DEFAULT '[]',
    mistakes_json TEXT NOT NULL DEFAULT '[]',
    sort_order    INTEGER NOT NULL DEFAULT 0,
    status        TEXT NOT NULL DEFAULT 'published',
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS exercises (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    grammar_lesson_id INTEGER REFERENCES grammar_lessons(id) ON DELETE CASCADE,
    level_id          INTEGER REFERENCES levels(id) ON DELETE SET NULL,
    type              TEXT NOT NULL,
    prompt            TEXT NOT NULL,
    data_json         TEXT NOT NULL DEFAULT '{}',
    answer_json       TEXT NOT NULL DEFAULT 'null',
    explanation_uz    TEXT NOT NULL DEFAULT '',
    skill             TEXT NOT NULL DEFAULT 'grammar',
    topic             TEXT NOT NULL DEFAULT '',
    sort_order        INTEGER NOT NULL DEFAULT 0,
    source            TEXT NOT NULL DEFAULT 'seed',
    status            TEXT NOT NULL DEFAULT 'published',
    created_at        TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reading_texts (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    level_id        INTEGER REFERENCES levels(id) ON DELETE SET NULL,
    slug            TEXT NOT NULL UNIQUE,
    title           TEXT NOT NULL,
    body_de         TEXT NOT NULL,
    glossary_json   TEXT NOT NULL DEFAULT '[]',
    questions_json  TEXT NOT NULL DEFAULT '[]',
    source          TEXT NOT NULL DEFAULT 'seed',
    status          TEXT NOT NULL DEFAULT 'published',
    ai_generated    INTEGER NOT NULL DEFAULT 0,
    minutes         INTEGER NOT NULL DEFAULT 4,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS listening_items (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    level_id        INTEGER REFERENCES levels(id) ON DELETE SET NULL,
    slug            TEXT NOT NULL UNIQUE,
    title           TEXT NOT NULL,
    script_de       TEXT NOT NULL,
    glossary_json   TEXT NOT NULL DEFAULT '[]',
    questions_json  TEXT NOT NULL DEFAULT '[]',
    voice           TEXT NOT NULL DEFAULT 'de-DE',
    speed           REAL NOT NULL DEFAULT 1,
    source          TEXT NOT NULL DEFAULT 'seed',
    status          TEXT NOT NULL DEFAULT 'published',
    ai_generated    INTEGER NOT NULL DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS exam_families (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    slug          TEXT NOT NULL UNIQUE,
    name          TEXT NOT NULL,
    description   TEXT NOT NULL DEFAULT '',
    website       TEXT NOT NULL DEFAULT '',
    sample_url    TEXT NOT NULL DEFAULT '',
    levels_json   TEXT NOT NULL DEFAULT '[]',
    parts_json    TEXT NOT NULL DEFAULT '[]',
    disclaimer    TEXT NOT NULL DEFAULT '',
    sort_order    INTEGER NOT NULL DEFAULT 0,
    status        TEXT NOT NULL DEFAULT 'published'
  );

  CREATE TABLE IF NOT EXISTS tests (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    family_id        INTEGER REFERENCES exam_families(id) ON DELETE SET NULL,
    level_id         INTEGER REFERENCES levels(id) ON DELETE SET NULL,
    slug             TEXT NOT NULL UNIQUE,
    title            TEXT NOT NULL,
    kind             TEXT NOT NULL DEFAULT 'practice',
    description      TEXT NOT NULL DEFAULT '',
    duration_minutes INTEGER NOT NULL DEFAULT 45,
    pass_score       INTEGER NOT NULL DEFAULT 70,
    config_json      TEXT NOT NULL DEFAULT '{}',
    status           TEXT NOT NULL DEFAULT 'draft',
    created_at       TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS test_parts (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    test_id      INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
    skill        TEXT NOT NULL,
    title        TEXT NOT NULL,
    instructions TEXT NOT NULL DEFAULT '',
    minutes      INTEGER NOT NULL DEFAULT 10,
    audio_script TEXT NOT NULL DEFAULT '',
    sort_order   INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS questions (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    part_id        INTEGER NOT NULL REFERENCES test_parts(id) ON DELETE CASCADE,
    type           TEXT NOT NULL,
    prompt         TEXT NOT NULL,
    data_json      TEXT NOT NULL DEFAULT '{}',
    answer_json    TEXT NOT NULL DEFAULT 'null',
    explanation_uz TEXT NOT NULL DEFAULT '',
    points         INTEGER NOT NULL DEFAULT 1,
    sort_order     INTEGER NOT NULL DEFAULT 0,
    skill          TEXT NOT NULL DEFAULT 'reading',
    level_id       INTEGER REFERENCES levels(id) ON DELETE SET NULL,
    topic          TEXT NOT NULL DEFAULT '',
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS attempts (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    test_id          INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
    mode             TEXT NOT NULL DEFAULT 'practice',
    started_at       TEXT NOT NULL DEFAULT (datetime('now')),
    submitted_at     TEXT,
    score            INTEGER NOT NULL DEFAULT 0,
    max_score        INTEGER NOT NULL DEFAULT 0,
    per_skill_json   TEXT NOT NULL DEFAULT '{}',
    cefr_estimate    TEXT NOT NULL DEFAULT '',
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    status           TEXT NOT NULL DEFAULT 'in_progress'
  );

  CREATE TABLE IF NOT EXISTS attempt_answers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    attempt_id  INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    answer_json TEXT NOT NULL DEFAULT 'null',
    correct     INTEGER NOT NULL DEFAULT 0,
    points      INTEGER NOT NULL DEFAULT 0,
    flagged     INTEGER NOT NULL DEFAULT 0,
    UNIQUE(attempt_id, question_id)
  );

  CREATE TABLE IF NOT EXISTS attempt_questions (
    attempt_id  INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    part_id     INTEGER NOT NULL REFERENCES test_parts(id) ON DELETE CASCADE,
    sort_order  INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (attempt_id, question_id)
  );

  CREATE TABLE IF NOT EXISTS ai_sessions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind       TEXT NOT NULL DEFAULT 'chat',
    level      TEXT NOT NULL DEFAULT 'A1.1',
    scenario   TEXT NOT NULL DEFAULT '',
    exam_mode  TEXT NOT NULL DEFAULT '',
    title      TEXT NOT NULL DEFAULT '',
    summary    TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_at TEXT
  );

  CREATE TABLE IF NOT EXISTS ai_messages (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id    INTEGER NOT NULL REFERENCES ai_sessions(id) ON DELETE CASCADE,
    role          TEXT NOT NULL,
    content       TEXT NOT NULL,
    feedback_json TEXT NOT NULL DEFAULT 'null',
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS certificates (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    level_id    INTEGER NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
    attempt_id  INTEGER REFERENCES attempts(id) ON DELETE SET NULL,
    name        TEXT NOT NULL,
    score       INTEGER NOT NULL DEFAULT 0,
    threshold   INTEGER NOT NULL DEFAULT 70,
    code        TEXT NOT NULL UNIQUE,
    issued_at   TEXT NOT NULL DEFAULT (datetime('now')),
    revoked     INTEGER NOT NULL DEFAULT 0,
    revoked_at  TEXT
  );

  CREATE TABLE IF NOT EXISTS ai_usage (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
    kind        TEXT NOT NULL DEFAULT 'chat',
    model       TEXT NOT NULL DEFAULT '',
    tokens_in   INTEGER NOT NULL DEFAULT 0,
    tokens_out  INTEGER NOT NULL DEFAULT 0,
    cost_usd    REAL NOT NULL DEFAULT 0,
    cached      INTEGER NOT NULL DEFAULT 0,
    ok          INTEGER NOT NULL DEFAULT 1,
    error       TEXT NOT NULL DEFAULT '',
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ai_cache (
    key           TEXT PRIMARY KEY,
    response_json TEXT NOT NULL,
    hits          INTEGER NOT NULL DEFAULT 0,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS seo_overrides (
    path        TEXT PRIMARY KEY,
    title       TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    og_image    TEXT NOT NULL DEFAULT '',
    noindex     INTEGER NOT NULL DEFAULT 0,
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS blog_posts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    slug        TEXT NOT NULL UNIQUE,
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    body        TEXT NOT NULL DEFAULT '',
    tags_json   TEXT NOT NULL DEFAULT '[]',
    status      TEXT NOT NULL DEFAULT 'published',
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_words_lesson ON words(lesson_id);
  CREATE INDEX IF NOT EXISTS idx_words_level ON words(level_id);
  CREATE INDEX IF NOT EXISTS idx_words_fold ON words(german_fold);
  CREATE INDEX IF NOT EXISTS idx_words_uzfold ON words(uzbek_fold);
  CREATE INDEX IF NOT EXISTS idx_progress_user ON user_progress(user_id, status);
  CREATE INDEX IF NOT EXISTS idx_scores_game ON game_scores(game, score DESC);
  CREATE INDEX IF NOT EXISTS idx_events_created ON auth_events(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_login_attempts ON login_attempts(client_key, attempted_at);
  CREATE INDEX IF NOT EXISTS idx_grammar_level ON grammar_lessons(level_id, sort_order);
  CREATE INDEX IF NOT EXISTS idx_exercises_lesson ON exercises(grammar_lesson_id, sort_order);
  CREATE INDEX IF NOT EXISTS idx_reading_level ON reading_texts(level_id, status);
  CREATE INDEX IF NOT EXISTS idx_listening_level ON listening_items(level_id, status);
  CREATE INDEX IF NOT EXISTS idx_tests_level ON tests(level_id, kind, status);
  CREATE INDEX IF NOT EXISTS idx_tests_family ON tests(family_id, status);
  CREATE INDEX IF NOT EXISTS idx_questions_part ON questions(part_id, sort_order);
  CREATE INDEX IF NOT EXISTS idx_attempts_user ON attempts(user_id, submitted_at DESC);
  CREATE INDEX IF NOT EXISTS idx_ai_sessions_user ON ai_sessions(user_id, kind, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_ai_messages_session ON ai_messages(session_id, id);
  CREATE INDEX IF NOT EXISTS idx_ai_usage_day ON ai_usage(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_certificates_user ON certificates(user_id, issued_at DESC);
`;

async function createSchema() {
  await client.executeMultiple(SCHEMA);
  if (!config.database.remote) {
    try { await client.execute('PRAGMA journal_mode = WAL;'); } catch { /* default is fine */ }
  }
}

const DEFAULT_SETTINGS = {
  site_name: 'Worthub',
  logo_text: 'W',
  tagline: 'Nemis tilini o‘zingizcha o‘rganing',
  seo_title: 'Worthub — Nemis–o‘zbek lug‘ati va so‘z o‘rganish platformasi',
  seo_description: 'Nemis–o‘zbek lug‘ati, 10 ta o‘yin, takrorlash tizimi va har kuni yangi so‘zlar. Worthub bilan nemis tilini oson o‘rganing.',
  hero_headline: 'Nemis tilini so‘z bo‘yi-bo‘yi o‘zlashtiring',
  hero_subheadline: 'Lug‘at, o‘yinlar va aqlli takrorlash — hammasi bir joyda. Kuniga 15 daqiqa yetarli.',
  about_text: 'Worthub — nemis va o‘zbek tillari o‘rtasidagi ko‘prik. Eng ko‘p ishlatiladigan so‘zlarni o‘yinlar va takrorlash tizimi bilan esda qoladigan qildik.',
  contact_email: 'assalom@worthub.uz',
  contact_phone: '',
  footer_blurb: 'So‘z o‘rganishni qiziqarli qilamiz. Nemis tiliga ilk qadamingiz shu yerda boshlanadi.',
  socials: { telegram: '', instagram: '', youtube: '' },
  daily_goal: 15,
  play_store_url: '',
  app_store_url: '',
  certificate_threshold: config.certificate.threshold,
  certificate_signature: config.certificate.signature,
  ai_enabled: true,
  ai_auto_publish: false,
  ai_daily_user_limit: config.ai.dailyLimitPerUser,
  ai_global_budget_usd: config.ai.monthlyBudgetUsd,
  ai_daily_budget_usd: config.ai.dailyBudgetUsd,
  ai_kill_switch: false,
  analytics_enabled: false,
};

async function getSettings() {
  const rows = await all('SELECT key, value FROM settings');
  const raw = {};
  rows.forEach((row) => { raw[row.key] = row.value; });
  const parse = (value, fallback) => {
    if (value === undefined || value === null) return fallback;
    try { return JSON.parse(value); } catch { return fallback; }
  };
  const boolKeys = ['ai_enabled', 'ai_auto_publish', 'ai_kill_switch', 'analytics_enabled'];
  const numberKeys = ['certificate_threshold', 'ai_daily_user_limit', 'ai_global_budget_usd', 'ai_daily_budget_usd'];
  const parsed = { ...raw };
  boolKeys.forEach((key) => {
    if (raw[key] !== undefined) parsed[key] = String(raw[key]).toLowerCase() === 'true';
  });
  numberKeys.forEach((key) => {
    if (raw[key] !== undefined) parsed[key] = Number(raw[key]);
  });
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    socials: { ...DEFAULT_SETTINGS.socials, ...parse(raw.socials, {}) },
    daily_goal: Number(raw.daily_goal ?? DEFAULT_SETTINGS.daily_goal),
  };
}

async function saveSettings(values) {
  const jsonKeys = new Set(['socials']);
  const statements = Object.entries(values).map(([key, value]) => ({
    sql: `INSERT INTO settings (key, value) VALUES (?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    args: [key, jsonKeys.has(key) ? JSON.stringify(value ?? {}) : String(value ?? '')],
  }));
  await client.batch(statements, 'write');
  return getSettings();
}

/** Insert one or many parsed word rows; duplicates are silently skipped. */
async function insertWords(rows) {
  let inserted = 0;
  let skipped = 0;
  const statements = [];
  rows.forEach((row) => {
    const parsed = row.article !== undefined ? row : require('./vocab').parseGerman(row.german);
    const lemma = parsed.lemma || parsed.german;
    statements.push({
      sql: `INSERT OR IGNORE INTO words
        (lesson_id, level_id, german, lemma, article, plural_ending, kind, uzbek,
         example_de, example_uz, image_query, german_fold, german_fold_ae, uzbek_fold)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        row.lesson_id ?? null, row.level_id ?? null, parsed.german, lemma, parsed.article ?? null,
        parsed.pluralEnding ?? null, parsed.kind ?? 'other', row.uzbek,
        row.example_de ?? '', row.example_uz ?? '', parsed.imageQuery ?? null,
        fold(parsed.german.replace(/^(der|die|das)\s+/i, '').split(',')[0]),
        foldAe(parsed.german.replace(/^(der|die|das)\s+/i, '').split(',')[0]),
        fold(row.uzbek),
      ].map((value) => (value === undefined ? null : value)),
    });
  });
  for (let i = 0; i < statements.length; i += 100) {
    const before = await count('words');
    await client.batch(statements.slice(i, i + 100), 'write');
    const after = await count('words');
    inserted += after - before;
  }
  skipped = statements.length - inserted;
  return { inserted, skipped };
}

const WEAK_PASSWORDS = new Set([
  'password', '12345678', 'change-this-password-123', 'admin123', 'admin', 'worthub',
  'qwerty123', 'letmein', 'welcome123', 'changeme', 'secret123',
]);

function assertStrongAdminPassword(password) {
  const value = String(password || '');
  if (value.length < 12 || WEAK_PASSWORDS.has(value.toLowerCase())) {
    throw new Error('ADMIN_PASSWORD juda zaif: kamida 12 ta belgidan iborat, noyob parol quying (production majburiy).');
  }
  return value;
}

/** Create or reset the initial admin account strictly from environment values. */
async function ensureAdmin() {
  const username = String(process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
  const rawPassword = process.env.ADMIN_PASSWORD || '';
  const production = config.nodeEnv === 'production' || Boolean(config.database.remote);
  const password = production ? assertStrongAdminPassword(rawPassword) : (rawPassword || 'worthub-dev-2026');
  const hash = await bcrypt.hash(password, 12);
  const email = `${username}@worthub.uz`;
  const existing = await get('SELECT id FROM users WHERE username = ? OR role = ? ORDER BY id LIMIT 1', username, 'admin');
  if (existing) {
    await run('UPDATE users SET username = ?, email = ?, password_hash = ?, role = ?, blocked = 0, failed_attempts = 0, locked_until = NULL WHERE id = ?',
      username, email, hash, 'admin', existing.id);
    return Number(existing.id);
  }
  const info = await run('INSERT INTO users (name, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
    'Administrator', username, email, hash, 'admin');
  const id = Number(info.lastInsertRowid);
  await run('INSERT OR IGNORE INTO user_stats (user_id, daily_goal) VALUES (?, 15)', id);
  return id;
}

/** Seed or reset all starter content. Admin credentials always come from env. */
async function applySeed({ force = false } = {}) {
  const shouldSeed = force || (await count('levels')) === 0;
  if (!shouldSeed) return { seeded: false };

  if (force) {
    await client.batch(
      ['attempt_answers', 'attempts', 'certificates', 'ai_messages', 'ai_sessions', 'ai_usage', 'ai_cache',
        'questions', 'test_parts', 'tests', 'exam_families', 'exercises', 'grammar_lessons',
        'reading_texts', 'listening_items', 'blog_posts', 'seo_overrides',
        'game_scores', 'daily_results', 'favorites', 'user_progress', 'user_stats', 'auth_events',
        'presence', 'login_attempts', 'words', 'lessons', 'levels', 'settings']
        .map((table) => ({ sql: `DELETE FROM ${table}`, args: [] })),
      'write'
    );
    try {
      await client.execute("DELETE FROM sqlite_sequence WHERE name IN ('words','lessons','levels','users','game_scores','auth_events','grammar_lessons','exercises','tests','test_parts','questions','attempts','ai_sessions','ai_messages','certificates','ai_usage','blog_posts')");
    } catch { /* Turso may not expose sqlite_sequence */ }
  }

  await client.batch(
    Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({
      sql: 'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
      args: [key, typeof value === 'object' ? JSON.stringify(value) : String(value)],
    })),
    'write'
  );

  const summary = await ensureContent({ force });
  await ensureAdmin();
  return { seeded: true, ...summary };
}

const json = (value) => JSON.stringify(value ?? null);
const parseJson = (value, fallback = null) => {
  try { return JSON.parse(value); } catch { return fallback; }
};

function cefrFromTitle(title) {
  const match = String(title || '').match(/^(A1|A2|B1|B2|C1)/i);
  return match ? match[1].toUpperCase() : 'A1';
}

/** Create question rows for a list of source questions on a part. */
async function insertQuestionRows(partId, levelId, skill, rows) {
  let order = 0;
  for (const row of rows) {
    const data = row.data || {};
    let answer = row.answer;
    let type = row.type || 'mcq';
    let prompt = row.prompt || '';
    if (type === 'mcq' && !data.options && Array.isArray(row.options)) {
      data.options = row.options;
      answer = Number.isInteger(row.answer) ? row.answer : 0;
    }
    if (type === 'true_false' && !data.statement) data.statement = prompt;
    await run(`INSERT INTO questions
      (part_id, type, prompt, data_json, answer_json, explanation_uz, points, sort_order, skill, level_id, topic)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    partId, type, prompt, json(data), json(answer), row.explanation || row.explanation_uz || '',
    Number(row.points || 1), order, skill, levelId, row.topic || '');
    order += 1;
  }
  return order;
}

/** Convert an exercise row into a test question. */
function exerciseQuestion(row) {
  return {
    type: row.type,
    prompt: row.prompt,
    data: parseJson(row.data_json, {}),
    answer: parseJson(row.answer_json, null),
    explanation: row.explanation_uz,
    topic: row.topic,
  };
}

/** Build one sample test (4 parts) for a level, optionally tied to a family. */
async function seedTest({
  slug, title, kind, familyId = null, levelRow, levelSlug, minutes, passScore = 70,
}) {
  const info = await run(`INSERT INTO tests
    (family_id, level_id, slug, title, kind, description, duration_minutes, pass_score, config_json, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`,
  familyId, levelRow.id, slug, title, kind,
  'Worthub tomonidan tuzilgan original namuna test. Rasmiy imtihon materiali emas.',
  minutes, passScore, json({ disclaimer: 'Namuna test — rasmiy sertifikat imtihoni emas.' }));
  const testId = Number(info.lastInsertRowid);

  const [reading, listening] = await Promise.all([
    get("SELECT * FROM reading_texts WHERE level_id = ? AND status = 'published' ORDER BY id LIMIT 1", levelRow.id),
    get("SELECT * FROM listening_items WHERE level_id = ? AND status = 'published' ORDER BY id LIMIT 1", levelRow.id),
  ]);
  const exercises = await all(`SELECT e.* FROM exercises e JOIN grammar_lessons g ON g.id = e.grammar_lesson_id
    WHERE g.level_id = ? AND e.status = 'published' ORDER BY e.id LIMIT 24`, levelRow.id);

  const readingQs = reading ? parseJson(reading.questions_json, []) : [];
  const listeningQs = listening ? parseJson(listening.questions_json, []) : [];
  const grammarQs = exercises.map(exerciseQuestion);
  const autoGrammar = grammarQs.filter((q) => !['writing', 'speaking'].includes(q.type));

  const partDefs = [
    { skill: 'lesen', title: 'Lesen', instructions: reading ? reading.title : 'Lesen Sie den Text und antworten Sie.', minutes: 15,
      questions: [
        ...readingQs.slice(0, 4).map((q) => ({ ...q, topic: reading?.slug || 'reading' })),
        ...autoGrammar.slice(0, 2),
      ] },
    { skill: 'hoeren', title: 'Hören', instructions: listening ? listening.title : 'Hören Sie den Text und antworten Sie.', minutes: 10,
      audio: listening?.script_de || '', questions: [
        ...listeningQs.slice(0, 3).map((q) => ({ ...q, topic: listening?.slug || 'listening' })),
        ...autoGrammar.slice(2, 4),
      ] },
    { skill: 'schreiben', title: 'Schreiben', instructions: 'Schreiben Sie den geforderten Text.', minutes: 20,
      questions: [{
        type: 'writing', prompt: WRITING_TASKS[levelSlug]?.prompt || 'Schreiben Sie einen kurzen Text.',
        data: { task: WRITING_TASKS[levelSlug] || {}, min_words: WRITING_TASKS[levelSlug]?.min_words || 40 },
        answer: { min_words: WRITING_TASKS[levelSlug]?.min_words || 40 }, explanation: 'Word count va vazifa bajarilishi bo‘yicha baholanadi.',
        points: 5, topic: 'writing',
      }],
    },
    { skill: 'sprechen', title: 'Sprechen', instructions: 'Quyidagi vaziyatlarda ovoz chiqarib gapiring.', minutes: 10,
      questions: [{
        type: 'speaking', prompt: (SPEAKING_SCENARIOS[levelSlug] || ['Tanishuv']).join(' · '),
        data: { scenarios: SPEAKING_SCENARIOS[levelSlug] || ['Tanishuv'], checklist: ['O‘zingizni tanishtirdingiz', 'Savol berdingiz', 'To‘liq gaplar bilan javob berdingiz'] },
        answer: { min_items: 2 }, explanation: 'O‘z-o‘zingizni baholang: kamida 2 ta mezon bajarilgan bo‘lsin.',
        points: 5, topic: 'speaking',
      }],
    },
  ];

  let order = 0;
  for (const part of partDefs) {
    const partInfo = await run(`INSERT INTO test_parts
      (test_id, skill, title, instructions, minutes, audio_script, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
    testId, part.skill, part.title, part.instructions, part.minutes, part.audio || '', order);
    await insertQuestionRows(Number(partInfo.lastInsertRowid), levelRow.id, part.skill, part.questions);
    order += 1;
  }
  return testId;
}

async function ensureContent({ force = false } = {}) {
  const versionRow = await get("SELECT value FROM settings WHERE key = 'content_version'");
  if (!force && versionRow?.value === CONTENT_VERSION) return { skipped: true };

  for (const level of LEVELS) {
    await run(`INSERT INTO levels (slug, title, description, sort_order, image_query)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(slug) DO UPDATE SET title = excluded.title, description = excluded.description,
        sort_order = excluded.sort_order, image_query = excluded.image_query`,
    level.slug, level.title, level.description, level.sort_order, level.image_query);
  }
  const levelRows = await all('SELECT * FROM levels ORDER BY sort_order, id');
  const bySlug = Object.fromEntries(levelRows.map((row) => [row.slug, row]));

  // Vocabulary lessons
  for (const level of LEVELS) {
    const levelRow = bySlug[level.slug];
    if (!levelRow) continue;
    const titles = level.slug === 'a1-1'
      ? Array.from({ length: 12 }, (_, index) => `Lektion ${index + 1}`)
      : (LESSON_TITLES[level.slug] || ['Kirish', 'Amaliyot', 'Takrorlash']);
    for (let index = 1; index <= titles.length; index += 1) {
      await run('INSERT OR IGNORE INTO lessons (level_id, number, title, sort_order) VALUES (?, ?, ?, ?)',
        levelRow.id, index, titles[index - 1], index);
    }
  }

  const lessonRows = await all('SELECT id, level_id, number FROM lessons');
  const firstLesson = (levelId) => lessonRows
    .filter((row) => Number(row.level_id) === Number(levelId))
    .sort((a, b) => Number(a.number) - Number(b.number))[0];

  // A1.1 starter vocabulary
  if ((await count('words')) === 0) {
    for (const group of parseSeed(rawSeed)) {
      const lesson = lessonRows.find((item) => Number(item.level_id) === Number(bySlug['a1-1']?.id) && Number(item.number) === group.lessonNumber);
      if (!lesson) continue;
      const rows = group.lines.map((line) => ({ ...line, lesson_id: Number(lesson.id), level_id: Number(bySlug['a1-1'].id) }));
      await insertWords(rows);
    }
  }

  // Themed starter words for every other level
  for (const level of LEVELS) {
    if (level.slug === 'a1-1') continue;
    const levelRow = bySlug[level.slug];
    const words = EXTRA_WORDS[level.slug] || [];
    if (!levelRow || !words.length) continue;
    const existing = Number((await get('SELECT COUNT(*) AS total FROM words WHERE level_id = ?', levelRow.id))?.total || 0);
    if (existing > 0) continue;
    const lesson = firstLesson(levelRow.id);
    await insertWords(words.map(([german, uzbek]) => ({
      german, uzbek, level_id: Number(levelRow.id), lesson_id: lesson ? Number(lesson.id) : null,
    })));
  }

  // Grammar lessons + exercises
  let grammarCount = 0;
  for (let index = 0; index < GRAMMAR_LESSONS.length; index += 1) {
    const lesson = GRAMMAR_LESSONS[index];
    const levelRow = bySlug[lesson.level];
    if (!levelRow) continue;
    const info = await run(`INSERT OR IGNORE INTO grammar_lessons
      (level_id, slug, title, summary, sections_json, tips_json, mistakes_json, sort_order, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published')`,
    levelRow.id, lesson.slug, lesson.title, lesson.summary, json(lesson.sections),
    json(lesson.tips), json(lesson.mistakes), index + 1);
    const grammar = await get('SELECT id FROM grammar_lessons WHERE slug = ?', lesson.slug);
    if (!grammar) continue;
    const existing = Number((await get('SELECT COUNT(*) AS total FROM exercises WHERE grammar_lesson_id = ?', grammar.id))?.total || 0);
    if (existing === 0) {
      let order = 0;
      for (const exercise of lesson.exercises) {
        await run(`INSERT INTO exercises
          (grammar_lesson_id, level_id, type, prompt, data_json, answer_json, explanation_uz, skill, topic, sort_order, source, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'grammar', ?, ?, 'seed', 'published')`,
        grammar.id, levelRow.id, exercise.type, exercise.prompt, json(exercise.data),
        json(exercise.answer), exercise.explanation, lesson.slug, order);
        order += 1;
      }
    }
    grammarCount += 1;
    void info;
  }

  // Reading and listening
  for (const text of READING_TEXTS) {
    const levelRow = bySlug[text.level];
    if (!levelRow) continue;
    await run(`INSERT OR IGNORE INTO reading_texts
      (level_id, slug, title, body_de, glossary_json, questions_json, source, status, minutes)
      VALUES (?, ?, ?, ?, ?, ?, 'seed', 'published', ?)`,
    levelRow.id, text.slug, text.title, text.body, json(text.glossary), json(text.questions), text.minutes || 4);
  }
  for (const item of LISTENING_ITEMS) {
    const levelRow = bySlug[item.level];
    if (!levelRow) continue;
    await run(`INSERT OR IGNORE INTO listening_items
      (level_id, slug, title, script_de, questions_json, voice, speed, source, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'seed', 'published')`,
    levelRow.id, item.slug, item.title, item.script, json(item.questions), item.voice || 'de-DE', item.speed || 1);
  }

  // Exam families
  for (let index = 0; index < EXAM_FAMILIES.length; index += 1) {
    const family = EXAM_FAMILIES[index];
    await run(`INSERT OR IGNORE INTO exam_families
      (slug, name, description, website, sample_url, levels_json, parts_json, disclaimer, sort_order, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`,
    family.slug, family.name, family.description, family.website, family.sample_url,
    json(family.levels), json(family.parts),
    'Worthub mustaqil ta’lim platformasi. Goethe-Institut, telc yoki TestDaF bilan bog‘liq emas va ularning rasmiy imtihon materiallaridan foydalanmaydi.',
    index + 1);
  }
  const families = await all('SELECT * FROM exam_families');

  // Sample tests: one level test per level + one practice test per exam family.
  if ((await count('tests')) === 0) {
    for (const level of LEVELS) {
      const levelRow = bySlug[level.slug];
      if (!levelRow) continue;
      await seedTest({
        slug: `level-${level.slug}`, title: `${level.title} — Daraja testi`, kind: 'level',
        levelRow, levelSlug: level.slug, minutes: 40, passScore: 70,
      });
    }
    for (const family of families) {
      for (const level of LEVELS) {
        const cefr = cefrFromTitle(level.title);
        if (!(parseJson(family.levels_json, []) || []).includes(cefr)) continue;
        const levelRow = bySlug[level.slug];
        await seedTest({
          slug: `${family.slug}-${level.slug}`, title: `${family.name} ${cefr} — Namuna test`,
          kind: 'practice', familyId: family.id, levelRow, levelSlug: level.slug,
          minutes: 35, passScore: 60,
        });
      }
    }
  }

  // Blog
  for (const post of BLOG_POSTS) {
    await run(`INSERT OR IGNORE INTO blog_posts (slug, title, description, body, tags_json, status)
      VALUES (?, ?, ?, ?, ?, 'published')`,
    post.slug, post.title, post.description, post.body, json(post.tags));
  }

  await run(`INSERT INTO settings (key, value) VALUES ('content_version', ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value`, CONTENT_VERSION);

  return {
    levels: LEVELS.length,
    lessons: Number((await get('SELECT COUNT(*) AS total FROM lessons'))?.total || 0),
    words: Number((await get('SELECT COUNT(*) AS total FROM words'))?.total || 0),
    grammar: grammarCount,
    tests: Number((await get('SELECT COUNT(*) AS total FROM tests'))?.total || 0),
  };
}

// ---------------------------------------------------------------------------
// Database-backed login throttling (shared by every serverless invocation)
// ---------------------------------------------------------------------------
async function withinLoginLimit(clientKey, windowMs, max) {
  const now = Date.now();
  await run('DELETE FROM login_attempts WHERE attempted_at < ?', now - windowMs);
  const row = await get('SELECT COUNT(*) AS total FROM login_attempts WHERE client_key = ?', clientKey);
  return Number(row?.total || 0) < max;
}
const recordLoginAttempt = (clientKey) =>
  run('INSERT INTO login_attempts (client_key, attempted_at) VALUES (?, ?)', clientKey, Date.now());

const nowIso = () => new Date().toISOString();
const dayKey = (date = new Date()) => date.toISOString().slice(0, 10);

const ready = (async () => {
  await createSchema();
  await applySeed({ force: false });
  await ensureContent({ force: false });
})();

module.exports = {
  client, all, get, run, count, getSettings, saveSettings, applySeed, ensureContent, insertWords,
  withinLoginLimit, recordLoginAttempt, ensureAdmin, nowIso, dayKey, ready,
  dbPath: config.database.localPath, DEFAULT_SETTINGS,
};
