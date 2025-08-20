# Multi-stage build for Romanian Theater Application - Azure Optimized
FROM node:22-alpine AS build

WORKDIR /app

# Set Node.js memory limit for build
ENV NODE_OPTIONS="--max-old-space-size=512"
ENV CI=false
ENV GENERATE_SOURCEMAP=false

# Copy package files for frontend
COPY package*.json ./
COPY server/package*.json ./server/

# Install dependencies
RUN npm install
RUN cd server && npm install

# Copy source code
COPY . .

# Build the React frontend with memory optimization
RUN npm run build:azure

# Production stage
FROM node:22-alpine AS production

WORKDIR /app

# Copy server package files
COPY server/package*.json ./

# Install only production dependencies
RUN npm install --only=production

# Copy server source code
COPY server/ ./

# Copy built frontend from build stage
COPY --from=build /app/build ./public

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Change ownership of app directory
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port (Azure Web App expects port 8080)
EXPOSE 8080

# Set environment variables for production
ENV NODE_ENV=production
ENV PORT=8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/health || exit 1

# Start the application
CMD ["node", "index.js"]

# Start the server
CMD ["node", "index.js"]
