FROM node:22-alpine

WORKDIR /app

# Install dependencies needed for prisma and fetching
RUN apk add --no-cache openssl ca-certificates curl

COPY package*.json ./
RUN npm install

COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Make entrypoint script executable and fix Windows CRLF line endings
RUN apk add --no-cache dos2unix && dos2unix entrypoint.sh && chmod +x entrypoint.sh

EXPOSE 8000

CMD ["./entrypoint.sh"]
