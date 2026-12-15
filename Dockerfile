FROM node:22-alpine

WORKDIR /app

# Спочатку лише package*.json: шар із залежностями кешується
# і не перезбирається, поки не зміняться залежності
COPY package*.json ./
# Ставимо і devDependencies (nodemon), бо це образ для розробки
RUN npm ci

COPY . .

# 3000 — сервер, 9229 — інспектор Node.js
EXPOSE 3000 9229

# Типова команда; у compose.yaml її замінено на запуск через nodemon
CMD ["sh", "-c", "node src/index.js --host \"$HOST\" --port \"$PORT\" --cache \"$CACHE_DIR\""]
