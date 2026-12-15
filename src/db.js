// Пул з'єднань з PostgreSQL
const { Pool } = require('pg');
const config = require('./config');

const pool = new Pool(config.db);

// Перевірка з'єднання під час запуску. База в сусідньому контейнері
// може стартувати трохи пізніше, тому робимо кілька спроб.
async function waitForDb(attempts = 10, delayMs = 2000) {
  for (let i = 1; i <= attempts; i++) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (err) {
      console.log(`База ще недоступна (спроба ${i}/${attempts}): ${err.message}`);
      if (i === attempts) throw err;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

module.exports = { pool, waitForDb };
