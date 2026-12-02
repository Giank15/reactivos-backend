# --- Etapa 1: Construcción ---
FROM node:22-alpine AS builder
WORKDIR /app

# 1. Habilitar corepack y fijar la versión de pnpm (ajústala a la que uses localmente)
RUN corepack enable
RUN corepack prepare pnpm@12.16.1 --activate 

# 2. Copiar archivos de configuración y dependencias
#    ¡AQUÍ ESTÁ EL FIX! Añadimos pnpm-workspace.yaml
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# (Si tienes un archivo .npmrc, añádelo también a la línea de arriba)

# 3. Instalar dependencias (usando el lockfile que ya está correcto)
RUN pnpm install --frozen-lockfile

# 4. Copiar el resto del código
COPY . .

# 5. Compilar
RUN pnpm build

# --- Etapa 2: Producción ---
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copiar solo lo necesario desde la etapa de construcción
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./
# Si usas workspace y lo necesitas en runtime, también deberías copiarlo aquí:
# COPY --from=builder /app/pnpm-workspace.yaml ./

EXPOSE 4000
CMD ["node", "dist/main"]