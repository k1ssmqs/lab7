// Збирає застосунок Express: маршрути, документацію, обробку помилок
const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');
const { createItemsRouter } = require('./routes/items');
const { createFormsRouter } = require('./routes/forms');
const { notFound, errorHandler } = require('./errors');

const specPath = path.join(__dirname, '..', 'docs', 'openapi.yaml');

function createApp(config) {
  const app = express();

  // Головна сторінка перенаправляє на форму реєстрації
  app.get('/', (req, res) => res.redirect('/RegisterForm.html'));

  // Форми, реєстрація і пошук
  app.use(createFormsRouter(config));

  // API речей
  app.use('/items', createItemsRouter(config));

  // Документація: специфікація OpenAPI лежить в одному файлі docs/openapi.yaml
  const spec = YAML.parse(fs.readFileSync(specPath, 'utf8'));
  app.get('/openapi.yaml', (req, res) => res.sendFile(specPath));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));

  // Все інше — 404, а потім єдиний обробник помилок
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
