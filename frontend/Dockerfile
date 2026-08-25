FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Build the frontend application
ENV VITE_API_URL="http://localhost:8000"
RUN npm run build

EXPOSE 3000

# Start the server (react-router-serve)
CMD ["npm", "run", "start"]
