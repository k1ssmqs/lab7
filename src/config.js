// Читання аргументів командного рядка (commander) і змінних середовища (.env)
const fs = require('node:fs');
const path = require('node:path');
const { Command, InvalidArgumentError } = require('commander');

// Підтягує змінні з файлу .env у process.env (якщо файл є).
// У контейнері змінні вже передані Docker Compose, тож dotenv їх не перезаписує.
require('dotenv').config({ quiet: true });

function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new InvalidArgumentError('порт має бути цілим числом від 1 до 65535.');
  }
  return port;
}

const program = new Command();
program
  .name('inventory-service')
  .description('Сервіс інвентаризації речей')
  // -h зайнятий під --help, тому для адреси використовуємо -H
  .requiredOption('-H, --host <address>', 'адреса, на якій слухає сервер')
  .requiredOption('-p, --port <number>', 'порт сервера', parsePort)
  .requiredOption('-c, --cache <dir>', 'директорія для файлів фото')
  .parse(process.argv);

const options = program.opts();

// Директорію для фото створюємо, якщо її ще немає
const cacheDir = path.resolve(options.cache);
fs.mkdirSync(cacheDir, { recursive: true });

// Налаштування бази беремо тільки із середовища, не з коду
const requiredEnv = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
const missing = requiredEnv.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`error: не задані змінні середовища: ${missing.join(', ')} (див. .env.sample)`);
  process.exit(1);
}

module.exports = {
  host: options.host,
  port: options.port,
  cacheDir,
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  },
};
