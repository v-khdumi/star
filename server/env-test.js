// Simple test to check if environment variables are being loaded
const path = require('path');

console.log('=== Environment Variable Test ===');
console.log('Current working directory:', process.cwd());

const envPath = path.join(__dirname, '../.env');
console.log('Trying to load .env from:', envPath);

try {
  const fs = require('fs');
  if (fs.existsSync(envPath)) {
    console.log('✅ .env file exists');
  } else {
    console.log('❌ .env file does not exist');
  }
} catch (error) {
  console.log('❌ Error checking .env file:', error.message);
}

// Try to load dotenv
console.log('Loading dotenv...');
const dotenv = require('dotenv');
const result = dotenv.config({ path: envPath });

if (result.error) {
  console.log('❌ Dotenv error:', result.error);
} else {
  console.log('✅ Dotenv loaded successfully');
}

// Check if the variables are loaded
console.log('\n=== Environment Variables ===');
console.log('AZURE_OPENAI_ENDPOINT:', process.env.AZURE_OPENAI_ENDPOINT || 'NOT SET');
console.log('AZURE_OPENAI_KEY:', process.env.AZURE_OPENAI_KEY ? 'SET' : 'NOT SET');
console.log('AZURE_OPENAI_DEPLOYMENT:', process.env.AZURE_OPENAI_DEPLOYMENT || 'NOT SET');
console.log('AZURE_OPENAI_API_VERSION:', process.env.AZURE_OPENAI_API_VERSION || 'NOT SET');
console.log('=== End Test ===');
