#!/bin/sh

echo "🌊 Kraken: Waiting for database..."

npx prisma generate

npx prisma db push

echo "🚀 Kraken: Database ready. Starting application..."

npm run dev