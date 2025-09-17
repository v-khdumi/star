// Load environment variables
const path = require('path');
const envPath = path.join(__dirname, '../../.env');
require('dotenv').config({ path: envPath });

// Check if AI features should be disabled
const AI_DISABLED = process.env.DISABLE_AI_FEATURES === 'true';

const aiConfig = {
  // Feature flag
  disabled: AI_DISABLED,
  
  // Azure OpenAI Configuration
  azure: {
    endpoint: process.env.AZURE_OPENAI_ENDPOINT || '',
    apiKey: process.env.AZURE_OPENAI_KEY || process.env.AZURE_OPENAI_API_KEY || '',
    deploymentName: process.env.AZURE_OPENAI_DEPLOYMENT || process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-35-turbo',
    apiVersion: process.env.AZURE_OPENAI_API_VERSION || '2023-05-15'
  },
  
  // Alternative OpenAI Configuration (if using standard OpenAI)
  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    organization: process.env.OPENAI_ORGANIZATION || '',
    model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo'
  },
  
  // General AI Configuration
  general: {
    provider: process.env.AI_PROVIDER || 'azure', // 'azure' or 'openai'
    maxTokens: parseInt(process.env.AI_MAX_TOKENS || '1000'),
    temperature: parseFloat(process.env.AI_TEMPERATURE || '0.7'),
    topP: parseFloat(process.env.AI_TOP_P || '0.95'),
    frequencyPenalty: parseFloat(process.env.AI_FREQUENCY_PENALTY || '0'),
    presencePenalty: parseFloat(process.env.AI_PRESENCE_PENALTY || '0'),
    timeout: parseInt(process.env.AI_TIMEOUT || '30000'), // 30 seconds
    retryAttempts: parseInt(process.env.AI_RETRY_ATTEMPTS || '3'),
    retryDelay: parseInt(process.env.AI_RETRY_DELAY || '1000') // 1 second
  },
  
  // Rate limiting
  rateLimit: {
    windowMs: parseInt(process.env.AI_RATE_LIMIT_WINDOW || '60000'), // 1 minute
    maxRequests: parseInt(process.env.AI_RATE_LIMIT_MAX || '10')
  }
};

// Validate configuration
const validateConfig = () => {
  // If AI is disabled, skip validation
  if (AI_DISABLED) {
    console.log('🚫 AI features are disabled - skipping configuration validation');
    return { isValid: true, errors: [] };
  }
  
  const errors = [];
  
  if (aiConfig.general.provider === 'azure') {
    if (!aiConfig.azure.endpoint) {
      errors.push('AZURE_OPENAI_ENDPOINT is required when using Azure provider');
    }
    if (!aiConfig.azure.apiKey) {
      errors.push('AZURE_OPENAI_API_KEY is required when using Azure provider');
    }
    if (!aiConfig.azure.deploymentName) {
      errors.push('AZURE_OPENAI_DEPLOYMENT_NAME is required when using Azure provider');
    }
  } else if (aiConfig.general.provider === 'openai') {
    if (!aiConfig.openai.apiKey) {
      errors.push('OPENAI_API_KEY is required when using OpenAI provider');
    }
  }
  
  return errors;
};

// Check if AI is properly configured
const isConfigured = () => {
  const errors = validateConfig();
  return errors.length === 0;
};

// Get configuration status
const getConfigStatus = () => {
  const errors = validateConfig();
  return {
    configured: errors.length === 0,
    provider: aiConfig.general.provider,
    errors: errors,
    hasEndpoint: !!aiConfig.azure.endpoint || aiConfig.general.provider !== 'azure',
    hasApiKey: !!aiConfig.azure.apiKey || !!aiConfig.openai.apiKey
  };
};

module.exports = {
  aiConfig,
  validateConfig,
  isConfigured,
  getConfigStatus
};
