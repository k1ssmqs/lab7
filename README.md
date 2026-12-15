# Сервіс інвентаризації (лабораторна робота №7)

Веб-сервіс на Express.js 5 для обліку речей (ноутбуків, проєкторів, меблів кафедри).
Дані зберігаються в PostgreSQL, фото — файлами на диску. Сервер і база працюють у Docker.

## Що потрібно

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (з Docker Compose)
- Git

Node.js на комп'ютері не обов'язковий: усе запускається в контейнерах.

## Запуск

```bash
git clone <адреса репозиторію>
cd lab7
cp .env.sample .env        # Windows PowerShell: Copy-Item .env.sample .env
# відкрийте .env і задайте власний пароль DB_PASSWORD
docker compose up --build
```

Після запуску:

| Адреса | Що там |
|---|---|
| http://localhost:3000/ | перевірка, що сервер працює |

Зупинка: `docker compose down` (дані і фото зберігаються в томах `pgdata` і `photos`).
Повне очищення разом із даними: `docker compose down --volumes`.

## Аргументи командного рядка

```
node src/index.js --host <address> --port <number> --cache <dir>
```

| Аргумент | Опис |
|---|---|
| `-H, --host` | адреса, на якій слухає сервер (у контейнері `0.0.0.0`) |
| `-p, --port` | порт сервера |
| `-c, --cache` | директорія для фото (створюється, якщо її немає) |

Усі три обов'язкові. У контейнері їх значення підставляються зі змінних `HOST`, `PORT`, `CACHE_DIR` файлу `.env`.
