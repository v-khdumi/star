/**
 * Service for institution detection using AI
 * Provides methods to search for institution data using Azure OpenAI integration
 */
import axios from 'axios';
import apiClient from './apiClient';

const institutionDetectionService = {/**
   * Search for institution data using Azure OpenAI
   * @param {string} institutionName - The name of the institution to search for
   * @param {string[]} sources - Optional array of sources to prioritize (default: ['wikipedia', 'google'])
   * @param {number} maxRetries - Maximum number of retry attempts (default: 2)
   * @returns {Promise<Object>} - Institution data or error
   */  searchInstitutionData: async (institutionName, sources = ['wikipedia', 'google'], maxRetries = 2) => {
    if (!institutionName || institutionName.trim() === '') {
      console.warn('Empty institution name provided');
      return { institutionData: null, confidence: 0 };
    }
    
    console.log(`Searching for institution data: "${institutionName}"`);
    
    // Trimitem un nume curățat pentru căutare
    const cleanedName = institutionName.trim();
    
    let retries = 0;
    let lastError = null;
    
    while (retries <= maxRetries) {
      try {
        console.log(`Attempt ${retries+1}/${maxRetries+1} - Calling API with name "${cleanedName}"`);
        
        console.log('=== FRONTEND AI SEARCH DEBUG ===');
        console.log('Original institutionName:', institutionName);
        console.log('Cleaned name:', cleanedName);
        console.log('Sources:', sources);
        console.log('Request payload:', { name: cleanedName, sources });
        console.log('================================');
        
        // Obținem tokenul de autentificare 
        const token = localStorage.getItem('token');
        if (!token) {
          console.error('No authentication token found');
          return { 
            institutionData: { 
              name: cleanedName, 
              confidence: 0,
              error: 'No authentication token found',
              sources: [] 
            } 
          };
        }
        
        // Facem solicitarea către API folosind apiClient care include automat header-ul de autorizare
        const response = await apiClient.post('/api/ai/search-institution', 
          { name: cleanedName, sources },
          { 
            timeout: 90000 // 90 secunde timeout pentru a oferi mai mult timp API-ului Azure OpenAI
          }
        );
        
        console.log(`API response received:`, response.data);
        
        // Verificăm dacă răspunsul are structura așteptată
        if (!response.data) {
          console.warn('Empty response from AI service');
          return { 
            institutionData: { 
              name: cleanedName, 
              confidence: 0,
              error: 'Empty response from server',
              sources: [] 
            } 
          };
        }
        
        if (!response.data.institutionData) {
          console.warn('Missing institutionData in response:', response.data);
          
          // Încercăm să creăm un obiect institutionData din răspunsul primit, dacă acesta există
          if (response.data.name) {
            console.log('Found name property in response, constructing institutionData object');
            return {
              institutionData: response.data
            };
          }
          
          return { 
            institutionData: { 
              name: cleanedName, 
              confidence: 0,
              error: 'Invalid response structure',
              sources: [] 
            } 
          };
        }
        
        // Return the successful response
        return response.data;
      } catch (error) {
        console.error(`Error searching for institution data (attempt ${retries+1}/${maxRetries+1}):`, error);
        
        // Înregistrăm mai multe detalii despre eroare pentru debugging
        if (error.response) {
          console.error('Error response from server:', {
            status: error.response.status,
            data: error.response.data
          });
        } else if (error.request) {
          console.error('No response received from server');
        } else {
          console.error('Error setting up request:', error.message);
        }
        
        lastError = error;
        retries++;
        
        if (retries <= maxRetries) {
          // Wait a bit before retrying (1 second × retry number)
          await new Promise(resolve => setTimeout(resolve, 1000 * retries));
        }
      }
    }
    
    // Return a default response with empty data after all retries have failed
    console.error('All retries failed when searching for institution data');
    
    // Construim un mesaj de eroare mai informativ
    let errorMessage = 'Failed to get data after multiple attempts';
    if (lastError) {
      if (lastError.response) {
        errorMessage = `Server error (${lastError.response.status}): ${
          lastError.response.data?.message || 'Unknown server error'
        }`;
      } else if (lastError.request) {
        errorMessage = 'No response from server. Please check your connection.';
      } else {
        errorMessage = `Request error: ${lastError.message}`;
      }
    }
    
    return {
      institutionData: { 
        name: cleanedName, 
        confidence: 0,
        error: errorMessage,
        sources: []
      }
    };
  },
  
  /**
   * Format institution data received from AI to match form structure
   * @param {Object} aiResponse - Raw data from AI service
   * @returns {Object} - Formatted institution data
   */  formatInstitutionData: (aiResponse) => {
    console.log('Starting to format institution data...');
    
    // Default empty structure matching InstitutionForm
    const defaultData = {
      name: '',
      type: '',
      address: {
        street: '',
        city: '',
        county: '',
        country: 'România',
        postalCode: ''
      },
      contact: {
        email: '',
        phone: '',
        website: ''
      },
      foundedYear: null,
      description: '',
      imageUrl: ''
    };
    
    try {
      // If no AI response or invalid structure, return default
      if (!aiResponse || !aiResponse.institutionData) {
        console.warn('Invalid AI response structure received:', aiResponse);
        return defaultData;
      }
        console.log('Formatting institution data from AI:', JSON.stringify(aiResponse.institutionData));
      
      // Dacă încrederea este scăzută, vom returna datele dar cu un avertisment în log
      if (aiResponse.institutionData.confidence < 0.7) {
        console.warn('Low confidence AI response received:', aiResponse.institutionData.confidence, 
          'but still proceeding with data formatting');
        // Nu mai returnăm datele implicite pentru a permite utilizatorului să vadă și rezultate cu încredere scăzută
      }
      
      // Parse and map the AI data to our structure
      const { institutionData } = aiResponse;
      
      // Diagnostic check for response structure
      console.log('Institution data structure check:', {
        hasName: !!institutionData.name,
        hasType: !!institutionData.type,
        hasAddress: !!institutionData.address,
        hasAddressStreet: !!(institutionData.address && institutionData.address.street),
        hasAddressCity: !!(institutionData.address && institutionData.address.city),
        hasContact: !!institutionData.contact,
        hasFoundedYear: institutionData.foundedYear !== undefined,
        hasDescription: !!institutionData.description,
        hasSources: Array.isArray(institutionData.sources),
        confidence: institutionData.confidence
      });
            
      // O implementare simplificată și mai robustă pentru formatare
      
      // Nume instituție - păstrăm așa cum vine
      const name = institutionData.name || defaultData.name;
      
      // Tip instituție - mapare pentru a asigura valorile corecte
      let type = defaultData.type;
      const typeMapping = {
        'teatru': 'theater',
        'theatre': 'theater',
        'theater': 'theater',
        'opera': 'opera',
        'operă': 'opera',
        'filarmonică': 'philharmonic',
        'filarmonica': 'philharmonic',
        'philharmonic': 'philharmonic',
        'centru cultural': 'cultural-center',
        'cultural-center': 'cultural-center',
        'cultural center': 'cultural-center',
        'muzeu': 'other',
        'other': 'other',
        'altele': 'other'
      };
      
      if (institutionData.type) {
        const normalizedType = String(institutionData.type).toLowerCase().trim();
        type = typeMapping[normalizedType] || defaultData.type;
      }
      
      // Adresă - folosim valorile implicite dacă lipsesc
      const address = {
        street: institutionData.address?.street || defaultData.address.street,
        city: institutionData.address?.city || defaultData.address.city,
        county: institutionData.address?.county || defaultData.address.county,
        country: institutionData.address?.country || defaultData.address.country,
        postalCode: institutionData.address?.postalCode || defaultData.address.postalCode
      };
      
      // Contact - folosim valorile implicite dacă lipsesc
      const contact = {
        email: institutionData.contact?.email || defaultData.contact.email,
        phone: institutionData.contact?.phone || defaultData.contact.phone,
        website: institutionData.contact?.website || defaultData.contact.website
      };
        // Anul fondării - verificăm dacă este un număr valid
      let foundedYear = null;
      if (institutionData.foundedYear !== undefined && institutionData.foundedYear !== null) {
        // Încercăm să parsăm în mai multe moduri pentru a gestiona diferite formate
        let parsedYear;
        
        if (typeof institutionData.foundedYear === 'number') {
          parsedYear = institutionData.foundedYear;
        } else if (typeof institutionData.foundedYear === 'string') {
          // Încercăm să extragem anul din text (de ex. "Înființat în anul 1950")
          const yearMatch = institutionData.foundedYear.match(/\b(1\d{3}|20\d{2})\b/);
          if (yearMatch) {
            parsedYear = parseInt(yearMatch[0], 10);
          } else {
            parsedYear = parseInt(institutionData.foundedYear.trim(), 10);
          }
        }
        
        // Validăm anul extras
        if (!isNaN(parsedYear) && parsedYear > 0 && parsedYear <= new Date().getFullYear()) {
          foundedYear = parsedYear;
          console.log(`Valid founded year detected: ${foundedYear}`);
        } else {
          console.warn(`Invalid founded year value: ${institutionData.foundedYear}`);
        }
      }
        // Descriere - curățăm și formatăm
      const description = institutionData.description || defaultData.description;
      
      // Imagine - includem URL-ul imaginii dacă există
      const imageUrl = institutionData.imageUrl || defaultData.imageUrl;
      
      // Construim rezultatul final
      const result = {
        name,
        type,
        address,
        contact,
        foundedYear,
        description,
        imageUrl
      };
      
      console.log('Formatted result:', result);
      return result;
    } catch (error) {
      console.error('Error formatting institution data:', error);
      return defaultData;
    }
  }
};

export default institutionDetectionService;
