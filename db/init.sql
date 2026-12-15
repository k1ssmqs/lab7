-- Скрипт ініціалізації бази. PostgreSQL виконує його автоматично
-- лише під час першого запуску, коли том із даними ще порожній.

CREATE TABLE IF NOT EXISTS items (
    -- Унікальний ідентифікатор генерує сама база; клієнт не може його задати
    id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- Назва обов'язкова і не може складатися лише з пробілів
    name           VARCHAR(200) NOT NULL CHECK (btrim(name) <> ''),
    -- Опис необов'язковий; «немає опису» = порожній рядок
    description    TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 2000),
    -- Ім'я файлу фото в директорії --cache (NULL = фото ще немає)
    photo_filename VARCHAR(255) UNIQUE,
    -- Тип зображення, визначений сервером за вмістом файлу
    photo_mime     VARCHAR(50) CHECK (photo_mime IN ('image/jpeg', 'image/png', 'image/gif', 'image/webp')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Ім'я файлу і тип або обидва задані, або обидва NULL
    CONSTRAINT photo_consistent CHECK ((photo_filename IS NULL) = (photo_mime IS NULL))
);
