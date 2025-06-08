/**
 * Instituții - search utilities for AI functionality
 * Utilities for constructing and processing AI prompts for institutions search
 */

/**
 * Instituții - search utilities for AI functionality
 * Database fields: id, code, name, name_en, type_id, county, city, postal_code, address, telephone, fax, email, website, narrative, narrative_en, location
 * Utilities for constructing and processing AI prompts for institutions search
 */

/**
 * Construct a search prompt for institutions
 * @param {string} name - The name of the institution to search for
 * @param {string[]} sources - Optional array of sources to prioritize
 * @returns {string} - The constructed prompt
 */
function constructInstitutionSearchPrompt(name, sources = ['wikipedia', 'google']) {
  const sourcesText = sources.join(", ");
  
  return `
    Te rog să cauți informații despre instituția culturală cu numele "${name}". Concentrează-te pe instituțiile culturale din România și prioritizează sursele românești dacă instituția este din România.

    Caută în următoarele surse: ${sourcesText}

    Extrage DOAR informații factuale despre care ești foarte sigur (>90% încredere). Structurează răspunsul ca un obiect JSON care să se alinieze cu structura bazei de date:

    {
      "name": "Numele oficial al instituției, cu majuscule și diacritice corecte",
      "name_en": "Numele în engleză (dacă disponibil) sau \"\"",
      "narrative": "Descriere detaliată a instituției în română (200-500 caractere)",
      "narrative_en": "Descriere în engleză (dacă disponibilă) sau \"\"",
      "address": "Adresa completă a străzii sau \"\" dacă nu a fost găsită",
      "city": "Numele orașului cu majuscule și diacritice corecte",
      "county": "Numele județului din România cu diacritice corecte (doar pentru România) sau \"\"",
      "postal_code": "Codul poștal sau \"\" dacă nu a fost găsit",
      "telephone": "Număr de telefon în format standard sau \"\"",
      "fax": "Număr de fax (dacă disponibil) sau \"\"",
      "email": "Adresa de email verificată sau \"\"",
      "website": "URL-ul site-ului oficial sau \"\"",
      "location": "Coordonate geografice sau descriere a locației (dacă disponibile) sau \"\"",
      "institutionType": "Tipul instituției (teatru, operă, filarmonică, centru cultural, etc.)",
      "foundedYear": "Anul fondării ca număr sau \"\" dacă este incert",
      "imageUrl": "URL către o imagine a instituției (exteriorul clădirii, siglă etc.) dintr-o sursă publică sau \"\"",
      "sources": ["Lista surselor folosite", "Maximum 3 surse"],
      "confidence": "Scor de încredere între 0 și 1 pentru calitatea generală a datelor"
    }

    Reguli importante:
    1. Dacă nu ești sigur (>90%) de o informație, folosește câmpul gol (""), nu null
    2. Nu face niciodată presupuneri și nu oferi date neverificate
    3. name este obligatoriu - folosește numele găsit cu diacritice corecte
    4. Pentru institutionType, folosește termeni specifici în română
    5. Verifică întotdeauna dacă informațiile de contact sunt actuale
    6. Include în narrative doar informații factuale, verificabile
    7. Structura TREBUIE să includă TOATE câmpurile de mai sus, chiar dacă trebuie să folosești câmpuri goale ("")
    8. Include ÎNTOTDEAUNA confidence și sources
    9. Pentru România, completează obligatoriu city și county dacă sunt cunoscute

    Returnează DOAR obiectul JSON fără niciun alt text sau explicație suplimentară.`;
}

/**
 * Process the AI response for institution search
 * @param {string} response - The raw AI response
 * @returns {Object|null} - Parsed institution data or null if invalid
 */
function processInstitutionSearchResponse(response) {
  try {
    // Remove any potential markdown formatting
    const cleanResponse = response.replace(/```json|```/g, '').trim();
    
    // Parse the JSON response
    const institutionData = JSON.parse(cleanResponse);
    
    // Validate required fields
    if (!institutionData.name) {
      throw new Error('Missing required name field');
    }
    
    // Validate confidence score
    if (!institutionData.confidence || institutionData.confidence < 0 || institutionData.confidence > 1) {
      institutionData.confidence = 0.5; // Default confidence
    }
    
    // Ensure sources is an array
    if (!Array.isArray(institutionData.sources)) {
      institutionData.sources = [];
    }
    
    // Validate foundedYear is numeric if provided
    if (institutionData.foundedYear && isNaN(institutionData.foundedYear)) {
      institutionData.foundedYear = '';
    }
    
    // Clean up empty string fields to ensure consistency
    const fieldsToCheck = ['name_en', 'narrative', 'narrative_en', 'address', 'city', 'county', 'postal_code', 'telephone', 'fax', 'email', 'website', 'location', 'institutionType', 'imageUrl'];
    fieldsToCheck.forEach(field => {
      if (institutionData[field] === undefined || institutionData[field] === null) {
        institutionData[field] = '';
      }
    });
    
    return institutionData;
  } catch (error) {
    console.error('Error processing institution search response:', error);
    return null;
  }
}

module.exports = {
  constructInstitutionSearchPrompt,
  processInstitutionSearchResponse
};
