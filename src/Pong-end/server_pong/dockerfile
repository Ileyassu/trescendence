# Use Node.js
FROM node:22-alpine

# Set working directory
WORKDIR /app

# Install dependencies
COPY package.json .
COPY package-lock.json .
RUN npm install
# Copy package files
COPY . .


# Copy source code


# Expose port
EXPOSE 3001

# Start development server
CMD ["npm", "run", "dev"]