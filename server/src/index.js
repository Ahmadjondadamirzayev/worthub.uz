/** Local development / production Node entry point. Vercel uses api/index.js instead. */
const config = require('./config');
const { ready } = require('./db');
const app = require('./app');

ready.then(() => {
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`API ready on http://localhost:${config.port}`);
  });
}).catch((error) => {
  console.error('Startup failed:', error);
  process.exit(1);
});
