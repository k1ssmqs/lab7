// Завантаження і зберігання фото на диску
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');
const { HttpError } = require('./errors');

// multer тримає файл у пам'яті, поки ми не перевіримо, що це справді зображення.
// Тільки після перевірки файл записується в директорію з аргументу --cache.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 10 },
}).single('photo');

// Тип файлу визначаємо за першими байтами («магічними числами»),
// а не за Content-Type чи розширенням, які надсилає клієнт.
function detectImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mime: 'image/png', ext: '.png' };
  }
  if (buffer.length >= 6 && ['GIF87a', 'GIF89a'].includes(buffer.subarray(0, 6).toString('ascii'))) {
    return { mime: 'image/gif', ext: '.gif' };
  }
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF'
      && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { mime: 'image/webp', ext: '.webp' };
  }
  return null;
}

// Перевіряє файл і повертає його тип; кидає 400, якщо це не зображення
function checkImage(file) {
  const type = detectImageType(file.buffer);
  if (!type) {
    throw new HttpError(400, 'Файл не є зображенням (дозволено JPEG, PNG, GIF, WebP)');
  }
  return type;
}

// Записує фото під випадковим іменем (UUID), щоб імена не повторювались
// і клієнт не міг вплинути на шлях до файлу.
async function savePhoto(cacheDir, buffer, type) {
  const filename = crypto.randomUUID() + type.ext;
  await fs.writeFile(path.join(cacheDir, filename), buffer);
  return filename;
}

// Видаляє старе фото; якщо файлу вже немає, це не помилка
async function deletePhoto(cacheDir, filename) {
  if (!filename) return;
  try {
    await fs.unlink(path.join(cacheDir, filename));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(`Не вдалося видалити ${filename}:`, err.message);
  }
}

module.exports = { upload, checkImage, savePhoto, deletePhoto };
