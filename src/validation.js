// Перевірка вхідних даних від клієнта
const { HttpError } = require('./errors');

const NAME_MAX = 200;
const DESCRIPTION_MAX = 2000;
const INT_MAX = 2147483647; // межа типу INTEGER у PostgreSQL

// Ідентифікатор: додатне ціле число (з параметра шляху або поля форми)
function parseId(value) {
  const text = String(value ?? '').trim();
  if (!/^\d+$/.test(text) || Number(text) < 1 || Number(text) > INT_MAX) {
    throw new HttpError(400, 'Ідентифікатор має бути додатним цілим числом');
  }
  return Number(text);
}

// Назва: обов'язковий непорожній рядок.
// field — як поле називається в запиті (у формі inventory_name, у JSON name)
function parseName(value, field = 'name') {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `Поле ${field} обов'язкове і не може бути порожнім`);
  }
  const name = value.trim();
  if (name.length > NAME_MAX) {
    throw new HttpError(400, `Поле ${field} не може бути довшим за ${NAME_MAX} символів`);
  }
  return name;
}

// Опис: необов'язковий рядок (порожній рядок — «без опису»)
function parseDescription(value) {
  if (value === undefined) return '';
  if (typeof value !== 'string') {
    throw new HttpError(400, 'Поле description має бути рядком');
  }
  const description = value.trim();
  if (description.length > DESCRIPTION_MAX) {
    throw new HttpError(400, `Поле description не може бути довшим за ${DESCRIPTION_MAX} символів`);
  }
  return description;
}

module.exports = { parseId, parseName, parseDescription };
