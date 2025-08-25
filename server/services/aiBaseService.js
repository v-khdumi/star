// Base AI Service - Common functionality for all AI services
// Shared circuit breaker, Azure OpenAI calls, error handling, etc.

const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
const pool = require('../config/database');
const { aiConfig, isConfigured, getConfigStatus } = require('../config/aiConfig');

class AIBaseService {
  constructor() {
    this.circuitBreaker = {
      failures: 0,
      lastFailureTime: null,
      isOpen: false,
      threshold: 5,
      timeout: 60000 // 1 minute
    };
    this.requestCount = 0;
    this.errorCount = 0;
    this.averageResponseTime = 0;
    this.responseTimeSum = 0;
    this.validResponseCount = 0;
    this.initializeConfig();
  }
  initializeConfig() {
    // Check if AI is properly configured
    if (!isConfigured()) {
      const status = getConfigStatus();
      console.error('🚨 AI Service not properly configured:', status.errors);
      this.configured = false;
      this.configErrors = status.errors;
      return;
    }

    this.configured = true;
    this.configErrors = [];
    
    // Set provider-specific configuration
    if (aiConfig.general.provider === 'azure') {
      this.azureConfig = {
        endpoint: aiConfig.azure.endpoint,
        apiKey: aiConfig.azure.apiKey,
        deploymentName: aiConfig.azure.deploymentName,
        apiVersion: aiConfig.azure.apiVersion
      };
      console.log('✅ AI Service initialized with Azure OpenAI');
      console.log('🔍 Azure Config Debug:', {
        endpoint: this.azureConfig.endpoint ? 'SET' : 'MISSING',
        apiKey: this.azureConfig.apiKey ? 'SET' : 'MISSING',
        deploymentName: this.azureConfig.deploymentName,
        apiVersion: this.azureConfig.apiVersion
      });
    } else {
      this.openaiConfig = {
        apiKey: aiConfig.openai.apiKey,
        organization: aiConfig.openai.organization,
        model: aiConfig.openai.model
      };
      console.log('✅ AI Service initialized with OpenAI');
    }
    
    // Set general configuration
    this.generalConfig = aiConfig.general;
    this.rateLimitConfig = aiConfig.rateLimit;
  }

  // Check if service is available
  isAvailable() {
    return this.configured;
  }

  // Get configuration errors
  getConfigErrors() {
    return this.configErrors;
  }

  // Circuit breaker functionality
  isCircuitBreakerOpen() {
    if (!this.circuitBreaker.isOpen) return false;
    const now = Date.now();
    if (now - this.circuitBreaker.lastFailureTime > this.circuitBreaker.timeout) {
      this.circuitBreaker.isOpen = false;
      this.circuitBreaker.failures = 0;
      return false;
    }
    return true;
  }

  recordFailure() {
    this.circuitBreaker.failures++;
    this.circuitBreaker.lastFailureTime = Date.now();
    this.errorCount++;
    if (this.circuitBreaker.failures >= this.circuitBreaker.threshold) {
      this.circuitBreaker.isOpen = true;
    }
  }

  recordSuccess() {
    this.circuitBreaker.failures = 0;
    this.circuitBreaker.isOpen = false;
  }  // Performance monitoring
  recordResponseTime(responseTime) {
    this.responseTimeSum += responseTime;
    this.validResponseCount++;
    this.averageResponseTime = this.responseTimeSum / this.validResponseCount;
  }

  getPerformanceMetrics() {
    return {
      requestCount: this.requestCount,
      errorCount: this.errorCount,
      successRate: this.requestCount > 0 ? ((this.requestCount - this.errorCount) / this.requestCount * 100).toFixed(2) : 0,
      averageResponseTime: this.averageResponseTime.toFixed(2),
      circuitBreakerStatus: this.circuitBreaker.isOpen ? 'OPEN' : 'CLOSED',
      circuitBreakerFailures: this.circuitBreaker.failures
    };
  }
  // Base Azure OpenAI API call
  async makeAzureOpenAICall(prompt, maxRetries = 3) {
    this.requestCount++;
    const startTime = Date.now();
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        if (this.isCircuitBreakerOpen()) {
          throw new Error('Circuit breaker is open');
        }
        const response = await fetch(`${this.azureConfig.endpoint}/openai/deployments/${this.azureConfig.deploymentName}/chat/completions?api-version=${this.azureConfig.apiVersion}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-key': this.azureConfig.apiKey,
          },
          body: JSON.stringify({
            messages: [
              { role: 'user', content: prompt }
            ],
            max_tokens: 4000,
            temperature: 0.3,
            top_p: 0.95,
            frequency_penalty: 0,
            presence_penalty: 0
          })
        });
        if (!response.ok) {
          const errorText = await response.text();
          if (response.status === 429) {
            const retryAfter = response.headers.get('Retry-After') || Math.pow(2, attempt);
            await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
            continue;
          } else if (response.status >= 500) {
            await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
            continue;
          } else {
            throw new Error(`Azure OpenAI API error: ${response.status} ${errorText}`);
          }
        }
        const data = await response.json();
        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
          throw new Error('Invalid response structure from Azure OpenAI');
        }
        const responseTime = Date.now() - startTime;
        this.recordResponseTime(responseTime);
        this.recordSuccess();
        return data;
      } catch (error) {
        if (attempt === maxRetries) {
          this.recordFailure();
          throw error;
        }
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }
  // Enhanced Azure OpenAI call with structured messages
  async callAzureOpenAI(messages, options = {}) {
    if (!this.configured) {
      throw new Error('AI Service is not configured. Please check your environment variables.');
    }

    if (!this.azureConfig || !this.azureConfig.endpoint) {
      throw new Error('Azure OpenAI endpoint is not configured. Please set AZURE_OPENAI_ENDPOINT in your environment variables.');
    }

    const url = `${this.azureConfig.endpoint}/openai/deployments/${this.azureConfig.deploymentName}/chat/completions?api-version=${this.azureConfig.apiVersion}`;
    
    this.requestCount++;
    const startTime = Date.now();
    
    try {
      if (this.isCircuitBreakerOpen()) {
        throw new Error('Circuit breaker is open');
      }

      console.log('🔄 Calling Azure OpenAI API:', this.azureConfig.endpoint);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': this.azureConfig.apiKey,
        },
        body: JSON.stringify({
          messages,
          max_tokens: options.maxTokens || 4000,
          temperature: options.temperature || 0.3,
          top_p: 0.95,
          frequency_penalty: 0,
          presence_penalty: 0
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ Azure OpenAI API error: ${response.status} ${errorText}`);
        throw new Error(`Azure OpenAI API error: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Invalid response structure from Azure OpenAI');
      }      const responseTime = Date.now() - startTime;
      this.recordResponseTime(responseTime);
      this.recordSuccess();
      console.log('✅ Azure OpenAI API response received successfully');
      
      // Log usage data if available
      if (data.usage) {
        console.log('📊 Token usage:', data.usage);
      }
      
      return data;

    } catch (error) {
      console.error('❌ Azure OpenAI API error:', error.message);
      this.recordFailure();
      throw error;
    }
  }

  // JSON parsing with fallback
  parseJSONResponse(content, entityType = 'entity') {
    try {
      let cleanContent = content.trim();
      if (cleanContent.startsWith('```json')) {
        cleanContent = cleanContent.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (cleanContent.startsWith('```')) {
        cleanContent = cleanContent.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }
      const jsonData = JSON.parse(cleanContent);
      if (!jsonData || typeof jsonData !== 'object') {
        throw new Error('Response is not a valid object');
      }
      return jsonData;
    } catch (parseError) {
      return this.getFallbackResponse(entityType);
    }
  }

  // Get fallback response based on entity type
  getFallbackResponse(entityType) {
    const fallbackResponses = {
      person: {
        first_name: '',
        last_name: '',
        profession: '',
        nationality: 'Română',
        description: 'Informații indisponibile temporar.'
      },
      work: {
        name_ro: '',
        title: '',
        category: '',
        language: 'română',
        description: 'Informații indisponibile temporar.'
      },
      institution: {
        name: '',
        type: '',
        city: '',
        country: 'România',
        description: 'Informații indisponibile temporar.'
      },
      production: {
        title: '',
        type: '',
        year: '',
        description: 'Informații indisponibile temporar.'
      }
    };
    return fallbackResponses[entityType] || { description: 'Informații indisponibile temporar.' };
  }

  // Format standard error response
  formatErrorResponse(error, entityType, searchTerm) {
    console.error(`❌ ${entityType} search error:`, error);
    
    return {
      success: false,
      error: error.message || `AI ${entityType} service error`,
      fallback_data: this.getFallbackResponse(entityType, searchTerm)
    };
  }

  // Format standard success response
  formatSuccessResponse(data, entityType, searchTerm) {
    return {
      success: true,
      data,
      source: 'azure_openai'
    };
  }
  // Log AI usage to database for tracking
  async logAIUsage(userId, model, usage, requestType) {
    try {
      // First check if ai_usage table exists, if not create it
      const checkTableQuery = `
        CREATE TABLE IF NOT EXISTS ai_usage (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES users(id),
          model VARCHAR(255),
          prompt_tokens INTEGER DEFAULT 0,
          completion_tokens INTEGER DEFAULT 0,
          total_tokens INTEGER DEFAULT 0,
          request_type VARCHAR(100),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `;
      
      await pool.query(checkTableQuery);
      
      const query = `
        INSERT INTO ai_usage (user_id, model, prompt_tokens, completion_tokens, total_tokens, request_type)
        VALUES ($1, $2, $3, $4, $5, $6)
      `;
      
      // Ensure userId is treated as integer
      const userIdInt = parseInt(userId);
      
      await pool.query(query, [
        userIdInt,
        model,
        usage.prompt_tokens || 0,
        usage.completion_tokens || 0,
        usage.total_tokens || 0,
        requestType
      ]);
      
      console.log(`📊 AI usage logged: ${usage.total_tokens} tokens for ${requestType} (user: ${userIdInt})`);
    } catch (error) {
      console.error('❌ Error logging AI usage:', error);
      // Don't throw error to avoid breaking the main functionality
    }
  }
}

module.exports = AIBaseService;
