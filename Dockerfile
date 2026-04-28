FROM node:20-alpine
WORKDIR /app

# 1. Install dependencies first (Layer Caching)
COPY package*.json ./
RUN npm ci

# 2. Copy Prisma schema specifically for generation
# This allows prisma to generate before the full copy
COPY prisma ./prisma/
RUN npx prisma generate

# 3. Copy everything else (Respects .dockerignore)
COPY . .

# 4. Build the app
# The .dockerignore will prevent 'old/' from causing build errors here
RUN npm run build

EXPOSE 3000

# Make sure the script is executable
RUN chmod +x scripts/entrypoint.sh

CMD ["sh", "scripts/entrypoint.sh"]