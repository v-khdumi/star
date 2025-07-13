const axios = require('axios');
const config = require('../config');

class AIProductionService {
  constructor() {
    // Use centralized config
    this.config = {
      apiKey: config.azure.openai.apiKey,
      endpoint: config.azure.openai.endpoint,
      deploymentName: config.azure.openai.deploymentName,
      apiVersion: config.azure.openai.apiVersion
    };
    
    // Initialize metrics object
    this.metrics = {};
    
    this.isConfigured = this.validateConfiguration();
  }

  validateConfiguration() {
    const missingConfig = [];
    if (!this.config.apiKey) missingConfig.push('AZURE_OPENAI_KEY');
    if (!this.config.endpoint) missingConfig.push('AZURE_OPENAI_ENDPOINT');
    if (!this.config.deploymentName) missingConfig.push('AZURE_OPENAI_DEPLOYMENT');
    
    if (missingConfig.length > 0) {
      console.error('❌ Missing Azure OpenAI configuration:', missingConfig.join(', '));
      return false;
    }
    
    console.log('🎭 AI Production Service initialized with Azure OpenAI');
    console.log(`   Endpoint: ${this.config.endpoint}`);
    console.log(`   Deployment: ${this.config.deploymentName}`);
    return true;
  }

  async makeOpenAIRequest(prompt, userId = null) {
    try {
      if (!this.config.apiKey || !this.config.endpoint || !this.config.deploymentName) {
        throw new Error('Azure OpenAI configuration not complete');
      }

      const url = `${this.config.endpoint}/openai/deployments/${this.config.deploymentName}/chat/completions?api-version=${this.config.apiVersion}`;

      const response = await axios.post(
        url,
        {
          messages: [
            {
              role: 'system',
              content: 'You are a helpful assistant that provides accurate information about theater productions in JSON format.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.2,
          max_tokens: 3000
        },
        {
          headers: {
            'api-key': this.config.apiKey,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      const content = response.data.choices[0].message.content;
      
      try {
        return JSON.parse(content);
      } catch (parseError) {
        console.error('Failed to parse OpenAI response:', parseError);
        return {
          success: false,
          error: 'Failed to parse AI response'
        };
      }
    } catch (error) {
      console.error('Azure OpenAI request failed:', error);
      throw error;
    }
  }
  recordMetric(metricName, duration, success) {
    // Ensure metrics object exists (defensive programming)
    if (!this.metrics) {
      this.metrics = {};
    }
    
    if (!this.metrics[metricName]) {
      this.metrics[metricName] = { count: 0, totalTime: 0, failures: 0 };
    }
    
    this.metrics[metricName].count++;
    this.metrics[metricName].totalTime += duration;
    
    if (!success) {
      this.metrics[metricName].failures++;
    }
  }

  formatErrorResponse(error, entityType, searchTerm) {
    return {
      success: false,
      error: error.message || 'Unknown error occurred',
      entityType,
      searchTerm
    };
  }
  async searchProductionByTitle(searchTerm, userId = null) {
    const startTime = Date.now();
    
    try {
      // Check if service is properly configured
      if (!this.isConfigured) {
        throw new Error('Azure OpenAI service is not properly configured');
      }
      
      console.log(`🔍 Searching for production: "${searchTerm}"`);
      
      const prompt = `
You are a theater and performing arts expert specializing in Romanian theater. Search for information about this production: "${searchTerm}"

VERY IMPORTANT: Return EXACTLY this JSON structure with ALL fields, even if empty:

{
  "success": true,
  "data": {
    "title": "Titlul spectacolului în română",
    "title_en": "Title in English",
    "original_title": "Subtitlul spectacolului (dacă există)",
    "production_type": "teatru sau opera sau balet sau opereta sau musical sau dans sau concert sau film sau altele",
    "premiere_date": "2024-01-15",
    "closing_date": "",
    "venue": "Teatrul principal",
    "premiere_venue": "Teatrul unde a avut loc premiera",
    "premiere_hall": "Sala Mare",
    "city": "București",
    "country": "România",
    "poster_url": "",
    "synopsis": "Sinopsis detaliat al spectacolului în română",
    "synopsis_en": "Synopsis in English",
    "program_notes": "Note de program pentru public",
    "internal_notes": "Note interne pentru organizatori",
    "team_members": "Alți membri ai echipei: scenograf, coregraf, etc.",
    "director": "Numele regizorului",
    "writer": "Autorul piesei/dramaturg/libretist",
    "duration": "120",
    "age_restriction": "AG",
    "language": "română",
    "genre": "dramă",
    "cast": "Distribuția: Actor 1, Actor 2, etc.",
    "crew": "Echipa tehnică: lumini, sunet, costume",
    "awards": "Premii și distincții primite",
    "website": "",
    "facebook": "",
    "instagram": "",
    "youtube": "",
    "twitter": "",
    "wikipedia_url": "",
    "imdb_url": "",
    "trailer_url": ""
  }
}

RULES:
- ALL fields must be present
- Use empty string "" for unknown values, NOT null
- duration must be a number as string (e.g., "90", "120")
- age_restriction must be one of: AG, 12+, 14+, 16+, 18+
- production_type must be lowercase and one of: teatru, opera, balet, opereta, musical, dans, concert, film, altele

Fill in as much information as you can find about "${searchTerm}". If you can't find specific information, use empty string "".`;

      const result = await this.makeOpenAIRequest(prompt, userId);
      this.recordMetric('production_search', Date.now() - startTime, true);
      
      // Log the raw result for debugging
      console.log('🎯 Raw AI Search Result:', JSON.stringify(result, null, 2));
      
      // Ensure all fields are present with at least empty strings
      if (result.success && result.data) {
        const requiredFields = [
          'title', 'title_en', 'original_title', 'production_type',
          'premiere_date', 'closing_date', 'venue', 'premiere_venue',
          'premiere_hall', 'city', 'country', 'poster_url',
          'synopsis', 'synopsis_en', 'program_notes', 'internal_notes',
          'team_members', 'director', 'writer', 'duration',
          'age_restriction', 'language', 'genre', 'cast',
          'crew', 'awards', 'website', 'facebook',
          'instagram', 'youtube', 'twitter', 'wikipedia_url',
          'imdb_url', 'trailer_url'
        ];
        
        // Ensure all fields exist with at least empty string
        requiredFields.forEach(field => {
          if (result.data[field] === undefined || result.data[field] === null) {
            result.data[field] = '';
          }
        });
        
        // Log the processed result
        console.log('✅ Processed AI Search Result:', JSON.stringify(result.data, null, 2));
      }
      
      return result;
    } catch (error) {
      this.recordMetric('production_search', Date.now() - startTime, false);
      console.error('❌ Production search error:', error);
      return this.formatErrorResponse(error, 'production', searchTerm);
    }
  }

  async enhanceProductionData(productionData) {
    const startTime = Date.now();
    
    try {
      console.log(`✨ Enhancing production data for: ${productionData.title}`);
      
      const prompt = `
You are a theater and performing arts expert. Here is data about a production:
${JSON.stringify(productionData, null, 2)}

Enhance this data by:
1. Filling in any missing information
2. Correcting any errors
3. Adding relevant details about the production
4. Ensuring all dates are in YYYY-MM-DD format
5. Providing both Romanian and English information where applicable

Return the enhanced data in the same JSON structure, keeping all existing fields and adding any missing ones from this list:
title, title_en, original_title, production_type, premiere_date, closing_date, venue, premiere_venue, premiere_hall, city, country, poster_url, synopsis, synopsis_en, program_notes, director, writer, duration, language, genre, cast, crew, awards, website, facebook, instagram, youtube, twitter, wikipedia_url, imdb_url, trailer_url

Focus on accuracy and completeness.`;

      const result = await this.makeOpenAIRequest(prompt, productionData.userId);
      this.recordMetric('production_enhance', Date.now() - startTime, true);
      
      return result;
    } catch (error) {
      this.recordMetric('production_enhance', Date.now() - startTime, false);
      console.error('❌ Production enhancement error:', error);
      return this.formatErrorResponse(error, 'production', 'enhancement');
    }
  }

  async searchProductionData(title) {
    // Alias for searchProductionByTitle to match the frontend service
    return this.searchProductionByTitle(title);
  }

  getServiceMetrics() {
    return {
      searches: this.metrics.production_search || { count: 0, totalTime: 0, failures: 0 },
      enhancements: this.metrics.production_enhance || { count: 0, totalTime: 0, failures: 0 }
    };
  }
}

module.exports = AIProductionService;
