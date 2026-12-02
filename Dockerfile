# --- Etapa 1: Construcción ---
FROM node:22-alpine AS builder
WORKDIR /app

# Fijamos la versión de pnpm (cambia 10.0.0 por tu versión local)
RUN corepack enable
RUN corepack prepare pnpm@12.16.1 --activate 

# Copiamos los archivos necesarios (incluyendo el workspace para los overrides)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Instalamos TODAS las dependencias
RUN pnpm install --frozen-lockfile

# Copiamos el código y compilamos
COPY . .
RUN pnpm build

# --- Etapa 2: Producción ---
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# 1. Volvemos a habilitar pnpm en la etapa final
RUN corepack enable
RUN corepack prepare pnpm@12.16.1 --activate 

# 2. Copiamos SOLO los archivos de configuración
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# 3. Instalamos SOLO las dependencias de producción (--prod)
#    Esto creará un node_modules limpio y funcional dentro de esta etapa
RUN pnpm install --prod --frozen-lockfile

# 4. Copiamos el código ya compilado desde la etapa 'builder'
COPY --from=builder /app/dist ./dist

# 5. ¡AQUÍ ESTÁ EL FIX! Copiamos la carpeta public si existe
COPY --from=builder /app/public ./public

EXPOSE 4000
CMD ["node", "dist/main"]