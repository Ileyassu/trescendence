FROM node:22-alpine AS builder

RUN mkdir /app

COPY . /app
WORKDIR /app
RUN npm install

EXPOSE 2004

CMD ["node", "server.js"]
