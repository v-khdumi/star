// src/services/apiAdapter.js (formerly directusAdapter.js)
import apiClient from './apiClient';

/**
 * API Adapter pentru backend-ul Express.js
 * Oferă interfață simplă pentru toate operațiunile CRUD
 */
class ApiAdapter {
  constructor() {
    console.log('🔌 ApiAdapter initialized with Express.js backend');
  }  // Helper function to normalize text by removing diacritics
  normalizeText(text) {
    if (!text) return '';
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
      .replace(/ă/g, 'a')
      .replace(/â/g, 'a')
      .replace(/î/g, 'i')
      .replace(/ș/g, 's')
      .replace(/ț/g, 't');
  }

  /**
   * Map field names from frontend to backend for each entity type
   * Acest mecanism ajută la remedierea problemelor cu filtrele
   * @param {string} entityType Type of entity ('productions', 'works', 'persons', 'institutions')
   * @returns {Object} Mapping of field names
   */
  getFieldMapping(entityType) {
    const mappings = {
      productions: {
        title: ['title', 'title_ro', 'name'],
        genre: ['genre', 'genre_name', 'genres'],
        type: ['production_type', 'production_type_display', 'type_name', 'type'],
        city: ['city', 'institution_city', 'venue_city', 'venue'],
        year: ['premiere_year', 'year', 'premiere_date'],
        institution: ['institution_name', 'institution_id', 'theater_name']
      },
      works: {
        title: ['name_ro', 'title', 'name'],
        author: ['author', 'writer', 'creator'],
        category: ['category', 'category_name', 'work_category'],
        genre: ['genre', 'literary_movement'],
        publicationPlace: ['publication_place', 'publicationPlace', 'publisher_location'],
        year: ['year_written', 'publication_year', 'year'],
        language: ['language', 'original_language']
      },
      persons: {
        name: ['first_name', 'last_name', 'full_name'],
        profession: ['profession', 'qualifier', 'occupation'],
        country: ['country_name', 'nationality', 'country'],
        sex: ['sex', 'gender']
      },
      institutions: {
        name: ['name', 'short_name'],
        type: ['type', 'type_name', 'institution_type'],
        city: ['city', 'location_city', 'address.city'],
        country: ['country', 'location_country', 'address.country']
      }
    };
    
    return mappings[entityType] || {};
  }
  // Productions API adapter
  async getProductions(params = {}) {
    try {
      // Transform frontend sort values to backend format
      const transformedParams = { ...params };
      
      // Folosește mapările de câmpuri pentru a asigura transmiterea corectă a parametrilor
      const fieldMappings = this.getFieldMapping('productions');
      
      // Map frontend 'title' parameter to backend 'search' parameter
      if (transformedParams.title || transformedParams.search) {
        const searchTerm = transformedParams.title || transformedParams.search;
        // Add the original term for exact matching
        transformedParams.search = searchTerm;
        // Also add the normalized version (without diacritics)
        transformedParams.normalizedSearch = this.normalizeText(searchTerm);
        delete transformedParams.title;
      }
      
      // Asigură-te că toate filtrele sunt mapate corect
      Object.keys(fieldMappings).forEach(frontendField => {
        if (transformedParams[frontendField] && frontendField !== 'title') {
          // Păstrează și parametrul original, dar adaugă și o versiune normalizată
          transformedParams[`${frontendField}Normalized`] = this.normalizeText(transformedParams[frontendField]);
        }
      });
      
      if (transformedParams.sort) {
        const sortValue = transformedParams.sort;
          // Map frontend sort values to backend sort + order
        const sortMappings = {
          'titleAsc': { sort: 'title', order: 'asc' },
          'titleDesc': { sort: 'title', order: 'desc' },
          'premiereAsc': { sort: 'premiere_date', order: 'asc' },
          'premiereDesc': { sort: 'premiere_date', order: 'desc' },
          'idAsc': { sort: 'id', order: 'asc' },
          'idDesc': { sort: 'id', order: 'desc' },
          'recentlyAdded': { sort: 'id', order: 'desc' }
        };
        
        if (sortMappings[sortValue]) {
          transformedParams.sort = sortMappings[sortValue].sort;
          transformedParams.order = sortMappings[sortValue].order;
        } else {
          // Fallback to id descending (newest first)
          transformedParams.sort = 'id';
          transformedParams.order = 'desc';
        }
      }      console.log('🔄 Productions - Transformed params:', transformedParams);
      console.log('🔗 Productions - Making request to:', '/productions');
      
      const response = await apiClient.get('/productions', { params: transformedParams });
      console.log('✅ Productions - API response received:', {
        status: response.status,
        hasData: !!response.data,
        dataLength: response.data?.data?.length,
        hasPagination: !!response.data?.pagination,
        success: response.data?.success
      });
      
      return {
        success: true,
        data: response.data.data,
        pagination: response.data.pagination
      };
    } catch (error) {
      console.error('❌ Productions - API error:', error);
      console.error('❌ Productions - Error details:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        url: error.config?.url,
        params: error.config?.params
      });
      
      // Create a more descriptive error
      const enhancedError = new Error(
        error.response?.data?.message || 
        error.message || 
        'Eroare necunoscută la căutarea producțiilor'
      );
      enhancedError.originalError = error;
      enhancedError.status = error.response?.status;
      
      throw enhancedError;
    }
  }  // Works API adapter
  async getWorks(params = {}) {
    try {
      // Transform frontend parameters
      const transformedParams = { ...params };
      
      // Folosește mapările de câmpuri pentru a asigura transmiterea corectă a parametrilor
      const fieldMappings = this.getFieldMapping('works');
      
      // Map frontend 'title' parameter to backend 'search' parameter and add normalized version
      if (transformedParams.title) {
        // Add the original term for exact matching
        transformedParams.search = transformedParams.title;
        // Also add the normalized version (without diacritics)
        transformedParams.normalizedSearch = this.normalizeText(transformedParams.title);
        delete transformedParams.title;
      }
      
      // Asigură-te că toate filtrele sunt mapate corect
      Object.keys(fieldMappings).forEach(frontendField => {
        if (transformedParams[frontendField] && frontendField !== 'title') {
          // Păstrează și parametrul original, dar adaugă și o versiune normalizată
          transformedParams[`${frontendField}Normalized`] = this.normalizeText(transformedParams[frontendField]);
        }
      });
      
      // Add sort mapping for Works
      if (transformedParams.sort) {
        const sortValue = transformedParams.sort;
        
        // Map frontend sort values to backend sort + order
        const sortMappings = {
          'titleAsc': { sort: 'name_ro', order: 'asc' },
          'titleDesc': { sort: 'name_ro', order: 'desc' },
          'yearAsc': { sort: 'year_written', order: 'asc' },
          'yearDesc': { sort: 'year_written', order: 'desc' },
          'idAsc': { sort: 'id', order: 'asc' },
          'idDesc': { sort: 'id', order: 'desc' },
          'recentlyAdded': { sort: 'id', order: 'desc' }
        };
        
        if (sortMappings[sortValue]) {
          transformedParams.sort = sortMappings[sortValue].sort;
          transformedParams.order = sortMappings[sortValue].order;
        } else {
          // Fallback to id descending (newest first)
          transformedParams.sort = 'id';
          transformedParams.order = 'desc';
        }
      }        const response = await apiClient.get('/works', { params: transformedParams });
      console.log('✅ Works - API response received:', {
        hasData: !!response.data,
        dataLength: response.data?.data?.length,
        hasPagination: !!response.data?.pagination
      });
      
      return {
        success: true,
        data: response.data.data, // Use 'data' from backend response
        pagination: response.data.pagination
      };
    } catch (error) {
      console.error('❌ Works - API error:', error);
      
      // Create a more descriptive error
      const enhancedError = new Error(
        error.response?.data?.message || 
        error.message || 
        'Eroare necunoscută la căutarea lucrărilor'
      );
      enhancedError.originalError = error;
      enhancedError.status = error.response?.status;
      
      throw enhancedError;
    }
  }// Persons API adapter
  async getPersons(params = {}) {
    try {
      // Transform frontend sort values to backend format
      const transformedParams = { ...params };
      
      // Folosește mapările de câmpuri pentru a asigura transmiterea corectă a parametrilor
      const fieldMappings = this.getFieldMapping('persons');
      
      // Map frontend 'name' parameter to backend 'search' parameter
      if (transformedParams.name) {
        // Add the original term for exact matching
        transformedParams.search = transformedParams.name;
        // Also add the normalized version (without diacritics)
        transformedParams.normalizedSearch = this.normalizeText(transformedParams.name);
        delete transformedParams.name;
      }
      
      // Asigură-te că toate filtrele sunt mapate corect
      Object.keys(fieldMappings).forEach(frontendField => {
        if (transformedParams[frontendField] && frontendField !== 'name') {
          // Păstrează și parametrul original, dar adaugă și o versiune normalizată
          transformedParams[`${frontendField}Normalized`] = this.normalizeText(transformedParams[frontendField]);
        }
      });
      
      if (transformedParams.sort) {
        const sortValue = transformedParams.sort;        // Map frontend sort values to backend sort + order
        const sortMappings = {
          'nameAsc': { sort: 'first_name', order: 'asc' },
          'nameDesc': { sort: 'first_name', order: 'desc' },
          'lastNameAsc': { sort: 'last_name', order: 'asc' },
          'lastNameDesc': { sort: 'last_name', order: 'desc' },
          'firstNameAsc': { sort: 'first_name', order: 'asc' },
          'firstNameDesc': { sort: 'first_name', order: 'desc' },
          'id_desc': { sort: 'id', order: 'desc' },
          'id_asc': { sort: 'id', order: 'asc' },
          'datesAsc': { sort: 'dates', order: 'asc' },
          'datesDesc': { sort: 'dates', order: 'desc' },
          'recentlyAdded': { sort: 'id', order: 'desc' }
        };
        
        if (sortMappings[sortValue]) {
          transformedParams.sort = sortMappings[sortValue].sort;
          transformedParams.order = sortMappings[sortValue].order;
        } else {
          // Fallback to last_name ascending
          transformedParams.sort = 'last_name';
          transformedParams.order = 'asc';
        }
      }      console.log('🔄 Transformed params for persons API:', transformedParams);
      console.log('🔍🔍🔍 === API ADAPTER DEBUG ===');
      console.log('📨 Original params received:', params);
      console.log('📨 Transformed params to send:', transformedParams);
      console.log('🎯 hasImages in original params:', params.hasImages, 'type:', typeof params.hasImages);
      console.log('🎯 hasImages in transformed params:', transformedParams.hasImages, 'type:', typeof transformedParams.hasImages);
      console.log('🔍🔍🔍 ==========================');
      console.log('📨 Sending request to /persons with params:', transformedParams);
      console.log('🖼️ hasImages param check:', {
        hasImages: transformedParams.hasImages,
        type: typeof transformedParams.hasImages,
        stringified: JSON.stringify({ hasImages: transformedParams.hasImages })
      });
      
      const response = await apiClient.get('/persons', { params: transformedParams });
      console.log('✅ Persons - API response received:', {
        hasData: !!response.data,
        dataLength: response.data?.data?.length,
        hasPagination: !!response.data?.pagination
      });
      
      return {
        success: true,
        data: response.data.data,
        pagination: response.data.pagination
      };
    } catch (error) {
      console.error('❌ Persons - API error:', error);
      
      // Create a more descriptive error
      const enhancedError = new Error(
        error.response?.data?.message || 
        error.message || 
        'Eroare necunoscută la căutarea persoanelor'
      );
      enhancedError.originalError = error;
      enhancedError.status = error.response?.status;
      
      throw enhancedError;
    }
  }  // Institutions API adapter
  async getInstitutions(params = {}) {
    try {
      // Transform frontend sort values to backend format
      const transformedParams = { ...params };
      
      // Folosește mapările de câmpuri pentru a asigura transmiterea corectă a parametrilor
      const fieldMappings = this.getFieldMapping('institutions');
      
      // Map frontend 'name' parameter to backend 'search' parameter
      if (transformedParams.name) {
        // Add the original term for exact matching
        transformedParams.search = transformedParams.name;
        // Also add the normalized version (without diacritics)
        transformedParams.normalizedSearch = this.normalizeText(transformedParams.name);
        delete transformedParams.name;
      }
      
      // Asigură-te că toate filtrele sunt mapate corect
      Object.keys(fieldMappings).forEach(frontendField => {
        if (transformedParams[frontendField] && frontendField !== 'name') {
          // Păstrează și parametrul original, dar adaugă și o versiune normalizată
          transformedParams[`${frontendField}Normalized`] = this.normalizeText(transformedParams[frontendField]);
        }
      });
      
      if (transformedParams.sort) {
        const sortValue = transformedParams.sort;
          // Map frontend sort values to backend sort + order
        const sortMappings = {
          'nameAsc': { sort: 'name', order: 'asc' },
          'nameDesc': { sort: 'name', order: 'desc' },
          'cityAsc': { sort: 'city', order: 'asc' },
          'cityDesc': { sort: 'city', order: 'desc' },
          'idAsc': { sort: 'id', order: 'asc' },
          'idDesc': { sort: 'id', order: 'desc' },
          'recentlyAdded': { sort: 'id', order: 'desc' }
        };
        
        if (sortMappings[sortValue]) {
          transformedParams.sort = sortMappings[sortValue].sort;
          transformedParams.order = sortMappings[sortValue].order;
        } else {
          // Fallback to id descending (newest first)
          transformedParams.sort = 'id';
          transformedParams.order = 'desc';
        }
      }
      
      console.log('🔄 Institutions - Transformed params:', transformedParams);
      
      console.log('🌐 About to make API request to /institutions with params:', transformedParams);
        const response = await apiClient.get('/institutions', { params: transformedParams });
      
      console.log('✅ Institutions - API response received:', {
        status: response.status,
        hasData: !!response.data,
        dataLength: response.data?.data?.length,
        hasPagination: !!response.data?.pagination
      });
      
      return {
        success: true,
        data: response.data.data,
        pagination: response.data.pagination
      };
    } catch (error) {
      console.error('❌ Institutions - API error:', error);
      
      // Create a more descriptive error
      const enhancedError = new Error(
        error.response?.data?.message || 
        error.message || 
        'Eroare necunoscută la căutarea instituțiilor'
      );
      enhancedError.originalError = error;
      enhancedError.status = error.response?.status;
      
      throw enhancedError;
    }
  }

  // AI Integration
  async searchPersonData(name) {
    try {
      const response = await apiClient.post('/ai/autocomplete-person', { name });
      return response.data;
    } catch (error) {
      console.error('Error with AI search:', error);
      throw error;
    }
  }

  async searchWorkData(title) {
    try {
      const response = await apiClient.post('/ai/autocomplete-work', { title });
      return response.data;
    } catch (error) {
      console.error('Error with AI work search:', error);
      throw error;
    }
  }

  // Statistics API adapter
  async getStatistics() {
    try {
      const response = await apiClient.get('/statistics');
      return response.data.data;
    } catch (error) {
      console.error('Error fetching statistics:', error);
      throw error;
    }
  }

  // Genres API adapter
  async getGenres() {
    try {
      const response = await apiClient.get('/genres');
      return response.data.data;
    } catch (error) {
      console.error('Error fetching genres:', error);
      throw error;
    }
  }
  // Types API adapter
  async getTypes() {
    try {
      const response = await apiClient.get('/types');
      return response.data.data;
    } catch (error) {
      console.error('Error fetching types:', error);
      throw error;
    }
  }
  // Work Genres API adapter
  async getWorkGenres() {
    // For now, return some default genres - you can enhance this later
    return ['Dramă', 'Comedie', 'Tragedie', 'Musical', 'Opera', 'Operetă', 'Balet', 'Pantomimă'];
  }

  // Search Persons API adapter
  async searchPersons(query) {
    try {
      const response = await apiClient.get('/persons', { 
        params: { 
          search: query, 
          normalizedSearch: this.normalizeText(query),
          limit: 10 
        } 
      });
      return response.data.data;
    } catch (error) {
      console.error('Error searching persons:', error);
      throw error;
    }
  }

  // Authentication
  async login(email, password) {
    try {
      const response = await apiClient.post('/auth/login', { email, password });
      if (response.data.success && response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  async register(userData) {
    try {
      console.log('📝 Register attempt via apiAdapter:', { ...userData, password: '******' });
        // Split the 'name' field into first_name and last_name
      const nameParts = userData.name.trim().split(' ');
      const first_name = nameParts[0] || '';
      const last_name = nameParts.length > 1 ? nameParts.slice(1).join(' ') : nameParts[0] || 'User';
      
      const registrationData = {
        email: userData.email,
        password: userData.password,
        first_name,
        last_name,
        institution_id: userData.institution_id,
        registration_token: userData.registration_token
      };
      
      const response = await apiClient.post('/auth/register-editor', registrationData);
      return response.data;
    } catch (error) {
      console.error('Registration error via apiAdapter:', error);
      throw error;
    }
  }

  getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  }
  isAuthenticated() {
    return !!localStorage.getItem('token');
  }
  
  // CRUD Methods - Productions
  async createProduction(data) {
    try {
      console.log('🎭 Original production data:', data);
      
      // Fix institution_id mapping - handle async properly
      let institutionId = null;
      if (data.institution_id) {
        // Direct ID from form (string or number)
        institutionId = parseInt(data.institution_id) || data.institution_id;
        console.log('🏛️ Using direct institution_id from form:', institutionId);
      } else if (data.institution || data.institutionName) {
        // Look up by name if no direct ID
        institutionId = await this.mapInstitutionNameToId(data.institution || data.institutionName);
        console.log('🏛️ Mapped institution name to ID:', institutionId);
      }
      
      // Transform frontend data to backend format
      const transformedData = {
        // Basic info
        title: data.title || data.title_ro,
        title_ro: data.title_ro || data.title,
        title_en: data.title_en || '',
        name_original: data.originalTitle || data.original_title || data.title,
        
        // Dates
        premiere_date: data.premiereDate || data.premiere_date,
        end_date: data.endDate || data.end_date || null,
          // Duration - only include fields that exist in database
        hours: data.durationHours || data.hours || null,
        minutes: data.durationMinutes || data.minutes || null,
        // duration: data.duration || null,  // REMOVED - column doesn't exist
        acts: data.acts || null,
        
        // Institution - use the resolved ID
        institution_id: institutionId,
        
        // Type and genre
        type_id: await this.mapTypeToId(data.type),
        genre_id: await this.mapGenreToId(data.genre),
        category_id: 1, // Default category
        
        // Text fields
        description: data.synopsis || data.description || '',
        description_en: data.synopsis_en || data.description_en || '',
        notes: data.program_notes || data.programNotes || data.internal_notes || data.internalNotes || '',
        notes_en: data.notes_en || '',
          // Location
        venue: data.venue || data.salaPremierei || '',
        // country: data.country || 'România',  // REMOVED - column doesn't exist
        language_id: 4, // Default Romanian
          // Team
        director: data.director || '',
        // production_cast: JSON.stringify(data.team || []),  // REMOVED - column doesn't exist
          // URLs
        image_url: data.posterUrl || data.imageUrl || data.image_url || '',
        // wikipedia_url: data.wikipedia_url || data.wikipediaUrl || '',  // REMOVED - column doesn't exist  
        // imdb_url: data.imdb_url || '',  // REMOVED - column doesn't exist
        // trailer_url: data.trailer_url || '',  // REMOVED - column doesn't exist
        // official_site: data.website_url || '',  // REMOVED - column doesn't exist
        
        // Other
        // awards: data.awards || '',  // REMOVED - column doesn't exist
        // budget: data.budget || null,  // REMOVED - column doesn't exist
        // box_office: data.box_office || null  // REMOVED - column doesn't exist
      };
      
      console.log('🎭 Transformed production data:', transformedData);
      
      const response = await apiClient.post('/productions', transformedData);
      return response.data;
    } catch (error) {
      console.error('Error creating production:', error);
      throw error;
    }  }

  // Helper methods for mapping
  async mapInstitutionNameToId(institutionName) {
    if (!institutionName) return null;
    if (typeof institutionName === 'number') return institutionName;
    
    try {
      const institutions = await this.getInstitutions({ search: institutionName, limit: 50 });
      const found = institutions.data?.find(inst => 
        inst.name?.toLowerCase().includes(institutionName.toLowerCase())
      );
      return found ? found.id : null;
    } catch (error) {
      console.error('Error mapping institution name to ID:', error);
      return null;
    }
  }
  
  async mapTypeToId(typeName) {
    if (!typeName) return null;
    if (typeof typeName === 'number') return typeName;
    
    // Simple mapping for common types
    const typeMap = {
      'dramatic': 1,
      'dramă': 1,
      'drama': 1,
      'comedy': 2,
      'comedie': 2,
      'musical': 3,
      'opera': 4,
      'operă': 4,
      'ballet': 5,
      'balet': 5
    };
    
    return typeMap[typeName.toLowerCase()] || 1; // Default to dramatic
  }
  
  async mapGenreToId(genreName) {
    if (!genreName) return null;
    if (typeof genreName === 'number') return genreName;
    
    // Simple mapping for common genres
    const genreMap = {
      'tragedie': 1,
      'tragedy': 1,
      'comedie': 2,
      'comedy': 2,
      'dramă': 3,
      'drama': 3,
      'musical': 4,
      'operă': 5,
      'opera': 5,
      'balet': 6,
      'ballet': 6
    };
    
    return genreMap[genreName.toLowerCase()] || 1; // Default to tragedy
  }

  async updateProduction(id, data) {
    try {
      const response = await apiClient.put(`/productions/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating production:', error);
      throw error;
    }
  }

  async deleteProduction(id) {
    try {
      const response = await apiClient.delete(`/productions/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting production:', error);
      throw error;
    }
  }

  // CRUD Methods - Works
  async createWork(data) {
    try {
      const response = await apiClient.post('/works', data);
      return response.data;
    } catch (error) {
      console.error('Error creating work:', error);
      throw error;
    }
  }

  async updateWork(id, data) {
    try {
      const response = await apiClient.put(`/works/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating work:', error);
      throw error;
    }
  }

  async deleteWork(id) {
    try {
      const response = await apiClient.delete(`/works/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting work:', error);
      throw error;
    }
  }

  // CRUD Methods - Persons
  async createPerson(data) {
    try {
      const response = await apiClient.post('/persons', data);
      return response.data;
    } catch (error) {
      console.error('Error creating person:', error);
      throw error;
    }
  }

  async getPerson(id) {
    try {
      const response = await apiClient.get(`/persons/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching person:', error);
      throw error;
    }
  }

  async updatePerson(id, data) {
    try {
      const response = await apiClient.put(`/persons/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating person:', error);
      throw error;
    }
  }

  async deletePerson(id) {
    try {
      const response = await apiClient.delete(`/persons/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting person:', error);
      throw error;
    }
  }

  // CRUD Methods - Institutions
  async createInstitution(data) {
    try {
      const response = await apiClient.post('/institutions', data);
      return response.data;
    } catch (error) {
      console.error('Error creating institution:', error);
      throw error;
    }
  }

  async updateInstitution(id, data) {
    try {
      const response = await apiClient.put(`/institutions/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating institution:', error);
      throw error;
    }
  }
  async deleteInstitution(id) {
    try {
      const response = await apiClient.delete(`/institutions/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting institution:', error);
      throw error;
    }
  }  // Admin API Methods
  async getAdminStats() {
    try {
      console.log('🔍 Fetching admin dashboard stats...');
      
      const response = await apiClient.get('/admin/dashboard/stats');
      
      // The backend response already has the correct structure
      const backendData = response.data.data;
      
      // Map the backend data to match frontend expectations exactly
      const transformedData = {
        users: {
          total: backendData.users?.total || 0,
          admins: backendData.users?.admins || 0,
          editors: backendData.users?.editors || 0,
          pending: backendData.users?.pending || 0
        },
        content: {
          persons: backendData.content?.persons || 0,
          institutions: backendData.institutions?.total || 0, // Map institutions.total to content.institutions
          productions: backendData.content?.productions || 0,
          works: backendData.content?.works || 0
        },
        completeness: {
          personsWithMissingInfo: backendData.completeness?.personsWithMissingInfo || 0,
          institutionsWithMissingInfo: backendData.completeness?.institutionsWithMissingInfo || 0,
          productionsWithMissingInfo: backendData.completeness?.productionsWithMissingInfo || 0,
          worksWithMissingInfo: backendData.completeness?.worksWithMissingInfo || 0
        },
        recent: {
          newUsers: backendData.recent?.newUsers || 0,
          newContent: backendData.recent?.newContent || 0,
          newPersons: backendData.recent?.newPersons || 0,
          newInstitutions: backendData.recent?.newInstitutions || 0,
          newProductions: backendData.recent?.newProductions || 0,
          newWorks: backendData.recent?.newWorks || 0
        }
      };

      console.log('📊 Admin stats - Backend response:', backendData);
      console.log('📊 Admin stats - Transformed data:', transformedData);
      
      return {
        success: true,
        data: transformedData
      };
    } catch (error) {
      console.error('❌ Error fetching admin stats:', error);
      console.error('❌ Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      throw error;
    }
  }

  async getUsers(params = {}) {
    try {
      const response = await apiClient.get('/admin/users', { params });
      return {
        success: true,
        data: response.data.data,
        pagination: response.data.pagination
      };
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  }

  async updateUser(id, data) {
    try {
      const response = await apiClient.put(`/admin/users/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  async deleteUser(id) {
    try {
      const response = await apiClient.delete(`/admin/users/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    }
  }

  async getRegistrationLinks(params = {}) {
    try {
      const response = await apiClient.get('/admin/registration-links', { params });
      return {
        success: true,
        data: response.data.data,
        pagination: response.data.pagination
      };
    } catch (error) {
      console.error('Error fetching registration links:', error);
      throw error;
    }
  }

  async createRegistrationLink(data) {
    try {
      const response = await apiClient.post('/admin/registration-links', data);
      return response.data;
    } catch (error) {
      console.error('Error creating registration link:', error);
      throw error;
    }
  }

  async updateRegistrationLink(id, data) {
    try {
      const response = await apiClient.put(`/admin/registration-links/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating registration link:', error);
      throw error;
    }
  }

  async deleteRegistrationLink(id) {
    try {
      const response = await apiClient.delete(`/admin/registration-links/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting registration link:', error);
      throw error;
    }
  }

  async validateRegistrationToken(token) {
    try {
      const response = await apiClient.get(`/auth/validate-token/${token}`);
      return response.data;
    } catch (error) {
      console.error('Error validating registration token:', error);
      throw error;
    }
  }

  // User Management Methods
  async approveUser(userId, data = {}) {
    try {
      const response = await apiClient.post(`/admin/users/${userId}/approve`, data);
      return response.data;
    } catch (error) {
      console.error('Error approving user:', error);
      throw error;
    }
  }

  async rejectUser(userId, reason = '') {
    try {
      const response = await apiClient.post(`/admin/users/${userId}/reject`, { reason });
      return response.data;
    } catch (error) {
      console.error('Error rejecting user:', error);
      throw error;
    }
  }

  async toggleUserStatus(userId, active) {
    try {
      const response = await apiClient.post(`/admin/users/${userId}/toggle-status`, { active });
      return response.data;
    } catch (error) {
      console.error('Error toggling user status:', error);
      throw error;
    }
  }

  async resetUserPassword(userId) {
    try {
      const response = await apiClient.post(`/admin/users/${userId}/reset-password`);
      return response.data;
    } catch (error) {
      console.error('Error resetting user password:', error);
      throw error;    }
  }

  // Change user's own password
  async changePassword(currentPassword, newPassword) {
    try {
      const response = await apiClient.post('/auth/change-password', {
        currentPassword,
        newPassword
      });
      return response.data;
    } catch (error) {
      console.error('Error changing password:', error);
      throw error;
    }
  }

  // ============= BLOG API METHODS =============
  
  // Blog Posts
  async getBlogPosts(params = {}) {
    try {
      const response = await apiClient.get('/blog/posts', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      throw error;
    }
  }
  async getBlogPost(slug) {
    try {
      const response = await apiClient.get(`/blog/posts/${slug}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching blog post:', error);
      throw error;
    }
  }

  async createBlogPost(postData) {
    try {
      const response = await apiClient.post('/admin/blog/posts', postData);
      return response.data;
    } catch (error) {
      console.error('Error creating blog post:', error);
      throw error;
    }
  }

  async updateBlogPost(id, postData) {
    try {
      const response = await apiClient.put(`/admin/blog/posts/${id}`, postData);
      return response.data;
    } catch (error) {
      console.error('Error updating blog post:', error);
      throw error;
    }
  }

  async deleteBlogPost(id) {
    try {
      const response = await apiClient.delete(`/admin/blog/posts/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting blog post:', error);
      throw error;
    }
  }

  // Blog Categories
  async getBlogCategories() {
    try {
      const response = await apiClient.get('/blog/categories');
      return response.data;
    } catch (error) {
      console.error('Error fetching blog categories:', error);
      throw error;
    }
  }

  async createBlogCategory(categoryData) {
    try {
      const response = await apiClient.post('/admin/blog/categories', categoryData);
      return response.data;
    } catch (error) {
      console.error('Error creating blog category:', error);
      throw error;
    }
  }

  // Admin Blog Methods
  async getAdminBlogPosts(params = {}) {
    try {
      const response = await apiClient.get('/admin/blog/posts', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching admin blog posts:', error);
      throw error;
    }
  }

  // Featured Blog Posts
  async getFeaturedBlogPosts(limit = 3) {
    try {
      const response = await apiClient.get('/blog/featured', { params: { limit } });
      return response.data;
    } catch (error) {
      console.error('Error fetching featured blog posts:', error);
      throw error;
    }
  }

  // Filter Options API adapters
  async getProductionFilterOptions() {
    try {
      const response = await apiClient.get('/filter-options/productions');
      return response.data;
    } catch (error) {
      console.error('Error fetching production filter options:', error);
      // Return fallback options
      return {
        success: true,
        data: {
          genres: ['Dramă', 'Comedie', 'Tragedie', 'Musical', 'Operă', 'Balet'],
          types: ['Spectacol teatral', 'Operă', 'Balet', 'Concert', 'Recital'],
          cities: ['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța'],
          institutions: ['Teatrul Național', 'Opera Națională', 'Teatrul Bulandra'],
          years: []
        }
      };
    }
  }

  async getPersonFilterOptions() {
    try {
      const response = await apiClient.get('/filter-options/persons');
      return response.data;
    } catch (error) {
      console.error('Error fetching person filter options:', error);
      // Return fallback options
      return {
        success: true,
        data: {
          professions: ['Actor', 'Regizor', 'Compozitor', 'Libretist', 'Coregraf'],
          countries: ['România', 'Germania', 'Franța', 'Italia', 'Austria'],
          firstLetters: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z']
        }
      };
    }
  }

  async getInstitutionFilterOptions() {
    try {
      const response = await apiClient.get('/filter-options/institutions');
      return response.data;
    } catch (error) {
      console.error('Error fetching institution filter options:', error);
      // Return fallback options
      return {
        success: true,
        data: {
          types: ['Teatru', 'Operă', 'Filarmonică', 'Universitate', 'Școală'],
          cities: ['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța'],
          countries: ['România', 'Germania', 'Franța', 'Italia', 'Austria']
        }
      };
    }
  }

  async getWorkFilterOptions() {
    try {
      const response = await apiClient.get('/filter-options/works');
      return response.data;
    } catch (error) {
      console.error('Error fetching work filter options:', error);
      // Return fallback options
      return {
        success: true,
        data: {
          categories: ['Roman', 'Poezie', 'Teatru', 'Nuvelă', 'Eseu'],
          genres: ['Realism', 'Modernism', 'Clasicism', 'Romantism', 'Postmodernism'],
          languages: ['română', 'franceză', 'germană', 'engleză', 'italiană'],
          publicationPlaces: ['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța'],
          authors: [],
          years: []
        }
      };
    }
  }

  /**
   * Get homepage settings
   * @returns {Promise} Promise that resolves to homepage settings data
   */
  async getHomepageSettings() {
    try {
      console.log('📄 Fetching homepage settings from API...');
      const response = await apiClient.get('/homepage/settings');
      console.log('✅ Homepage settings fetched successfully:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching homepage settings:', error);
      // Return default settings as fallback
      return {
        success: false,
        error: error.message,
        data: {
          heroTitle: 'Biblioteca Digitală STAR',
          heroSubtitle: 'Descoperă patrimoniul cultural român',
          heroDescription: 'O colecție vastă de lucrări, personalități și instituții din cultura română.',
          featuredContent: {
            works: [],
            persons: [],
            institutions: [],
            productions: []
          }
        }
      };
    }
  }

  /**
   * Get about content
   * @returns {Promise} Promise that resolves to about content data
   */
  async getAboutContent() {
    try {
      console.log('📄 Fetching about content from API...');
      const response = await apiClient.get('/admin/about-content');
      console.log('✅ About content fetched successfully');
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching about content:', error);
      // Return default content as fallback
      return {
        success: false,
        error: error.message,
        data: {
          title: 'Despre STAR',
          content: 'Conținutul nu a putut fi încărcat. Vă rugăm încercați mai târziu.',
          lastModified: new Date().toISOString()
        }
      };
    }
  }

  /**
   * Update about content
   * @param {Object} contentData The content data to update
   * @returns {Promise} Promise that resolves to update result
   */
  async updateAboutContent(contentData) {
    try {
      console.log('💾 Updating about content via API...', contentData);
      const response = await apiClient.put('/admin/about-content', contentData);
      console.log('✅ About content updated successfully');
      return response.data;
    } catch (error) {
      console.error('❌ Error updating about content:', error);
      throw error;
    }
  }

  /**
   * Get admin homepage settings (for admin interface)
   * @returns {Promise} Promise that resolves to admin homepage settings data
   */
  async getAdminHomepageSettings() {
    try {
      console.log('📄 Fetching admin homepage settings from API...');
      const response = await apiClient.get('/admin/homepage/settings');
      console.log('✅ Admin homepage settings fetched successfully:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching admin homepage settings:', error);
      // Return default admin settings as fallback
      return {
        success: false,
        error: error.message,
        data: {
          heroTitle: 'Biblioteca Digitală STAR',
          heroSubtitle: 'Descoperă patrimoniul cultural român',
          heroDescription: 'O colecție vastă de lucrări, personalități și instituții din cultura română.',
          featuredContent: {
            works: [],
            persons: [],
            institutions: [],
            productions: []
          },
          heroImages: [],
          sectionImages: []
        }
      };
    }
  }
  /**
   * Update homepage settings (for admin interface)
   * @param {Object} settings The settings data to update
   * @returns {Promise} Promise that resolves to update result
   */
  async updateHomepageSettings(settings) {
    try {
      console.log('💾 Updating homepage settings via API...', settings);
      const response = await apiClient.put('/admin/homepage/settings', settings);
      console.log('✅ Homepage settings updated successfully');
      return response.data;
    } catch (error) {
      console.error('❌ Error updating homepage settings:', error);
      throw error;
    }
  }

  /**
   * Get latest items for homepage (public)
   * @param {number} limit Number of items to return
   * @returns {Promise} Promise that resolves to latest items data
   */
  async getHomepageLatestItems(limit = 6) {
    try {
      console.log('📄 Fetching latest homepage items from API...');
      const response = await apiClient.get(`/homepage/latest-items?limit=${limit}`);
      console.log('✅ Latest homepage items fetched successfully:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching latest homepage items:', error);
      return {
        success: false,
        error: error.message,
        data: []
      };
    }
  }

  /**
   * Create a new editor user
   * @param {Object} userData Editor user data
   * @returns {Promise} Promise that resolves to creation result
   */
  async createEditor(userData) {
    try {
      console.log('👤 Creating editor user via API...', userData);
      const response = await apiClient.post('/admin/users/editor', userData);
      console.log('✅ Editor user created successfully');
      return response.data;
    } catch (error) {
      console.error('❌ Error creating editor user:', error);
      throw error;
    }
  }
  /**
   * Create a new admin user
   * @param {Object} userData Admin user data
   * @returns {Promise} Promise that resolves to creation result
   */
  async createAdmin(userData) {
    try {
      console.log('👑 Creating admin user via API...', userData);
      const response = await apiClient.post('/admin/users/admin', userData);
      console.log('✅ Admin user created successfully');
      return response.data;
    } catch (error) {
      console.error('❌ Error creating admin user:', error);
      throw error;
    }
  }

  /**
   * Get admin configuration
   * @returns {Promise} Promise that resolves to admin config data
   */
  async getAdminConfig() {
    try {
      console.log('⚙️ Fetching admin configuration via API...');
      const response = await apiClient.get('/admin/config');
      console.log('✅ Admin configuration fetched successfully');
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching admin configuration:', error);
      throw error;
    }
  }
}

// Export singleton instance
const apiAdapter = new ApiAdapter();
export default apiAdapter;
