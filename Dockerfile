FROM node:20-alpine
WORKDIR /app

# Install build dependencies
COPY package*.json ./
RUN npm install

# Copy all source files
COPY . .

# Build frontend production bundle (Vite dist)
RUN npm run build

# Expose port
EXPOSE 3001

ENV NODE_ENV=production
ENV PORT=3001

# Run backend which also serves frontend static files
CMD ["node", "server.js"]
