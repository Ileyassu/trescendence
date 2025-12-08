FROM node:22-slim

WORKDIR /app

# COPY package*.json ./

COPY . .

RUN npm install

EXPOSE 5173

# Disable SSL verification for development
ENV NODE_TLS_REJECT_UNAUTHORIZED=0

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
