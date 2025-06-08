// Work search prompt and helper for Azure OpenAI
// Database fields: id, code, name_original, name_ro, short_desc, short_desc_en, description, description_en, country_id, category_id
function constructWorkSearchPrompt(title) {
  return `
    Te rog să cauți informații despre opera literară cu titlul "${title}". Concentrează-te pe literatura română și prioritizează sursele românești (Wikipedia, manuale școlare, baze de date literare) dacă opera este românească.

    Extrage următoarele informații și formatează-le ca un obiect JSON care să se alinieze cu structura bazei de date:
    
    {
      "name_original": "Titlul original al operei (limba originală)",
      "name_ro": "Titlul în română (dacă diferit de original) sau \"\" dacă este același",
      "short_desc": "Descriere scurtă în română (50-150 cuvinte)",
      "short_desc_en": "Descriere scurtă în engleză (dacă este disponibilă) sau \"\"",
      "description": "Descriere detaliată în română (200-500 cuvinte)",
      "description_en": "Descriere detaliată în engleză (dacă este disponibilă) sau \"\"",
      "author": "Numele complet al autorului principal",
      "publicationYear": "Anul primei publicări (număr) sau \"\" dacă nu este cunoscut",
      "genre": "Genul literar (roman, nuvelă, dramă, poezie, etc.)",
      "country": "Țara de origine a operei",
      "imageUrl": "URL către o imagine cu coperta, posterul sau o ilustrație din surse publice ca Wikipedia sau \"\"",
      "sources": ["Lista surselor folosite", "Maximum 3 surse"],
      "confidence": "Scor de încredere între 0 și 1 pentru calitatea datelor"
    }

    Reguli importante:
    1. Dacă nu ești sigur (>90%) de o informație, folosește câmpul gol (""), nu null
    2. Nu oferi date potențial incorecte
    3. name_original este obligatoriu - folosește titlul găsit
    4. Păstrează diacriticele corecte pentru textele în română
    5. Include ÎNTOTDEAUNA confidence și sources

    Răspunde DOAR cu obiectul JSON valid, fără explicații sau text suplimentar.
  `;
}

/**
 * Process the AI response for work search
 * @param {string} response - The raw AI response
 * @returns {Object|null} - Parsed work data or null if invalid
 */
function processWorkSearchResponse(response) {
  try {
    // Remove any potential markdown formatting
    const cleanResponse = response.replace(/```json|```/g, '').trim();
    
    // Parse the JSON response
    const workData = JSON.parse(cleanResponse);
    
    // Validate required fields
    if (!workData.name_original) {
      throw new Error('Missing required name_original field');
    }
    
    // Validate confidence score
    if (!workData.confidence || workData.confidence < 0 || workData.confidence > 1) {
      workData.confidence = 0.5; // Default confidence
    }
    
    // Ensure sources is an array
    if (!Array.isArray(workData.sources)) {
      workData.sources = [];
    }
    
    // Clean up empty string fields to ensure consistency
    const fieldsToCheck = ['name_ro', 'short_desc', 'short_desc_en', 'description', 'description_en', 'author', 'publicationYear', 'genre', 'country', 'imageUrl'];
    fieldsToCheck.forEach(field => {
      if (workData[field] === undefined || workData[field] === null) {
        workData[field] = '';
      }
    });
    
    return workData;
  } catch (error) {
    console.error('Error processing work search response:', error);
    return null;
  }
}

module.exports = { constructWorkSearchPrompt, processWorkSearchResponse };
