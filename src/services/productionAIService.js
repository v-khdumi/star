import apiClient from './apiClient';

/**
 * Production AI Service
 * Provides AI-powered auto-completion for production forms
 */

// Helper function for handling errors
const getErrorMessage = (error) => {
  // Network or connectivity issues
  if (error.code === 'NETWORK_ERROR' || error.code === 'ECONNREFUSED' || !navigator.onLine) {
    return {
      category: 'network',
      userMessage: 'Problemă de conectivitate. Verificați conexiunea la internet și încercați din nou.',
      technicalDetails: error.message
    };
  }
  
  // Generic error
  return {
    category: 'generic',
    userMessage: 'A apărut o eroare neașteptată. Încercați din nou.',
    technicalDetails: error.message || 'Unknown error'
  };
};

// Create a production AI service object
const productionAIService = {
  /**
   * Search for production data using AI
   * @param {string} title - The title of the production to search for
   * @returns {Promise<Object>} - The search results with success/error info
   */
  async searchProductionData(title) {
  try {
    if (!title || !title.trim()) {
      throw new Error('Production title is required');
    }
    
    console.log('🎭 Searching for production data:', title);
    
    const response = await apiClient.post('/api/ai/autocomplete-production', { 
      title: title.trim() 
    });
    
    if (response.data.success) {
      console.log('✅ Production data found:', response.data.data);
      return {
        success: true,
        data: mapProductionDataToFormFields(response.data.data)
      };
    } else {
      throw new Error(response.data.error || 'Failed to retrieve production data');
    }
  } catch (error) {
    console.error('❌ Production search error:', error);
    
    const errorMessage = getErrorMessage(error);
    
    return {
      success: false,
      error: errorMessage.userMessage,
      details: errorMessage.technicalDetails
    };
  }
}

/**
 * Maps production data from API to form fields
 * @param {Object} data - The data from AI service
 * @returns {Object} - Mapped form data
 */
export function mapProductionDataToFormFields(data) {
  if (!data) {
    console.warn('⚠️ No data provided to map');
    return {};
  }
  
  console.log('🎭 Mapping production data to form fields:', data);
  
  // Convert any array fields to string format for form fields
  const castString = Array.isArray(data.cast) 
    ? data.cast.map(item => typeof item === 'object' ? `${item.name}: ${item.role}` : item).join('\n')
    : data.cast || '';
    
  const crewString = Array.isArray(data.team) || Array.isArray(data.crew)
    ? (data.team || data.crew).map(item => typeof item === 'object' ? `${item.name}: ${item.role}` : item).join('\n')
    : data.crew || data.team || '';
  
  return {
    // Basic Info Tab
    title: data.title || data.name || data.title_ro || '',
    title_en: data.title_en || data.english_title || '',
    original_title: data.originalTitle || data.original_title || '',
    production_type: (() => {
      const typeValue = data.type || data.production_type || '';
      if (!typeValue) return '';
      
      const typeMapping = {
        'teatru': 'teatru', 'theatre': 'teatru', 'theater': 'teatru',
        'operă': 'opera', 'opera': 'opera',
        'balet': 'balet', 'ballet': 'balet',
        'operetă': 'opereta', 'operetta': 'opereta',
        'musical': 'musical',
        'dans': 'dans', 'dance': 'dans',
        'concert': 'concert',
        'film': 'film', 'movie': 'film'
      };
      
      const normalizedType = typeValue.toLowerCase();
      return typeMapping[normalizedType] || typeValue || '';
    })(),
    premiere_date: data.premiere_date || data.premiereDate || data.first_performance || '',
    closing_date: data.closing_date || data.end_date || data.endDate || data.last_performance || '',
    venue: data.venue || data.theater || data.theatre || data.location || '',
    premiere_venue: data.premiere_venue || data.premiereVenue || data.venue || '',
    premiere_hall: data.premiere_hall || data.sala_premierei || data.salaPremierei || data.hall || '',
    city: data.city || data.venue_city || '',
    country: data.country || data.venue_country || 'România',
    
    // Description Tab
    synopsis: data.synopsis || data.description || data.summary || '',
    synopsis_en: data.synopsis_en || data.english_synopsis || '',
    program_notes: data.program_notes || data.programNotes || data.notes || '',
    internal_notes: data.internal_notes || data.internalNotes || '',
    
    // Team Tab
    director: data.director || data.regizor || '',
    writer: data.writer || data.dramaturg || data.playwright || data.autor || '',
    duration: data.duration || 
             (data.durationHours && data.durationMinutes ? 
              `${data.durationHours}h ${data.durationMinutes}min` : '') || '',
    language: data.language || 'română',
    genre: data.genre || (Array.isArray(data.genres) ? data.genres.join(', ') : data.genres) || '',
    cast: castString,
    crew: crewString,
    team_members: data.team_members || crewString || '',
    
    // External Links Tab
    poster_url: data.poster_url || data.posterUrl || data.imageUrl || data.image_url || data.image || '',
    awards: data.awards || data.premii || '',
    website: data.website || data.website_url || data.websiteUrl || '',
    facebook: data.facebook || data.facebook_url || '',
    instagram: data.instagram || data.instagram_url || '',
    twitter: data.twitter || data.twitter_url || '',    youtube: data.youtube || data.youtube_url || '',
    wikipedia_url: data.wikipedia_url || data.wikipediaUrl || '',
    imdb_url: data.imdb_url || data.imdbUrl || '',
    digital_library_url: data.digital_library_url || '',
    trailer_url: data.trailer_url || data.trailerUrl || '',
    
    // Status
    isActive: data.is_active !== undefined ? data.is_active : true
  };
}

/**
 * Helper function for categorizing errors and providing user-friendly messages
 * @param {Error} error - The error object
 * @returns {Object} - Object with userMessage and technicalDetails
 */
function getErrorMessage(error) {
  // Network or connectivity issues
  if (error.code === 'NETWORK_ERROR' || error.code === 'ECONNREFUSED' || !navigator.onLine) {
    return {
      category: 'network',
      userMessage: 'Problemă de conectivitate. Verificați conexiunea la internet și încercați din nou.',
      technicalDetails: error.message
    };
  }
  
  // Timeout errors
  if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
    return {
      category: 'timeout',
      userMessage: 'Cererea a durat prea mult. Încercați din nou în câteva momente.',
      technicalDetails: error.message
    };
  }
  
  // Rate limiting
  if (error.response?.status === 429) {
    return {
      category: 'rate_limit',
      userMessage: 'Prea multe cereri. Vă rugăm să așteptați un moment înainte să încercați din nou.',
      technicalDetails: error.response?.data?.error || error.message
    };
  }
  
  // Authentication/Authorization errors
  if (error.response?.status === 401 || error.response?.status === 403) {
    return {
      category: 'auth',
      userMessage: 'Problemă de autentificare. Vă rugăm să vă reconectați.',
      technicalDetails: error.response?.data?.error || error.message
    };
  }
  
  // Server errors
  if (error.response?.status >= 500) {
    return {
      category: 'server',
      userMessage: 'Problemă temporară pe server. Încercați din nou în câteva minute.',
      technicalDetails: error.response?.data?.error || error.message
    };
  }
  
  // AI service specific errors
  if (error.response?.data?.error?.includes('AI') || error.response?.data?.error?.includes('OpenAI')) {
    return {
      category: 'ai_service',
      userMessage: 'Serviciul AI este temporar indisponibil. Încercați din nou mai târziu.',
      technicalDetails: error.response?.data?.error || error.message
    };
  }
  
  // Generic error
  return {
    category: 'generic',
    userMessage: 'A apărut o eroare neașteptată. Încercați din nou.',
    technicalDetails: error.message || 'Unknown error'
  };
}

export default {
  searchProductionData,
  mapProductionDataToFormFields
};
