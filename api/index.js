/**
 * Vercel serverless entry point.
 *
 * Vercel calls this function with (req, res); exporting the Express app keeps
 * all API routes, SPA fallback, noindex headers and admin-like 404s identical
 * to the local server. No `listen()` happens here.
 */
module.exports = require('../server/src/app');
