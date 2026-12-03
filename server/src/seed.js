/**
 * Seed/reset the Worthub database with all starter vocabulary and the first
 * admin account. Usage: npm run seed  (add --check to validate without writing)
 */
const config = require('./config');
const { applySeed, dbPath, count, ready } = require('./db');

(async () => {
  try {
    await ready;
    if (process.argv.includes('--check')) {
      const { parseSeed } = require('./vocab');
      const { rawSeed } = require('./seed-data');
      const groups = parseSeed(rawSeed);
      const total = groups.reduce((sum, group) => sum + group.lines.length, 0);
      console.log(`Seed check OK: ${total} ta so‘z, ${groups.length} ta dars.`);
      process.exit(0);
    }
    const result = await applySeed({ force: true });
    const target = config.database.remote ? `${config.database.url} (Turso)` : dbPath;
    console.log(`Seed complete: ${target}`);
    console.log(`Darajalar: ${result.levels} | Darslar: ${result.lessons} | So‘zlar: ${result.words}`);
    console.log(`Jami so‘zlar bazada: ${await count('words')}`);
    console.log(`Admin: ${process.env.ADMIN_USERNAME || 'admin'}`);
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
})();
