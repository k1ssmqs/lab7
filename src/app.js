// Збирає застосунок Express. Поки що це лише каркас:
// маршрути сервісу з'являться в Частині 3.
const express = require('express');

function createApp(config) {
  const app = express();

  // Перевірка, що сервер працює
  app.get('/', (req, res) => {
    res.json({ status: 'ok', service: 'inventory', cacheDir: config.cacheDir });
  });

  return app;
}

module.exports = createApp;
