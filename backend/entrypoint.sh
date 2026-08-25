#!/bin/sh
set -e

echo "Running Prisma DB Push..."
npx prisma db push --accept-data-loss

echo "Running Prisma Seed..."
npm run seed

echo "Starting Backend Server..."
npm run start
