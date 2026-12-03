/** Input validation for every public and admin mutation. */
const { t } = require('./i18n');
const { fold } = require('./vocab');

const clean = (value, max = 200) => String(value ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const usernameRe = /^[a-zA-Z0-9._-]{3,30}$/;

const fail = (field, message) => ({ field, message });
const result = (value, errors) => (errors.length ? { errors } : { value, errors: [] });

function passwordErrors(password, { strong = false } = {}) {
  const errors = [];
  const value = String(password || '');
  if (value.length < (strong ? 10 : 8)) {
    errors.push(fail('password', strong ? t('validation.weakPassword') : t('validation.password')));
  } else if (strong && !/[a-z]/.test(value) && !/[a-zа-я]/.test(value)) {
    errors.push(fail('password', t('validation.weakPassword')));
  } else if (strong && !/\d/.test(value)) {
    errors.push(fail('password', t('validation.weakPassword')));
  }
  return errors;
}

function validateRegister(body = {}) {
  const errors = [];
  const name = clean(body.name, 60);
  const username = clean(body.username, 30).toLowerCase();
  const email = clean(body.email, 120).toLowerCase();
  const password = String(body.password || '');
  if (name.length < 2) errors.push(fail('name', t('validation.name')));
  if (!usernameRe.test(username)) errors.push(fail('username', t('validation.username')));
  if (!emailRe.test(email)) errors.push(fail('email', t('validation.email')));
  errors.push(...passwordErrors(password));
  return result({ name, username, email, password }, errors);
}

function validateLogin(body = {}) {
  const errors = [];
  const identifier = clean(body.identifier || body.username || body.email, 120).toLowerCase();
  const password = String(body.password || '');
  if (!identifier) errors.push(fail('identifier', t('validation.required', { field: 'Login yoki email' })));
  if (!password) errors.push(fail('password', t('validation.password')));
  return result({ identifier, password }, errors);
}

function validatePasswordChange(body = {}) {
  const errors = [];
  const currentPassword = String(body.currentPassword || '');
  const newPassword = String(body.newPassword || '');
  if (!currentPassword) errors.push(fail('currentPassword', t('validation.required', { field: 'Joriy parol' })));
  errors.push(...passwordErrors(newPassword, { strong: true }));
  return result({ currentPassword, newPassword }, errors);
}

const WORD_KINDS = new Set(['noun', 'verb', 'adjective', 'phrase', 'other']);
const ARTICLES = new Set(['der', 'die', 'das']);

function validateWord(body = {}) {
  const errors = [];
  const german = clean(body.german, 240);
  const uzbek = clean(body.uzbek, 400);
  const levelId = Number(body.level_id ?? body.levelId);
  const lessonId = body.lesson_id ?? body.lessonId;
  const kind = WORD_KINDS.has(body.kind) ? body.kind : 'other';
  const article = ARTICLES.has(body.article) ? body.article : null;
  if (!german) errors.push(fail('german', t('validation.wordGerman')));
  if (!uzbek) errors.push(fail('uzbek', t('validation.wordUzbek')));
  if (!Number.isInteger(levelId) || levelId < 1) errors.push(fail('level_id', t('validation.required', { field: 'Daraja' })));
  return result({
    german, uzbek, level_id: levelId, lesson_id: lessonId ? Number(lessonId) : null,
    lemma: clean(body.lemma, 200) || german, article,
    plural_ending: body.plural_ending ? clean(body.plural_ending, 80) : null,
    kind,
    example_de: clean(body.example_de, 400),
    example_uz: clean(body.example_uz, 400),
    image_query: body.image_query ? clean(body.image_query, 200) : null,
  }, errors);
}

function validateLesson(body = {}) {
  const errors = [];
  const title = clean(body.title, 80);
  const levelId = Number(body.level_id ?? body.levelId);
  const number = Number(body.number);
  if (!title) errors.push(fail('title', t('validation.required', { field: 'Dars nomi' })));
  if (!Number.isInteger(levelId) || levelId < 1) errors.push(fail('level_id', t('validation.required', { field: 'Daraja' })));
  if (!Number.isInteger(number) || number < 1) errors.push(fail('number', t('validation.required', { field: 'Dars raqami' })));
  return result({ title, level_id: levelId, number, sort_order: Number(body.sort_order) || number }, errors);
}

function validateLevel(body = {}) {
  const errors = [];
  const title = clean(body.title, 40);
  const slug = clean(body.slug, 40).toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const description = clean(body.description, 400);
  const imageQuery = clean(body.image_query, 200);
  if (!title) errors.push(fail('title', t('validation.required', { field: 'Daraja nomi' })));
  if (!slug) errors.push(fail('slug', t('validation.required', { field: 'Slug' })));
  return result({ title, slug, description, image_query: imageQuery, sort_order: Number(body.sort_order) || 0 }, errors);
}

function validateSettings(body = {}) {
  const keys = [
    'site_name', 'logo_text', 'tagline', 'seo_title', 'seo_description', 'hero_headline',
    'hero_subheadline', 'about_text', 'contact_email', 'contact_phone', 'footer_blurb',
    'play_store_url', 'app_store_url', 'certificate_signature',
  ];
  const value = {};
  keys.forEach((key) => { if (body[key] !== undefined) value[key] = clean(body[key], key.includes('description') || key === 'about_text' ? 600 : 200); });
  if (body.socials && typeof body.socials === 'object') {
    value.socials = Object.fromEntries(Object.entries(body.socials).map(([k, v]) => [k, clean(v, 200)]));
  }
  if (body.daily_goal !== undefined) {
    value.daily_goal = Math.min(100, Math.max(1, Number(body.daily_goal) || 15));
  }
  const boolKeys = ['ai_enabled', 'ai_auto_publish', 'ai_kill_switch', 'analytics_enabled'];
  boolKeys.forEach((key) => { if (body[key] !== undefined) value[key] = body[key] === true || body[key] === 'true' || body[key] === 1; });
  if (body.certificate_threshold !== undefined) {
    value.certificate_threshold = Math.min(100, Math.max(50, Number(body.certificate_threshold) || 70));
  }
  if (body.ai_daily_user_limit !== undefined) {
    value.ai_daily_user_limit = Math.min(500, Math.max(0, Number(body.ai_daily_user_limit) || 0));
  }
  if (body.ai_global_budget_usd !== undefined) {
    value.ai_global_budget_usd = Math.min(1000, Math.max(0, Number(body.ai_global_budget_usd) || 0));
  }
  if (body.ai_daily_budget_usd !== undefined) {
    value.ai_daily_budget_usd = Math.min(1000, Math.max(0, Number(body.ai_daily_budget_usd) || 0));
  }
  return result(value, []);
}

function rejectIfInvalid(res, check) {
  if (!check.errors?.length) return false;
  res.status(400).json({ error: check.errors[0].message, errors: check.errors });
  return true;
}

module.exports = {
  clean, fold, validateRegister, validateLogin, validatePasswordChange, validateWord,
  validateLesson, validateLevel, validateSettings, rejectIfInvalid,
};
