// Ресурс «речі» (/items) і підресурс «фото речі» (/items/:id/photo)
const express = require('express');
const { pool } = require('../db');
const { HttpError, methodNotAllowed } = require('../errors');
const { parseId } = require('../validation');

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

// eslint-disable-next-line no-unused-vars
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
    .all(methodNotAllowed(['GET', 'HEAD']));

  return router;
}

module.exports = { createItemsRouter, toItem, findItem };
