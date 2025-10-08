import apiClient from './apiClient';

// Helper function for exponential backoff retry logic
const retryWithExponentialBackoff = async (fn, maxRetries = 3, baseDelayMs = 1000) => {
  let lastError;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Don't retry for non-retryable errors
      if (error.response?.status === 400 || error.response?.status === 401 || error.response?.status === 403) {
        throw error;
      }
      
      // If this was the last attempt, throw the error
      if (attempt === maxRetries) {
        break;
      }
      
      // Calculate delay with exponential backoff and jitter
      const delay = baseDelayMs * Math.pow(2, attempt) + Math.random() * 1000;
      console.log(`⏳ AI Service: Retry attempt ${attempt + 1}/${maxRetries + 1} after ${Math.round(delay)}ms`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
};

// Helper function for categorizing errors and providing user-friendly messages
const getErrorMessage = (error) => {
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
};

// Performance monitoring helper
const trackPerformance = (methodName, startTime, success, error = null) => {
  const duration = Date.now() - startTime;
  const metrics = {
    method: methodName,
    duration: duration,
    success: success,
    timestamp: new Date().toISOString(),
    error: error ? error.message : null
  };
  
  console.log(`📊 AI Service Performance: ${methodName} - ${duration}ms - ${success ? '✅ Success' : '❌ Failed'}`);
  
  // Store metrics in session storage for debugging
  try {
    const existingMetrics = JSON.parse(sessionStorage.getItem('aiServiceMetrics') || '[]');
    existingMetrics.push(metrics);
    
    // Keep only last 100 metrics to avoid storage overflow
    if (existingMetrics.length > 100) {
      existingMetrics.splice(0, existingMetrics.length - 100);
    }
    
    sessionStorage.setItem('aiServiceMetrics', JSON.stringify(existingMetrics));
  } catch (storageError) {
    console.warn('Failed to store AI service metrics:', storageError);
  }
  
  return metrics;
};

const aiService = {  // Search for person data using AI
  async searchPersonData(name) {
    const startTime = Date.now();
    
    try {
      console.log('🤖 AI Service: Searching for person:', name);
      
      const response = await retryWithExponentialBackoff(async () => {
        return await apiClient.post('/ai/autocomplete-person', { name });
      });
      
      console.log('✅ AI Service: Person search response:', response.data);
      
      if (response.data.success) {
        const result = {
          success: true,
          data: this._mapPersonDataToFormFields(response.data.data)
        };
        
        trackPerformance('searchPersonData', startTime, true);
        return result;
      } else {
        throw new Error(response.data.error || 'Failed to retrieve person data');
      }
    } catch (error) {
      console.error('❌ AI Service: Person search failed:', error);
      
      trackPerformance('searchPersonData', startTime, false, error);
      
      const { userMessage, technicalDetails } = getErrorMessage(error);
      
      // Return error structure that matches expected format
      return {
        success: false,
        error: userMessage,
        details: technicalDetails
      };
    }
  },// Auto-complete person form using AI
  async autoCompletePersonForm(name, currentFormData = {}) {
    try {
      if (!name || !name.trim()) {
        throw new Error('Person name is required');
      }
      
      console.log('🤖 AI Service: Auto-completing person form for:', name);
      
      const response = await retryWithExponentialBackoff(async () => {
        return await apiClient.post('/ai/autocomplete-person', { name: name.trim() }, {
          timeout: 30000 // 30 seconds timeout
        });
      });
      
      if (response.data && response.data.success) {
        console.log('✅ AI Service: Person auto-complete response received');
        return this._mapPersonDataToFormFields(response.data.data);
      } else {
        // Check for fallback data
        if (response.data && response.data.fallback_data && typeof response.data.fallback_data === 'object') {
          console.log('⚠️ AI Service: Using fallback data from response');
          return this._mapPersonDataToFormFields(response.data.fallback_data);
        }
        throw new Error('AI service response indicated failure');
      }    } catch (error) {
      console.error('❌ AI Service: Person auto-complete failed:', error);
      
      // Return current form data if AI fails
      return currentFormData;
    }
  },
  // Helper to map person data from API to form fields
  _mapPersonDataToFormFields(data) {
    return {
      firstName: data.first_name || data.firstName || '',
      lastName: data.last_name || data.lastName || '',
      otherNames: data.other_names || data.otherNames || data.other_name || '',
      stageName: data.stage_name || data.stageName || '',
      qualification: data.qualification || data.qualifier || data.title || '',
      profession: data.profession || data.qualifier || data.occupation || '',
      professions: Array.isArray(data.professions) ? data.professions : [],
      email: data.email || '',
      phone: data.phone || '',
      nationality: data.nationality || 'română',
      countriesOfActivity: Array.isArray(data.countries_of_activity) ? data.countries_of_activity : 
                          Array.isArray(data.countriesOfActivity) ? data.countriesOfActivity : [],
      birthDate: data.birth_date || data.birthDate || '',
      birthPlace: data.birth_place || data.birthPlace || '',
      birthYear: data.birth_year || data.birthYear || '',
      deathDate: data.death_date || data.deathDate || '',
      deathPlace: data.death_place || data.deathPlace || '',
      deathYear: data.death_year || data.deathYear || '',
      sex: data.sex || data.gender || '',
      biography: data.biography || data.description || '',
      description: data.description || data.biography || '',
      imageUrl: data.image_url || data.imageUrl || data.image || '',
      wikipediaUrl: data.wikipedia_url || data.wikipediaUrl || '',
      imdbUrl: data.imdb_url || data.imdbUrl || '',
      cinemagiaProfil: data.cinemagia_url || data.cinemagiaProfil || '',
      websiteUrl: data.website_url || data.websiteUrl || '',
      facebookUrl: data.facebook_url || data.facebookUrl || '',
      instagramUrl: data.instagram_url || data.instagramUrl || '',
      twitterUrl: data.twitter_url || data.twitterUrl || '',
      youtubeUrl: data.youtube_url || data.youtubeUrl || '',
      awards: data.awards || '',
      education: data.education || '',
      careerHighlights: data.career_highlights || data.careerHighlights || '',
      isActive: data.is_active !== undefined ? data.is_active : true
    };
  },  // Auto-complete work form using AI
  async autoCompleteWorkForm(title, currentFormData = {}) {
    try {
      console.log('🤖 AI Service: Auto-completing work form for:', title);
      
      const response = await retryWithExponentialBackoff(async () => {
        return await apiClient.post('/ai/autocomplete-work', { title }, {
          timeout: 30000 // 30 seconds timeout
        });
      });
      
      if (response.data && response.data.success) {
        console.log('✅ AI Service: Work auto-complete response:', response.data);
        return this._mapWorkDataToFormFields(response.data.data);
      } else {
        // Check for fallback data
        if (response.data && response.data.fallback_data && typeof response.data.fallback_data === 'object') {
          console.log('⚠️ AI Service: Using fallback data from response');
          return this._mapWorkDataToFormFields(response.data.fallback_data);
        }
        throw new Error('Invalid response format');
      }    } catch (error) {
      console.error('❌ AI Service: Work auto-complete failed:', error);
      
      // Return current form data if AI fails
      return currentFormData;
    }
  },
  // Search for work data using AI (used by Works form AI Search)
  async searchWorkData(title) {
    try {
      if (!title || !title.trim()) {
        throw new Error('Work title is required');
      }
      
      console.log('Searching for work data:', title);
      
      const response = await retryWithExponentialBackoff(async () => {
        return await apiClient.post('/ai/autocomplete-work', { title: title.trim() });
      });
      
      if (response.data.success) {
        return {
          success: true,
          data: this._mapWorkDataToFormFields(response.data.data)
        };
      } else {
        throw new Error(response.data.error || 'Failed to retrieve work data');
      }
    } catch (error) {
      console.error('Work search error:', error);
      const { userMessage, technicalDetails } = getErrorMessage(error);
      
      return {
        success: false,
        error: userMessage,
        details: technicalDetails
      };
    }
  },
    // Helper to map work data from API to form fields
  _mapWorkDataToFormFields(data) {    return {
      // Basic identification
      name_ro: data.name_ro || data.title || data.name || '',
      name_original: data.name_original || data.original_title || data.originalTitle || '',
      title: data.name_ro || data.title || data.name || '',
      originalTitle: data.name_original || data.original_title || data.originalTitle || '',
      subtitle: data.subtitle || '',
      
      // Classification and metadata
      category: data.category || '',
      category_id: data.category_id || data.categoryId || '',
      genre: data.genre || data.genres || '',
      literary_movement: data.literary_movement || data.literaryMovement || '',
      type: data.type || data.work_type || '',
      
      // Language and temporal information
      language: data.language || 'română',
      original_language: data.original_language || '',
      yearWritten: data.year_written || data.yearWritten || data.year || '',
      year_written: data.year_written || data.yearWritten || data.year || '',
      publicationYear: data.publication_year || data.publicationYear || '',
      publication_year: data.publication_year || data.publicationYear || '',
      publication_date: data.publication_date || '',
      
      // Editorial information
      publisher: data.publisher || '',
      publication_place: data.publication_place || '',
      pages: data.pages || data.page_count || '',
      isbn: data.isbn || data.ISBN || data.isbn13 || data.isbn10 || '',
      ISBN: data.ISBN || data.isbn || '',
      edition: data.edition || '',
      
      // Content descriptions
      description: data.description || data.summary || data.synopsis || '',
      summary: data.summary || data.synopsis || data.description || '',
      synopsis: data.synopsis || data.summary || '',
      notes: data.notes || '',
      
      // Rich analysis content
      historical_context: data.historical_context || '',
      literary_analysis: data.literary_analysis || data.analysis || '',
      reception_impact: data.reception_impact || data.criticism || '',
      notable_quotes: data.notable_quotes || '',
      themes: data.themes || '',
      characters: data.characters || '',
      analysis: data.analysis || data.literary_analysis || '',
      criticism: data.criticism || data.reception_impact || '',
      
      // Additional fields
      awards: data.awards || '',
      reviews: data.reviews || '',
      adaptations: data.adaptations || '',
      
      // Authors
      author: data.author || '',
      authors: Array.isArray(data.authors) ? data.authors : [],
        // External links and media
      wikipedia_url: data.wikipedia_url || data.wikipediaUrl || '',
      wikipediaUrl: data.wikipedia_url || data.wikipediaUrl || '',
      goodreads_url: data.goodreads_url || '',
      google_books_url: data.google_books_url || '',
      amazon_url: data.amazon_url || '',
      cinemagia_url: data.cinemagia_url || data.cinemagiaProfil || '',
      cinemagiaProfil: data.cinemagia_url || data.cinemagiaProfil || '',
      website_url: data.website_url || '',
      library_url: data.library_url || '',
      academia_url: data.academia_url || '',
      jstor_url: data.jstor_url || '',
      youtube_url: data.youtube_url || '',
      podcast_url: data.podcast_url || '',
      other_urls_text: data.other_urls_text || '',
      
      // Images
      image_url: data.image_url || data.imageUrl || data.image || data.cover_image || data.cover || '',
      imageUrl: data.image_url || data.imageUrl || data.image || '',      image: data.image || data.image_url || data.imageUrl || '',
      cover_image: data.cover_image || data.image_url || '',
      
      // Metadata
      tags: Array.isArray(data.tags) ? data.tags : [],
      isActive: data.is_active !== undefined ? data.is_active : true
    };
  },
  
  // Search for production data using AI
  async searchProductionData(title) {
    const startTime = Date.now();
    
    try {
      if (!title || !title.trim()) {
        throw new Error('Production title is required');
      }      console.log('🎭 Searching for production data:', title);
        const response = await retryWithExponentialBackoff(async () => {
        return await apiClient.post('/ai/autocomplete-production', { title: title.trim() });
      });
      
      console.log('🎭 Raw AI Production response from backend:', JSON.stringify(response.data, null, 2));
      
      if (response.data.success) {
        // Use the mapped data from response directly
        const mappedData = response.data.data;
        trackPerformance('searchProductionData', startTime, true);
        console.log('✅ Production data found:', mappedData);
        return {
          success: true,
          data: mappedData
        };
      } else {
        throw new Error(response.data.error || 'Failed to retrieve production data');
      }
    } catch (error) {
      console.error('❌ Production search error:', error);
      const errorInfo = getErrorMessage(error);
      trackPerformance('searchProductionData', startTime, false, error);
      
      return {
        success: false,
        error: errorInfo.userMessage,
        details: errorInfo.technicalDetails
      };
    }
  },  // Helper to map production data from API to form fields
  // WARNING: This method is deprecated, use productionMapper.js instead
  _mapProductionDataToFormFields(data) {
    console.log('📊 Deprecated: Using internal mapper, please switch to productionMapper.js');
    
    // Import the mapper dynamically if possible
    try {
      // Note: Dynamic imports don't work here in this context, using fallback mapping
      console.log('⚠️ Using fallback mapping - productionMapper not available in this context');
    } catch (error) {
      console.error('❌ Could not import productionMapper.js, using fallback mapping');
    }
    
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
      synopsis: data.synopsis || data.description || data.summary || '',
      synopsis_en: data.synopsis_en || data.english_synopsis || '',
      program_notes: data.program_notes || data.programNotes || data.notes || '',
      internal_notes: data.internal_notes || data.internalNotes || '',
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
      poster_url: data.poster_url || data.posterUrl || data.imageUrl || data.image_url || data.image || '',
      awards: data.awards || data.premii || '',
      website: data.website || data.website_url || data.websiteUrl || '',
      facebook: data.facebook || data.facebook_url || '',
      instagram: data.instagram || data.instagram_url || '',
      twitter: data.twitter || data.twitter_url || '',
      youtube: data.youtube || data.youtube_url || '',
      wikipedia_url: data.wikipedia_url || data.wikipediaUrl || '',
      imdb_url: data.imdb_url || data.imdbUrl || '',
      trailer_url: data.trailer_url || data.trailerUrl || '',
      isActive: data.is_active !== undefined ? data.is_active : true
    };
  },
  // Auto-complete institution form using AI
  async autoCompleteInstitutionForm(name, currentFormData = {}) {
    try {
      if (!name || !name.trim()) {
        throw new Error('Institution name is required');
      }

      console.log('🤖 AI Service: Auto-completing institution form for:', name);
      
      const response = await retryWithExponentialBackoff(async () => 
        await apiClient.post('/ai/autocomplete-institution', { 
          name: name.trim() 
        }, {
          timeout: 30000
        })
      );

      console.log('📥 AI Service: Raw response:', response);

      if (response.data && response.data.success) {
        console.log('✅ AI Service: Institution auto-complete response received');
        console.log('📊 AI Service: Response data structure:', {
          hasData: !!response.data.data,
          dataType: typeof response.data.data,
          dataKeys: response.data.data ? Object.keys(response.data.data) : []
        });
        
        const mappedData = this._mapInstitutionDataToFormFields(response.data.data);
        console.log('📤 AI Service: Mapped institution data:', mappedData);
        return mappedData;
      }

      if (response.data && response.data.fallback_data && typeof response.data.fallback_data === 'object') {
        console.log('⚠️ AI Service: Using fallback data from response');
        return this._mapInstitutionDataToFormFields(response.data.fallback_data);
      }

      throw new Error('AI service response indicated failure');
    } catch (error) {
      console.error('❌ AI Service: Institution auto-complete failed:', error);
      console.error('📋 AI Service: Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      return currentFormData;
    }
  },

  // Search for institution data using AI with enhanced mapping
  async searchInstitutionData(name) {
    try {
      if (!name || !name.trim()) {
        throw new Error('Institution name is required');
      }

      console.log('Searching for institution data:', name);
      
      const response = await retryWithExponentialBackoff(async () => 
        await apiClient.post('/ai/autocomplete-institution', { 
          name: name.trim() 
        })
      );

      console.log('📥 AI Service: Search response:', response);

      if (response.data.success) {
        return {
          success: true,
          data: this._mapInstitutionDataToFormFields(response.data.data)
        };
      }

      throw new Error(response.data.error || 'Failed to retrieve institution data');
    } catch (error) {
      console.error('Institution search error:', error);
      const { userMessage, technicalDetails } = getErrorMessage(error);
      return {
        success: false,
        error: userMessage,
        details: technicalDetails
      };
    }
  },
  // Helper to map institution data from API to form fields
  _mapInstitutionDataToFormFields(data) {
    console.log('🔄 _mapInstitutionDataToFormFields - Raw AI data:', 
      data ? `Data received with ${Object.keys(data).length} fields` : 'Empty data'
    );
    
    if (!data) {
      console.warn('⚠️ No data provided to map');
      return {};
    }

    console.log('🔎 Key fields from AI response:');
    console.log('- name:', data.name);
    console.log('- name_en:', data.name_en);
    console.log('- short_name:', data.short_name || data.shortName);
    console.log('- type:', data.type);
    console.log('- address:', typeof data.address === 'object' ? 'object with fields' : data.address);
    console.log('- contact:', typeof data.contact === 'object' ? 'object with fields' : 'not an object');

    const mappedData = {
      // Basic fields
      name: data.name || data.institution_name || '',
      name_en: data.name_en || data.nameEn || data.name_english || data.english_name || '',
      short_name: data.short_name || data.shortName || data.abbreviation || data.acronym || '',
      type: data.type || data.institution_type || data.category || '',
      founded_year: data.founded_year || data.foundedYear || data.established || data.founded || '',
      closed_year: data.closed_year || data.closedYear || data.dissolved || data.ended || '',
      
      // Address fields - handle both object and string formats
      address: data.address?.street || (typeof data.address === 'string' ? data.address : '') || data.street || '',
      city: data.address?.city || data.city || '',
      county: data.address?.county || data.county || data.state || data.region || '',
      country: data.address?.country || data.country || 'România',
      postal_code: data.address?.postalCode || data.address?.postal_code || data.postal_code || data.postalCode || data.zip_code || '',
      
      // Contact fields - handle both object and string formats
      phone: data.contact?.phone || data.phone || data.telephone || data.tel || '',
      email: data.contact?.email || data.email || data.mail || '',
      
      // Description fields
      description: data.description || data.about || data.overview || data.summary || '',
      description_en: data.description_en || data.descriptionEn || data.english_description || '',
      mission: data.mission || data.mission_statement || '',
      vision: data.vision || data.vision_statement || '',
      history: data.history || data.historical_background || data.background || '',
      
      // Media URLs
      image_url: data.image_url || data.imageUrl || data.image || data.logo || '',
      logo_url: data.logo_url || data.logoUrl || data.logo || '',
      
      // Status
      isActive: data.is_active !== undefined ? data.is_active : 
                data.active !== undefined ? data.active :
                data.status === 'active' || data.status !== 'closed',
      
      // Social and web URLs
      website: data.website_url || data.websiteUrl || data.website || data.contact?.website || data.official_website || '',
      facebook: data.facebook_url || data.facebookUrl || data.facebook || '',
      instagram: data.instagram_url || data.instagramUrl || data.instagram || '',
      twitter: data.twitter_url || data.twitterUrl || data.twitter || '',
      youtube: data.youtube_url || data.youtubeUrl || data.youtube || '',
      wikipedia_url: data.wikipedia_url || data.wikipediaUrl || data.wikipedia || '',
      other_url: data.other_url || data.otherUrl || ''
    };

    console.log('✅ Mapped institution data fields:');
    console.log('- name:', mappedData.name);
    console.log('- name_en:', mappedData.name_en);
    console.log('- short_name:', mappedData.short_name);
    console.log('- type:', mappedData.type);
    console.log('- country:', mappedData.country);
    console.log('- phone:', mappedData.phone);
    console.log('📤 Complete mapped data:', mappedData);
    
    return mappedData;
  },
  // Search for production/work data with additional fields
  async searchProductionDataDetailed(query) {
    try {
      console.log('🎭 Searching detailed production data for:', query);
      
      // Use apiClient instead of axios for consistency
      const response = await apiClient.post('/api/ai/search-production', {
        query,
        fields: [
          'title',
          'original_title',
          'genre',
          'year',
          'director',
          'writer',
          'playwright',
          'description',
          'synopsis',
          'duration',
          'runtime',
          'language',
          'country',
          'cast',
          'crew',
          'awards',
          'image_url',
          'poster'
        ]
      });

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data
        };
      } else {
        return {
          success: false,
          error: response.data.error || 'Nu s-au găsit informații'
        };
      }
    } catch (error) {
      console.error('❌ Production search error:', error);
      
      // If the endpoint doesn't exist, try the generic search endpoint
      if (error.response?.status === 404) {
        try {
          console.log('🔄 Trying generic search endpoint...');
          const genericResponse = await apiClient.post('/api/ai/search', {
            query,
            type: 'production',
            context: 'theater_production'
          });
          
          if (genericResponse.data.success) {
            return {
              success: true,
              data: genericResponse.data.data
            };
          }
        } catch (genericError) {
          console.error('❌ Generic search also failed:', genericError);
        }
      }
      
      throw error;
    }
  },

  // Utility method to get performance metrics for debugging
  getPerformanceMetrics() {
    try {
      const metrics = JSON.parse(sessionStorage.getItem('aiServiceMetrics') || '[]');
      
      if (metrics.length === 0) {
        return {
          totalOperations: 0,
          successRate: 0,
          averageDuration: 0,
          recentMetrics: []
        };
      }
      
      const successfulOperations = metrics.filter(m => m.success).length;
      const totalDuration = metrics.reduce((sum, m) => sum + m.duration, 0);
      
      return {
        totalOperations: metrics.length,
        successRate: Math.round((successfulOperations / metrics.length) * 100),
        averageDuration: Math.round(totalDuration / metrics.length),
        recentMetrics: metrics.slice(-10) // Last 10 operations
      };
    } catch (error) {
      console.warn('Failed to retrieve performance metrics:', error);
      return null;
    }
  },
  // Utility method to clear performance metrics
  clearPerformanceMetrics() {
    try {
      sessionStorage.removeItem('aiServiceMetrics');
      console.log('🧹 AI Service: Performance metrics cleared');
      return true;
    } catch (error) {
      console.warn('Failed to clear performance metrics:', error);
      return false;
    }
  },

  // Chat with AI functionality for the floating chat
  async chatWithAI(message, entityType = 'general', entityData = null) {
    const startTime = Date.now();
    
    try {
      console.log('🤖 AI Service: Chat request:', message.substring(0, 50));
      
      if (!message || !message.trim()) {
        throw new Error('Message is required');
      }

      const response = await retryWithExponentialBackoff(async () => {
        return await apiClient.post('/ai/chat', {
          message: message.trim(),
          entityType,
          entityData
        }, {
          timeout: 30000 // 30 seconds timeout
        });
      });
      
      if (response.data && response.data.success) {
        console.log('✅ AI Service: Chat response received');
        trackPerformance('chatWithAI', startTime, true);
        return {
          success: true,
          response: response.data.message || response.data.response
        };
      } else {
        throw new Error(response.data?.error || 'Chat failed');
      }
    } catch (error) {
      console.error('❌ AI Service: Chat failed:', error);
      trackPerformance('chatWithAI', startTime, false, error);
      
      const { userMessage, technicalDetails } = getErrorMessage(error);
      return {
        success: false,
        error: userMessage,
        details: technicalDetails
      };
    }
  }
};

export default aiService;