
# Stage 1: Build frontend
FROM node:22-slim AS client

WORKDIR /app/client

COPY client/package*.json ./
RUN npm install

COPY client/ ./
RUN npm run build


# Stage 2: Build and run backend
FROM node:22-slim

WORKDIR /app/server

ENV NODE_ENV=production

# Install tools required by better-sqlite3
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

COPY server/package*.json ./

RUN npm install --omit=dev

COPY server/src ./src

# Copy frontend build into backend
COPY --from=client /app/client/dist /app/client/dist

EXPOSE 5000

CMD ["node", "src/index.js"]

# FROM node:22-slim AS client
# WORKDIR /app/client
# COPY client/package*.json ./
# RUN npm install
# COPY client/ ./
# RUN npm run build

# FROM node:22-slim
# WORKDIR /app/server
# ENV NODE_ENV=production
# COPY server/package*.json ./
# RUN npm install --omit=dev
# COPY server/src ./src
# COPY --from=client /app/client/dist /app/client/dist
# EXPOSE 5000
# CMD ["node", "src/index.js"]
