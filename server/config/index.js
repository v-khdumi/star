const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });
dotenv.config({ path: path.join(__dirname, '../../.env') });

if (process.env.NODE_ENV === 'production' && (process.env.JWT_SECRET?.trim().length ?? 0) < 32) {
  throw new Error('Production requires a JWT_SECRET of at least 32 characters');
}

if (Boolean(process.env.DEFAULT_ADMIN_EMAIL) !== Boolean(process.env.DEFAULT_ADMIN_PASSWORD)) {
  throw new Error('Set both DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_PASSWORD, or neither');
}

module.exports = {
  PORT: process.env.PORT || 8080,
  JWT_SECRET: process.env.JWT_SECRET || require('crypto').randomBytes(32).toString('hex'),
  SESSION_TIMEOUT: process.env.SESSION_TIMEOUT || '24h',
  BCRYPT_SALT_ROUNDS: parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12,
  DEFAULT_ADMIN: {
    email: process.env.DEFAULT_ADMIN_EMAIL,
    password: process.env.DEFAULT_ADMIN_PASSWORD,
    first_name: process.env.DEFAULT_ADMIN_FIRST_NAME || 'STAR',
    last_name: process.env.DEFAULT_ADMIN_LAST_NAME || 'Administrator'
  },
  azure: {
    openai: {
      apiKey: process.env.AZURE_OPENAI_KEY,
      endpoint: process.env.AZURE_OPENAI_ENDPOINT,
      deploymentName: process.env.AZURE_OPENAI_DEPLOYMENT,
      apiVersion: process.env.AZURE_OPENAI_API_VERSION || '2024-02-15-preview'
    }
  }
};
