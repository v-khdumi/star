const AIBaseService = require('./aiBaseService');

class AIChatService extends AIBaseService {
  constructor() {
    super();
  }
  // AI Chat functionality
  async chatWithAI(message, entityType = 'general', entityData = null, userId = null) {
    try {
      if (!message || typeof message !== 'string') {
        throw new Error('Chat message is required');
      }

      // Check circuit breaker
      if (this.isCircuitBreakerOpen()) {
        console.log('⚡ Circuit breaker is open, returning fallback chat response');
        return {
          success: false,
          error: 'AI service temporarily unavailable',
          fallback_response: 'Serviciul de chat AI este temporar indisponibil. Vă rugăm să încercați din nou mai târziu.'
        };
      }

      console.log('💬 AI Chat request:', message.substring(0, 100));

      // Create context-aware system message based on entity type
      const systemMessage = this.getChatSystemMessage(entityType, entityData);

      // Make API call to Azure OpenAI
      const aiResponse = await this.callAzureOpenAI([
        {
          role: 'system',
          content: systemMessage
        },
        {
          role: 'user', 
          content: message
        }
      ], 2000, 0.7); // Lower token limit and higher temperature for chat

      const content = aiResponse.choices[0].message.content;
      console.log('💬 AI Chat response received, length:', content.length);

      // Log AI usage if we have usage data and userId
      if (aiResponse.usage && userId) {
        await this.logAIUsage(userId, 'gpt-4o-mini', aiResponse.usage, 'chat');
      }

      // Record success
      this.recordSuccess();

      return {
        success: true,
        response: content.trim()
      };

    } catch (error) {
      console.error('❌ AI Chat error:', error);
      this.recordFailure();
      
      return {
        success: false,
        error: error.message || 'AI chat service error',
        fallback_response: 'Ne pare rău, nu pot răspunde în acest moment. Vă rugăm să încercați din nou.'
      };
    }
  }

  // Get context-aware system message for chat based on entity type
  getChatSystemMessage(entityType, entityData = null) {
    const baseMessage = 'Ești un asistent cultural român specializat în arta și cultura românească. Răspunde întotdeauna în limba română cu diacritice corecte. Fii prietenos, util și informativ.';
    
    switch (entityType) {
      case 'person':
        return `${baseMessage} Conversația se concentrează pe personalități din cultura românească, teatru, film, literatură și arte. ${entityData ? `Contextul actual este despre ${entityData.firstName || ''} ${entityData.lastName || ''}.` : ''}`;
      
      case 'work':
        return `${baseMessage} Conversația se concentrează pe lucrări literare, cărți și opere din literatura românească. ${entityData ? `Contextul actual este despre lucrarea "${entityData.name_ro || entityData.title || ''}" din literatura românească.` : ''}`;
      
      case 'institution':
        return `${baseMessage} Conversația se concentrează pe instituții culturale românești: teatre, muzee, case de cultură, festivaluri. ${entityData ? `Contextul actual este despre ${entityData.name || ''}.` : ''}`;
      
      case 'production':
        return `${baseMessage} Conversația se concentrează pe spectacole teatrale, producții artistice și evenimente culturale românești. ${entityData ? `Contextul actual este despre spectacolul "${entityData.title || ''}" din teatrul românesc.` : ''}`;
      
      default:
        return `${baseMessage} Poți discuta despre orice aspect al culturii românești: personalități, lucrări, instituții sau spectacole.`;
    }
  }

  // Chat with context about a specific entity
  async chatWithEntityContext(message, entityType, entityData, conversationHistory = []) {
    try {
      if (!message || typeof message !== 'string') {
        throw new Error('Chat message is required');
      }

      // Check circuit breaker
      if (this.isCircuitBreakerOpen()) {
        console.log('⚡ Circuit breaker is open, returning fallback chat response');
        return {
          success: false,
          error: 'AI service temporarily unavailable',
          fallback_response: 'Serviciul de chat AI este temporar indisponibil.'
        };
      }

      console.log(`💬 AI Chat with ${entityType} context:`, message.substring(0, 100));

      // Build conversation messages
      const messages = [
        {
          role: 'system',
          content: this.getChatSystemMessage(entityType, entityData)
        }
      ];

      // Add conversation history (last 10 messages to stay within token limits)
      const recentHistory = conversationHistory.slice(-10);
      for (const historyMessage of recentHistory) {
        messages.push({
          role: historyMessage.role || 'user',
          content: historyMessage.content || historyMessage.message
        });
      }

      // Add current message
      messages.push({
        role: 'user',
        content: message
      });

      // Make API call to Azure OpenAI
      const aiResponse = await this.callAzureOpenAI(messages, 2500, 0.7);

      const content = aiResponse.choices[0].message.content;
      console.log('💬 AI Chat response with context received');

      // Record success
      this.recordSuccess();

      return {
        success: true,
        response: content.trim()
      };

    } catch (error) {
      console.error('❌ AI Chat with context error:', error);
      this.recordFailure();
      
      return {
        success: false,
        error: error.message || 'AI chat service error',
        fallback_response: 'Ne pare rău, nu pot răspunde în acest moment. Vă rugăm să încercați din nou.'
      };
    }  }
  // Handle chat message - alias for chatWithAI
  async handleChatMessage(message, context = {}, userId = null) {
    return await this.chatWithAI(message, context.entityType || 'general', context.entityData || null, userId);
  }

  // Generate contextual response - alias for chatWithAI with context
  async generateContextualResponse(message, entityType, entityData = null) {
    return await this.chatWithAI(message, entityType, entityData);
  }

  // Get service metrics
  getServiceMetrics() {
    return {
      name: 'AIChatService',
      requestCount: this.requestCount || 0,
      errorCount: this.errorCount || 0,
      lastActivity: new Date().toISOString()
    };
  }
}

module.exports = AIChatService;
