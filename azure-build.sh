#!/bin/bash
# Azure Deployment Build Script

echo "🚀 Starting Azure deployment build process..."

# Set environment variables for build optimization
export NODE_ENV=production
export CI=false
export GENERATE_SOURCEMAP=false
export NODE_OPTIONS="--max-old-space-size=2048"

# Install dependencies with production optimization
echo "📦 Installing dependencies..."
npm ci --only=production

# Build the frontend
echo "🏗️ Building frontend..."
npm run build

echo "✅ Build completed successfully!"
