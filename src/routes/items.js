// Ресурс «речі» (/items) і підресурс «фото речі» (/items/:id/photo)
const express = require('express');
const path = require('node:path');
const { pool } = require('../db');
const { HttpError, methodNotAllowed, requireContentType } = require('../errors');
const { parseId, parseName, parseDescription } = require('../validation');
const { upload, checkImage, savePhoto, deletePhoto } = require('../photos');

// Перетворює рядок таблиці на JSON-представлення речі.
// Назву файлу на диску клієнт не бачить — лише посилання на підресурс.
function toItem(row, { withPhoto = true } = {}) {
  const item = {
    id: row.id,
    name: row.name,
    description: row.description,
  };
  if (withPhoto) item.photo_url = row.photo_filename ? `/items/${row.id}/photo` : null;
  item.created_at = row.created_at;
  item.updated_at = row.updated_at;
  return item;
}

async function findItem(id) {
  const { rows } = await pool.query('SELECT * FROM items WHERE id = $1', [id]);
  if (rows.length === 0) throw new HttpError(404, `Річ з id ${id} не знайдено`);
  return rows[0];
}

function createItemsRouter(config) {
  const router = express.Router();

  router.route('/')
    // 2. Перелік усіх речей
    .get(async (req, res) => {
      const { rows } = await pool.query('SELECT * FROM items ORDER BY id');
      res.json(rows.map((row) => toItem(row)));
    })
    .all(methodNotAllowed(['GET', 'HEAD']));

  router.route('/:id')
    // 3. Одна річ
    .get(async (req, res) => {
      const row = await findItem(parseId(req.params.id));
      res.json(toItem(row));
    })
    // 4. Зміна назви та/або опису (JSON)
    .patch(requireContentType('application/json'), express.json(), async (req, res) => {
      const id = parseId(req.params.id);
      const body = req.body;
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new HttpError(400, 'Тіло запиту має бути JSON-об’єктом');
      }
      const allowed = ['name', 'description'];
      const unknown = Object.keys(body).filter((key) => !allowed.includes(key));
      if (unknown.length > 0) {
        throw new HttpError(400, `Поля не можна змінювати: ${unknown.join(', ')}. Дозволено: name, description`);
      }
      if (!('name' in body) && !('description' in body)) {
        throw new HttpError(400, 'Потрібно передати хоча б одне поле: name або description');
      }
      const name = 'name' in body ? parseName(body.name) : null;
      const description = 'description' in body ? parseDescription(body.description) : null;

      // COALESCE: якщо поле не передали ($2 або $3 = NULL), лишаємо старе значення
      const { rows } = await pool.query(
        `UPDATE items
            SET name = COALESCE($2, name),
                description = COALESCE($3, description),
                updated_at = now()
          WHERE id = $1
      RETURNING *`,
        [id, name, description],
      );
      if (rows.length === 0) throw new HttpError(404, `Річ з id ${id} не знайдено`);
      res.json(toItem(rows[0]));
    })
    // 7. Видалення речі
    .delete(async (req, res) => {
      const id = parseId(req.params.id);
      const { rows } = await pool.query(
        'DELETE FROM items WHERE id = $1 RETURNING photo_filename',
        [id],
      );
      if (rows.length === 0) throw new HttpError(404, `Річ з id ${id} не знайдено`);
      await deletePhoto(config.cacheDir, rows[0].photo_filename);
      res.status(204).end();
    })
    .all(methodNotAllowed(['GET', 'HEAD', 'PATCH', 'DELETE']));

  router.route('/:id/photo')
    // 5. Саме фото — браузер показує його як зображення
    .get(async (req, res) => {
      const row = await findItem(parseId(req.params.id));
      if (!row.photo_filename) throw new HttpError(404, `У речі з id ${row.id} ще немає фото`);
      res.type(row.photo_mime);                 // Content-Type: image/...
      res.set('X-Content-Type-Options', 'nosniff');
      // Без Content-Disposition: attachment, тому браузер показує фото, а не завантажує
      res.sendFile(path.join(config.cacheDir, row.photo_filename));
    })
    // 6. Заміна фото (multipart/form-data, поле photo)
    .put(requireContentType('multipart/form-data'), upload, async (req, res) => {
      const id = parseId(req.params.id);
      await findItem(id); // спочатку 404, якщо речі немає
      if (!req.file || req.file.size === 0) throw new HttpError(400, "Файл у полі photo обов'язковий");
      const type = checkImage(req.file);
      const filename = await savePhoto(config.cacheDir, req.file.buffer, type);

      // Одним запитом записуємо нове фото і дізнаємося ім'я старого
      const { rows } = await pool.query(
        `UPDATE items AS i
            SET photo_filename = $2, photo_mime = $3, updated_at = now()
           FROM (SELECT id, photo_filename AS old_filename FROM items WHERE id = $1 FOR UPDATE) AS old
          WHERE i.id = old.id
      RETURNING i.*, old.old_filename`,
        [id, filename, type.mime],
      );
      if (rows.length === 0) {
        await deletePhoto(config.cacheDir, filename);
        throw new HttpError(404, `Річ з id ${id} не знайдено`);
      }
      await deletePhoto(config.cacheDir, rows[0].old_filename); // старе фото більше не потрібне
      res.json(toItem(rows[0]));
    })
    .all(methodNotAllowed(['GET', 'HEAD', 'PUT']));

  return router;
}

module.exports = { createItemsRouter, toItem, findItem };
