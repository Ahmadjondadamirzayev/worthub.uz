/** Centralised, environment-driven configuration for the Worthub API. */
const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const env = (key, fallback) => (process.env[key] ?? fallback);
const intEnv = (key, fallback) => {
  const parsed = Number.parseInt(process.env[key], 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const boolEnv = (key, fallback) => env(key, String(fallback)).toLowerCase() === 'true';

/** The secret URL is server-driven; VITE_ADMIN_PATH must match it in the client. */
function normaliseAdminPath(value) {
  let result = String(value || '/change-this-secret-path').trim();
  if (!result.startsWith('/')) result = `/${result}`;
  result = result.replace(/\/+$/, '');
  return result || '/change-this-secret-path';
}

const allowedOrigins = env('CLIENT_URL', 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const localDbPath = path.resolve(__dirname, '..', env('DB_PATH', './data/worthub.db'));
const tursoUrl = String(env('TURSO_DATABASE_URL', '')).trim();
const tursoToken = String(env('TURSO_AUTH_TOKEN', '')).trim();
const isRemoteDb = /^(libsql|https?):\/\//i.test(tursoUrl);
const blobToken = String(env('BLOB_READ_WRITE_TOKEN', '')).trim();

module.exports = {
  nodeEnv: env('NODE_ENV', 'development'),
  port: intEnv('PORT', 5000),
  jwtSecret: env('JWT_SECRET', 'development-only-secret-change-me'),
  adminPath: normaliseAdminPath(env('ADMIN_PATH', '/change-this-secret-path')),
  emailEnabled: boolEnv('EMAIL_ENABLED', false),
  unsplash: {
    accessKey: String(env('UNSPLASH_ACCESS_KEY', '')).trim(),
    appId: String(env('UNSPLASH_APP_ID', 'worthub')).trim(),
  },
  stores: {
    play: String(env('PLAY_STORE_URL', '')).trim(),
    app: String(env('APP_STORE_URL', '')).trim(),
  },
  cookie: {
    httpOnly: true,
    secure: boolEnv('COOKIE_SECURE', false),
    sameSite: env('COOKIE_SAME_SITE', 'lax'),
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  },
  csrfCookie: {
    httpOnly: false,
    secure: boolEnv('COOKIE_SECURE', false),
    sameSite: env('COOKIE_SAME_SITE', 'lax'),
    maxAge: 12 * 60 * 60 * 1000,
    path: '/',
  },
  allowedOrigins,
  database: {
    url: isRemoteDb ? tursoUrl : `file:${localDbPath}`,
    authToken: isRemoteDb ? tursoToken : undefined,
    remote: isRemoteDb,
    localPath: localDbPath,
  },
  blob: { token: blobToken, enabled: Boolean(blobToken) },
  uploadDir: path.resolve(__dirname, '..', env('UPLOAD_DIR', './uploads')),
  siteUrl: String(env('SITE_URL', env('VITE_SITE_URL', 'https://worthub.uz'))).replace(/\/+$/, ''),
  ai: {
    provider: String(env('AI_PROVIDER', 'anthropic')).toLowerCase(),
    apiKey: String(env('ANTHROPIC_API_KEY', '')).trim(),
    model: String(env('AI_MODEL', 'claude-sonnet-4-5')).trim(),
    maxInputChars: intEnv('AI_MAX_INPUT_CHARS', 6000),
    maxOutputTokens: intEnv('AI_MAX_OUTPUT_TOKENS', 1200),
    requestTimeoutMs: intEnv('AI_TIMEOUT_MS', 25000),
    cacheMinutes: intEnv('AI_CACHE_MINUTES', 180),
    dailyLimitPerUser: intEnv('AI_DAILY_LIMIT_PER_USER', 40),
    monthlyBudgetUsd: Number(env('AI_MONTHLY_BUDGET', 10)) || 10,
    dailyBudgetUsd: Number(env('AI_DAILY_BUDGET', 2)) || 2,
  },
  seo: {
    googleVerification: String(env('SEARCH_CONSOLE_VERIFICATION', env('GOOGLE_SITE_VERIFICATION', ''))).trim(),
    yandexVerification: String(env('YANDEX_VERIFICATION', '')).trim(),
    bingVerification: String(env('BING_SITE_VERIFICATION', '')).trim(),
  },
  certificate: {
    threshold: Number(env('CERTIFICATE_THRESHOLD', 70)) || 70,
    signature: String(env('CERTIFICATE_SIGNATURE', 'Worthub o‘quv markazi')).trim(),
  },
  login: {
    windowMs: intEnv('LOGIN_WINDOW_MINUTES', 15) * 60 * 1000,
    max: intEnv('LOGIN_MAX_ATTEMPTS', 10),
    threshold: intEnv('LOCKOUT_THRESHOLD', 5),
    lockoutMs: intEnv('LOCKOUT_MINUTES', 15) * 60 * 1000,
  },
};
