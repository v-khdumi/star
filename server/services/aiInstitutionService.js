const AIBaseService = require('./aiBaseService');

class AIInstitutionService extends AIBaseService {
  // Institution search prompt for Azure OpenAI
  getInstitutionSearchPrompt(name) {
    return `
Caută și furnizează informații COMPLETE despre instituția culturală numită "${name}". Aceasta va fi o căutare comprehensivă pentru toate datele necesare într-un singur prompt.

=== INSTRUCȚIUNI CRITICE ===
1. DOAR informații despre instituția exactă numită "${name}" - NU înlocui cu alte nume
2. TOATE textele EXCLUSIV în LIMBA ROMÂNĂ cu diacritice corecte (ă, â, î, ș, ț) 
3. Dacă nu cunoști instituția, returnează valori null pentru câmpurile necunoscute
4. Căutarea trebuie să acopere TOATE aspectele necesare pentru formularul complet
5. Informațiile trebuie să fie PRECISE și VERIFICABILE despre instituții românești
6. RESPECTĂ LIMITELE DE CUVINTE - descrierile să fie CONCISE și ESENȚIALE

=== FORMAT RĂSPUNS JSON ===
Returnează un obiect JSON cu următoarea structură EXACTĂ:

{
  "name": "Numele instituției EXACT ca '${name}'",
  "name_en": "Numele instituției în engleză (ex: 'National Theatre') sau gol",
  "short_name": "Numele scurt sau acronimul instituției",
  "type": "Tipul instituției (ex: 'Teatru', 'Muzeu', 'Operă') în română",
  "founded_year": "Anul înființării (format: 'YYYY') sau gol",
  "closed_year": "Anul închiderii (dacă e cazul, format: 'YYYY') sau gol",
  "is_active": true/false (dacă instituția este activă în prezent),
  
  "address": {
    "street": "Strada și numărul",
    "city": "Orașul",
    "county": "Județul",
    "country": "Țara (implicit 'România')",
    "postalCode": "Codul poștal"
  },
  
  "contact": {
    "email": "Adresa de email",
    "phone": "Numărul de telefon",
    "website": "Site-ul oficial"
  },
  "description": "Descriere instituției în română, MAXIM 250 cuvinte",
  "description_en": "Descrierea în engleză sau gol",
  "narrative": "Narațiunea detaliată despre instituție: poveste completă, identitate, valori în română, MAXIM 300 cuvinte",
  "narrative_en": "Narațiunea în engleză sau gol",
  "mission": "Misiunea instituției: scopul principal, obiectivele strategice în română",
  "vision": "Viziunea instituției: aspirațiile pe termen lung, direcția de dezvoltare în română",
  "history": "Istoricul instituției: evenimente importante, etape de dezvoltare, perioade de glorie în română",
  "activities": "Activitățile principale ale instituției: spectacole, expozții, evenimente culturale în română",
  "achievements": "Realizările și premiile instituției: distincții, recunoașteri, contribuții culturale în română",
  "awards": "Premii și distincții specifice: ordine, medalii, diplome, recunoașteri oficiale în română",
  "partnerships": "Parteneriate importante: colaborări cu alte instituții, proiecte comune în română",
  "notable_productions": "Producții notabile: spectacole celebre, evenimente memorabile din activitatea instituției în română",
  
  // === CONDUCERE ȘI STRUCTURĂ ===
  "director": "Numele directorului curent al instituției sau ultimul director cunoscut",
  "management": "Echipa de management: directori adjuncți, manageri de departament",
  "artistic_director": "Directorul artistic curent sau ultimul cunoscut",
  "general_manager": "Managerul general al instituției",
  "capacity": "Capacitatea sălii principale (numărul de locuri) ca număr întreg",
  "internal_code": "Codul intern al instituției pentru identificare administrativă",
  
  // === INFRASTRUCTURĂ ȘI FACILITĂȚI ===
  "architectural_style": "Stilul arhitectural al clădirii: baroc, neoclasic, modern etc.",
  "architect": "Arhitectul sau arhitecții care au proiectat clădirea",
  "renovation_history": "Istoricul renovărilor: anii principalelor renovări și modernizări",
  "technical_specifications": "Specificații tehnice: echipamente de scenă, sisteme de sunet, iluminat",
  "accessibility_features": "Facilități de accesibilitate: rampe, ascensoare, locuri pentru persoane cu dizabilități",
  "location_details": "Detalii despre localizare: orientare, accesibilitate, transport public",
  
  "wikipedia_url": "Link către Wikipedia română",
  "website_url": "Site-ul oficial",
  "facebook_url": "Pagina de Facebook",
  "instagram_url": "Pagina de Instagram",
  "youtube_url": "Canalul de YouTube",
  "other_url": "Alte linkuri relevante",
  
  "image_url": "URL către imaginea principală/logo",
  "logo_url": "URL către logo-ul instituției"
}

Returnează DOAR obiectul JSON ca răspuns, fără explicații suplimentare.`;
  }
  // Enhanced data mapping pentru Institution fields
  enhanceInstitutionData(institutionData) {
    console.log('🔄 Enhancing institution data with additional fields and defaults');

    // Ensure we have a clean base object
    if (!institutionData) {
      console.log('⚠️ No institution data provided for enhancement');
      institutionData = {};
    }
    
    // Create a deep copy to avoid mutating the original
    const enhancedData = JSON.parse(JSON.stringify(institutionData));
    
    // Log required fields before enhancement
    const requiredFields = ['name', 'name_en', 'short_name', 'type', 'description', 'country', 'phone'];
    console.log('📊 Required fields before enhancement:');
    requiredFields.forEach(field => {
      console.log(`- ${field}: ${enhancedData[field] ? '✅ Present' : '❌ Missing'}`);
    });

    // Ensure we have all the required fields, even if they're empty
    return {
      // Basic required fields - always ensure these exist
      name: enhancedData.name || '',
      name_en: enhancedData.name_en || enhancedData.nameEn || enhancedData.english_name || '',
      short_name: enhancedData.short_name || enhancedData.shortName || enhancedData.abbreviation || '',
      type: enhancedData.type || enhancedData.institution_type || 'Teatru', // Default to Teatru
        // Description fields
      description: enhancedData.description || enhancedData.about || enhancedData.overview || '',
      description_en: enhancedData.description_en || enhancedData.descriptionEn || '',
      narrative: enhancedData.narrative || '',
      narrative_en: enhancedData.narrative_en || '',
      mission: enhancedData.mission || '',
      vision: enhancedData.vision || '',
      history: enhancedData.history || enhancedData.historical_background || enhancedData.background || '',
      activities: enhancedData.activities || enhancedData.main_activities || enhancedData.cultural_activities || '',
      achievements: enhancedData.achievements || enhancedData.awards || enhancedData.recognitions || '',
      awards: enhancedData.awards || '',
      partnerships: enhancedData.partnerships || '',
      notable_productions: enhancedData.notable_productions || enhancedData.famous_productions || enhancedData.key_productions || '',
      director: enhancedData.director || enhancedData.artistic_director || enhancedData.general_director || '',
      management: enhancedData.management || '',
      artistic_director: enhancedData.artistic_director || '',
      general_manager: enhancedData.general_manager || '',
      capacity: enhancedData.capacity || enhancedData.seating_capacity || enhancedData.hall_capacity || '',
      internal_code: enhancedData.internal_code || '',
      
      // Time fields
      founded_year: enhancedData.founded_year || enhancedData.foundedYear || enhancedData.year_established || '',
      closed_year: enhancedData.closed_year || enhancedData.closedYear || '',
      is_active: enhancedData.is_active !== undefined ? enhancedData.is_active : true,
      
      // Location fields - normalize address format
      address: enhancedData.address || {
        street: enhancedData.street || '',
        city: enhancedData.city || '',
        county: enhancedData.county || '',
        country: enhancedData.country || 'România',
        postalCode: enhancedData.postal_code || enhancedData.postalCode || ''
      },
      
      // Ensure the address is an object with all required fields
      ...(typeof enhancedData.address === 'object' ? {} : {
        address: {
          street: enhancedData.street || '',
          city: enhancedData.city || '',
          county: enhancedData.county || '',
          country: enhancedData.country || 'România',
          postalCode: enhancedData.postal_code || enhancedData.postalCode || ''
        }
      }),
      
      // Ensure individual address fields are also present
      city: enhancedData.city || (enhancedData.address?.city) || '',
      county: enhancedData.county || (enhancedData.address?.county) || '',
      country: enhancedData.country || (enhancedData.address?.country) || 'România',
      postal_code: enhancedData.postal_code || enhancedData.postalCode || (enhancedData.address?.postalCode) || '',
      
      // Contact information - normalize contact format
      contact: enhancedData.contact || {
        phone: enhancedData.phone || enhancedData.telephone || '',
        email: enhancedData.email || '',
        website: enhancedData.website || enhancedData.websiteUrl || enhancedData.website_url || ''
      },
      
      // Ensure the contact is an object with all required fields
      ...(typeof enhancedData.contact === 'object' ? {} : {
        contact: {
          phone: enhancedData.phone || enhancedData.telephone || '',
          email: enhancedData.email || '',
          website: enhancedData.website || enhancedData.websiteUrl || enhancedData.website_url || ''
        }
      }),
      
      // Ensure individual contact fields are also present
      phone: enhancedData.phone || enhancedData.telephone || (enhancedData.contact?.phone) || '',
      email: enhancedData.email || (enhancedData.contact?.email) || '',
      
      // Website and social media
      website: enhancedData.website || enhancedData.websiteUrl || enhancedData.website_url || (enhancedData.contact?.website) || '',
      facebook: enhancedData.facebook || enhancedData.facebookUrl || enhancedData.facebook_url || '',
      instagram: enhancedData.instagram || enhancedData.instagramUrl || enhancedData.instagram_url || '',
      twitter: enhancedData.twitter || enhancedData.twitterUrl || enhancedData.twitter_url || '',
      youtube: enhancedData.youtube || enhancedData.youtubeUrl || enhancedData.youtube_url || '',
      wikipedia_url: enhancedData.wikipedia_url || enhancedData.wikipediaUrl || '',
      
      // Other URLs
      other_url: enhancedData.other_url || '',
      
      // Images
      image_url: enhancedData.image_url || enhancedData.imageUrl || enhancedData.image || '',
      logo_url: enhancedData.logo_url || enhancedData.logoUrl || enhancedData.logo || '',
      
      // Infrastructure and facilities
      architectural_style: enhancedData.architectural_style || '',
      architect: enhancedData.architect || '',
      renovation_history: enhancedData.renovation_history || '',
      technical_specifications: enhancedData.technical_specifications || '',
      accessibility_features: enhancedData.accessibility_features || '',
      location_details: enhancedData.location_details || '',

      // Form compatibility fields
      isActive: enhancedData.is_active !== undefined ? enhancedData.is_active : true
    };
  }

  // Real Institution Search function using Azure OpenAI
  async searchInstitutionData(name) {
    try {
      if (!name || typeof name !== 'string') {
        throw new Error('Institution name is required');
      }
      
      // Check circuit breaker
      if (this.isCircuitBreakerOpen()) {
        console.log('⚡ Circuit breaker is open, returning cached/fallback response for institution search');
        return this.createFallbackResponse(name, 'institution');
      }

      console.log('🤖 AI Institution search for:', name);

      const prompt = this.getInstitutionSearchPrompt(name);

      // Make API call to Azure OpenAI
      const aiResponse = await this.callAzureOpenAI([
        {
          role: 'system', 
          content: 'Ești un asistent specializat în instituții culturale românești. Furnizează informații precise DOAR în limba română cu diacritice corecte.'
        },
        {
          role: 'user',
          content: prompt
        }
      ]);

      const content = aiResponse.choices[0].message.content;
      console.log('📥 Raw AI response for institution search, length:', content.length);

      // Parse the JSON response
      const parsedData = this.parseAIResponse(content, 'institution');
      console.log('✅ Successfully parsed institution data:', Object.keys(parsedData));
      
      // Enhance and return data
      const enhancedData = this.enhanceInstitutionData(parsedData);

      // Record success
      this.recordSuccess();

      return {
        success: true,
        data: enhancedData
      };

    } catch (error) {
      console.error('❌ AI Institution search error:', error);
      this.recordFailure();
      
      // Return fallback response for any error
      return {
        success: false,
        error: error.message || 'AI service error',
        fallback_data: {
          name: name,
          type: '',
          description: `Căutare pentru "${name}" - serviciul AI a întâmpinat o eroare.`,
          address: {
            city: '',
            county: '',
            country: 'România'
          }
        }
      };
    }  }

  // Main institution search function
  async searchInstitutionByName(name, userId = null) {
    try {
      if (!name || typeof name !== 'string') {
        throw new Error('Institution name is required');
      }
      
      // Check circuit breaker
      if (this.isCircuitBreakerOpen()) {
        console.log('⚡ Circuit breaker is open, returning cached/fallback response for institution search');
        return {
          success: false,
          error: 'Service temporarily unavailable',
          fallback_data: this.getFallbackResponse('institution')
        };
      }      console.log('🏛️ AI Institution search for:', name);

      const prompt = this.getInstitutionSearchPrompt(name);

      // Make API call to Azure OpenAI using the structured message format
      const data = await this.callAzureOpenAI([
        {
          role: 'system',
          content: 'Ești un asistent specializat în instituții culturale românești. Furnizează informații precise DOAR în limba română cu diacritice corecte.'
        },
        {
          role: 'user',
          content: prompt
        }
      ]);      const content = data.choices[0].message.content;

      // Log AI usage if we have usage data and userId
      if (data.usage && userId) {
        await this.logAIUsage(userId, 'gpt-4o-mini', data.usage, 'institution-search');
      }

      // Parse the JSON response
      const parsedData = this.parseJSONResponse(content, 'institution');
      console.log('✅ Successfully parsed institution data:', Object.keys(parsedData));
      
      // Enhance and return data
      const enhancedData = this.enhanceInstitutionData(parsedData);

      // Record success
      this.recordSuccess();

      return this.formatSuccessResponse(enhancedData, 'institution', name);

    } catch (error) {
      console.error('❌ AI Institution search error:', error);
      this.recordFailure();
      
      // Return fallback response for any error
      return this.formatErrorResponse(error, 'institution', name);
    }
  }
}

module.exports = AIInstitutionService;
