// Debug script to test Azure OpenAI configuration loading
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

console.log('🔍 Environment Variables Debug:');
console.log('AZURE_OPENAI_ENDPOINT:', process.env.AZURE_OPENAI_ENDPOINT);
console.log('AZURE_OPENAI_KEY:', process.env.AZURE_OPENAI_KEY ? 'SET' : 'MISSING');
console.log('AZURE_OPENAI_API_KEY:', process.env.AZURE_OPENAI_API_KEY ? 'SET' : 'MISSING');
console.log('AZURE_OPENAI_DEPLOYMENT:', process.env.AZURE_OPENAI_DEPLOYMENT);
console.log('AZURE_OPENAI_DEPLOYMENT_NAME:', process.env.AZURE_OPENAI_DEPLOYMENT_NAME);
console.log('AZURE_OPENAI_API_VERSION:', process.env.AZURE_OPENAI_API_VERSION);

// Test config loading
const { aiConfig, isConfigured, getConfigStatus } = require('./config/aiConfig');

console.log('\n🔍 aiConfig Object:');
console.log('Provider:', aiConfig.general.provider);
console.log('Azure endpoint:', aiConfig.azure.endpoint);
console.log('Azure apiKey:', aiConfig.azure.apiKey ? 'SET' : 'MISSING');
console.log('Azure deploymentName:', aiConfig.azure.deploymentName);
console.log('Azure apiVersion:', aiConfig.azure.apiVersion);

console.log('\n🔍 Configuration Status:');
console.log('Is configured:', isConfigured());
console.log('Status:', getConfigStatus());

// Test AIBaseService initialization
const AIBaseService = require('./services/aiBaseService');
const aiService = new AIBaseService();

console.log('\n🔍 AIBaseService State:');
console.log('Configured:', aiService.configured);
console.log('Config errors:', aiService.configErrors);
if (aiService.azureConfig) {
  console.log('Azure config endpoint:', aiService.azureConfig.endpoint);
  console.log('Azure config apiKey:', aiService.azureConfig.apiKey ? 'SET' : 'MISSING');
  console.log('Azure config deploymentName:', aiService.azureConfig.deploymentName);
  console.log('Azure config apiVersion:', aiService.azureConfig.apiVersion);
} else {
  console.log('Azure config is null/undefined');
}
