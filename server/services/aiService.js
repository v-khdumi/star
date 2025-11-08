// Main AI Service - Combines all specialized AI services
// This is the main entry point for all AI functionality

const AIBaseService = require('./aiBaseService');
const AIPersonService = require('./aiPersonService');
const AIWorkService = require('./aiWorkService');
const AIInstitutionService = require('./aiInstitutionService');
const AIProductionService = require('./aiProductionService');
const AIChatService = require('./aiChatService');

class AIService {
  constructor() {
    // Initialize all specialized services
    this.baseService = new AIBaseService();
    this.personService = new AIPersonService();
    this.workService = new AIWorkService();
    this.institutionService = new AIInstitutionService();
    this.productionService = new AIProductionService();
    this.chatService = new AIChatService();

    console.log('🤖 AI Service initialized with all specialized modules');
  }
  // Person-related methods
  async searchPersonByName(searchTerm, userId = null) {
    console.log(`🔍 Searching for person: ${searchTerm}`);
    return await this.personService.searchPersonByName(searchTerm, userId);
  }

  async enhancePersonData(personData) {
    console.log(`✨ Enhancing person data: ${personData.first_name} ${personData.last_name}`);
    return await this.personService.enhancePersonData(personData);
  }

  async correctHistoricalPersonData(personData) {
    console.log(`📚 Correcting historical person data: ${personData.first_name} ${personData.last_name}`);
    return await this.personService.correctHistoricalPersonData(personData);
  }
  // Work-related methods
  async searchWorkByTitle(searchTerm, userId = null) {
    console.log(`📖 Searching for work: ${searchTerm}`);
    return await this.workService.searchWorkByTitle(searchTerm, userId);
  }

  async enhanceWorkData(workData) {
    console.log(`✨ Enhancing work data: ${workData.title || workData.name_ro}`);
    return await this.workService.enhanceWorkData(workData);
  }

  async searchLiteraryWork(title, author = null) {
    console.log(`📚 Searching for literary work: ${title}${author ? ` by ${author}` : ''}`);
    return await this.workService.searchLiteraryWork(title, author);
  }
  // Institution-related methods
  async searchInstitutionByName(searchTerm, userId = null) {
    console.log(`🏛️ Searching for institution: ${searchTerm}`);
    return await this.institutionService.searchInstitutionByName(searchTerm, userId);
  }

  async enhanceInstitutionData(institutionData) {
    console.log(`✨ Enhancing institution data: ${institutionData.name}`);
    return await this.institutionService.enhanceInstitutionData(institutionData);
  }
  // Production-related methods
  async searchProductionByTitle(searchTerm, userId = null) {
    console.log(`🎭 Searching for production: ${searchTerm}`);
    return await this.productionService.searchProductionByTitle(searchTerm, userId);
  }
  async enhanceProductionData(productionData) {
    console.log(`✨ Enhancing production data: ${productionData.title}`);
    return await this.productionService.enhanceProductionDataWithAI(productionData);
  }
  // Chat-related methods
  async handleChatMessage(message, userId = null, context = {}) {
    console.log(`💬 Processing chat message: ${message.substring(0, 50)}...`);
    return await this.chatService.handleChatMessage(message, context, userId);
  }

  async generateContextualResponse(message, entityType, entityData = null) {
    console.log(`🎯 Generating contextual response for ${entityType}`);
    return await this.chatService.generateContextualResponse(message, entityType, entityData);
  }
  // General search method that routes to appropriate service
  async search(searchTerm, entityType, userId = null) {
    console.log(`🔍 General search: "${searchTerm}" for entity type: ${entityType}`);
    
    try {
      switch (entityType.toLowerCase()) {
        case 'person':
        case 'persons':
          return await this.searchPersonByName(searchTerm, userId);
        
        case 'work':
        case 'works':
          return await this.searchWorkByTitle(searchTerm, userId);
        
        case 'institution':
        case 'institutions':
          return await this.searchInstitutionByName(searchTerm, userId);
          case 'production':
        case 'productions':
          return await this.searchProductionByTitle(searchTerm, userId);
        
        default:
          throw new Error(`Unknown entity type: ${entityType}`);
      }
    } catch (error) {
      console.error(`❌ Search failed for ${entityType}:`, error);
      return this.baseService.formatErrorResponse(error, entityType, searchTerm);
    }
  }

  // General enhance method that routes to appropriate service
  async enhance(entityData, entityType) {
    console.log(`✨ General enhance for entity type: ${entityType}`);
    
    try {
      switch (entityType.toLowerCase()) {
        case 'person':
        case 'persons':
          return await this.enhancePersonData(entityData);
        
        case 'work':
        case 'works':
          return await this.enhanceWorkData(entityData);
        
        case 'institution':
        case 'institutions':
          return await this.enhanceInstitutionData(entityData);
        
        case 'production':
        case 'productions':
          return await this.enhanceProductionData(entityData);
        
        default:
          throw new Error(`Unknown entity type: ${entityType}`);
      }
    } catch (error) {
      console.error(`❌ Enhancement failed for ${entityType}:`, error);
      return this.baseService.formatErrorResponse(error, entityType, 'enhancement');
    }
  }

  // Performance monitoring methods
  getPerformanceMetrics() {
    const baseMetrics = this.baseService.getPerformanceMetrics();
    
    return {
      ...baseMetrics,
      services: {
        person: this.personService.getServiceMetrics ? this.personService.getServiceMetrics() : {},
        work: this.workService.getServiceMetrics ? this.workService.getServiceMetrics() : {},
        institution: this.institutionService.getServiceMetrics ? this.institutionService.getServiceMetrics() : {},
        production: this.productionService.getServiceMetrics ? this.productionService.getServiceMetrics() : {},
        chat: this.chatService.getServiceMetrics ? this.chatService.getServiceMetrics() : {}
      }
    };
  }

  // Health check method
  getHealthStatus() {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        base: this.baseService ? 'active' : 'inactive',
        person: this.personService ? 'active' : 'inactive',
        work: this.workService ? 'active' : 'inactive',
        institution: this.institutionService ? 'active' : 'inactive',
        production: this.productionService ? 'active' : 'inactive',
        chat: this.chatService ? 'active' : 'inactive'
      },
      circuitBreakerStatus: this.baseService.circuitBreaker?.isOpen ? 'OPEN' : 'CLOSED',
      metrics: this.getPerformanceMetrics()
    };
  }

  // Cleanup method
  cleanup() {
    console.log('🧹 Cleaning up AI Service...');
    
    // Reset circuit breaker if needed
    if (this.baseService.circuitBreaker.isOpen) {
      this.baseService.circuitBreaker.isOpen = false;
      this.baseService.circuitBreaker.failures = 0;
      console.log('🔄 Circuit breaker reset during cleanup');
    }
    
    console.log('✅ AI Service cleanup completed');
  }
}

// Create and export singleton instance
const aiService = new AIService();

module.exports = aiService;
