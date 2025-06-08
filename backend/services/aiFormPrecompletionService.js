/**
 * AI Form Pre-completion Service
 * 
 * This service provides intelligent form pre-completion functionality using Azure OpenAI
 * for institutions, works, productions, and persons. It includes external web crawling
 * capabilities and structured data extraction.
 */

const axios = require('axios');
const { constructPersonSearchPrompt } = require('../routes/ai/personSearch');
const { constructInstitutionSearchPrompt } = require('../routes/ai/institutionSearch');
const { constructWorkSearchPrompt } = require('../routes/ai/workSearch');
const { constructProductionSearchPrompt } = require('../routes/ai/productionSearch');

// Azure OpenAI configuration
const AZURE_OPENAI_ENDPOINT = process.env.AZURE_OPENAI_ENDPOINT;
const AZURE_OPENAI_API_KEY = process.env.AZURE_OPENAI_API_KEY;
const AZURE_OPENAI_DEPLOYMENT_NAME = process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4o-mini';

/**
 * External Web Crawling Sources Configuration
 */
const WEB_SOURCES = {
  person: {
    wikipedia: 'https://ro.wikipedia.org/wiki/',
    wikipediaEN: 'https://en.wikipedia.org/wiki/',
    imdb: 'https://www.imdb.com/find?q=',
    cinemagia: 'https://www.cinemagia.ro/actori/',
    britannica: 'https://www.britannica.com/search?query='
  },
  institution: {
    wikipedia: 'https://ro.wikipedia.org/wiki/',
    cimec: 'http://www.cimec.ro/',
    culturadata: 'https://www.culturadata.ro/',
    tnb: 'https://www.tnb.ro/',
    operanb: 'https://www.operanb.ro/'
  },
  work: {
    wikipedia: 'https://ro.wikipedia.org/wiki/',
    goodreads: 'https://www.goodreads.com/search?q=',
    worldcat: 'https://www.worldcat.org/search?q=',
    biblioteca: 'https://www.bcub.ro/search?q='
  },
  production: {
    wikipedia: 'https://ro.wikipedia.org/wiki/',
    teatrulnational: 'https://www.tnb.ro/',
    imdb: 'https://www.imdb.com/find?q=',
    cinemagia: 'https://www.cinemagia.ro/'
  }
};

/**
 * Enhanced AI search service with external web crawling
 */
class AIFormPrecompletionService {
  
  /**
   * Search for person data using AI with external web sources
   * @param {string} name - Person name to search for
   * @param {string[]} sources - External sources to prioritize
   * @param {Object} options - Additional search options
   * @returns {Promise<Object>} Structured person data
   */
  async searchPersonData(name, sources = ['wikipedia', 'imdb', 'cinemagia'], options = {}) {
    try {
      if (!AZURE_OPENAI_ENDPOINT || !AZURE_OPENAI_API_KEY) {
        throw new Error('Azure OpenAI configuration is missing');
      }

      // Construct enhanced prompt with web sources
      const prompt = this.constructEnhancedPersonPrompt(name, sources, options);
      
      // Call Azure OpenAI API
      const response = await axios.post(
        `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${AZURE_OPENAI_DEPLOYMENT_NAME}/chat/completions?api-version=2023-07-01-preview`,
        {
          messages: [
            { 
              role: "system", 
              content: `Ești un asistent AI specializat în căutarea și formatarea informațiilor despre persoane din industria culturală românească și internațională. 
              Folosești surse precum Wikipedia, IMDB, Cinemagia pentru a găsi informații accurate și complete.
              Returnezi doar informații verificate și folosești null pentru datele necunoscute.` 
            },
            { role: "user", content: prompt }
          ],
          temperature: 0.1,
          max_tokens: 1500,
          response_format: { type: "json_object" }
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'api-key': AZURE_OPENAI_API_KEY
          },
          timeout: 60000
        }
      );

      const content = response.data.choices[0].message.content;
      const personData = JSON.parse(content);

      // Process and validate the response
      return this.processPersonResponse(personData, name);

    } catch (error) {
      console.error('AI person search error:', error.message);
      throw new Error(`Failed to search for person data: ${error.message}`);
    }
  }

  /**
   * Search for institution data using AI with external web sources
   * @param {string} name - Institution name to search for
   * @param {string[]} sources - External sources to prioritize
   * @param {Object} options - Additional search options
   * @returns {Promise<Object>} Structured institution data
   */
  async searchInstitutionData(name, sources = ['wikipedia', 'cimec', 'culturadata'], options = {}) {
    try {
      if (!AZURE_OPENAI_ENDPOINT || !AZURE_OPENAI_API_KEY) {
        throw new Error('Azure OpenAI configuration is missing');
      }

      // Construct enhanced prompt with web sources
      const prompt = this.constructEnhancedInstitutionPrompt(name, sources, options);
      
      // Call Azure OpenAI API
      const response = await axios.post(
        `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${AZURE_OPENAI_DEPLOYMENT_NAME}/chat/completions?api-version=2023-07-01-preview`,
        {
          messages: [
            { 
              role: "system", 
              content: `Ești un asistent AI specializat în căutarea și formatarea informațiilor despre instituții culturale din România.
              Folosești surse precum Wikipedia, CIMEC, CulturaData pentru informații accurate.
              Returnezi doar informații verificate și folosești null pentru datele necunoscute.` 
            },
            { role: "user", content: prompt }
          ],
          temperature: 0.1,
          max_tokens: 1500,
          response_format: { type: "json_object" }
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'api-key': AZURE_OPENAI_API_KEY
          },
          timeout: 60000
        }
      );

      const content = response.data.choices[0].message.content;
      const institutionData = JSON.parse(content);

      // Process and validate the response
      return this.processInstitutionResponse(institutionData, name);

    } catch (error) {
      console.error('AI institution search error:', error.message);
      throw new Error(`Failed to search for institution data: ${error.message}`);
    }
  }

  /**
   * Search for work data using AI with external web sources
   * @param {string} title - Work title to search for
   * @param {string} author - Optional author name
   * @param {string[]} sources - External sources to prioritize
   * @param {Object} options - Additional search options
   * @returns {Promise<Object>} Structured work data
   */
  async searchWorkData(title, author = null, sources = ['wikipedia', 'goodreads', 'worldcat'], options = {}) {
    try {
      if (!AZURE_OPENAI_ENDPOINT || !AZURE_OPENAI_API_KEY) {
        throw new Error('Azure OpenAI configuration is missing');
      }

      // Construct enhanced prompt with web sources
      const prompt = this.constructEnhancedWorkPrompt(title, author, sources, options);
      
      // Call Azure OpenAI API
      const response = await axios.post(
        `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${AZURE_OPENAI_DEPLOYMENT_NAME}/chat/completions?api-version=2023-07-01-preview`,
        {
          messages: [
            { 
              role: "system", 
              content: `Ești un asistent AI specializat în căutarea și formatarea informațiilor despre opere literare și culturale.
              Folosești surse precum Wikipedia, Goodreads, WorldCat pentru informații accurate.
              Returnezi doar informații verificate și folosești null pentru datele necunoscute.` 
            },
            { role: "user", content: prompt }
          ],
          temperature: 0.1,
          max_tokens: 1500,
          response_format: { type: "json_object" }
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'api-key': AZURE_OPENAI_API_KEY
          },
          timeout: 60000
        }
      );

      const content = response.data.choices[0].message.content;
      const workData = JSON.parse(content);

      // Process and validate the response
      return this.processWorkResponse(workData, title);

    } catch (error) {
      console.error('AI work search error:', error.message);
      throw new Error(`Failed to search for work data: ${error.message}`);
    }
  }

  /**
   * Search for production data using AI with external web sources
   * @param {string} title - Production title to search for
   * @param {string} institution - Optional institution name
   * @param {string[]} sources - External sources to prioritize
   * @param {Object} options - Additional search options
   * @returns {Promise<Object>} Structured production data
   */
  async searchProductionData(title, institution = null, sources = ['wikipedia', 'teatrulnational', 'imdb'], options = {}) {
    try {
      if (!AZURE_OPENAI_ENDPOINT || !AZURE_OPENAI_API_KEY) {
        throw new Error('Azure OpenAI configuration is missing');
      }

      // Construct enhanced prompt with web sources
      const prompt = this.constructEnhancedProductionPrompt(title, institution, sources, options);
      
      // Call Azure OpenAI API
      const response = await axios.post(
        `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${AZURE_OPENAI_DEPLOYMENT_NAME}/chat/completions?api-version=2023-07-01-preview`,
        {
          messages: [
            { 
              role: "system", 
              content: `Ești un asistent AI specializat în căutarea și formatarea informațiilor despre producții teatrale și culturale.
              Folosești surse precum Wikipedia, teatre naționale, IMDB pentru informații accurate.
              Returnezi doar informații verificate și folosești null pentru datele necunoscute.` 
            },
            { role: "user", content: prompt }
          ],
          temperature: 0.1,
          max_tokens: 1500,
          response_format: { type: "json_object" }
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'api-key': AZURE_OPENAI_API_KEY
          },
          timeout: 60000
        }
      );

      const content = response.data.choices[0].message.content;
      const productionData = JSON.parse(content);

      // Process and validate the response
      return this.processProductionResponse(productionData, title);

    } catch (error) {
      console.error('AI production search error:', error.message);
      throw new Error(`Failed to search for production data: ${error.message}`);
    }
  }

  /**
   * Construct enhanced person search prompt with web sources
   */
  constructEnhancedPersonPrompt(name, sources, options) {
    const basePrompt = constructPersonSearchPrompt(name, sources);
    
    return `${basePrompt}

INSTRUCȚIUNI SUPLIMENTARE PENTRU CĂUTARE WEB:
1. Caută informații despre "${name}" în sursele specificate: ${sources.join(', ')}
2. Folosește următoarele URL-uri de referință:
   - Wikipedia RO: ${WEB_SOURCES.person.wikipedia}${encodeURIComponent(name)}
   - Wikipedia EN: ${WEB_SOURCES.person.wikipediaEN}${encodeURIComponent(name)}
   - IMDB: ${WEB_SOURCES.person.imdb}${encodeURIComponent(name)}
   - Cinemagia: ${WEB_SOURCES.person.cinemagia}${encodeURIComponent(name)}

3. Pentru fiecare sursă găsită, adaugă în răspuns:
   - URL-ul exact al paginii
   - Gradul de încredere în informație (0.1-1.0)
   - Data ultimei verificări (estimată)

4. Prioritizează sursele românești pentru persoane din România
5. Verifică consistența informațiilor între surse multiple
6. Adaugă variante ale numelui dacă sunt găsite (pseudonime, nume de scenă)

IMPORTANTE:
- Returnează imageUrl doar dacă găsești o imagine oficială verificată
- Pentru naționalitate, folosește doar țări oficiale (ex: "România", "Franța")
- Pentru profesie, folosește termeni standardizați (actor, regizor, scriitor)
- Datele de naștere/deces trebuie să fie în format YYYY-MM-DD sau doar anul
`;
  }

  /**
   * Construct enhanced institution search prompt with web sources
   */
  constructEnhancedInstitutionPrompt(name, sources, options) {
    const basePrompt = constructInstitutionSearchPrompt(name, sources);
    
    return `${basePrompt}

INSTRUCȚIUNI SUPLIMENTARE PENTRU CĂUTARE WEB:
1. Caută informații despre instituția "${name}" în sursele: ${sources.join(', ')}
2. Folosește următoarele URL-uri de referință:
   - Wikipedia: ${WEB_SOURCES.institution.wikipedia}${encodeURIComponent(name)}
   - CIMEC: ${WEB_SOURCES.institution.cimec}
   - CulturaData: ${WEB_SOURCES.institution.culturadata}

3. Pentru instituții teatrale, verifică și:
   - Site-ul oficial al instituției
   - Pagina de pe portaluri culturale românești
   - Listele oficiale ale Ministerului Culturii

4. Adaugă în răspuns pentru fiecare sursă:
   - URL-ul paginii oficiale a instituției
   - URL-uri pentru imagini (logo oficial, fotografii ale clădirii)
   - Informații de contact verificate

IMPORTANTE:
- type trebuie să fie din lista: teatru, muzeu, filarmonica, operă, bibliotecă, centru-cultural, universitate, altele
- foundedYear trebuie să fie număr întreg sau null
- Pentru adresă, folosește format românesc standard
- Website-ul trebuie să înceapă cu http:// sau https://
`;
  }

  /**
   * Construct enhanced work search prompt with web sources
   */
  constructEnhancedWorkPrompt(title, author, sources, options) {
    const basePrompt = constructWorkSearchPrompt(title);
    
    return `${basePrompt}

INFORMAȚII SUPLIMENTARE:
${author ? `Autor: ${author}` : 'Autor necunoscut'}

INSTRUCȚIUNI PENTRU CĂUTARE WEB:
1. Caută informații despre lucrarea "${title}" în sursele: ${sources.join(', ')}
2. Dacă autorul este specificat, include-l în căutare
3. Folosește următoarele URL-uri de referință:
   - Wikipedia: ${WEB_SOURCES.work.wikipedia}${encodeURIComponent(title)}
   - Goodreads: ${WEB_SOURCES.work.goodreads}${encodeURIComponent(title)}
   - WorldCat: ${WEB_SOURCES.work.worldcat}${encodeURIComponent(title)}

4. Pentru lucrări literare românești, verifică și:
   - Biblioteca Centrală Universitară Bucureștiului
   - Portaluri de literatură română
   - Site-uri ale editurilor românești

IMPORTANTE:
- genre trebuie să fie din: dramă, roman, poezie, eseu, comedie, tragedie, altele
- language să folosească ISO 639-1 (ro, en, fr, de, etc.)
- publicationYear trebuie să fie număr întreg sau null
- Pentru description, oferă un rezumat concis în română (max 500 caractere)
`;
  }

  /**
   * Construct enhanced production search prompt with web sources
   */
  constructEnhancedProductionPrompt(title, institution, sources, options) {
    const basePrompt = constructProductionSearchPrompt(title, sources);
    
    return `${basePrompt}

INFORMAȚII SUPLIMENTARE:
${institution ? `Instituție: ${institution}` : 'Instituție necunoscută'}

INSTRUCȚIUNI PENTRU CĂUTARE WEB:
1. Caută informații despre producția "${title}" în sursele: ${sources.join(', ')}
2. Dacă instituția este specificată, include-o în căutare
3. Folosește următoarele URL-uri de referință:
   - Wikipedia: ${WEB_SOURCES.production.wikipedia}${encodeURIComponent(title)}
   - Teatrul Național: ${WEB_SOURCES.production.teatrulnational}
   - IMDB: ${WEB_SOURCES.production.imdb}${encodeURIComponent(title)}

4. Pentru producții românești, verifică și:
   - Site-urile oficiale ale teatrelor
   - Arhivele teatrelor naționale
   - Portaluri culturale specializate

IMPORTANTE:
- premiereDate în format YYYY-MM-DD sau null
- language să folosească ISO 639-1 (ro, en, fr, etc.)
- Pentru cast, include doar rolurile principale
- description trebuie să fie în română, concis (max 800 caractere)
- poster_url doar dacă găsești imagini oficiale verificate
`;
  }

  /**
   * Process and validate person response
   */
  processPersonResponse(data, originalName) {
    const processed = {
      firstName: data.firstName || null,
      lastName: data.lastName || null,
      otherNames: data.otherNames || null,
      birthDate: this.validateDate(data.birthDate),
      deathDate: this.validateDate(data.deathDate),
      birthPlace: data.birthPlace || null,
      deathPlace: data.deathPlace || null,
      nationality: data.nationality || null,
      profession: data.profession || null,
      description: data.description || null,
      biography: data.biography || null,
      imageUrl: this.validateUrl(data.imageUrl),
      wikipediaUrl: this.validateUrl(data.wikipediaUrl),
      imdbUrl: this.validateUrl(data.imdbUrl),
      cinemagiaProfil: this.validateUrl(data.cinemagiaProfil),
      variants: data.variants || [],
      sources: data.sources || [],
      confidence: Math.min(Math.max(data.confidence || 0.5, 0), 1),
      searchTerm: originalName,
      lastUpdated: new Date().toISOString()
    };

    return processed;
  }

  /**
   * Process and validate institution response
   */
  processInstitutionResponse(data, originalName) {
    const processed = {
      name: data.name || originalName,
      shortName: data.shortName || null,
      type: this.validateInstitutionType(data.type),
      foundedYear: this.validateYear(data.foundedYear),
      closedYear: this.validateYear(data.closedYear),
      address: {
        street: data.address?.street || null,
        city: data.address?.city || null,
        county: data.address?.county || null,
        country: data.address?.country || "România",
        postalCode: data.address?.postalCode || null
      },
      contact: {
        email: this.validateEmail(data.contact?.email),
        phone: data.contact?.phone || null,
        website: this.validateUrl(data.contact?.website)
      },
      description: data.description || null,
      imageUrl: this.validateUrl(data.imageUrl),
      logoUrl: this.validateUrl(data.logoUrl),
      sources: data.sources || [],
      confidence: Math.min(Math.max(data.confidence || 0.5, 0), 1),
      searchTerm: originalName,
      lastUpdated: new Date().toISOString()
    };

    return processed;
  }

  /**
   * Process and validate work response
   */
  processWorkResponse(data, originalTitle) {
    const processed = {
      title: data.title || originalTitle,
      originalTitle: data.originalTitle || null,
      language: data.language || null,
      yearWritten: this.validateYear(data.yearWritten),
      publicationYear: this.validateYear(data.publicationYear),
      genre: this.validateWorkGenre(data.genre),
      description: data.description || null,
      imageUrl: this.validateUrl(data.imageUrl),
      authors: data.authors || [],
      sources: data.sources || [],
      confidence: Math.min(Math.max(data.confidence || 0.5, 0), 1),
      searchTerm: originalTitle,
      lastUpdated: new Date().toISOString()
    };

    return processed;
  }

  /**
   * Process and validate production response
   */
  processProductionResponse(data, originalTitle) {
    const processed = {
      title: data.title || originalTitle,
      titleRo: data.titleRo || null,
      titleEn: data.titleEn || null,
      premiereDate: this.validateDate(data.premiereDate),
      endDate: this.validateDate(data.endDate),
      language: data.language || null,
      description: data.description || null,
      venue: data.venue || null,
      city: data.city || null,
      country: data.country || "România",
      posterUrl: this.validateUrl(data.posterUrl),
      cast: data.cast || [],
      crew: data.crew || [],
      sources: data.sources || [],
      confidence: Math.min(Math.max(data.confidence || 0.5, 0), 1),
      searchTerm: originalTitle,
      lastUpdated: new Date().toISOString()
    };

    return processed;
  }

  /**
   * Validation helper methods
   */
  validateDate(dateString) {
    if (!dateString) return null;
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? null : dateString;
  }

  validateYear(year) {
    if (!year) return null;
    const numYear = parseInt(year);
    return (numYear >= 1000 && numYear <= new Date().getFullYear() + 10) ? numYear : null;
  }

  validateUrl(url) {
    if (!url) return null;
    try {
      new URL(url);
      return url;
    } catch {
      return null;
    }
  }

  validateEmail(email) {
    if (!email) return null;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email) ? email : null;
  }

  validateInstitutionType(type) {
    const validTypes = ['teatru', 'muzeu', 'filarmonica', 'operă', 'bibliotecă', 'centru-cultural', 'universitate', 'altele'];
    return validTypes.includes(type) ? type : 'altele';
  }

  validateWorkGenre(genre) {
    const validGenres = ['dramă', 'roman', 'poezie', 'eseu', 'comedie', 'tragedie', 'altele'];
    return validGenres.includes(genre) ? genre : 'altele';
  }
}

module.exports = new AIFormPrecompletionService();
