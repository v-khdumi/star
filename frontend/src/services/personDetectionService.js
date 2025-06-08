/**
 * Service for detecting and processing persons mentioned in text
 * Uses Azure OpenAI integration for intelligent person detection
 */
import axios from 'axios';
import aiService from './aiService';

const personDetectionService = {
  /**
   * Detect persons mentioned in a text using Azure OpenAI
   * @param {string} text - The text to analyze
   * @returns {Promise<Array>} - Array of detected person names
   */
  detectPersonsWithAI: async (text) => {
    if (!text || text.trim() === '' || text.length < 10) return [];
    
    try {
      const response = await axios.post('/api/ai/detect-persons', { text });
      return response.data.persons || [];
    } catch (error) {
      console.error('Error detecting persons with AI:', error);
      
      // Fallback to regex-based detection if AI fails
      return detectPersonsWithRegex(text);
    }
  },
  
  /**
   * Process multiple texts for person detection
   * @param {Object} texts - Object with text fields to analyze
   * @returns {Promise<Array>} - Array of unique detected person names
   */
  processTextsForPersons: async (texts) => {
    const allTexts = Object.values(texts).filter(text => 
      typeof text === 'string' && text.trim() !== ''
    ).join('\n\n');
    
    if (allTexts.trim() === '') return [];
    
    try {
      const detectedPersons = await personDetectionService.detectPersonsWithAI(allTexts);
      return [...new Set(detectedPersons)]; // Remove duplicates
    } catch (error) {
      console.error('Error processing texts for persons:', error);
      return [];
    }
  },
  
  /**
   * Lookup a person by name and collect profile data
   * @param {string} name - Person name to lookup
   * @returns {Promise<Object>} - Person data
   */
  lookupPerson: async (name) => {
    try {
      // First try the AI search service
      const aiResult = await aiService.searchPersonData(name);
      
      if (aiResult && aiResult.personData) {
        return aiService.formatPersonData(aiResult);
      }
      
      // Fallback to Wikipedia
      const wikiResult = await fetchWikipediaPerson(name);
      if (wikiResult) {
        return {
          firstName: name.split(' ')[0],
          lastName: name.split(' ').slice(1).join(' '),
          biography: wikiResult.extract || '',
          wikipediaUrl: wikiResult.wikipediaUrl || '',
          imageUrl: wikiResult.image || '',
          qualification: wikiResult.description || '',
        };
      }
      
      // Minimal data if nothing found
      return {
        firstName: name.split(' ')[0],
        lastName: name.split(' ').slice(1).join(' '),
      };
    } catch (error) {
      console.error('Error looking up person:', error);
      return null;
    }
  },
  
  /**
   * Find or create a person in the database
   * @param {Object} personData - Person data to find/create
   * @returns {Promise<Object>} - Person database object
   */
  findOrCreatePerson: async (personData) => {
    try {
      // Try to find by name
      const fullName = `${personData.firstName} ${personData.lastName}`.trim();
      const res = await axios.get(`/api/persons?name=${encodeURIComponent(fullName)}`);
      
      if (res.data && res.data.persons && res.data.persons.length > 0) {
        return res.data.persons[0];
      }
      
      // Not found, create new person
      const createRes = await axios.post('/api/persons', {
        firstName: personData.firstName,
        lastName: personData.lastName,
        description: personData.biography || personData.description || '',
        wikipediaUrl: personData.wikipediaUrl || '',
        image: personData.imageUrl || '',
        qualification: personData.qualification || '',
        notes: personData.notes || ''
      });
      
      return createRes.data.person;
    } catch (err) {
      console.error('Error finding/creating person:', err);
      return null;
    }
  }
};

/**
 * Fallback: Extract person names using regex pattern
 * @param {string} text - The text to analyze
 * @returns {Array} - Array of detected person names
 */
function detectPersonsWithRegex(text) {
  if (!text) return [];
  
  // Regex for detecting Romanian names (improved version)
  const romanianNameRegex = /([A-ZĂÂÎȘȚ][a-zăâîșț]+(?:-[A-ZĂÂÎȘȚ][a-zăâîșț]+)?\s+([A-ZĂÂÎȘȚ][a-zăâîșț]+(?:-[A-ZĂÂÎȘȚ][a-zăâîșț]+)?){1,2})/g;
  
  const matches = text.match(romanianNameRegex);
  return matches ? [...new Set(matches)] : []; // Remove duplicates
}

/**
 * Helper: Query Wikipedia for a person and extract relevant data
 */
async function fetchWikipediaPerson(name) {
  try {
    // Search for the person
    const searchUrl = `https://ro.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(name)}&format=json&origin=*`;
    const searchRes = await fetch(searchUrl);
    const searchData = await searchRes.json();
    
    if (!searchData.query.search.length) return null;
    
    const pageTitle = searchData.query.search[0].title;
    
    // Get page details
    const detailsUrl = `https://ro.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`;
    const detailsRes = await fetch(detailsUrl);
    const details = await detailsRes.json();
    
    // Extract relevant fields
    return {
      fullName: details.title,
      description: details.description || '',
      wikipediaUrl: details.content_urls?.desktop?.page || '',
      image: details.thumbnail?.source || '',
      extract: details.extract || ''
    };
  } catch (err) {
    console.error('Error fetching from Wikipedia:', err);
    return null;
  }
}

export default personDetectionService;
