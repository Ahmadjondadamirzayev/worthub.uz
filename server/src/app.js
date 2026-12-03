/** Express application factory — shared by `npm start` and Vercel's serverless function. */
const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const config = require('./config');
const { ready } = require('./db');
const { t } = require('./i18n');
const { provideCsrfToken, requireCsrf, optionalUser } = require('./security');
const publicRoutes = require('./routes/public');
const contentRoutes = require('./routes/content');
const practiceRoutes = require('./routes/practice');
const aiRoutes = require('./routes/ai-routes');
const certificateRoutes = require('./routes/certificates');
const userRoutes = require('./routes/user');
const adminRoutes = require('./routes/admin');
const adminContentRoutes = require('./routes/admin-content');
const seo = require('./seo');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));

// Wait for schema creation / first-run seed before touching any route.
app.use((_req, _res, next) => { ready.then(() => next(), next); });

const sameOriginHosts = [
  `localhost:${config.port}`,
  `127.0.0.1:${config.port}`,
  `0.0.0.0:${config.port}`,
  'worthub-uz.onrender.com',
  'worthub-uz.ahmadjondadamirzayev6.workers.dev',
  'worthub.uz',
  'www.worthub.uz',
];

app.use('/api', cors({
  origin(origin, callback) {
    if (!origin || config.allowedOrigins.includes(origin)) return callback(null, true);
    let host = '';
    try { host = new URL(origin).host; } catch { /* malformed */ }
    if (sameOriginHosts.includes(host) || config.allowedOrigins.some((allowed) => {
      try { return new URL(allowed).host === host; } catch { return false; }
    })) return callback(null, true);
    const error = new Error('Not allowed by CORS');
    error.status = 403;
    return callback(error);
  },
  credentials: true,
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(config.uploadDir, { maxAge: '7d' }));

// CSRF cookie on every API call; mutations echo it in the X-CSRF-Token header.
// Auth- and admin-shaped responses depend on cookies, so never let a shared
// cache or the browser serve a stale ETag hit for them.
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use('/api', provideCsrfToken, requireCsrf, optionalUser);

app.use('/api', publicRoutes);
app.use('/api', contentRoutes);
app.use('/api', practiceRoutes);
app.use('/api', aiRoutes);
app.use('/api', certificateRoutes);
app.use('/api', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin', adminContentRoutes);

// Dynamic SEO files are served before the built SPA/static assets so the
// generated DB-backed sitemaps always win over stale build-time copies.
app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').set('Cache-Control', 'public, max-age=3600').send(seo.robots());
});
app.get('/sitemap.xml', (_req, res, next) => {
  seo.sitemapIndex().then((xml) => {
    res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(xml);
  }).catch(next);
});
app.get('/sitemap-:name.xml', (req, res, next) => {
  seo.sitemap(String(req.params.name)).then((xml) => {
    if (!xml) return res.status(404).type('text/plain').send('Not found');
    res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(xml);
  }).catch(next);
});

function resolveDistDir() {
  const candidates = [
    path.resolve(__dirname, '../../client/dist'),
    path.resolve(__dirname, '../client/dist'),
    path.resolve(process.cwd(), 'client/dist'),
  ];
  return candidates.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) || candidates[0];
}
const distDir = resolveDistDir();
let cachedIndex = null;
function getIndexHtml() {
  if (cachedIndex !== null) return cachedIndex;
  const file = path.join(distDir, 'index.html');
  cachedIndex = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  return cachedIndex;
}

const normalizedAdminPath = config.adminPath?.startsWith('/')
  ? config.adminPath
  : `/${config.adminPath || ''}`;

const isSecretPath = (p) =>
  Boolean(normalizedAdminPath && normalizedAdminPath !== '/') &&
  (p === normalizedAdminPath || p.startsWith(`${normalizedAdminPath}/`));

const adminLikePath = /^\/(admin|administrator|administratorpanel|adminpanel|wp-admin|dashboard|panel|secret|manage|control)(?:[-/]|$)/i;

async function serveSpa(req, res, status = 200, next) {
  const html = getIndexHtml();
  if (!html) return res.status(status).type('html').send('<!doctype html><html lang="uz"><title>Worthub</title></html>');
  if (isSecretPath(req.path)) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.status(status).type('html').send(
      html.replace('</head>', '<meta name="robots" content="noindex, nofollow"></head>')
    );
  }
  try {
    const rendered = status === 200 ? await seo.renderPage(req.path) : '';
    return res.status(status).type('html').send(rendered || html);
  } catch (error) {
    if (next) return next(error);
    return res.status(status).type('html').send(html);
  }
}

app.use((req, res, next) => {
  if (adminLikePath.test(req.path) && !isSecretPath(req.path)) return serveSpa(req, res, 404, next);
  next();
});

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: t('validation.notFound') });
    return serveSpa(req, res, adminLikePath.test(req.path) && !isSecretPath(req.path) ? 404 : 200, next);
  });
} else {
  app.use('/api', (_req, res) => res.status(404).json({ error: t('validation.notFound') }));
}

app.use((error, _req, res, _next) => {
  if (error.status && error.message) return res.status(error.status).json({ error: error.message });
  console.error('[api-error]', error);
  return res.status(500).json({ error: t('notify.saveError') });
});

module.exports = app;
