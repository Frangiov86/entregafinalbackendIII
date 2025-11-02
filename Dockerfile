# =========================
# Etapa 1: Dependencias
# =========================
FROM node:20.18.1-alpine3.20 AS deps
WORKDIR /app
# Se copia solo manifests para aprovechar la caché
COPY package*.json ./
# Instalamos dependencias de prod (omitimos dev para imagen final)
RUN npm ci --omit=dev


# =========================
# Etapa 2: Runtime
# =========================
FROM node:20.18.1-alpine3.20 AS runner
WORKDIR /app
ENV NODE_ENV=production
# Copiamos node_modules ya resuelto en deps
COPY --from=deps /app/node_modules ./node_modules
# Copiamos el resto del proyecto
COPY . .
# Puerto expuesto por la app
EXPOSE 8080
# Por defecto, el server levanta con src/server.js
CMD ["node", "src/server.js"]