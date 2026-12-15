// Збирає застосунок Express: маршрути та обробку помилок
const express = require('express');
const { createItemsRouter } = require('./routes/items');
const { createFormsRouter } = require('./routes/forms');
const { notFound, errorHandler } = require('./errors');

function createApp(config) {
  const app = express();

  // Головна сторінка перенаправляє на форму реєстрації
  app.get('/', (req, res) => res.redirect('/RegisterForm.html'));

  // Форми, реєстрація і пошук
  app.use(createFormsRouter(config));

  // API речей
  app.use('/items', createItemsRouter(config));

  // Все інше — 404, а потім єдиний обробник помилок
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
