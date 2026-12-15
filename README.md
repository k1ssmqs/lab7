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

## Розробка

- Сервер у контейнері запускається через **nodemon** (залежність для розробки): зміна файлів у `src/` чи `docs/` перезапускає його без перезбирання образу. Теки `src`, `public`, `docs` підключені до контейнера як bind mount.
- Інспектор Node.js слухає порт **9229** (доступний лише з `localhost`). У Chrome відкрийте `chrome://inspect` → *Configure…* → `localhost:9229` → *inspect*.
- Колекція Postman: `collection.json` у корені (змінна колекції `baseUrl`, типово `http://localhost:3000`). Імпорт: Postman → *Import* → файл. Для запитів із файлами встановіть *Settings → General → Working directory* = тека проєкту.
- Тестові файли: `test-data/` (два зображення і текстовий файл для перевірки помилки 400).

## Таблиця API

Базова адреса: `http://localhost:3000`. Усі відповіді з помилкою мають однакову структуру:

```json
{ "status": 404, "error": "Not Found", "message": "Річ з id 5 не знайдено" }
```

### Ресурси

| Ресурс | Шлях | Опис |
|---|---|---|
| Колекція речей | `/items` | усі речі |
| Річ | `/items/{id}` | одна річ |
| Фото речі (підресурс) | `/items/{id}/photo` | зображення речі |
| Реєстрація | `/register` | приймає дані форми реєстрації |
| Пошук | `/search` | пошук речі за ідентифікатором |
| Форми | `/RegisterForm.html`, `/SearchForm.html` | HTML-файли форм |
| Документація | `/docs` | Swagger UI |

### Операції

| № | Дія | Метод і шлях | Формат даних | Успіх | Помилки |
|---|---|---|---|---|---|
| 1 | Зареєструвати річ (форма) | `POST /register` | тіло `multipart/form-data` | `201` + `Location` | 400, 415 |
| 2 | Перелік речей | `GET /items` | — | `200` | — |
| 3 | Одна річ | `GET /items/{id}` | — | `200` | 400, 404 |
| 4 | Змінити назву/опис | `PATCH /items/{id}` | тіло `application/json` | `200` | 400, 404, 415 |
| 5 | Отримати фото | `GET /items/{id}/photo` | — | `200` (`image/*`) | 400, 404 |
| 6 | Замінити фото | `PUT /items/{id}/photo` | тіло `multipart/form-data` | `200` | 400, 404, 415 |
| 7 | Видалити річ | `DELETE /items/{id}` | — | `204` | 400, 404 |
| 8 | Знайти річ (форма) | `GET /search` | рядок запиту (`?id=…&includePhoto=on`) | `200` | 400, 404 |
| – | Форма реєстрації | `GET /RegisterForm.html` | — | `200` (`text/html`) | — |
| – | Форма пошуку | `GET /SearchForm.html` | — | `200` (`text/html`) | — |

Для всіх шляхів: інший метод → **405** із заголовком `Allow`; неіснуючий шлях → **404**.

### Дані

**Параметр шляху `id`** — ціле число ≥ 1, обов'язковий. Інакше `400`.

**Річ (відповідь JSON)**

| Поле | Тип | Хто задає | Опис |
|---|---|---|---|
| `id` | integer | сервер | унікальний ідентифікатор |
| `name` | string (1–200) | клієнт | назва, обов'язкова |
| `description` | string (0–2000) | клієнт | опис, порожній рядок якщо немає |
| `photo_url` | string \| null | сервер | посилання на фото, `null` якщо фото немає |
| `created_at` | string (date-time) | сервер | час реєстрації |
| `updated_at` | string (date-time) | сервер | час останньої зміни |

**1. `POST /register`** — `multipart/form-data` (поля задані формою `RegisterForm.html`)

| Поле | Тип | Обов'язкове | Примітка |
|---|---|---|---|
| `inventory_name` | text | так | назва; не порожня, до 200 символів |
| `description` | text | ні | до 2000 символів |
| `photo` | file | ні | JPEG, PNG, GIF, WebP; до 5 МБ |

Відповідь `201`: заголовок `Location: /items/{id}`, тіло — річ (JSON; HTML, якщо `Accept: text/html`).
`400` — немає назви, файл не є зображенням або завеликий. `415` — тіло не `multipart/form-data`.

**4. `PATCH /items/{id}`** — `application/json`

| Поле | Тип | Обов'язкове |
|---|---|---|
| `name` | string | ні, але потрібне хоча б одне з двох полів |
| `description` | string | ні |

Інші поля (`id`, `photo_url`…) → `400`. Відповідь `200` — оновлена річ.

**5. `GET /items/{id}/photo`** — відповідь `200` з `Content-Type: image/jpeg|png|gif|webp` (без `Content-Disposition: attachment`, браузер показує зображення). `404` — речі немає або фото ще не завантажене.

**6. `PUT /items/{id}/photo`** — `multipart/form-data`, поле `photo` (file, обов'язкове). Відповідь `200` — річ з новим `photo_url`. Старий файл видаляється.

**7. `DELETE /items/{id}`** — відповідь `204` без тіла. Файл фото видаляється.

**8. `GET /search`** — параметри рядка запиту (поля задані формою `SearchForm.html`)

| Параметр | Тип | Обов'язковий | Примітка |
|---|---|---|---|
| `id` | integer | так | ідентифікатор речі |
| `includePhoto` | string | ні | якщо параметр присутній — у відповіді є `photo_url` |

Відповідь `200` — річ (JSON; HTML, якщо `Accept: text/html`).

### Зміни таблиці після Частини 2

До методички додано готові форми `RegisterForm.html` і `SearchForm.html`, тому API змінено під них:

| Було | Стало | Причина |
|---|---|---|
| `POST /items`, поле `name` | `POST /register`, поле `inventory_name` | `action` і назви полів задані формою реєстрації |
| `POST /search`, тіло urlencoded, поле `include_photo` | `GET /search`, рядок запиту, параметр `includePhoto` | форма пошуку надсилає `method="GET"` |
| форми за шляхами `GET /register`, `GET /search` | `GET /RegisterForm.html`, `GET /SearchForm.html` | шлях `/search` тепер виконує пошук |
| `POST /search` → 415 | немає | у GET-запиту немає тіла |
