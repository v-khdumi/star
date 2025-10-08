import axios from 'axios';

const aiEnrichmentService = {
  async getPersonEnrichment(context) {
    try {
      const response = await axios.post('/api/ai/chat-person', {
        message: 'Îmbogățește informațiile despre această persoană',
        context
      });
      
      return {
        success: true,
        answer: response.data.message,
        suggestions: response.data.suggestions || []
      };
    } catch (error) {
      console.error('Error enriching person data:', error);
      return {
        success: false,
        error: error.message
      };
    }
  },
  
  async getInstitutionEnrichment(context) {
    try {
      const response = await axios.post('/api/ai/chat-institution', {
        message: 'Îmbogățește informațiile despre această instituție',
        context
      });
      
      return {
        success: true,
        answer: response.data.message,
        suggestions: response.data.suggestions || []
      };
    } catch (error) {
      console.error('Error enriching institution data:', error);
      return {
        success: false,
        error: error.message
      };
    }
  },
  
  async getWorkEnrichment(context) {
    try {
      const response = await axios.post('/api/ai/chat-work', {
        message: 'Îmbogățește informațiile despre această lucrare',
        context
      });
      
      return {
        success: true,
        answer: response.data.message,
        suggestions: response.data.suggestions || []
      };
    } catch (error) {
      console.error('Error enriching work data:', error);
      return {
        success: false,
        error: error.message
      };
    }
  },
  
  async getProductionEnrichment(context) {
    try {
      const response = await axios.post('/api/ai/chat-production', {
        message: 'Îmbogățește informațiile despre acest spectacol',
        context
      });
      
      return {
        success: true,
        answer: response.data.message,
        suggestions: response.data.suggestions || []
      };
    } catch (error) {
      console.error('Error enriching production data:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
};

export default aiEnrichmentService;
