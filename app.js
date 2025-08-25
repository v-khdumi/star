// Azure Web App Entry Point for STAR Performing Arts Application
// This file serves as the main entry point for Azure deployment

console.log('🚀 Starting STAR application in Azure...');
console.log(`📍 PORT: ${process.env.PORT || 8080}`);
console.log(`🌍 NODE_ENV: ${process.env.NODE_ENV || 'production'}`);
console.log(`🔧 Process working directory: ${process.cwd()}`);

// Set production environment variables
process.env.NODE_ENV = process.env.NODE_ENV || 'production';

// Start the integrated server (both API and React app)
require('./server/index.js');

console.log('✅ STAR application entry point loaded successfully');
