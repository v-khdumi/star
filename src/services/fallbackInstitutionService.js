/**
 * serviciu alternativ pentru completarea datelor instituțiilor când API-ul Azure OpenAI nu funcționează
 */

const fallbackInstitutionService = {
  /**
   * Caută date despre o instituție
   * @param {string} name - Numele instituției
   * @returns {Promise<Object>} - Date generate pentru instituție
   */
  searchInstitutionData: async (name) => {
    // Generăm date locale și le returnăm într-un format similar cu institutionDetectionService
    const institutionData = fallbackInstitutionService.generateInstitutionData(name);
    return { institutionData };
  },

  /**
   * Generează date pentru o instituție pe baza numelui
   * @param {string} name - Numele instituției
   * @returns {Object} - Date generate pentru instituție
   */
  generateInstitutionData: (name) => {
    const normalizedName = name.trim();
    
    // Determină tipul instituției pe baza numelui
    let type = 'other';
    if (normalizedName.toLowerCase().includes('teatr')) {
      type = 'theater';
    } else if (normalizedName.toLowerCase().includes('oper')) {
      type = 'opera';
    } else if (normalizedName.toLowerCase().includes('filarmonic')) {
      type = 'philharmonic';
    } else if (
      normalizedName.toLowerCase().includes('centru') || 
      normalizedName.toLowerCase().includes('center')
    ) {
      type = 'cultural-center';
    }
    
    // Extrage orașul din nume, dacă există
    let city = '';
    const cityMatch = normalizedName.match(/(București|Cluj|Iași|Timișoara|Constanța|Sibiu|Brașov|Craiova)/i);
    if (cityMatch) {
      city = cityMatch[0];
    }
    
    // Generează o descriere de bază
    const description = `${normalizedName} este o instituție culturală importantă din România care oferă producții culturale de calitate.`;
      return {
      name: normalizedName,
      type: type,
      foundedYear: null,
      address: {
        street: '',
        city: city,
        country: 'România',
        postalCode: ''
      },contact: {
        email: '',
        phone: '',
        website: ''
      },
      description: description,
      imageUrl: '',
      sources: ['Generare locală'],
      confidence: 0.75
    };
  }
};

export default fallbackInstitutionService;
