// Точка входу: читає налаштування, перевіряє базу і запускає сервер
const config = require('./config');
const { waitForDb } = require('./db');
const createApp = require('./app');

async function main() {
  await waitForDb();
  console.log(`Підключено до PostgreSQL: ${config.db.host}:${config.db.port}/${config.db.database}`);

  const app = createApp(config);
  app.listen(config.port, config.host, () => {
    console.log(`Сервер інвентаризації працює на http://${config.host}:${config.port}`);
    console.log(`Фото зберігаються в ${config.cacheDir}`);
  });
}

main().catch((err) => {
  console.error('Не вдалося запустити сервер:', err.message);
  process.exit(1);
});
