// Єдина обробка помилок для всіх операцій
const { page, escapeHtml } = require('./views');

// Помилка з HTTP-кодом, яку кидають обробники маршрутів
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Для існуючого шляху з непідтримуваним методом: 405 + заголовок Allow
function methodNotAllowed(allowed) {
  return (req, res, next) => {
    res.set('Allow', allowed.join(', '));
    next(new HttpError(405, `Метод ${req.method} не підтримується для ${req.originalUrl}. Дозволено: ${allowed.join(', ')}`));
  };
}

// Перевірка формату тіла запиту (Content-Type) до того, як його розбирати
function requireContentType(type) {
  return (req, res, next) => {
    if (!req.is(type)) {
      return next(new HttpError(415, `Тіло запиту має бути у форматі ${type}`));
    }
    next();
  };
}

// Маршрут не знайдено
function notFound(req, res, next) {
  next(new HttpError(404, `Шлях ${req.originalUrl} не існує`));
}

const statusTexts = {
  400: 'Bad Request', 404: 'Not Found', 405: 'Method Not Allowed',
  415: 'Unsupported Media Type', 500: 'Internal Server Error',
};

// Обробник помилок Express (4 аргументи). Express 5 сам передає сюди
// помилки з async-обробників, тому try/catch у маршрутах не потрібен.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = 500;
  let message = 'Внутрішня помилка сервера';

  if (err instanceof HttpError) {
    status = err.status;
    message = err.message;
  } else if (err.name === 'MulterError') {
    // Файл завеликий, неочікуване поле з файлом тощо
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Файл завеликий (максимум 5 МБ)'
      : `Помилка завантаження файлу: ${err.message} (поле ${err.field ?? '-'})`;
  } else if (err.type === 'entity.parse.failed') {
    // Некоректний JSON у тілі запиту (express.json)
    status = 400;
    message = 'Некоректний JSON у тілі запиту';
  } else if (err.status === 404 || err.statusCode === 404) {
    // res.sendFile не знайшов файл на диску
    status = 404;
    message = 'Файл фото не знайдено';
  } else {
    console.error(err);
  }

  const body = { status, error: statusTexts[status] ?? 'Error', message };

  res.status(status);
  // JSON — для API-клієнтів (і за замовчуванням), HTML — для браузера після форми
  res.format({
    json: () => res.json(body),
    html: () => res.send(page(`Помилка ${status}`,
      `<p class="error"><b>${status} ${escapeHtml(body.error)}</b></p>
       <p>${escapeHtml(message)}</p>
       <p><a href="/RegisterForm.html">Реєстрація</a> · <a href="/SearchForm.html">Пошук</a></p>`)),
    default: () => res.json(body),
  });
}

module.exports = { HttpError, methodNotAllowed, requireContentType, notFound, errorHandler };
