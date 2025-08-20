// Load environment variables from the correct path
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const config = {
  // Server configuration
  PORT: process.env.PORT || 8080,
  
  // JWT configuration
  JWT_SECRET: process.env.JWT_SECRET || 'Kha2025SecretPerformingArts!',
  SESSION_TIMEOUT: process.env.SESSION_TIMEOUT || '24h',
  
  // Security configuration
  BCRYPT_SALT_ROUNDS: parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12,
  
  // Admin configuration
  DEFAULT_ADMIN: {
    email: process.env.DEFAULT_ADMIN_EMAIL || 'test@admin.com',
    password: process.env.DEFAULT_ADMIN_PASSWORD || 'admin123',
    first_name: process.env.DEFAULT_ADMIN_FIRST_NAME || 'Test',
    last_name: process.env.DEFAULT_ADMIN_LAST_NAME || 'Administrator'
  },  // Azure OpenAI configuration
  azure: {
    openai: {
      apiKey: process.env.AZURE_OPENAI_KEY || process.env.AZURE_OPENAI_API_KEY,
      endpoint: process.env.AZURE_OPENAI_ENDPOINT,
      deploymentName: process.env.AZURE_OPENAI_DEPLOYMENT || process.env.AZURE_OPENAI_DEPLOYMENT_NAME,
      apiVersion: process.env.AZURE_OPENAI_API_VERSION || '2024-02-15-preview'
    }
  }
};

module.exports = config;
