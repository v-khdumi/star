/**
 * Constructs a prompt for searching production data through Azure OpenAI.
 * Database fields: id, reference, title, title_ro, title_en, premiere_date, premiere_year, premiere_month, 
 * show_date, rank, name_original, name_ro, acts, hours, minutes, notes, notes_en, description, description_en, 
 * language_id, category_id, genre_id, type_id, institution_id, work_id, parent_id
 * 
 * @param {string} title - The title of the production to search for
 * @param {Array} sources - Array of sources to search in
 * @returns {string} - The formatted prompt
 */
function constructProductionSearchPrompt(title, sources = ['google', 'cultural-websites']) {
  const sourcesText = sources.join(", ");
  
  return `
    Te rog să cauți informații despre producția teatrală sau culturală cu titlul "${title}".
    
    Caută în următoarele surse: ${sourcesText}. Dacă producția este românească sau a fost jucată în România, prioritizează sursele românești.
    
    Extrage următoarele informații și formatează-le ca un obiect JSON care să se alinieze cu structura bazei de date:
    
    {
      "title": "Titlul exact al producției",
      "title_ro": "Titlul în română (dacă diferit) sau \"\" dacă este același",
      "title_en": "Titlul în engleză (dacă disponibil) sau \"\"",
      "name_original": "Numele original al operei pe care se bazează (dacă este cazul) sau \"\"",
      "name_ro": "Numele românesc al operei pe care se bazează (dacă este cazul) sau \"\"",
      "description": "Descriere detaliată a producției în limba română (200-400 de cuvinte)",
      "description_en": "Descriere în engleză (dacă disponibilă) sau \"\"",
      "notes": "Note suplimentare despre producție (în română) sau \"\"",
      "notes_en": "Note suplimentare în engleză (dacă disponibile) sau \"\"",
      "premiere_date": "Data premierei în format AAAA-LL-ZZ sau \"\" dacă nu este disponibilă",
      "premiere_year": "Anul premierei ca număr sau \"\" dacă nu este disponibil",
      "premiere_month": "Luna premierei ca număr (1-12) sau \"\" dacă nu este disponibilă",
      "show_date": "Data ultimei reprezentații în format AAAA-LL-ZZ sau \"\" dacă nu este disponibilă",
      "acts": "Numărul de acte ca număr întreg sau \"\" dacă nu este disponibil",
      "hours": "Durata în ore ca număr întreg sau \"\" dacă nu este disponibilă",
      "minutes": "Durata în minute suplimentare ca număr întreg sau \"\" dacă nu este disponibilă",
      "institution": "Numele instituției care a produs sau găzduiește producția",
      "director": "Numele regizorului principal",
      "imageUrl": "URL către un poster sau o imagine promoțională a producției din surse publice sau \"\"",
      "sources": ["Lista surselor unde au fost găsite aceste informații"],
      "confidence": "Un număr între 0 și 1 care indică gradul de încredere în aceste date"
    }
    
    Reguli importante:
    1. Dacă nu ești sigur (>90%) de o informație, folosește câmpul gol (""), nu null
    2. Pentru date, folosește formatul AAAA-LL-ZZ sau câmp gol
    3. Pentru numere (acts, hours, minutes, premiere_year, premiere_month) folosește valori numerice sau câmp gol
    4. title este obligatoriu - folosește titlul găsit
    5. Păstrează diacriticele corecte pentru textele în română
    6. Include ÎNTOTDEAUNA confidence și sources
    
    Răspunde DOAR cu obiectul JSON valid, fără explicații sau text suplimentar.
   `;
}

/**
 * Process the AI response for production search
 * @param {string} response - The raw AI response
 * @returns {Object|null} - Parsed production data or null if invalid
 */
function processProductionSearchResponse(response) {
  try {
    // Remove any potential markdown formatting
    const cleanResponse = response.replace(/```json|```/g, '').trim();
    
    // Parse the JSON response
    const productionData = JSON.parse(cleanResponse);
    
    // Validate required fields
    if (!productionData.title) {
      throw new Error('Missing required title field');
    }
    
    // Validate confidence score
    if (!productionData.confidence || productionData.confidence < 0 || productionData.confidence > 1) {
      productionData.confidence = 0.5; // Default confidence
    }
    
    // Ensure sources is an array
    if (!Array.isArray(productionData.sources)) {
      productionData.sources = [];
    }
    
    // Validate numeric fields
    const numericFields = ['premiere_year', 'premiere_month', 'acts', 'hours', 'minutes'];
    numericFields.forEach(field => {
      if (productionData[field] && isNaN(productionData[field])) {
        productionData[field] = '';
      }
    });
    
    // Clean up empty string fields to ensure consistency
    const fieldsToCheck = ['title_ro', 'title_en', 'name_original', 'name_ro', 'description', 'description_en', 'notes', 'notes_en', 'premiere_date', 'show_date', 'institution', 'director', 'imageUrl'];
    fieldsToCheck.forEach(field => {
      if (productionData[field] === undefined || productionData[field] === null) {
        productionData[field] = '';
      }
    });
    
    return productionData;
  } catch (error) {
    console.error('Error processing production search response:', error);
    return null;
  }
}

module.exports = {
  constructProductionSearchPrompt,
  processProductionSearchResponse
};
