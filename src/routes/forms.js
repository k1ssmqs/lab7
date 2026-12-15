// Веб-форми (файли викладача) та операції, які вони викликають:
// реєстрація речі (POST /register) і пошук (GET /search)
const express = require('express');
const path = require('node:path');
const { pool } = require('../db');
const { HttpError, methodNotAllowed, requireContentType } = require('../errors');
const { parseId, parseName, parseDescription } = require('../validation');
const { upload, checkImage, savePhoto, deletePhoto } = require('../photos');
const { toItem } = require('./items');
const { page, itemTable } = require('../views');

const publicDir = path.join(__dirname, '..', '..', 'public');

function createFormsRouter(config) {
  const router = express.Router();

  // HTML-файли форм
  router.route('/RegisterForm.html')
    .get((req, res) => res.sendFile(path.join(publicDir, 'RegisterForm.html')))
    .all(methodNotAllowed(['GET', 'HEAD']));

  router.route('/SearchForm.html')
    .get((req, res) => res.sendFile(path.join(publicDir, 'SearchForm.html')))
    .all(methodNotAllowed(['GET', 'HEAD']));

  // 1. Реєстрація речі (форма реєстрації, multipart/form-data)
  router.route('/register')
    .post(requireContentType('multipart/form-data'), upload, async (req, res) => {
      const body = req.body ?? {};
      // Назва поля задана формою викладача: inventory_name
      const name = parseName(body.inventory_name, 'inventory_name');
      const description = parseDescription(body.description);

      let filename = null;
      let mime = null;
      // Фото необов'язкове: річ можна зареєструвати і додати фото пізніше.
      // Порожній файл (0 байт) вважаємо відсутнім фото — так робить, наприклад, Swagger UI
      if (req.file && req.file.size > 0) {
        const type = checkImage(req.file);
        filename = await savePhoto(config.cacheDir, req.file.buffer, type);
        mime = type.mime;
      }

      let row;
      try {
        const { rows } = await pool.query(
          `INSERT INTO items (name, description, photo_filename, photo_mime)
           VALUES ($1, $2, $3, $4) RETURNING *`,
          [name, description, filename, mime],
        );
        row = rows[0];
      } catch (err) {
        await deletePhoto(config.cacheDir, filename); // не залишаємо «осиротілий» файл
        throw err;
      }

      const item = toItem(row);
      // Створений ресурс живе за адресою /items/{id}
      res.status(201).location(`/items/${item.id}`);
      res.format({
        json: () => res.json(item),
        html: () => res.send(page(`Річ №${item.id} зареєстровано`, itemTable(item))),
      });
    })
    .all(methodNotAllowed(['POST']));

  // 8. Пошук за ідентифікатором (форма пошуку, GET із параметрами в рядку запиту)
  router.route('/search')
    .get(async (req, res) => {
      // req.query розбирає вбудований парсер рядка запиту Express
      const id = parseId(req.query.id);
      // Вимкнений checkbox браузер не надсилає взагалі,
      // тому перевіряємо наявність параметра, а не його значення
      const includePhoto = Object.hasOwn(req.query, 'includePhoto');

      const { rows } = await pool.query('SELECT * FROM items WHERE id = $1', [id]);
      if (rows.length === 0) throw new HttpError(404, `Річ з id ${id} не знайдено`);

      const item = toItem(rows[0], { withPhoto: includePhoto });
      res.format({
        json: () => res.json(item),
        html: () => res.send(page(`Знайдено річ №${item.id}`, itemTable(item))),
      });
    })
    .all(methodNotAllowed(['GET', 'HEAD']));

  return router;
}

module.exports = { createFormsRouter };
