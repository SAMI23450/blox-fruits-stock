FROM node:22-alpine

WORKDIR /app

# Zero npm dependencies – just copy source
COPY package.json ./
COPY src ./src
COPY public ./public

# Persistent history volume
ENV DATA_DIR=/data
ENV PORT=3000
ENV NODE_ENV=production

RUN mkdir -p /data

EXPOSE 3000

CMD ["node", "src/server.js"]
