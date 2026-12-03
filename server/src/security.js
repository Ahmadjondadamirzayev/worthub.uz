/** Authentication, cookies, CSRF and request-identification helpers. */
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const config = require('./config');
const { get } = require('./db');
const { t } = require('./i18n');

const USER_COOKIE = 'wh_user_token';
const ADMIN_COOKIE = 'wh_admin_token';
const CSRF_COOKIE = 'wh_csrf_token';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Ensure every API visitor carries a double-submit CSRF cookie. */
function provideCsrfToken(req, res, next) {
  if (!req.cookies || !req.cookies[CSRF_COOKIE]) {
    const token = crypto.randomBytes(32).toString('hex');
    res.cookie(CSRF_COOKIE, token, config.csrfCookie);
    req.cookies = { ...(req.cookies || {}), [CSRF_COOKIE]: token };
  }
  req.csrfToken = req.cookies[CSRF_COOKIE];
  next();
}

function requireCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const cookie = req.cookies?.[CSRF_COOKIE] || '';
  const header = req.get('x-csrf-token') || '';
  if (!cookie || !header || cookie.length !== header.length) {
    return res.status(403).json({ error: t('validation.csrf') });
  }
  const a = Buffer.from(cookie);
  const b = Buffer.from(header);
  if (!crypto.timingSafeEqual(a, b)) {
    return res.status(403).json({ error: t('validation.csrf') });
  }
  return next();
}

function setCookie(res, name, payload, issuer, maxAge) {
  const token = jwt.sign(payload, config.jwtSecret, { expiresIn: '30d', issuer });
  res.cookie(name, token, { ...config.cookie, maxAge });
}

function setUserCookie(res, user) {
  setCookie(res, USER_COOKIE, { sub: user.id, role: user.role }, 'worthub-user', config.cookie.maxAge);
}
function clearUserCookie(res) {
  res.clearCookie(USER_COOKIE, { httpOnly: true, secure: config.cookie.secure, sameSite: config.cookie.sameSite, path: '/' });
}
function setAdminCookie(res, user) {
  setCookie(res, ADMIN_COOKIE, { sub: user.id, role: 'admin' }, 'worthub-admin', config.cookie.maxAge);
}
function clearAdminCookie(res) {
  res.clearCookie(ADMIN_COOKIE, { httpOnly: true, secure: config.cookie.secure, sameSite: config.cookie.sameSite, path: '/' });
}

async function readUser(req, name, issuer) {
  const token = req.cookies?.[name];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret, { issuer });
    return await get('SELECT id, name, username, email, role, blocked, created_at FROM users WHERE id = ?', payload.sub);
  } catch {
    return null;
  }
}

/** Attach req.user when signed in, without blocking guests. */
async function optionalUser(req, _res, next) {
  try {
    const user = await readUser(req, USER_COOKIE, 'worthub-user');
    req.user = user && !user.blocked ? user : null;
  } catch {
    req.user = null;
  }
  next();
}

/** Attach req.admin for the session probe; guests simply get null. */
async function optionalAdmin(req, _res, next) {
  try {
    const user = await readUser(req, ADMIN_COOKIE, 'worthub-admin');
    req.admin = user && user.role === 'admin' && !user.blocked ? user : null;
  } catch {
    req.admin = null;
  }
  next();
}

function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: t('validation.unauthorized') });
  if (req.user.blocked) return res.status(403).json({ error: t('validation.forbidden') });
  next();
}

async function adminRequired(req, res, next) {
  const user = await readUser(req, ADMIN_COOKIE, 'worthub-admin');
  if (!user || user.role !== 'admin' || user.blocked) {
    return res.status(401).json({ error: t('validation.unauthorized') });
  }
  req.admin = user;
  next();
}

/** Hash the IP so logs never store raw addresses. */
function hashIp(req) {
  const ip = String(req.ip || req.socket?.remoteAddress || 'unknown');
  return crypto.createHash('sha256').update(`${ip}:worthub`).digest('hex').slice(0, 20);
}

function clientKey(req) {
  return String(req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 100);
}

module.exports = {
  USER_COOKIE, ADMIN_COOKIE, CSRF_COOKIE,
  provideCsrfToken, requireCsrf, optionalUser, optionalAdmin, requireUser, adminRequired,
  setUserCookie, clearUserCookie, setAdminCookie, clearAdminCookie,
  hashIp, clientKey,
};
