const AIBaseService = require('./aiBaseService');

class AIWorkService extends AIBaseService {
  constructor() {
    super();
  }

  // Work search prompt for Azure OpenAI
  getWorkSearchPrompt(title) {
    return `
Caută și furnizează informații COMPLETE despre lucrarea literară numită "${title}". Aceasta va fi o căutare comprehensivă pentru toate datele necesare într-un singur prompt.

=== INSTRUCȚIUNI CRITICE ===
1. DOAR informații despre lucrarea exactă numită "${title}" - NU înlocui cu alte titluri
2. TOATE textele EXCLUSIV în LIMBA ROMÂNĂ cu diacritice corecte (ă, â, î, ș, ț) 
3. Dacă nu cunoști lucrarea, returnează valori null pentru câmpurile necunoscute
4. Căutarea trebuie să acopere TOATE aspectele necesare pentru formularul complet
5. Informațiile trebuie să fie ISTORICE PRECISE și VERIFICABILE
6. RESPECTĂ LIMITELE DE CUVINTE - descrierile să fie CONCISE și ESENȚIALE

=== DOMENII DE CĂUTARE ===
Caută informații EXCLUSIV din literatura românească și surse culturale românești:
A) DATE DE BAZĂ: titlu română, titlu original, categorie literară, gen literar
B) INFORMAȚII EDITORIALE: an scriere, an publicare, loc publicare, editura, ISBN
C) CONȚINUT: descriere, analiză literară, context istoric, impact cultural
D) AUTORI: scriitori, traducători, adaptatori români
E) LEGĂTURI EXTERNE: Wikipedia română, surse culturale românești

=== CERINȚE DE LIMBĂ ===
- TOATE descrierile în ROMÂNĂ - NU în engleză sau alte limbi!
- Diacritice corecte: ă, â, î, ș, ț  
- Stil profesional și academic
- Terminologie literară românească corectă

=== FORMAT RĂSPUNS JSON ===
Returnează un obiect JSON cu următoarea structură EXACTĂ:

{
  // === DATE DE IDENTIFICARE ===
  "name_ro": "Titlul în română EXACT ca '${title}' sau varianta română corectă",
  "name_original": "Titlul original dacă diferit (ex: pentru traduceri) sau gol",
  "title": "Același titlu ca name_ro",
  "original_title": "Același titlu ca name_original",
    // === CLASIFICARE LITERARĂ ===
  "category": "Categoria principală: (ex: 'Dramă', 'Poezie', 'Proză', 'Eseu', 'Roman', 'Nuvelă', 'Teatru') în română",
  "category_id": "ID numeric corespunzător categoriei (1=Dramă, 2=Poezie, 3=Proză, 4=Eseu, etc.)",
  "genre": "Genul literar: (ex: 'Realism', 'Modernism', 'Romantism', 'Clasicism') în română",
  "literary_movement": "Curentul literar în română",
  "type": "Tipul specific de lucrare în română",
  "subtitle": "Subtitlul lucrării dacă există în română",
  
  // === INFORMAȚII TEMPORALE ===
  "year_written": "Anul când a fost scrisă (format: 'YYYY') sau gol",
  "publication_year": "Anul primei publicări (format: 'YYYY') sau gol",
  "publication_date": "Data exactă publicării dacă cunoscută sau gol",
  "historical_period": "Perioada istorică în română",
    // === INFORMAȚII EDITORIALE ===
  "publisher": "Editura care a publicat prima ediție în română",
  "publication_place": "Orașul unde a fost publicată prima ediție (ex: 'București') în română",
  "pages": "Numărul de pagini ca string (ex: '234') sau gol",
  "isbn": "ISBN-ul dacă cunoscut (format standard) sau gol",
  "ISBN": "Același ISBN",
  "edition": "Ediția sau informații despre ediție în română",
  
  // === INFORMAȚII LINGVISTICE ===
  "language": "Limba lucrării (ex: 'română', 'franceză', 'engleză') în română",
  "original_language": "Limba originală dacă e traducere sau gol",
  
  // === CÂMPURI SUPLIMENTARE ===
  "subtitle": "Subtitlul lucrării dacă există în română",
  "notes": "Note suplimentare despre lucrare în română",
  "awards": "Premii și distincții primite de lucrare în română",
  "reviews": "Recenzii și aprecieri critice în română",
  "adaptations": "Adaptări (film, teatru, etc.) în română",
  
  // === DESCRIERI ȘI ANALIZE (TOATE ÎN ROMÂNĂ!) ===
  "description": "Descriere principală: 2-3 paragrafe cu conținutul, temele principale, importanța literară. MAXIM 250 cuvinte în română.",
  "summary": "Rezumat scurt: 1-2 paragrafe cu esența lucrării în română. MAXIM 150 cuvinte.",
  "synopsis": "Același rezumat ca summary",
  
  // === ANALIZE LITERARE DETALIATE ===
  "historical_context": "Contextul istoric și cultural în care a fost scrisă lucrarea. MAXIM 300 cuvinte în română.",
  "literary_analysis": "Analiză literară: stil, tehnici narative, teme, simboluri, importanță. MAXIM 300 cuvinte în română.",
  "reception_impact": "Recepția criticilor și impactul asupra literaturii române. MAXIM 250 cuvinte în română.",
  "notable_quotes": "Citate celebre din lucrare separate prin newline în română.",
  "themes": "Temele principale ale lucrării în română",
  "characters": "Personajele principale (pentru proză/teatru) în română",
  "analysis": "Analiză suplimentară în română",
  "criticism": "Critici și comentarii importante în română",
  
  // === AUTORI ȘI CONTRIBUITORI ===
  "author": "Numele autorului principal în română",
  "authors": [
    {
      "name": "Numele complet al autorului în română",
      "role": "Rolul (ex: 'Autor', 'Traducător', 'Adaptator') în română"
    }
  ],
  "writer": "Același autor ca author",
  "writers": "Aceeași listă ca authors",
  "creator": "Același autor ca author",
  "creators": "Aceeași listă ca authors",
    // === LEGĂTURI EXTERNE (PRIORITATE PENTRU SURSE ROMÂNEȘTI!) ===
  "wikipedia_url": "CĂUTAȚI pe https://ro.wikipedia.org - Link complet către pagina Wikipedia română sau gol",
  "wikipedia_link": "Același link Wikipedia română complet cu https://",
  "wikipedia": "Același link Wikipedia română",
  
  // === LEGĂTURI EXTERNE SUPLIMENTARE ===
  "goodreads_url": "Link către pagina Goodreads sau gol",
  "google_books_url": "Link către Google Books sau gol",
  "amazon_url": "Link către Amazon România sau gol",
  "cinemagia_url": "Link către Cinemagia dacă e adaptare sau gol",
  "website_url": "Site oficial al lucrării sau autorului sau gol",
  "library_url": "Link către biblioteca națională sau gol",
  "academia_url": "Link către Academia.edu pentru studii academice sau gol",
  "jstor_url": "Link către JSTOR pentru articole academice sau gol",
  "youtube_url": "Link către lecturi/adaptări pe YouTube sau gol",
  "podcast_url": "Link către podcast-uri despre lucrare sau gol",  "other_urls_text": "Alte link-uri relevante în română"
  
  // === IMAGINI ȘI MEDIA ===
  "image_url": "CĂUTAȚI ACTIV URL către coperta cărții sau imagine reprezentativă oficială din surse culturale românești",
  "imageUrl": "Același URL imagine",
  "image": "Același URL imagine", 
  "cover_image": "Același URL imagine",
  "cover": "Același URL imagine",
  "thumbnail": "Același URL imagine redimensionat",
  
  // === BIBLIOGRAFIA ȘI RESURSE ACADEMICE ===
  "bibliography": "Bibliografie completă: studii, articole, cărți despre această lucrare în română",
  "digital_library_url": "Link către resurse din biblioteca digitală națională sau academică",
  
  // === METADATA ȘI ETICHETE ===
  "tags": ["Listă", "etichete", "relevante", "în", "română"]
}

=== INSTRUCȚIUNI SPECIALE PENTRU CĂUTAREA LINK-URILOR ===
Pentru lucrări din LITERATURA ROMÂNEASCĂ, CĂUTAȚI ACTIV în SURSE CULTURALE ROMÂNEȘTI:

🔍 SURSE PRINCIPALE ROMÂNEȘTI:
1. WIKIPEDIA ROMÂNĂ: https://ro.wikipedia.org/wiki/Titlul_Lucrarii
   EXEMPLE CORECTE:
   - https://ro.wikipedia.org/wiki/Moara_cu_noroc
   - https://ro.wikipedia.org/wiki/Baltagul
   - https://ro.wikipedia.org/wiki/Ion_(roman)
   ATENȚIE: Folosiți underscore (_) în loc de spații!

2. SURSE LITERARE ROMÂNEȘTI:
   - LITERNET.RO: Portal literar românesc
   - BNRO.RO: Biblioteca Națională a României
   - ACADEMIAROMANA.RO: Academia Română
   - ICRL.RO: Institutul pentru Cercetarea Literaturii Române

🔍 SURSE ACADEMICE ȘI CULTURALE ROMÂNEȘTI:
- OBSERVATORCULTURAL.RO: Portal de cultură românească
- REVISTA22.RO: Articole culturale și literare
- CULTURA.RO: Portal cultural român
- HUMANITAS.RO: Editura și resurse culturale

🖼️ CĂUTAREA IMAGINILOR REPREZENTATIVE:
Pentru fiecare lucrare literară, CĂUTAȚI ACTIV imagini oficiale:
1. COPERTE DE CĂRȚI: URL-uri către coperte oficiale ale edițiilor
2. MANUSCRISE: Imagini cu manuscrise originale dacă sunt disponibile
3. ILUSTRAȚII: Imagini artistice reprezentative pentru lucrare
4. PORTRETE AUTORI: În caz că nu găsiți coperta, portretu autorului

SURSE PENTRU IMAGINI:
- BIBLIOTECA NAȚIONALĂ ROMÂNIA: Coperte oficiale și manuscrise
- EDITURI ROMÂNEȘTI: Humanitas, Polirom, Art, Paralela 45
- MUZEE ȘI CASE MEMORIALE: Pentru manuscrise și documente
- WIKIMEDIA COMMONS: Pentru imagini libere de drepturi

ATENȚIE: Preferați imagini de înaltă calitate și cu drepturi libere!

=== CÂMPURI OBLIGATORII DE COMPLETAT ===
Pentru lucrări din literatura română, completați OBLIGATORIU:
✅ name_ro, title (EXACT titlul căutat "${title}")
✅ category, genre (clasificarea literară în română)
✅ language ("română" - OBLIGATORIU pentru literatura română)
✅ description (descriere substanțială în română, MAXIM 250 cuvinte)
✅ authors (lista autorilor cu nume complete)

ATENȚIE: FOCUSEAZĂ-TE EXCLUSIV PE LITERATURA ROMÂNEASCĂ!
ATENȚIE: TOTUL în limba română cu diacritice corecte!

EXEMPLE PENTRU VERIFICAREA FINALĂ:
Pentru "Ion" de Liviu Rebreanu:
✅ name_ro: "Ion"
✅ category: "Roman"
✅ genre: "Realism"
✅ language: "română"
✅ authors: [{"name": "Liviu Rebreanu", "role": "Autor"}]
✅ description: "Roman realist..." (în română)
✅ wikipedia_url: "https://ro.wikipedia.org/wiki/Ion_(roman)"

=== VERIFICARE FINALĂ ===
Înainte de a returna JSON-ul, verificați:
1. ✅ Titlul din JSON se potrivește exact cu "${title}"
2. ✅ Toate detaliile literare aparțin acestei lucrări specifice
3. ✅ Toate textele sunt în LIMBA ROMÂNĂ cu diacritice corecte
4. ✅ Nu sunt incluse informații de la alte lucrări literare
5. ✅ Câmpurile obligatorii sunt completate pentru lucrări cunoscute
6. ✅ Link-urile externe sunt căutate și completate
7. ✅ Descrierile literare sunt substanțiale și în română

Returnează DOAR obiectul JSON ca răspuns, fără explicații suplimentare.`;
  }
  // Enhanced data mapping pentru TOATE field-urile din WorkForm
  enhanceWorkData(workData) {
    if (!workData || typeof workData !== 'object') {
      return {};
    }

    return {
      // Basic identification
      name_ro: workData.name_ro || workData.title || workData.name || '',
      name_original: workData.name_original || workData.original_title || '',
      title: workData.title || workData.name_ro || workData.name || '',
      original_title: workData.original_title || workData.name_original || '',
      subtitle: workData.subtitle || '', // Added subtitle field
      
      // Classification
      category: workData.category || '',
      category_id: workData.category_id || '',
      genre: workData.genre || workData.literary_movement || '',
      type: workData.type || '',
      
      // Temporal information
      year_written: workData.year_written || '',
      publication_year: workData.publication_year || '',
      publication_date: workData.publication_date || '',
      historical_period: workData.historical_period || '',
      
      // Editorial information
      publisher: workData.publisher || '',
      publication_place: workData.publication_place || '',
      pages: workData.pages || '',
      isbn: workData.isbn || workData.ISBN || '',
      ISBN: workData.ISBN || workData.isbn || '',
      edition: workData.edition || '',
      
      // Language information
      language: workData.language || 'română',
      original_language: workData.original_language || '',
      
      // Descriptions and analyses
      description: workData.description || workData.summary || '',
      summary: workData.summary || workData.description || '',
      synopsis: workData.synopsis || workData.summary || '',
      notes: workData.notes || '', // Added notes field
      historical_context: workData.historical_context || '',
      literary_analysis: workData.literary_analysis || workData.analysis || '',
      reception_impact: workData.reception_impact || workData.criticism || '',
      notable_quotes: workData.notable_quotes || '',
      themes: workData.themes || '',
      characters: workData.characters || '',
      analysis: workData.analysis || workData.literary_analysis || '',
      criticism: workData.criticism || workData.reception_impact || '',
      
      // Additional content fields
      awards: workData.awards || '', // Added awards field
      reviews: workData.reviews || '', // Added reviews field
      adaptations: workData.adaptations || '', // Added adaptations field
      
      // Authors and contributors
      author: workData.author || workData.writer || workData.creator || '',
      authors: Array.isArray(workData.authors) ? workData.authors : 
               Array.isArray(workData.writers) ? workData.writers :
               Array.isArray(workData.creators) ? workData.creators : [],
      writer: workData.writer || workData.author || '',
      writers: workData.writers || workData.authors || [],
      creator: workData.creator || workData.author || '',
      creators: workData.creators || workData.authors || [],
      
      // External links
      wikipedia_url: workData.wikipedia_url || workData.wikipedia_link || workData.wikipedia || '',
      wikipedia_link: workData.wikipedia_link || workData.wikipedia_url || '',
      wikipedia: workData.wikipedia || workData.wikipedia_url || '',
      
      // Additional external links
      goodreads_url: workData.goodreads_url || '',
      google_books_url: workData.google_books_url || '',
      amazon_url: workData.amazon_url || '',
      cinemagia_url: workData.cinemagia_url || '',
      website_url: workData.website_url || '',
      library_url: workData.library_url || '',
      academia_url: workData.academia_url || '',
      jstor_url: workData.jstor_url || '',
      youtube_url: workData.youtube_url || '',
      podcast_url: workData.podcast_url || '',
      other_urls_text: workData.other_urls_text || '',
        // Images and media
      image_url: workData.image_url || workData.imageUrl || workData.image || workData.cover_image || workData.cover || '',
      imageUrl: workData.imageUrl || workData.image_url || workData.image || '',
      image: workData.image || workData.image_url || workData.imageUrl || '',
      cover_image: workData.cover_image || workData.image_url || '',
      cover: workData.cover || workData.cover_image || '',
      thumbnail: workData.thumbnail || workData.image_url || '',
      
      // Bibliography and academic resources
      bibliography: workData.bibliography || workData.references || workData.academic_sources || '',
      digital_library_url: workData.digital_library_url || workData.digitalLibraryUrl || workData.library_digital_url || '',
      
      // Metadata
      tags: Array.isArray(workData.tags) ? workData.tags : [],
      
      // Form compatibility fields
      isActive: true,
      is_active: true
    };
  }

  // Real Work Search function using Azure OpenAI
  async searchWorkData(title) {
    try {
      if (!title || typeof title !== 'string') {
        throw new Error('Work title is required');
      }
      
      // Check circuit breaker
      if (this.isCircuitBreakerOpen()) {
        console.log('⚡ Circuit breaker is open, returning cached/fallback response for work search');
        return this.createFallbackResponse(title, 'work');
      }

      console.log('🤖 AI Work search for:', title);

      const prompt = this.getWorkSearchPrompt(title);

      // Make API call to Azure OpenAI
      const aiResponse = await this.callAzureOpenAI([
        {
          role: 'system',
          content: 'Ești un asistent specializat în literatura românească și cultura națională. Furnizează informații precise DOAR în limba română cu diacritice corecte.'
        },
        {
          role: 'user',
          content: prompt
        }
      ]);      const content = aiResponse.choices[0].message.content;
      console.log('📥 Raw AI response for work search, length:', content.length);

      // Parse the JSON response
      const parsedData = this.parseJSONResponse(content, 'work');
      console.log('✅ Successfully parsed work data:', Object.keys(parsedData));
      
      // Enhance and return data
      const enhancedData = this.enhanceWorkData(parsedData);

      // Record success
      this.recordSuccess();

      return {
        success: true,
        data: enhancedData
      };

    } catch (error) {
      console.error('❌ AI Work search error:', error);
      this.recordFailure();
      
      // Return fallback response for any error
      return {
        success: false,
        error: error.message || 'AI service error',
        fallback_data: {
          name_ro: title,
          title: title,
          category: '',
          genre: '',
          language: 'română',
          description: `Căutare pentru "${title}" - serviciul AI a întâmpinat o eroare.`
        }
      };
    }  }
  // Main work search function
  async searchWorkByTitle(title, userId = null) {
    try {
      if (!title || typeof title !== 'string') {
        throw new Error('Work title is required');
      }
      
      // Check circuit breaker
      if (this.isCircuitBreakerOpen()) {
        console.log('⚡ Circuit breaker is open, returning cached/fallback response for work search');
        return {
          success: false,
          error: 'Service temporarily unavailable',
          fallback_data: this.getFallbackResponse('work')
        };
      }

      console.log('📖 AI Work search for:', title);

      const prompt = this.getWorkSearchPrompt(title);

      // Make API call to Azure OpenAI using the structured message format
      const data = await this.callAzureOpenAI([
        {
          role: 'system',
          content: 'Ești un expert în literatura și cultura românească. Furnizează informații precise DOAR în limba română cu diacritice corecte despre lucrări din literatura română.'
        },
        {
          role: 'user',
          content: prompt
        }
      ]);
        const content = data.choices[0].message.content;

      // Log AI usage if we have usage data and userId
      if (data.usage && userId) {
        await this.logAIUsage(userId, 'gpt-4o-mini', data.usage, 'work-search');
      }

      // Parse the JSON response
      const parsedData = this.parseJSONResponse(content, 'work');
      console.log('✅ Successfully parsed work data:', Object.keys(parsedData));
      
      // Enhance and return data
      const enhancedData = this.enhanceWorkData(parsedData);

      // Record success
      this.recordSuccess();

      return this.formatSuccessResponse(enhancedData, 'work', title);

    } catch (error) {
      console.error('❌ AI Work search error:', error);
      this.recordFailure();
      
      // Return fallback response for any error
      return this.formatErrorResponse(error, 'work', title);
    }
  }
}

module.exports = AIWorkService;
