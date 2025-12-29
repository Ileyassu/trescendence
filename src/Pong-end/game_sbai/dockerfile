# Use Node.js
FROM node:22-alpine

# Set working directory
WORKDIR /app

COPY package.json .
COPY package-lock.json .
# Install dependencies
RUN npm install

# Copy package files
COPY . .


# Copy source code


# Expose port
EXPOSE 3002

# Start development server
CMD ["npm", "run", "dev"]