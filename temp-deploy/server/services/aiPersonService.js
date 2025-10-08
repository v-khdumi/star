const AIBaseService = require('./aiBaseService');

class AIPersonService extends AIBaseService {
  constructor() {
    super();
  }

  // Historical corrections for Romanian figures
  getHistoricalCorrections() {
    return {
      'Ion Creangă': {
        birth_place: 'Humulești, Neamț, Moldova',
        birth_date: '1837-03-01',
        death_date: '1889-12-31',
        nationality: 'Română',
        profession: 'Scriitor, pedagog',
        qualifier: 'Scriitor român',
        reason: 'Corectare pentru acuratețe istorică - Ion Creangă'
      },
      'Mihai Eminescu': {
        birth_place: 'Botoșani, Moldova',
        birth_date: '1850-01-15',
        death_date: '1889-06-15',
        nationality: 'Română',
        profession: 'Poet, jurnalist, traducător',
        qualifier: 'Poetul național al României',
        reason: 'Corectare pentru acuratețe istorică - Mihai Eminescu'
      },
      'George Enescu': {
        birth_place: 'Liveni, Botoșani, România',
        birth_date: '1881-08-19',
        death_date: '1955-05-04',
        nationality: 'Română',
        profession: 'Compozitor, violonist, pianist, dirigent',
        qualifier: 'Compozitor și violonist român',
        reason: 'Corectare pentru acuratețe istorică - George Enescu'
      },
      'Lucian Blaga': {
        birth_place: 'Lancrăm, Alba, România',
        birth_date: '1895-05-09',
        death_date: '1961-05-06',
        nationality: 'Română',
        profession: 'Poet, dramaturg, filosof',
        qualifier: 'Poet și filosof român',
        reason: 'Corectare pentru acuratețe istorică - Lucian Blaga'
      }
    };
  }

  // Validate and correct historical figures
  validateHistoricalFigures(data, searchedName) {
    console.log(`🔍 Validating historical data for: ${searchedName}`);
    console.log(`📊 Received data name: ${data.first_name} ${data.last_name}`);
    
    const corrections = this.getHistoricalCorrections();
    
    // Create search variations
    const searchVariations = [
      searchedName,
      searchedName.toLowerCase(),
      searchedName.toUpperCase(),
      searchedName.trim()
    ];
    
    // Check direct match in corrections
    const fullName = `${data.first_name} ${data.last_name}`.trim();
    const normalizedName = fullName.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    console.log(`🔍 Looking for corrections for: "${fullName}" (normalized: "${normalizedName}")`);
    
    let correction = corrections[fullName];
    
    // Also check some known variations
    if (!correction) {
      const variations = [
        searchedName,
        fullName,
        normalizedName
      ];
      
      for (const variant of variations) {
        if (corrections[variant]) {
          correction = corrections[variant];
          console.log(`✅ Found correction via variant: ${variant}`);
          break;
        }
      }
    }
    
    if (correction) {
      console.log(`🔧 Applying historical correction for: ${fullName}`);
      console.log(`   Original birth_place: ${data.birth_place}`);
      console.log(`   Corrected birth_place: ${correction.birth_place}`);
      
      // Apply corrections
      return {
        ...data,
        birth_place: correction.birth_place,
        birth_date: correction.birth_date,
        death_date: correction.death_date,
        nationality: correction.nationality,
        profession: correction.profession,
        qualifier: correction.qualifier,
        historical_correction_applied: true,
        historical_correction_reason: correction.reason
      };
    }
    
    console.log(`ℹ️ No historical corrections needed for: ${fullName}`);
    return data;
  }

  // Enhanced data mapping pentru TOATE field-urile din PersonForm
  enhancePersonData(correctedData) {
    // Ensure we have valid data object
    const validatedData = correctedData || {};
    
    return {
      // Primary identification fields
      first_name: validatedData.first_name || '',
      last_name: validatedData.last_name || '',
      profession: validatedData.profession || validatedData.qualifier || '',
      qualifier: validatedData.qualifier || validatedData.profession || '',
      occupation: validatedData.occupation || validatedData.profession || '',
      
      // Date fields - handle both formats
      birth_date: validatedData.birth_date || validatedData.birthDate || '',
      birth_year: validatedData.birth_year || (validatedData.birth_date ? validatedData.birth_date.split('-')[0] : '') || '',
      birth_place: validatedData.birth_place || validatedData.birthPlace || '',
      death_date: validatedData.death_date || validatedData.deathDate || '',
      death_year: validatedData.death_year || (validatedData.death_date ? validatedData.death_date.split('-')[0] : '') || '',
      death_place: validatedData.death_place || validatedData.deathPlace || '',
      
      // Identity and origin
      nationality: validatedData.nationality || 'Română',
      countries_of_activity: validatedData.countries_of_activity || validatedData.countriesOfActivity || ['România'],
      
      // Descriptions - multiple fallbacks
      description: validatedData.description || validatedData.short_description || '',
      short_description: validatedData.short_description || validatedData.description || '',
      summary: validatedData.summary || validatedData.description || '',
      biography: validatedData.biography || validatedData.detailed_biography || validatedData.description || '',
      detailed_biography: validatedData.detailed_biography || validatedData.biography || '',
      
      // External links - handle both formats
      wikipedia_url: validatedData.wikipedia_url || validatedData.wikipedia_link || '',
      wikipedia_link: validatedData.wikipedia_link || validatedData.wikipedia_url || '',
      imdb_url: validatedData.imdb_url || validatedData.imdb_profile || '',
      imdb_profile: validatedData.imdb_profile || validatedData.imdb_url || '',
      cinemagia_url: validatedData.cinemagia_url || validatedData.cinemagia_profil || '',
      cinemagia_profil: validatedData.cinemagia_profil || validatedData.cinemagia_url || '',
      
      // Images
      image_url: validatedData.image_url || validatedData.imageUrl || validatedData.image || '',
      image: validatedData.image || validatedData.imageUrl || validatedData.image_url || '',
      
      // Education and achievements
      education: validatedData.education || validatedData.educational_background || '',
      educational_background: validatedData.educational_background || validatedData.education || '',
      awards: validatedData.awards || validatedData.honors || validatedData.distinctions || '',
      honors: validatedData.honors || validatedData.awards || '',
      distinctions: validatedData.distinctions || validatedData.awards || '',
      career_highlights: validatedData.career_highlights || validatedData.careerHighlights || validatedData.achievements || '',
      achievements: validatedData.achievements || validatedData.career_highlights || '',
      
      // Bibliography and academic resources
      bibliography: validatedData.bibliography || validatedData.references || validatedData.academic_sources || '',
      digital_library_url: validatedData.digital_library_url || validatedData.digitalLibraryUrl || validatedData.library_digital_url || '',
      
      // Reception and impact fields - NEW
      critical_reception: validatedData.critical_reception || validatedData.criticalReception || '',
      press_coverage: validatedData.press_coverage || validatedData.pressCoverage || validatedData.media_coverage || '',
      audience_reception: validatedData.audience_reception || validatedData.audienceReception || validatedData.public_reception || '',
      legacy_impact: validatedData.legacy_impact || validatedData.legacyImpact || validatedData.impact || '',
      
      // Historical and cultural context - NEW
      historical_context: validatedData.historical_context || validatedData.historicalContext || '',
      cultural_impact: validatedData.cultural_impact || validatedData.culturalImpact || '',
      influences: validatedData.influences || validatedData.artistic_influences || '',
      collaborations: validatedData.collaborations || validatedData.partnerships || validatedData.artistic_collaborations || '',
      
      // Analysis and artistic style - NEW
      critical_analysis: validatedData.critical_analysis || validatedData.criticalAnalysis || '',
      artistic_style: validatedData.artistic_style || validatedData.artisticStyle || '',
      notable_performances: validatedData.notable_performances || validatedData.notablePerformances || validatedData.memorable_roles || '',
      teaching_mentoring: validatedData.teaching_mentoring || validatedData.teachingMentoring || validatedData.teaching_activity || '',
      
      // Gender
      sex: validatedData.sex || validatedData.gender || '',
      gender: validatedData.gender || validatedData.sex || '',
      
      // Metadata
      tags: validatedData.tags || [],
      
      // Frontend mapping - camelCase versions for direct form usage
      firstName: validatedData.first_name || '',
      lastName: validatedData.last_name || '',
      qualification: validatedData.qualifier || validatedData.profession || '',
      birthDate: validatedData.birth_date || '',
      birthYear: validatedData.birth_year || '',
      birthPlace: validatedData.birth_place || '',
      deathDate: validatedData.death_date || '',
      deathYear: validatedData.death_year || '',
      deathPlace: validatedData.death_place || '',
      countriesOfActivity: validatedData.countries_of_activity || validatedData.countriesOfActivity || ['România'],
      
      // External links camelCase
      wikipediaUrl: validatedData.wikipedia_url || '',
      imdbUrl: validatedData.imdb_url || '',
      cinemagiaProfil: validatedData.cinemagia_profil || '',
      imageUrl: validatedData.image_url || validatedData.imageUrl || validatedData.image || '',
      careerHighlights: validatedData.career_highlights || validatedData.careerHighlights || '',
      
      // Historical correction metadata
      historical_correction_applied: validatedData.historical_correction_applied || false,
      historical_correction_reason: validatedData.historical_correction_reason || '',
      validation_warning: validatedData.historical_correction_applied ? 'Datele au fost corectate pentru acuratețe istorică.' : '',
      
      // URL validation metadata
      url_validation_applied: true,
      url_validation_timestamp: new Date().toISOString()
    };
  }

  // Comprehensive unified prompt for person search with all form fields
  getPersonSearchPrompt(name) {
    return `
Caută și furnizează informații COMPLETE despre persoana numită "${name}". Aceasta va fi o căutare comprehensivă pentru toate datele necesare într-un singur prompt.

=== INSTRUCȚIUNI CRITICE ===
1. DOAR informații despre persoana exactă numită "${name}" - NU înlocui cu alte nume
2. TOATE textele EXCLUSIV în LIMBA ROMÂNĂ cu diacritice corecte (ă, â, î, ș, ț) 
3. Dacă nu cunoști persoana, returnează valori null pentru câmpurile necunoscute
4. Căutarea trebuie să acopere TOATE aspectele necesare pentru formularul complet
5. Informațiile trebuie să fie ISTORICE PRECISE și VERIFICABILE despre figuri din cultura română
6. RESPECTĂ LIMITELE DE CUVINTE - descrierile să fie CONCISE și ESENȚIALE

=== DOMENII DE CĂUTARE ===
Caută informații EXCLUSIV din cultura românească și surse românești:
A) IDENTITATE: nume complet, profesie, calificări, naționalitate română
B) BIOGRAFIE: născut în România/Moldova, activitate în spațiul românesc
C) EDUCAȚIA ÎN ROMÂNIA: școli românești, universități românești, instituții de artă din România
D) REALIZĂRI ÎN CULTURA ROMÂNĂ: premii românești, distincții naționale, recunoștințe culturale
E) LEGĂTURI CU INSTITUȚIILE CULTURALE ROMÂNEȘTI: teatre, case de cultură, festivaluri românești
F) COLABORĂRI ÎN CULTURA ROMÂNĂ: cu artiști români, regizori români, producții naționale

=== CERINȚE DE LIMBĂ ===
- TOATE descrierile în ROMÂNĂ - NU în engleză sau alte limbi!
- Diacritice corecte: ă, â, î, ș, ț  
- Stil profesional pentru biografii
- Terminologie culturală românească corectă

=== FORMAT RĂSPUNS JSON ===
Returnează un obiect JSON cu următoarea structură EXACTĂ:

{
  // === IDENTIFICARE PRINCIPALĂ ===
  "first_name": "Prenumele persoanei",
  "last_name": "Numele de familie",
  "qualifier": "Descriere profesională scurtă (ex: 'Actor român de teatru și cinematografie')",
  "occupation": "Ocupația principală (ex: 'Actor')",
  
  // === DATE BIOGRAFICE ===
  "birth_date": "Format YYYY-MM-DD sau gol dacă necunoscut",
  "birth_year": "Anul nașterii (string) sau gol",
  "birth_place": "Format 'Oraș, Județ, România' în română sau gol",
  "death_date": "Format YYYY-MM-DD pentru persoane decedate sau gol",
  "death_year": "Anul decesului (string) sau gol",
  "death_place": "Locul decesului în română sau gol",
  
  // === IDENTITATE ȘI ORIGINE ===
  "nationality": "Naționalitatea (ex: 'Română') sau gol",
  "countries_of_activity": ["Listă țări unde a activat (ex: ['România'])"],
  "sex": "OBLIGATORIU: 'masculin' sau 'feminin' (NU 'M'/'F'!)",
  
  // === DESCRIERI BIOGRAFICE (TOATE ÎN ROMÂNĂ!) ===
  "description": "Biografie principală: 2-3 paragrafe cu realizări importante, carieră, contribuții. MAXIM 200 cuvinte în română.",
  "short_description": "Descriere concisă: 1-2 fraze care prezintă esența persoanei în română. MAXIM 50 cuvinte.",
  "summary": "Rezumat biografic: 1 paragraf care capturează aspectele cheie în română. MAXIM 100 cuvinte.",
  "biography": "Biografie completă: 3-4 paragrafe cu detalii despre viață și carieră în română. MAXIM 300 cuvinte.",
  "detailed_biography": "Biografie extinsă: 4-5 paragrafe detaliate cu cronologia vieții și realizărilor în română. MAXIM 400 cuvinte.",
  
  // === EDUCAȚIE ȘI FORMARE ===
  "education": "Educația formală: școli, universități, instituții de formare (ex: 'Absolvent al Institutului de Artă Teatrală București') în română",
  "educational_background": "Contextul educațional mai detaliat în română",
  
  // === REALIZĂRI ȘI RECUNOAȘTERE ===
  "awards": "Premii și distincții importante: (ex: 'Ordinul Meritul Cultural, Premiul UNITER pentru întreaga activitate') în română",
  "honors": "Onoruri și titluri speciale în română",
  "distinctions": "Alte distincții și recunoașteri în română",
  "career_highlights": "Realizări majore din carieră: (ex: 'Roluri memorabile la Teatrul Național, interpretări în filme clasice românești') în română",
  "achievements": "Lista principalelor realizări profesionale în română",
  
  // === RECEPȚIE CRITICĂ ȘI IMPACT ===
  "critical_reception": "Recepția critică a operei și activității: recenzii importante, opinii ale criticilor, evaluări profesionale în română",
  "press_coverage": "Acoperirea în media: articole de presă, interviuri, reportaje, menționări în media română",
  "audience_reception": "Recepția publicului: reacțiile publicului, rating-uri, feedback popular, popularitate în română",
  "legacy_impact": "Moștenirea și impactul: influența asupra generațiilor următoare, contribuția la cultura română, impact durabil",
  
  // === CONTEXT ISTORIC ȘI CULTURAL ===
  "historical_context": "Contextul istoric în care a activat: perioada istorică, contextul cultural și social din România",
  "cultural_impact": "Impactul cultural: contribuția la dezvoltarea culturii românești, influența asupra artei naționale",
  "influences": "Influențe artistice: mentori, inspirații, școli artistice care au format stilul personal",
  "collaborations": "Colaborări importante: parteneri artistici, regizori cu care a lucrat, companii teatrale",
  
  // === ANALIZĂ ȘI MOȘTENIRE ===
  "critical_analysis": "Analiză critică a activității: evaluarea contribuției artistice, analiza stilului și tehnicii",
  "artistic_style": "Stilul artistic personal: caracteristici distincte, metode de lucru, abordare artistică",
  "notable_performances": "Interpretări notabile: roluri memorabile, spectacole de referință, momente artistice importante",
  "teaching_mentoring": "Activitate didactică: cursuri predate, studenți formați, contribuția la educația artistică",

  // === LEGĂTURI EXTERNE (PRIORITATE PENTRU SURSE ROMÂNEȘTI!) ===
  "wikipedia_url": "CĂUTAȚI pe https://ro.wikipedia.org - Link complet către pagina Wikipedia română (ex: https://ro.wikipedia.org/wiki/Marin_Moraru) sau gol",
  "wikipedia_link": "Același link Wikipedia română complet cu https://",
  "imdb_url": "CĂUTAȚI pe https://www.imdb.com - Link complet IMDb pentru figuri din film/TV sau gol",
  "imdb_profile": "Același link IMDb complet cu https://",
  "cinemagia_url": "CĂUTAȚI pe https://www.cinemagia.ro - Link complet Cinemagia pentru figuri din film/TV românesc sau gol",
  "cinemagia_profil": "Același link Cinemagia complet cu https://",
  
  // === IMAGINI ===
  "image_url": "CĂUTAȚI ACTIV URL către foto oficială, portret profesional sau imagine reprezentativă din surse culturale românești",
  "imageUrl": "Același URL imagine",
  "image": "Același URL imagine",
  
  // === BIBLIOGRAFIA ȘI RESURSE ACADEMICE ===
  "bibliography": "Bibliografia completă despre persoană: cărți, articole, studii despre viața și opera acestei persoane în română",
  "digital_library_url": "Link către resurse digitale din biblioteci naționale sau arhive culturale române",
  
  // === METADATA ===
  "tags": ["Listă", "etichete", "relevante", "în", "română"]
}

=== EXEMPLE COMPLETE pentru verificarea structurii ===

=== EXEMPLU COMPLET pentru Actor Român ===
Pentru "Marin Moraru":
{
  "first_name": "Marin",
  "last_name": "Moraru", 
  "profession": "Actor de teatru și film",
  "qualifier": "Actor român de teatru și cinematografie",
  "occupation": "Actor",
  "birth_date": "1937-09-05",
  "birth_year": "1937",
  "birth_place": "București, România",
  "death_date": "2017-05-17",
  "death_year": "2017", 
  "death_place": "București, România",
  "nationality": "Română",
  "countries_of_activity": ["România"],
  "sex": "masculin",
  "description": "Actor român de teatru și film, cu o carieră de peste 50 de ani. A jucat în numeroase spectacole la Teatrul Național din București și în filme românești memorabile.",
  "education": "Absolvent al Institutului de Artă Teatrală și Cinematografică București",
  "educational_background": "Formarea sa teatrală a avut loc la prestigiosul Institut de Artă Teatrală și Cinematografică din București",
  "awards": "Ordinul Meritul Cultural, Premiul pentru întreaga activitate UNITER",
  "honors": "Distincții pentru contribuția la teatrul românesc",
  "distinctions": "Recunoștințe ale comunității teatrale românești",
  "career_highlights": "Roluri memorabile la Teatrul Național din București, interpretări în filme clasice românești",
  "achievements": "Peste 100 de roluri în teatru și film, mentor pentru generații de actori",
  "wikipedia_url": "https://ro.wikipedia.org/wiki/Marin_Moraru",
  "wikipedia_link": "https://ro.wikipedia.org/wiki/Marin_Moraru",
  "cinemagia_url": "https://www.cinemagia.ro/actori/marin-moraru-5678/",
  "cinemagia_profil": "https://www.cinemagia.ro/actori/marin-moraru-5678/",
  "image_url": "URL către imagine oficială",
  "tags": ["actor", "teatru", "film", "Teatrul Național", "București"]
}

=== INSTRUCȚIUNI SPECIALE PENTRU CĂUTAREA LINK-URILOR ===
Pentru figuri din CULTURA ROMÂNEASCĂ, CĂUTAȚI ACTIV în SURSE ROMÂNEȘTI:

1. WIKIPEDIA ROMÂNĂ: https://ro.wikipedia.org/wiki/Nume_Prenume
   EXEMPLE CORECTE:
   - https://ro.wikipedia.org/wiki/Marin_Moraru
   - https://ro.wikipedia.org/wiki/Ion_Caramitru
   - https://ro.wikipedia.org/wiki/Amza_Pellea
   ATENȚIE: Folosesti underscore (_) în loc de spații!

2. CINEMAGIA (pentru figuri din teatru/film): https://www.cinemagia.ro/actori/
3. IMDB (pentru figuri cu prezență internațională): https://www.imdb.com/name/
4. CULTURA.RO: Articole biografice și interviuri
5. ADEVARUL.RO (Cultură): Articole despre personalități culturale
6. LIBERTATEA.RO (Cultură): Interviuri și profiluri artistice
7. REVISTA22.RO: Articole culturale și biografice
8. ZIARE.COM (Cultură): Știri și articole despre personalități
9. OBSERVATORCULTURAL.RO: Portal de cultură românească
10. LITERNET.RO: Portal literar și cultural român
11. UNITER.RO: Uniunea Teatrală din România
12. TNBLOG.RO: Blog-ul Teatrului Național București
13. TEATRULNATIONALCRAIOVA.RO: Teatrul Național Craiova
14. TEATRULODEON.RO: Teatrul Odeon București
15. SCENA.RO: Portal de teatru românesc
16. FILMSI.RO: Site dedicat filmului românesc
17. CINEPUB.RO: Publicații despre cinema românesc
18. ACIN.RO: Asociația Cineaștilor din România
19. UNATC.RO: Universitatea Națională de Artă Teatrală și Cinematografică
20. ACADEMIAROMANA.RO: Academia Română - dicționar biografic
21. BNRO.RO: Biblioteca Națională a României
22. CIMEC.RO: Centrul de Informare și Documentare pentru Cultură
23. ICRL.RO: Institutul pentru Cercetarea Literaturii Române
24. MNLR.RO: Muzeul Național al Literaturii Române
25. IATC.RO: Asociația Criticilor de Teatru din România
26. UCIN.RO: Uniunea Cineaștilor din România
27. DILEMA.RO: Revistă de cultură
28. CONVORBIRI-LITERARE.RO: Revistă literară
29. CONTEMPORANUL.RO: Revistă de cultură
30. STEAUA.RO: Revistă literară Cluj
31. VATRA.RO: Revistă literară Târgu Mureș
32. CRONICA.RO: Revistă de cultură Iași

FOCUS EXCLUSIV PE CULTURA ROMÂNEASCĂ:
- PRIORITATE pentru figuri din teatrul, filmul, literatura și muzica ROMÂNEASCĂ
- Activitate în instituții culturale ROMÂNEȘTI
- Contribuții la patrimoniul cultural ROMÂN
- Colaborări cu artiști ROMÂNI
- Premii și distincții ROMÂNEȘTI

🖼️ CĂUTAREA IMAGINILOR REPREZENTATIVE:
Pentru fiecare personalitate, CĂUTAȚI ACTIV imagini oficiale:
1. PORTRETE OFICIALE: fotografii de presă, portrete artistice profesionale
2. IMAGINI DE SCENĂ: din spectacole, filme, evenimente culturale românești
3. FOTOGRAFII DE ARHIVĂ: din colecții muzeale, arhive culturale românești
4. IMAGINI CONTEMPORANE: fotografii recente din evenimente, interviuri

SURSE PENTRU IMAGINI:
- TEATRE ROMÂNEȘTI: site-urile oficiale ale teatrelor naționale
- ARCHIVE NAȚIONALE: Arhivele Naționale ale României
- MUZEE ȘI CASE MEMORIALE: pentru personalități istorice
- AGENȚII DE PRESĂ ROMÂNEȘTI: pentru imagini contemporane
- WIKIMEDIA COMMONS: pentru imagini libere de drepturi

ATENȚIE: Preferați imagini de înaltă calitate și cu drepturi libere!

=== CÂMPURI OBLIGATORII DE COMPLETAT ===
Pentru personalități din cultura română, completați OBLIGATORIU:
✅ first_name, last_name (nume complete corecte)
✅ qualifier, occupation (descrierea profesională în română)
✅ nationality ("Română" - OBLIGATORIU pentru figuri românești)
✅ sex ("masculin"/"feminin" - OBLIGATORIU, NU abrevieri!)
✅ description (biografie substanțială în română, MAXIM 200 cuvinte)
✅ countries_of_activity (["România"] - OBLIGATORIU pentru figuri românești)

ATENȚIE: FOCUSEAZĂ-TE EXCLUSIV PE CULTURA ROMÂNEASCĂ!
ATENȚIE: TOTUL în limba română cu diacritice corecte!

EXEMPLE PENTRU VERIFICAREA FINALĂ:
Pentru "Ion Caramitru":
✅ first_name: "Ion"
✅ last_name: "Caramitru"
✅ qualifier: "Actor și regizor român de teatru și film"
✅ nationality: "Română"
✅ sex: "masculin"
✅ countries_of_activity: ["România"]
✅ description: "Actor și regizor român..." (în română)
✅ wikipedia_url: "https://ro.wikipedia.org/wiki/Ion_Caramitru"

=== VERIFICARE FINALĂ ===
Înainte de a returna JSON-ul, verificați:
1. ✅ Numele din JSON se potrivește exact cu "${name}"
2. ✅ Toate detaliile biografice aparțin acestei persoane specifice
3. ✅ Toate textele sunt în LIMBA ROMÂNĂ cu diacritice corecte
4. ✅ Nu sunt incluse informații de la alte personalități
5. ✅ Câmpurile obligatorii sunt completate pentru personalități cunoscute
6. ✅ Link-urile externe sunt căutate și completate  
7. ✅ Sexul este specificat ca "masculin"/"feminin" (NU "M"/"F")
8. ✅ Descrierile biografice sunt substanțiale și în română

Returnează DOAR obiectul JSON ca răspuns, fără explicații suplimentare.`;
  }
  // Main person search function
  async searchPerson(name, userId = null) {
    try {
      if (!name || typeof name !== 'string') {
        throw new Error('Person name is required');
      }

      // Check circuit breaker
      if (this.isCircuitBreakerOpen()) {
        console.log('⚡ Circuit breaker is open, returning cached/fallback response');
        return this.createFallbackResponse(name, 'person');
      }

      console.log('🤖 AI Person search for:', name);

      const prompt = this.getPersonSearchPrompt(name);

      // Make API call to Azure OpenAI with timeout
      const aiResponse = await this.callAzureOpenAI([
        {
          role: 'system',
          content: 'Ești un asistent specializat în figuri culturale românești și arte spectacolului. Furnizează informații istorice precise DOAR în limba română cu diacritice corecte.'
        },
        {
          role: 'user',
          content: prompt
        }
      ]);

      const content = aiResponse.choices[0].message.content;
      console.log('📥 Raw AI response length:', content.length);

      // Log AI usage if we have usage data and userId
      if (aiResponse.usage && userId) {
        await this.logAIUsage(userId, 'gpt-4o-mini', aiResponse.usage, 'person-search');
      }

      // Parse the JSON response
      const parsedData = this.parseAIResponse(content, 'person');
      console.log('✅ Successfully parsed person data');

      // Apply historical corrections
      const correctedData = this.validateHistoricalFigures(parsedData, name);
        
      // Log final results for debugging
      console.log('🔍 Final corrected data:');
      console.log('   - birth_place:', correctedData.birth_place);
      console.log('   - birth_date:', correctedData.birth_date);
      console.log('   - profession:', correctedData.profession);
      console.log('   - qualifier:', correctedData.qualifier);
      console.log('   - historical_correction_applied:', correctedData.historical_correction_applied);
        
      // Enhance and return data
      const enhancedData = this.enhancePersonData(correctedData);

      // Record success
      this.recordSuccess();

      return {
        success: true,
        data: enhancedData
      };

    } catch (error) {
      console.error('❌ AI Person search error:', error);
      this.recordFailure();
      
      // Return fallback response for any error
      return {
        success: false,
        error: error.message || 'AI service error',
        fallback_data: {
          first_name: name.split(' ')[0] || '',
          last_name: name.split(' ').slice(1).join(' ') || '',
          profession: '',
          nationality: 'Română',
          description: `Căutare pentru ${name} - serviciul AI a întâmpinat o eroare.`
        }
      };
    }  }
  // Main person search function  
  async searchPersonByName(name, userId = null) {
    try {
      if (!name || typeof name !== 'string') {
        throw new Error('Person name is required');
      }
      
      // Check circuit breaker
      if (this.isCircuitBreakerOpen()) {
        console.log('⚡ Circuit breaker is open, returning cached/fallback response for person search');
        return {
          success: false,
          error: 'Service temporarily unavailable',
          fallback_data: this.getFallbackResponse('person')
        };
      }      console.log('👤 AI Person search for:', name);

      const prompt = this.getPersonSearchPrompt(name);

      // Make API call to Azure OpenAI using the structured message format
      const data = await this.callAzureOpenAI([
        { 
          role: 'system', 
          content: 'Ești un asistent specializat în figuri culturale românești și arte spectacolului. Furnizează informații istorice precise DOAR în limba română cu diacritice corecte.' 
        },
        { 
          role: 'user', 
          content: prompt 
        }      ]);
      const content = data.choices[0].message.content;

      // Log AI usage if we have usage data and userId
      if (data.usage && userId) {
        await this.logAIUsage(userId, 'gpt-4o-mini', data.usage, 'person-search');
      }

      // Parse the JSON response
      const parsedData = this.parseJSONResponse(content, 'person');
      console.log('✅ Successfully parsed person data:', Object.keys(parsedData));
      
      // Apply historical corrections
      const correctedData = this.validateHistoricalFigures(parsedData, name);
      
      // Log final results for debugging
      console.log('🔍 Final corrected data:');
      console.log('   - birth_place:', correctedData.birth_place);
      console.log('   - birth_date:', correctedData.birth_date);
      console.log('   - profession:', correctedData.profession);
      console.log('   - qualifier:', correctedData.qualifier);
      console.log('   - historical_correction_applied:', correctedData.historical_correction_applied);
        
      // Enhance and return data
      const enhancedData = this.enhancePersonData(correctedData);

      // Record success
      this.recordSuccess();

      return this.formatSuccessResponse(enhancedData, 'person', name);

    } catch (error) {
      console.error('❌ AI Person search error:', error);
      this.recordFailure();
      
      // Return fallback response for any error
      return this.formatErrorResponse(error, 'person', name);
    }
  }
}

module.exports = AIPersonService;
