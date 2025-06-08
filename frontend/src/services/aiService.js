import apiClient from './apiClient';

/**
 * Service for Azure OpenAI integration
 * Used to search and retrieve information about cultural industry professionals
 */
const aiService = {
  /**
   * Search for a person's data using Azure OpenAI
   * @param {string} name - The name of the person to search for
   * @param {string[]} sources - Optional array of sources to prioritize (e.g., ['imdb', 'cinemagia'])
   * @returns {Promise<Object>} - Person data or error
   */  searchPersonData: async (name, sources = ['imdb', 'cinemagia', 'wikipedia']) => {
    try {
      // In production we'd call our backend endpoint that interfaces with Azure OpenAI
      // For now we're implementing a direct frontend call which should be replaced
      // with a backend endpoint for security reasons
      
      const response = await apiClient.post('/api/ai/search-person', {
        name,
        sources
      });
      
      return response.data;
    } catch (error) {
      console.error('Error searching for person data:', error);
      throw error;
    }
  },
  
  /**
   * Format and clean AI-generated data to match our form structure
   * @param {Object} aiResponse - Raw data from AI service
   * @returns {Object} - Formatted person data
   */
  formatPersonData: (aiResponse) => {    // Default empty structure
    const defaultData = {
      firstName: '',
      lastName: '',
      qualification: '',
      birthDate: '',
      deathDate: '',
      birthPlace: '',
      deathPlace: '',
      countriesOfActivity: [],
      biography: '',
      // Additional fields that might be populated:
      wikipediaUrl: '',
      imdbUrl: '',
      cinemagiaProfil: '',
      awards: [],
      knownFor: [],
      imageUrl: ''
    };
    
    // If no AI response, return default
    if (!aiResponse || !aiResponse.personData) {
      return defaultData;
    }
    
    // Parse and map the AI data to our structure
    const { personData } = aiResponse;
    
    // Translate profession to Romanian
    const translateProfession = (profession) => {
      if (!profession) return '';
      
      const professionLower = profession.toLowerCase().trim();
      const translations = {
        // Actori și actrițe
        'actor': 'Actor',
        'actress': 'Actriță',
        'voice actor': 'Actor de voce',
        'voice actress': 'Actriță de voce',
        
        // Regizori
        'director': 'Regizor',
        'film director': 'Regizor de film',
        'theatre director': 'Regizor de teatru',
        'theater director': 'Regizor de teatru',
        
        // Scriitori
        'writer': 'Scriitor',
        'author': 'Autor',
        'playwright': 'Dramaturg',
        'poet': 'Poet',
        'novelist': 'Romancier',
        'screenwriter': 'Scenarist',
        
        // Artiști vizuali
        'artist': 'Artist',
        'painter': 'Pictor',
        'sculptor': 'Sculptor',
        'photographer': 'Fotograf',
        
        // Muzică
        'musician': 'Muzician',
        'composer': 'Compozitor',
        'singer': 'Cântăreț',
        'conductor': 'Dirijor',
        
        // Dans
        'dancer': 'Dansator',
        'choreographer': 'Coregraf',
        
        // Film și TV
        'producer': 'Producător',
        'film producer': 'Producător de film',
        'cinematographer': 'Director de imagine',
        'editor': 'Editor',
        'film editor': 'Editor de film',
        'costume designer': 'Creator de costume',
        
        // Teatru
        'stage actor': 'Actor de teatru',
        'stage actress': 'Actriță de teatru',
        'stage designer': 'Scenograf',
        'dramaturge': 'Dramaturg',
        'theatre critic': 'Critic de teatru',
        
        // Altele
        'critic': 'Critic',
        'director of photography': 'Director de imagine',
        'professor': 'Profesor',
        'academic': 'Academician'
      };
      
      // Check if we have a direct translation
      if (translations[professionLower]) {
        return translations[professionLower];
      }
      
      // Try to find partial matches
      for (const [engProf, romProf] of Object.entries(translations)) {
        if (professionLower.includes(engProf)) {
          return romProf;
        }
      }
      
      // If no translation found, capitalize first letter and return
      return profession.charAt(0).toUpperCase() + profession.slice(1);
    };
    
    // Safely extract data with fallbacks
    return {
      firstName: personData.firstName || defaultData.firstName,
      lastName: personData.lastName || defaultData.lastName,
      qualification: translateProfession(personData.profession || personData.qualification) || defaultData.qualification,
      birthDate: personData.birthDate || defaultData.birthDate,
      deathDate: personData.deathDate || defaultData.deathDate,
      birthPlace: personData.birthPlace || personData.countryOfBirth || personData.birthLocation || personData.birth?.place || defaultData.birthPlace,
      deathPlace: personData.deathPlace || personData.deathLocation || personData.death?.place || defaultData.deathPlace,
      countriesOfActivity: personData.countriesOfActivity || 
                           (personData.countryOfBirth ? [personData.countryOfBirth] : []) || 
                           defaultData.countriesOfActivity,
      biography: personData.biography || personData.description || defaultData.biography,
      wikipediaUrl: personData.wikipediaUrl || defaultData.wikipediaUrl,
      imdbUrl: personData.imdbUrl || defaultData.imdbUrl,
      cinemagiaProfil: personData.cinemagiaProfil || defaultData.cinemagiaProfil,
      awards: personData.awards || defaultData.awards,
      knownFor: personData.knownFor || defaultData.knownFor,
      imageUrl: personData.imageUrl || defaultData.imageUrl
    };
  },
  // Work-related methods moved to enhanced version below
  // Production-related methods moved to enhanced version below

  /**
   * Search for an institution's data using Azure OpenAI
   * @param {string} name - The name of the institution to search for
   * @param {string[]} sources - Optional array of sources to prioritize
   * @returns {Promise<Object>} - Institution data or error
   */
  searchInstitutionData: async (name, sources = ['wikipedia', 'google']) => {
    try {
      const response = await apiClient.post('/api/ai/search-institution', {
        name,
        sources
      });
      
      return response.data;
    } catch (error) {
      console.error('Error searching for institution data:', error);
      throw error;
    }
  },

  /**
   * Format and clean AI-generated institution data to match our form structure
   * @param {Object} aiResponse - Raw data from AI service
   * @returns {Object} - Formatted institution data
   */
  formatInstitutionData: (aiResponse) => {
    const defaultData = {
      name: '',
      description: '',
      institutionType: '',
      city: '',
      region: '',
      country: '',
      address: '',
      phone: '',
      email: '',
      website: '',
      foundingYear: '',
      shortHistory: '',
      imageUrl: ''
    };

    if (!aiResponse || !aiResponse.institutionData) {
      return defaultData;
    }

    const { institutionData } = aiResponse;

    // Translate institution type to Romanian
    const translateInstitutionType = (type) => {
      if (!type) return '';
      
      const typeLower = type.toLowerCase().trim();
      const translations = {
        'theatre': 'Teatru',
        'theater': 'Teatru',
        'opera house': 'Operă',
        'opera': 'Operă',
        'philharmonic': 'Filarmonică',
        'orchestra': 'Orchestră',
        'museum': 'Muzeu',
        'gallery': 'Galerie',
        'art gallery': 'Galerie de artă',
        'cultural center': 'Centru cultural',
        'cultural centre': 'Centru cultural',
        'festival': 'Festival',
        'foundation': 'Fundație',
        'association': 'Asociație',
        'company': 'Companie',
        'theatre company': 'Companie de teatru',
        'dance company': 'Companie de dans',
        'academy': 'Academie',
        'conservatory': 'Conservator',
        'university': 'Universitate',
        'school': 'Școală',
        'institute': 'Institut'
      };

      if (translations[typeLower]) {
        return translations[typeLower];
      }

      // Try partial matches
      for (const [engType, romType] of Object.entries(translations)) {
        if (typeLower.includes(engType)) {
          return romType;
        }
      }

      return type.charAt(0).toUpperCase() + type.slice(1);
    };

    return {
      name: institutionData.name || defaultData.name,
      description: institutionData.description || defaultData.description,
      institutionType: translateInstitutionType(institutionData.type || institutionData.institutionType) || defaultData.institutionType,
      city: institutionData.city || institutionData.location?.city || defaultData.city,
      region: institutionData.region || institutionData.location?.region || defaultData.region,
      country: institutionData.country || institutionData.location?.country || 'România',
      address: institutionData.address || institutionData.location?.address || defaultData.address,
      phone: institutionData.phone || institutionData.contact?.phone || defaultData.phone,
      email: institutionData.email || institutionData.contact?.email || defaultData.email,
      website: institutionData.website || institutionData.contact?.website || defaultData.website,
      foundingYear: institutionData.foundingYear || institutionData.founded || defaultData.foundingYear,
      shortHistory: institutionData.history || institutionData.shortHistory || defaultData.shortHistory,      imageUrl: institutionData.imageUrl || defaultData.imageUrl
    };
  },

  /**
   * Search for a work's data using Azure OpenAI
   * @param {string} title - The title of the work to search for
   * @param {string[]} sources - Optional array of sources to prioritize
   * @returns {Promise<Object>} - Work data or error
   */
  searchWorkData: async (title, sources = ['wikipedia', 'goodreads', 'google']) => {
    try {
      const response = await apiClient.post('/api/ai/search-work', {
        title,
        sources
      });
      
      return response.data;
    } catch (error) {
      console.error('Error searching for work data:', error);
      throw error;
    }
  },

  /**
   * Format and clean AI-generated work data to match our form structure
   * @param {Object} aiResponse - Raw data from AI service
   * @returns {Object} - Formatted work data
   */
  formatWorkData: (aiResponse) => {
    const defaultData = {
      title: '',
      originalTitle: '',
      language: '',
      yearWritten: '',
      publicationYear: '',
      description: '',
      genre: '',
      imageUrl: '',
      authors: []
    };

    if (!aiResponse || !aiResponse.workData) {
      return defaultData;
    }

    const { workData } = aiResponse;

    return {
      title: workData.title || defaultData.title,
      originalTitle: workData.originalTitle || defaultData.originalTitle,
      language: workData.language || defaultData.language,
      yearWritten: workData.yearWritten || workData.writtenYear || defaultData.yearWritten,
      publicationYear: workData.publicationYear || workData.publishedYear || defaultData.publicationYear,
      description: workData.description || workData.summary || defaultData.description,
      genre: workData.genre || defaultData.genre,
      imageUrl: workData.imageUrl || defaultData.imageUrl,
      authors: workData.authors || defaultData.authors
    };
  },

  /**
   * Search for a production's data using Azure OpenAI
   * @param {string} title - The title of the production to search for
   * @param {string[]} sources - Optional array of sources to prioritize
   * @returns {Promise<Object>} - Production data or error
   */
  searchProductionData: async (title, sources = ['wikipedia', 'theatre-db', 'google']) => {
    try {
      const response = await apiClient.post('/api/ai/search-production', {
        title,
        sources
      });
      
      return response.data;
    } catch (error) {
      console.error('Error searching for production data:', error);
      throw error;
    }
  },

  /**
   * Bulk search operations - search for multiple entities at once
   */

  /**
   * Search for multiple persons at once
   * @param {string[]} names - Array of person names to search for
   * @param {string[]} sources - Sources to use for search
   * @returns {Promise<Object[]>} - Array of person data
   */
  bulkSearchPersons: async (names, sources = ['imdb', 'cinemagia', 'wikipedia']) => {
    try {
      const promises = names.map(name => aiService.searchPersonData(name, sources));
      const results = await Promise.allSettled(promises);
      
      return results.map((result, index) => ({
        name: names[index],
        status: result.status,
        data: result.status === 'fulfilled' ? result.value : null,
        error: result.status === 'rejected' ? result.reason : null
      }));
    } catch (error) {
      console.error('Error in bulk person search:', error);
      throw error;
    }
  },

  /**
   * Search for multiple works at once
   * @param {string[]} titles - Array of work titles to search for
   * @returns {Promise<Object[]>} - Array of work data
   */
  bulkSearchWorks: async (titles) => {
    try {
      const promises = titles.map(title => aiService.searchWorkData(title));
      const results = await Promise.allSettled(promises);
      
      return results.map((result, index) => ({
        title: titles[index],
        status: result.status,
        data: result.status === 'fulfilled' ? result.value : null,
        error: result.status === 'rejected' ? result.reason : null
      }));
    } catch (error) {
      console.error('Error in bulk work search:', error);
      throw error;
    }
  },

  /**
   * Search for multiple institutions at once
   * @param {string[]} names - Array of institution names to search for
   * @param {string[]} sources - Sources to use for search
   * @returns {Promise<Object[]>} - Array of institution data
   */
  bulkSearchInstitutions: async (names, sources = ['wikipedia', 'google']) => {
    try {
      const promises = names.map(name => aiService.searchInstitutionData(name, sources));
      const results = await Promise.allSettled(promises);
      
      return results.map((result, index) => ({
        name: names[index],
        status: result.status,
        data: result.status === 'fulfilled' ? result.value : null,
        error: result.status === 'rejected' ? result.reason : null
      }));
    } catch (error) {
      console.error('Error in bulk institution search:', error);
      throw error;
    }
  },

  /**
   * Search for multiple productions at once
   * @param {string[]} titles - Array of production titles to search for
   * @param {string[]} sources - Sources to use for search
   * @returns {Promise<Object[]>} - Array of production data
   */
  bulkSearchProductions: async (titles, sources = ['google', 'cultural-websites']) => {
    try {
      const promises = titles.map(title => aiService.searchProductionData(title, sources));
      const results = await Promise.allSettled(promises);
      
      return results.map((result, index) => ({
        title: titles[index],
        status: result.status,
        data: result.status === 'fulfilled' ? result.value : null,
        error: result.status === 'rejected' ? result.reason : null
      }));
    } catch (error) {
      console.error('Error in bulk production search:', error);
      throw error;
    }
  },

  /**
   * Enhanced form pre-completion helper methods
   */

  /**
   * Auto-complete a person form based on name input
   * @param {string} fullName - Full name of the person
   * @param {Object} currentFormData - Current form data to merge with AI results
   * @returns {Promise<Object>} - Merged form data
   */
  autoCompletePersonForm: async (fullName, currentFormData = {}) => {
    try {
      const aiResponse = await aiService.searchPersonData(fullName);
      const formattedData = aiService.formatPersonData(aiResponse);
      
      // Merge AI data with existing form data, preserving user input
      return {
        ...formattedData,
        ...currentFormData // User input takes precedence
      };
    } catch (error) {
      console.error('Error auto-completing person form:', error);
      return currentFormData;
    }
  },

  /**
   * Auto-complete an institution form based on name input
   * @param {string} institutionName - Name of the institution
   * @param {Object} currentFormData - Current form data to merge with AI results
   * @returns {Promise<Object>} - Merged form data
   */
  autoCompleteInstitutionForm: async (institutionName, currentFormData = {}) => {
    try {
      const aiResponse = await aiService.searchInstitutionData(institutionName);
      const formattedData = aiService.formatInstitutionData(aiResponse);
      
      return {
        ...formattedData,
        ...currentFormData
      };
    } catch (error) {
      console.error('Error auto-completing institution form:', error);
      return currentFormData;
    }
  },

  /**
   * Auto-complete a work form based on title input
   * @param {string} title - Title of the work
   * @param {Object} currentFormData - Current form data to merge with AI results
   * @returns {Promise<Object>} - Merged form data
   */
  autoCompleteWorkForm: async (title, currentFormData = {}) => {
    try {
      const aiResponse = await aiService.searchWorkData(title);
      const formattedData = aiService.formatWorkData(aiResponse);
      
      return {
        ...formattedData,
        ...currentFormData
      };
    } catch (error) {
      console.error('Error auto-completing work form:', error);
      return currentFormData;
    }
  },

  /**
   * Auto-complete a production form based on title input
   * @param {string} title - Title of the production
   * @param {Object} currentFormData - Current form data to merge with AI results
   * @returns {Promise<Object>} - Merged form data
   */
  autoCompleteProductionForm: async (title, currentFormData = {}) => {
    try {
      const aiResponse = await aiService.searchProductionData(title);
      const formattedData = aiService.formatProductionData(aiResponse);
      
      return {
        ...formattedData,
        ...currentFormData
      };
    } catch (error) {
      console.error('Error auto-completing production form:', error);
      return currentFormData;
    }
  }

};

export default aiService;
