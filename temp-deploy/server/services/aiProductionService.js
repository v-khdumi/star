const axios = require('axios');
const config = require('../config');

class AIProductionService {
  constructor() {
    // Use centralized config
    this.config = {
      apiKey: config.azure.openai.apiKey,
      endpoint: config.azure.openai.endpoint,
      deploymentName: config.azure.openai.deploymentName,
      apiVersion: config.azure.openai.apiVersion
    };
    
    // Initialize metrics object
    this.metrics = {};
    
    this.isConfigured = this.validateConfiguration();
  }

  validateConfiguration() {
    const missingConfig = [];
    if (!this.config.apiKey) missingConfig.push('AZURE_OPENAI_KEY');
    if (!this.config.endpoint) missingConfig.push('AZURE_OPENAI_ENDPOINT');
    if (!this.config.deploymentName) missingConfig.push('AZURE_OPENAI_DEPLOYMENT');
    
    if (missingConfig.length > 0) {
      console.error('❌ Missing Azure OpenAI configuration:', missingConfig.join(', '));
      return false;
    }
    
    console.log('🎭 AI Production Service initialized with Azure OpenAI');
    console.log(`   Endpoint: ${this.config.endpoint}`);
    console.log(`   Deployment: ${this.config.deploymentName}`);
    return true;
  }
  async makeOpenAIRequest(prompt, userId = null) {
    try {
      if (!this.config.apiKey || !this.config.endpoint || !this.config.deploymentName) {
        throw new Error('Azure OpenAI configuration not complete');
      }

      const url = `${this.config.endpoint}/openai/deployments/${this.config.deploymentName}/chat/completions?api-version=${this.config.apiVersion}`;

      const response = await axios.post(
        url,
        {
          messages: [
            {
              role: 'system',
              content: 'Ești un asistent specializat în spectacole teatrale românești. Furnizează informații precise DOAR în limba română cu diacritice corecte.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.2,
          max_tokens: 3000
        },
        {
          headers: {
            'api-key': this.config.apiKey,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      const content = response.data.choices[0].message.content;
      console.log('📥 Raw AI response length:', content.length);

      // Try to parse JSON response
      try {
        return JSON.parse(content);
      } catch (parseError) {
        console.error('❌ Failed to parse OpenAI response as JSON:', parseError);
        console.log('📝 Raw content:', content.substring(0, 500) + '...');
        throw new Error('AI response is not valid JSON');
      }
    } catch (error) {
      console.error('❌ Azure OpenAI request failed:', error);
      throw error;
    }
  }
  recordMetric(metricName, duration, success) {
    // Ensure metrics object exists (defensive programming)
    if (!this.metrics) {
      this.metrics = {};
    }
    
    if (!this.metrics[metricName]) {
      this.metrics[metricName] = { count: 0, totalTime: 0, failures: 0 };
    }
    
    this.metrics[metricName].count++;
    this.metrics[metricName].totalTime += duration;
    
    if (!success) {
      this.metrics[metricName].failures++;
    }
  }

  formatErrorResponse(error, entityType, searchTerm) {
    return {
      success: false,
      error: error.message || 'Unknown error occurred',
      entityType,
      searchTerm
    };
  }  // Enhanced Production search prompt for Azure OpenAI with comprehensive fields
  getProductionSearchPrompt(title) {
    return `
Caută și furnizează informații COMPLETE despre spectacolul teatral numित "${title}". Aceasta va fi o căutare comprehensivă pentru toate datele necesare într-un singur prompt.

=== INSTRUCȚIUNI CRITICE ===
1. DOAR informații despre spectacolul exact numit "${title}" - NU înlocui cu alte titluri
2. TOATE textele EXCLUSIV în LIMBA ROMÂNĂ cu diacritice corecte (ă, â, î, ș, ț) 
3. Dacă nu cunoști spectacolul, returnează valori null pentru câmpurile necunoscute
4. Căutarea trebuie să acopere TOATE aspectele necesare pentru formularul complet
5. Informațiile trebuie să fie ISTORICE PRECISE și VERIFICABILE
6. RESPECTĂ LIMITELE DE CUVINTE - descrierile să fie CONCISE și ESENȚIALE

=== DOMENII DE CĂUTARE ===
Caută informații EXCLUSIV din teatrele și instituțiile culturale românești:
A) DATE DE BAZĂ: titlu română, titlu original, tip spectacol, genul teatral
B) INFORMAȚII TEMPORALE: data premierei, data închiderii, durata, sezon
C) LOCAȚIE: teatrul/sala, orașul, țara, sala premierei
D) ECHIPA ARTISTICĂ: regizor, scriitor, distribuție, echipa tehnică
E) CONȚINUT: sinopsis, note de program, analiză critică, context istoric
F) LEGĂTURI EXTERNE: Wikipedia română, surse culturale românești

=== CERINȚE DE LIMBĂ ===
- TOATE descrierile în ROMÂNĂ - NU în engleză sau alte limbi!
- Diacritice corecte: ă, â, î, ș, ț  
- Stil profesional și teatral
- Terminologie teatrală românească corectă

=== FORMAT RĂSPUNS JSON ===
Returnează un obiect JSON cu următoarea structură EXACTĂ:

{
  // === IDENTIFICARE PRINCIPALĂ ===
  "title": "Titlul în română EXACT ca '${title}' sau varianta română corectă",
  "title_en": "Titlul în engleză dacă există sau gol",
  "original_title": "Titlul original dacă diferit (pentru adaptări) sau gol",
  
  // === CLASIFICARE TEATRALĂ ===
  "production_type": "Tipul principal: 'teatru', 'opera', 'balet', 'opereta', 'musical', 'dans', 'concert', 'film' în română",
  "genre": "Genul teatral: (ex: 'dramă', 'comedie', 'tragedie', 'musical', 'operă') în română",
  "language": "Limba spectacolului (ex: 'română', 'engleză', 'franceză') în română",
  "age_restriction": "Restricția de vârstă: 'AG', '12+', '14+', '16+', '18+' sau gol",
  
  // === INFORMAȚII TEMPORALE ===
  "premiere_date": "Data premierei (format: 'YYYY-MM-DD') sau gol",
  "closing_date": "Data închiderii (format: 'YYYY-MM-DD') sau gol",
  "season": "Sezonul teatral (ex: '2023-2024') în română",
  "duration": "Durata în minute ca string (ex: '120') sau gol",
  "duration_minutes": "Durata în minute ca număr sau gol",
  "performances_count": "Numărul de reprezentații sau gol",
  "total_performances": "Totalul reprezentațiilor din toate sezoanele sau gol",
  
  // === LOCAȚIE ȘI VENUE ===
  "venue": "Numele teatrului/instituției principale în română",
  "premiere_venue": "Teatrul unde a avut loc premiera în română",
  "premiere_hall": "Sala specifică de premieră în română",
  "city": "Orașul unde se desfășoară spectacolul în română",
  "country": "Țara (implicit 'România') în română",
  
  // === ECHIPA ARTISTICĂ ȘI CREATIVĂ ===
  "director": "Numele regizorului principal în română",
  "writer": "Dramaturgul/autorul textului în română",
  "author": "Autorul original al piesei în română", 
  "playwright": "Dramaturgul în română",
  "composer": "Compozitorul (pentru operă/musical) în română",
  "choreographer": "Coregraful (pentru balet/dans) în română",
  "conductor": "Dirijorul (pentru operă) în română",
  "scenographer": "Scenograful în română",
  "costume_designer": "Designerul de costume în română",
  "lighting_designer": "Designerul de lumini în română",
  "sound_designer": "Designerul de sunet în română",
  
  // === DISTRIBUȚIE ȘI ECHIPĂ ===
  "cast": "Distribuția principală în format: 'Nume Actor - Rol' pe linii separate în română",
  "crew": "Echipa tehnică în format: 'Nume - Funcție' pe linii separate în română",
  "team_members": "Membri echipei în format text liber în română",
  
  // === DESCRIERI ȘI ANALIZE (TOATE ÎN ROMÂNĂ!) ===
  "synopsis": "Sinopsis detaliat: 2-3 paragrafe cu intriga, temele principale. MAXIM 400 cuvinte în română.",
  "synopsis_en": "Sinopsisul în engleză dacă există sau gol",
  "description": "Descriere principală a spectacolului în română. MAXIM 250 cuvinte.",
  "description_en": "Descrierea în engleză dacă există sau gol",
  "program_notes": "Note de program pentru public în română",
  "internal_notes": "Note interne de producție în română",
  
  // === ANALIZE TEATRALE DETALIATE ===
  "historical_context": "Contextul istoric și cultural în care a fost montat spectacolul. MAXIM 300 cuvinte în română.",
  "critical_analysis": "Analiză critică: stil regizoral, interpretări, importanța teatrală. MAXIM 300 cuvinte în română.",
  "reception_impact": "Recepția criticilor și impactul asupra teatrului românesc. MAXIM 250 cuvinte în română.",
  "artistic_concept": "Conceptul artistic al spectacolului în română",
  "production_notes": "Note de producție și realizare în română",
  
  // === RECEPȚIE ȘI IMPACT ===
  "critical_reception": "Recepția critică: recenzii din presa teatrală, evaluări critice în română",
  "press_coverage": "Acoperirea în presă: articole de presă, interviuri, reportaje în română",
  "audience_reception": "Recepția publicului: reacțiile publicului, feedback, popularitate în română",
  "awards": "Premii și distincții primite de spectacol în română",
  
  // === DETALII TEHNICE ȘI DE PRODUCȚIE ===
  "technical_requirements": "Cerințe tehnice: decoruri, costume, efecte speciale în română",
  "tour_history": "Istoricul turneelor și reprezentațiilor în română",
  "bibliography": "Bibliografie: surse, studii, articole despre spectacol în română",
  
  // === LEGĂTURI EXTERNE (PRIORITATE PENTRU SURSE ROMÂNEȘTI!) ===
  "wikipedia_url": "CĂUTAȚI pe https://ro.wikipedia.org - Link complet către pagina Wikipedia română sau gol",
  "website": "Site-ul oficial al teatrului/spectacolului sau gol",
  "facebook": "Link Facebook oficial sau gol",
  "instagram": "Link Instagram oficial sau gol", 
  "youtube": "Link YouTube cu trailers/înregistrări sau gol",
  "twitter": "Link Twitter oficial sau gol",
  "imdb_url": "Link IMDb dacă aplicabil sau gol",
  "digital_library_url": "Link către resurse din biblioteca digitală teatrală sau gol",
  "trailer_url": "Link către trailer oficial sau gol",
  
  // === IMAGINI ȘI MEDIA ===
  "poster_url": "CĂUTAȚI ACTIV URL către afișul oficial din surse teatrale românești",
  "image_url": "URL către imagine reprezentativă oficială sau gol",
  
  // === METADATA ===
  "isActive": true,
  "is_active": true
}

=== INSTRUCȚIUNI SPECIALE PENTRU CĂUTAREA LINK-URILOR ===
Pentru spectacole din TEATRELE ROMÂNEȘTI, CĂUTAȚI ACTIV în SURSE TEATRALE ROMÂNEȘTI:

🎭 SURSE PRINCIPALE ROMÂNEȘTI:
1. WIKIPEDIA ROMÂNĂ: https://ro.wikipedia.org/wiki/Nume_Spectacol
   EXEMPLE CORECTE:
   - https://ro.wikipedia.org/wiki/Livada_cu_vișini
   - https://ro.wikipedia.org/wiki/O_scrisoare_pierdută
   - https://ro.wikipedia.org/wiki/Enigma_Otiliei_(spectacol)
   ATENȚIE: Folosiți underscore (_) în loc de spații!

2. TEATRE ROMÂNEȘTI MAJORE:
   - TEATRULNATIONAL.RO: Teatrul Național București  
   - TEATRULBULANDRA.RO: Teatrul Bulandra
   - TEATRULNATIONALCRAIOVA.RO: Teatrul Național Craiova
   - TEATRULODEON.RO: Teatrul Odeon București
   - OPERANB.RO: Opera Națională București
   - TEATRULMETROPOLITANBUCURESTI.RO: Teatrul Metropolitan

🎭 SURSE TEATRALE ȘI CULTURALE ROMÂNEȘTI:
- UNITER.RO: Uniunea Teatrală din România
- OBSERVATORCULTURAL.RO: Portal de critică teatrală
- SCENA.RO: Portal specializat pe teatru românesc
- REVISTA22.RO: Articole culturale și teatrale
- THEATRUM.RO: Portal de teatru

🖼️ CĂUTAREA IMAGINILOR REPREZENTATIVE:
Pentru fiecare spectacol teatral, CĂUTAȚI ACTIV imagini oficiale:
1. AFIȘE OFICIALE: URL-uri către afișe oficiale ale teatrelor
2. FOTOGRAFII DE SPECTACOL: Imagini din reprezentații oficiale
3. FOTOGRAFII PROMOCIONALE: Materiale promoționale ale teatrelor
4. ARHIVE TEATRALE: Imagini din arhivele teatrelor românești

SURSE PENTRU IMAGINI:
- SITE-URILE OFICIALE ALE TEATRELOR ROMÂNEȘTI
- ARHIVELE TEATRALE NAȚIONALE
- COLECȚII FOTOGRAFICE TEATRALE
- MATERIALE PROMOȚIONALE OFICIALE

ATENȚIE: Preferați imagini oficiale de înaltă calitate!

=== CÂMPURI OBLIGATORII DE COMPLETAT ===
Pentru spectacole din teatrele românești, completați OBLIGATORIU:
✅ title (EXACT titlul căutat "${title}")
✅ production_type, genre (clasificarea teatrală în română)
✅ language ("română" - OBLIGATORIU pentru teatrul românesc)
✅ synopsis (descriere substanțială în română, MAXIM 400 cuvinte)
✅ director, venue, city (detalii esențiale de producție)

ATENȚIE: FOCUSEAZĂ-TE EXCLUSIV PE TEATRUL ROMÂNESC!
ATENȚIE: TOTUL în limba română cu diacritice corecte!

EXEMPLE PENTRU VERIFICAREA FINALĂ:
Pentru "O scrisoare pierdută" de I.L. Caragiale:
✅ title: "O scrisoare pierdută"
✅ production_type: "teatru"
✅ genre: "comedie"
✅ language: "română"
✅ director: "Nume regizor"
✅ venue: "Teatrul Național București"
✅ synopsis: "Comedie de moravuri..." (în română)
✅ wikipedia_url: "https://ro.wikipedia.org/wiki/O_scrisoare_pierdută"

=== VERIFICARE FINALĂ ===
Înainte de a returna JSON-ul, verificați:
1. ✅ Titlul din JSON se potrivește exact cu "${title}"
2. ✅ Toate detaliile teatrale aparțin acestui spectacol specific
3. ✅ Toate textele sunt în LIMBA ROMÂNĂ cu diacritice corecte
4. ✅ Nu sunt incluse informații de la alte spectacole
5. ✅ Câmpurile obligatorii sunt completate pentru spectacole cunoscute

Returnează DOAR obiectul JSON ca răspuns, fără explicații suplimentare.`;
  }

  // Enhanced data mapping pentru Production fields  
  enhanceProductionData(productionData) {
    console.log('🔄 Enhancing production data with additional fields and defaults');

    // Ensure we have a clean base object
    if (!productionData) {
      console.log('⚠️ No production data provided for enhancement');
      productionData = {};
    }
    
    // Create a deep copy to avoid mutating the original
    const enhancedData = JSON.parse(JSON.stringify(productionData));
    
    // Log required fields before enhancement
    const requiredFields = ['title', 'production_type', 'language', 'synopsis', 'director', 'venue'];
    console.log('📊 Required fields before enhancement:');
    requiredFields.forEach(field => {
      console.log(`- ${field}: ${enhancedData[field] ? '✅ Present' : '❌ Missing'}`);
    });

    // Ensure we have all the required fields, even if they're empty
    return {
      // === BASIC IDENTIFICATION ===
      title: enhancedData.title || enhancedData.name || '',
      title_en: enhancedData.title_en || enhancedData.english_title || '',
      original_title: enhancedData.original_title || enhancedData.originalTitle || '',
      
      // === CLASSIFICATION ===
      production_type: enhancedData.production_type || enhancedData.type || 'teatru',
      genre: enhancedData.genre || enhancedData.theatrical_genre || '',
      language: enhancedData.language || 'română',
      age_restriction: enhancedData.age_restriction || enhancedData.ageRestriction || '',
      
      // === TEMPORAL INFORMATION ===
      premiere_date: enhancedData.premiere_date || enhancedData.premiereDate || '',
      closing_date: enhancedData.closing_date || enhancedData.closingDate || '',
      season: enhancedData.season || enhancedData.theatrical_season || '',
      duration: enhancedData.duration || enhancedData.runtime || '',
      duration_minutes: enhancedData.duration_minutes || enhancedData.durationMinutes || '',
      performances_count: enhancedData.performances_count || enhancedData.performancesCount || '',
      total_performances: enhancedData.total_performances || enhancedData.totalPerformances || '',
      
      // === LOCATION AND VENUE ===
      venue: enhancedData.venue || enhancedData.theater || enhancedData.theatre || '',
      premiere_venue: enhancedData.premiere_venue || enhancedData.premiereVenue || enhancedData.venue || '',
      premiere_hall: enhancedData.premiere_hall || enhancedData.premiereHall || enhancedData.hall || '',
      city: enhancedData.city || enhancedData.location_city || '',
      country: enhancedData.country || enhancedData.location_country || 'România',
      
      // === ARTISTIC AND CREATIVE TEAM ===
      director: enhancedData.director || enhancedData.regizor || '',
      writer: enhancedData.writer || enhancedData.playwright || enhancedData.dramaturg || '',
      author: enhancedData.author || enhancedData.original_author || '',
      playwright: enhancedData.playwright || enhancedData.writer || '',
      composer: enhancedData.composer || enhancedData.muzica || '',
      choreographer: enhancedData.choreographer || enhancedData.coregraf || '',
      conductor: enhancedData.conductor || enhancedData.dirijor || '',
      scenographer: enhancedData.scenographer || enhancedData.scenograf || '',
      costume_designer: enhancedData.costume_designer || enhancedData.costumeDesigner || '',
      lighting_designer: enhancedData.lighting_designer || enhancedData.lightingDesigner || '',
      sound_designer: enhancedData.sound_designer || enhancedData.soundDesigner || '',
      
      // === CAST AND CREW ===
      cast: enhancedData.cast || enhancedData.distributie || '',
      crew: enhancedData.crew || enhancedData.echipa_tehnica || '',
      team_members: enhancedData.team_members || enhancedData.teamMembers || '',
      
      // === DESCRIPTIONS ===
      synopsis: enhancedData.synopsis || enhancedData.description || enhancedData.sinopsis || '',
      synopsis_en: enhancedData.synopsis_en || enhancedData.english_synopsis || '',
      description: enhancedData.description || enhancedData.synopsis || '',
      description_en: enhancedData.description_en || enhancedData.english_description || '',
      program_notes: enhancedData.program_notes || enhancedData.programNotes || '',
      internal_notes: enhancedData.internal_notes || enhancedData.internalNotes || '',
      
      // === DETAILED ANALYSIS ===
      historical_context: enhancedData.historical_context || enhancedData.historicalContext || '',
      critical_analysis: enhancedData.critical_analysis || enhancedData.criticalAnalysis || '',
      reception_impact: enhancedData.reception_impact || enhancedData.receptionImpact || '',
      artistic_concept: enhancedData.artistic_concept || enhancedData.artisticConcept || '',
      production_notes: enhancedData.production_notes || enhancedData.productionNotes || '',
      
      // === RECEPTION AND IMPACT ===
      critical_reception: enhancedData.critical_reception || enhancedData.criticalReception || '',
      press_coverage: enhancedData.press_coverage || enhancedData.pressCoverage || '',
      audience_reception: enhancedData.audience_reception || enhancedData.audienceReception || '',
      awards: enhancedData.awards || enhancedData.premii || '',
      
      // === TECHNICAL DETAILS ===
      technical_requirements: enhancedData.technical_requirements || enhancedData.technicalRequirements || '',
      tour_history: enhancedData.tour_history || enhancedData.tourHistory || '',
      bibliography: enhancedData.bibliography || enhancedData.references || '',
      
      // === EXTERNAL LINKS ===
      wikipedia_url: enhancedData.wikipedia_url || enhancedData.wikipediaUrl || '',
      website: enhancedData.website || enhancedData.website_url || enhancedData.websiteUrl || '',
      facebook: enhancedData.facebook || enhancedData.facebook_url || enhancedData.facebookUrl || '',
      instagram: enhancedData.instagram || enhancedData.instagram_url || enhancedData.instagramUrl || '',
      youtube: enhancedData.youtube || enhancedData.youtube_url || enhancedData.youtubeUrl || '',
      twitter: enhancedData.twitter || enhancedData.twitter_url || enhancedData.twitterUrl || '',
      imdb_url: enhancedData.imdb_url || enhancedData.imdbUrl || '',
      digital_library_url: enhancedData.digital_library_url || enhancedData.digitalLibraryUrl || '',
      trailer_url: enhancedData.trailer_url || enhancedData.trailerUrl || '',
      
      // === IMAGES AND MEDIA ===
      poster_url: enhancedData.poster_url || enhancedData.posterUrl || enhancedData.image_url || '',
      image_url: enhancedData.image_url || enhancedData.imageUrl || enhancedData.poster_url || '',
      
      // === SYSTEM FIELDS ===
      isActive: enhancedData.is_active !== undefined ? enhancedData.is_active : true,
      is_active: enhancedData.is_active !== undefined ? enhancedData.is_active : true
    };
  }

  async searchProductionByTitle(searchTerm, userId = null) {
    const startTime = Date.now();
    
    try {
      // Check if service is properly configured
      if (!this.isConfigured) {
        throw new Error('Azure OpenAI service is not properly configured');
      }
      
      console.log(`🎭 AI Production search for: "${searchTerm}"`);      const prompt = this.getProductionSearchPrompt(searchTerm);

      // Make API call to Azure OpenAI
      const aiResponse = await this.makeOpenAIRequest(prompt, userId);
      
      // Parse the content if it's a string
      let parsedData;
      if (typeof aiResponse === 'string') {
        try {
          parsedData = JSON.parse(aiResponse);
        } catch (parseError) {
          console.error('❌ Failed to parse AI response:', parseError);
          throw new Error('Invalid JSON response from AI service');
        }
      } else {
        parsedData = aiResponse;
      }
        console.log('📥 Raw AI response for production search:', Object.keys(parsedData));
      console.log('📥 Full AI response data:', JSON.stringify(parsedData, null, 2));
      
      // Enhance and return data - using NON-async version for data mapping only
      console.log('🔄 About to enhance data using static method...');
      const enhancedData = this.enhanceProductionData(parsedData);
      console.log('✅ Data enhanced successfully. Enhanced keys:', Object.keys(enhancedData));
      console.log('📊 Enhanced data preview:', {
        title: enhancedData.title,
        synopsis: enhancedData.synopsis ? enhancedData.synopsis.substring(0, 100) + '...' : 'NO SYNOPSIS',
        director: enhancedData.director,
        venue: enhancedData.venue
      });

      // Record success
      this.recordMetric('production_search', Date.now() - startTime, true);

      return {
        success: true,
        data: enhancedData
      };
      
    } catch (error) {
      this.recordMetric('production_search', Date.now() - startTime, false);
      console.error('❌ AI Production search error:', error);
      
      // Return fallback response for any error
      return {
        success: false,
        error: error.message || 'AI service error',
        fallback_data: {
          title: searchTerm,
          production_type: 'teatru',
          language: 'română',
          synopsis: `Căutare pentru spectacolul "${searchTerm}" - serviciul AI a întâmpinat o eroare.`,
          venue: '',
          city: '',
          country: 'România'
        }
      };
    }
  }
  async enhanceProductionDataWithAI(productionData) {
    const startTime = Date.now();
    
    try {
      console.log(`✨ Enhancing production data for: ${productionData.title}`);
      
      const prompt = `
You are a theater and performing arts expert. Here is data about a production:
${JSON.stringify(productionData, null, 2)}

Enhance this data by:
1. Filling in any missing information
2. Correcting any errors
3. Adding relevant details about the production
4. Ensuring all dates are in YYYY-MM-DD format
5. Providing both Romanian and English information where applicable

Return the enhanced data in the same JSON structure, keeping all existing fields and adding any missing ones from this list:
title, title_en, original_title, production_type, premiere_date, closing_date, venue, premiere_venue, premiere_hall, city, country, poster_url, synopsis, synopsis_en, program_notes, director, writer, duration, language, genre, cast, crew, awards, website, facebook, instagram, youtube, twitter, wikipedia_url, imdb_url, trailer_url

Focus on accuracy and completeness.`;

      const result = await this.makeOpenAIRequest(prompt, productionData.userId);
      this.recordMetric('production_enhance', Date.now() - startTime, true);
      
      return result;
    } catch (error) {
      this.recordMetric('production_enhance', Date.now() - startTime, false);
      console.error('❌ Production enhancement error:', error);
      return this.formatErrorResponse(error, 'production', 'enhancement');
    }
  }

  async searchProductionData(title) {
    // Alias for searchProductionByTitle to match the frontend service
    return this.searchProductionByTitle(title);
  }

  getServiceMetrics() {
    return {
      searches: this.metrics.production_search || { count: 0, totalTime: 0, failures: 0 },
      enhancements: this.metrics.production_enhance || { count: 0, totalTime: 0, failures: 0 }
    };
  }
}

module.exports = AIProductionService;
