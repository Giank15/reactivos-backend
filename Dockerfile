# --- Etapa 1: Construcción ---
FROM node:22-alpine AS builder
WORKDIR /app
RUN corepack enable
# Copia los archivos de dependencias
COPY package.json pnpm-lock.yaml ./
# Instala TODAS las dependencias (incluyendo dev, necesarias para compilar)
RUN pnpm install --frozen-lockfile
# Copia el resto del código
COPY . .
# Compila la aplicación (genera la carpeta dist/)
RUN pnpm build

# --- Etapa 2: Producción ---
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
# Copia solo lo necesario desde la etapa de construcción
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./

EXPOSE 3000
# Comando para iniciar la API (asegúrate de que coincida con tu script de start:prod)
CMD ["node", "dist/main"]