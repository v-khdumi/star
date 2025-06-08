/**
 * Person search prompt and helper for Azure OpenAI
 * Database fields: id, code, last_name, first_name, dates, qualifier, biography, biography_en, actor, country_id
 * Utilities for constructing and processing AI prompts for person search
 */

/**
 * Construct a search prompt for persons (actors, directors, etc.)
 * @param {string} name - The name of the person to search for
 * @param {string[]} sources - Optional array of sources to prioritize
 * @returns {string} - The constructed prompt
 */
function constructPersonSearchPrompt(name, sources = ['wikipedia', 'cultural-websites', 'imdb']) {
  const sourcesText = sources.join(", ");
  
  return `
    Te rog să cauți informații despre persoana din domeniul cultural cu numele "${name}". Concentrează-te pe personalități din România și prioritizează sursele românești dacă persoana este din România.

    Caută în următoarele surse: ${sourcesText}

    Extrage DOAR informații factuale despre care ești foarte sigur (>90% încredere). Structurează răspunsul ca un obiect JSON care să se alinieze cu structura bazei de date:

    {
      "first_name": "Prenumele persoanei cu diacritice corecte",
      "last_name": "Numele de familie cu diacritice corecte", 
      "dates": "Datele nașterii și decesului în format text liber (ex: '1920-1995', '15 ianuarie 1950 - 3 martie 2010', 'n. 1980') sau \"\" dacă nu sunt cunoscute",
      "qualifier": "Calificarea profesională principală (actor, regizor, dramaturg, scenograf, etc.) sau \"\"",
      "biography": "Biografie în limba română (200-800 caractere) care să includă principalele realizări",
      "biography_en": "Biografie în engleză (dacă disponibilă) sau \"\"",
      "actor": "true dacă persoana este actor/actriță, false în caz contrar",
      "birthPlace": "Locul nașterii (oraș, țară) pentru informare suplimentară sau \"\"",
      "nationality": "Naționalitatea pentru informare suplimentară sau \"\"",
      "education": "Studiile absolvite (instituții, ani) pentru informare suplimentară sau \"\"",
      "awards": "Premiile importante primite (text liber) pentru informare suplimentară sau \"\"",
      "notableWorks": "Operele/rolurile/producțiile importante (text liber) pentru informare suplimentară sau \"\"",
      "institutions": "Instituțiile unde a lucrat (text liber) pentru informare suplimentară sau \"\"",
      "imageUrl": "URL către o fotografie oficială a persoanei dintr-o sursă publică (Wikipedia, site oficial, etc.) sau \"\"",
      "sources": ["Lista surselor folosite", "Maximum 3 surse"],
      "confidence": "Scor de încredere între 0 și 1 pentru calitatea generală a datelor"
    }

    Reguli importante:
    1. Dacă nu ești sigur (>90%) de o informație, folosește câmpul gol (""), nu null
    2. Nu face niciodată presupuneri și nu oferi date neverificate
    3. first_name și last_name sunt obligatorii - folosește numele găsite cu diacritice corecte
    4. Pentru dates, folosește format text liber și include cât mai multe detalii cunoscute
    5. Pentru actor, folosește boolean: true sau false
    6. biography trebuie să fie în română și să se concentreze pe realizările profesionale verificabile
    7. Câmpurile suplimentare (birthPlace, nationality, etc.) sunt pentru informare și pot rămâne goale
    8. Structura TREBUIE să includă TOATE câmpurile de mai sus
    9. Include ÎNTOTDEAUNA confidence și sources
    10. Pentru persoane în viață, nu specifica data decesului în dates

    Returnează DOAR obiectul JSON fără niciun alt text sau explicație suplimentară.`;
}

/**
 * Process the AI response for person search
 * @param {string} response - The raw AI response
 * @returns {Object|null} - Parsed person data or null if invalid
 */
function processPersonSearchResponse(response) {
  try {
    // Remove any potential markdown formatting
    const cleanResponse = response.replace(/```json|```/g, '').trim();
    
    // Parse the JSON response
    const personData = JSON.parse(cleanResponse);
    
    // Validate required fields
    if (!personData.first_name && !personData.last_name) {
      throw new Error('Missing required name fields');
    }
    
    // Ensure actor field is boolean
    if (personData.actor !== true && personData.actor !== false) {
      personData.actor = false; // Default to false if not specified correctly
    }
    
    // Validate confidence score
    if (!personData.confidence || personData.confidence < 0 || personData.confidence > 1) {
      personData.confidence = 0.5; // Default confidence
    }
    
    // Ensure sources is an array
    if (!Array.isArray(personData.sources)) {
      personData.sources = [];
    }
    
    // Clean up empty string fields to ensure consistency
    const fieldsToCheck = ['dates', 'qualifier', 'biography', 'biography_en', 'birthPlace', 'nationality', 'education', 'awards', 'notableWorks', 'institutions', 'imageUrl'];
    fieldsToCheck.forEach(field => {
      if (personData[field] === undefined || personData[field] === null) {
        personData[field] = '';
      }
    });
    
    return personData;
  } catch (error) {
    console.error('Error processing person search response:', error);
    return null;
  }
}

module.exports = {
  constructPersonSearchPrompt,
  processPersonSearchResponse
};
