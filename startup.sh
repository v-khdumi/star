#!/bin/bash
# Azure App Service startup script for Node.js application

echo "🚀 Starting Azure deployment process..."
echo "📍 Current directory: $(pwd)"
echo "📁 Contents: $(ls -la)"

# Set environment variables for Azure
export PORT=8080
export NODE_ENV=production
export WEBSITE_NODE_DEFAULT_VERSION=22.15.0

# Display environment info
echo "🔧 Environment Configuration:"
echo "  - Node version: $(node --version)"
echo "  - npm version: $(npm --version)"
echo "  - PORT: $PORT"
echo "  - NODE_ENV: $NODE_ENV"

# Check if build directory exists
if [ ! -d "build" ]; then
    echo "❌ Build directory not found. Running build process..."
    npm run build:azure
    
    if [ $? -ne 0 ]; then
        echo "❌ Build failed. Exiting..."
        exit 1
    fi
else
    echo "✅ Build directory found"
fi

# Install production dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm ci --only=production
    
    if [ $? -ne 0 ]; then
        echo "❌ Dependency installation failed. Exiting..."
        exit 1
    fi
else
    echo "✅ Dependencies already installed"
fi

# Verify server files exist
if [ ! -f "server/index.js" ]; then
    echo "❌ Server file not found at server/index.js"
    exit 1
fi

echo "🌟 Starting Node.js server..."
exec node server/index.js
