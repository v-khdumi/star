#!/usr/bin/env node

// Simple Node.js startup script for Azure App Service
// This script sets environment variables and starts the server

const fs = require('fs');
const path = require('path');

console.log('🚀 Azure Startup Script - Starting...');

// Set required environment variables for Azure
process.env.PORT = process.env.PORT || '8080';
process.env.NODE_ENV = process.env.NODE_ENV || 'production';

console.log(`📍 PORT: ${process.env.PORT}`);
console.log(`🌍 NODE_ENV: ${process.env.NODE_ENV}`);

// Check if build directory exists
const buildPath = path.join(__dirname, 'build');
if (!fs.existsSync(buildPath)) {
    console.error('❌ Build directory not found at:', buildPath);
    console.log('🔨 Available files:', fs.readdirSync(__dirname));
    process.exit(1);
}

console.log('✅ Build directory found');

const releasePath = path.join(__dirname, 'release.txt');
if (fs.existsSync(releasePath)) {
  process.env.STAR_RELEASE = fs.readFileSync(releasePath, 'utf8').trim();
}

// Check if server directory exists
const serverPath = path.join(__dirname, 'server');
if (!fs.existsSync(serverPath)) {
    console.error('❌ Server directory not found at:', serverPath);
    process.exit(1);
}

console.log('✅ Server directory found');

// Handle process signals
process.on('SIGTERM', () => {
    console.log('🛑 Received SIGTERM, shutting down gracefully');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('🛑 Received SIGINT, shutting down gracefully');
    process.exit(0);
});

// Start the server
console.log('🌟 Starting server...');
try {
    require('./server/index.js');
} catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
}
