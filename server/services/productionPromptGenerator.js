// Production Prompt Generator - Generează prompt-uri JSON structurate pentru Azure OpenAI
// Asigură consistența în formatarea răspunsurilor pentru toate tab-urile din ProductionForm

class ProductionPromptGenerator {
  // Generează prompt-ul JSON structurat pentru căutarea producțiilor
  generateSearchPrompt(title) {
    return `
Caută și furnizează informații COMPLETE despre spectacolul teatral "${title}" în format JSON strict.

=== INSTRUCȚIUNI CRITICE ===
1. Returnează DOAR un obiect JSON valid, fără text suplimentar
2. TOATE textele EXCLUSIV în LIMBA ROMÂNĂ cu diacritice corecte (ă, â, î, ș, ț)
3. Dacă nu cunoști informația, folosește null sau string gol
4. Căutarea trebuie să acopere TOATE aspectele pentru formularul complet
5. Informațiile trebuie să fie PRECISE despre spectacole românești

=== SCHEMA JSON OBLIGATORIE ===
Returnează un obiect JSON cu următoarea structură EXACTĂ:

{
  "basic_info": {
    "title": "${title}",
    "title_ro": "${title}",
    "title_en": "Titlul în engleză dacă există sau null",
    "original_title": "Titlul original dacă diferit sau null",
    "production_type": "teatru|opera|balet|opereta|musical|dans|concert|film",
    "genre": "Genul spectacolului în română",
    "language": "română|engleză|franceză|etc",
    "premiere_date": "YYYY-MM-DD sau null",
    "closing_date": "YYYY-MM-DD sau null",
    "duration": "Durata în minute sau format 'Xh Ymin'",
    "venue": "Numele teatrului/sălii în română",
    "premiere_venue": "Teatrul unde a avut premiera",
    "premiere_hall": "Sala específică de premieră",
    "city": "Orașul spectacolului",
    "country": "România"
  },
  "description": {
    "synopsis": "Sinopsisul spectacolului în română, MAXIM 400 cuvinte",
    "synopsis_en": "Sinopsisul în engleză sau null",
    "program_notes": "Note de program în română",
    "internal_notes": "Note interne de producție",
    "awards": "Premii și distincții în română"
  },
  "team": {
    "director": "Numele regizorului principal",
    "writer": "Dramaturgul/autorul textului",
    "cast": "Distribuția principală, câte o linie per actor: 'Nume Actor - Rol'",
    "crew": "Echipa artistică și tehnică, câte o linie per persoană: 'Nume - Funcție'",
    "team_members": "Membri echipei în format text liber"
  },
  "media": {
    "poster_url": "URL către afișul oficial sau null",
    "images": ["Array de URL-uri către imagini"],
    "videos": ["Array de URL-uri către trailers/înregistrări"],
    "trailer_url": "URL către trailer principal sau null"
  },
  "external_links": {
    "website": "Site-ul oficial al spectacolului/teatrului",
    "facebook": "Link Facebook",
    "instagram": "Link Instagram", 
    "youtube": "Link YouTube",
    "twitter": "Link Twitter",
    "wikipedia_url": "Link Wikipedia română",
    "imdb_url": "Link IMDb dacă aplicabil"
  },
  "metadata": {
    "is_active": true,
    "search_confidence": "high|medium|low",
    "data_sources": ["surse folosite pentru informații"],
    "last_updated": "ISO date string"
  }
}

=== SURSE PRIORITARE PENTRU CĂUTARE ===
🎭 TEATRE ROMÂNEȘTI MAJORE:
- Teatrul Național București (teatrulnational.ro)
- Teatrul Național Craiova (teatrulnationalcraiova.ro)
- Teatrul Bulandra (teatrulbulandra.ro)
- Teatrul Odeon (teatrulodeon.ro)
- Opera Națională București (operanb.ro)

📰 SURSE MEDIA TEATRALE:
- UNITER.ro - Uniunea Teatrală din România
- Observatorcultural.ro - Critică teatrală
- Scena.ro - Portal specializat teatru
- Revista22.ro - Articole culturale

🖼️ SURSE PENTRU IMAGINI:
- Site-urile oficiale ale teatrelor
- Arhivele teatrale românești
- Colecții fotografice oficiale
- Materiale promoționale teatrale

=== REGULI DE COMPLETARE ===
✅ OBLIGATORII: title, title_ro, production_type, language
✅ IMPORTANTE: director, venue, city, synopsis
✅ OPȚIONALE: toate celelalte câmpuri
✅ FORMATARE: Textele în română cu diacritice corecte
✅ NULL: Folosește null pentru informații necunoscute, nu string-uri goale

Începe căutarea și returnează DOAR obiectul JSON:`;
  }

  // Generează prompt pentru îmbunătățirea datelor existente
  generateEnhancementPrompt(existingData) {
    return `
Îmbunătățește și completează informațiile despre spectacolul "${existingData.title || 'necunoscut'}" în format JSON.

Date existente:
${JSON.stringify(existingData, null, 2)}

=== INSTRUCȚIUNI ===
1. Păstrează informațiile existente corecte
2. Completează câmpurile lipsă sau goale
3. Corectează eventualele erori
4. Returnează DOAR JSON în aceeași structură ca prompt-ul de căutare

Returnează obiectul JSON îmbunătățit:`;
  }

  // Validează răspunsul JSON primit de la AI
  validateResponse(jsonResponse) {
    const errors = [];
    
    if (!jsonResponse || typeof jsonResponse !== 'object') {
      errors.push('Răspunsul nu este un obiect JSON valid');
      return { isValid: false, errors };
    }

    // Validare basic_info
    if (!jsonResponse.basic_info) {
      errors.push('Lipsește secțiunea basic_info');
    } else {
      if (!jsonResponse.basic_info.title) {
        errors.push('Lipsește titlul spectacolului');
      }
      if (!jsonResponse.basic_info.production_type) {
        errors.push('Lipsește tipul producției');
      }
    }

    // Validare structură
    const requiredSections = ['basic_info', 'description', 'team', 'media', 'external_links', 'metadata'];
    for (const section of requiredSections) {
      if (!jsonResponse[section]) {
        errors.push(`Lipsește secțiunea ${section}`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Mapează răspunsul JSON la formatele așteptate de formular
  mapToFormFields(jsonResponse) {
    if (!jsonResponse) return {};

    const basic = jsonResponse.basic_info || {};
    const description = jsonResponse.description || {};
    const team = jsonResponse.team || {};
    const media = jsonResponse.media || {};
    const links = jsonResponse.external_links || {};

    return {
      // Basic Info Tab
      title: basic.title || '',
      title_en: basic.title_en || '',
      original_title: basic.original_title || '',
      production_type: basic.production_type || '',
      premiere_date: basic.premiere_date || '',
      closing_date: basic.closing_date || '',
      venue: basic.venue || '',
      premiere_venue: basic.premiere_venue || '',
      premiere_hall: basic.premiere_hall || '',
      city: basic.city || '',
      country: basic.country || 'România',
      duration: basic.duration || '',
      language: basic.language || '',
      genre: basic.genre || '',

      // Description Tab
      synopsis: description.synopsis || '',
      synopsis_en: description.synopsis_en || '',
      program_notes: description.program_notes || '',
      internal_notes: description.internal_notes || '',
      awards: description.awards || '',

      // Team Tab
      director: team.director || '',
      writer: team.writer || '',
      cast: team.cast || '',
      crew: team.crew || '',
      team_members: team.team_members || '',

      // Gallery Tab
      poster_url: media.poster_url || '',

      // External Links Tab
      website: links.website || '',
      facebook: links.facebook || '',
      instagram: links.instagram || '',
      youtube: links.youtube || '',
      twitter: links.twitter || '',
      wikipedia_url: links.wikipedia_url || '',
      imdb_url: links.imdb_url || '',
      trailer_url: links.trailer_url || '',

      // Metadata
      isActive: jsonResponse.metadata?.is_active !== false
    };
  }

  // Generează date de fallback pentru erori
  generateFallbackData(title) {
    return {
      basic_info: {
        title: title || '',
        title_ro: title || '',
        title_en: null,
        original_title: null,
        production_type: '',
        genre: '',
        language: 'română',
        premiere_date: null,
        closing_date: null,
        duration: '',
        venue: '',
        premiere_venue: '',
        premiere_hall: '',
        city: '',
        country: 'România'
      },
      description: {
        synopsis: `Căutare pentru spectacolul "${title}" - informațiile nu sunt disponibile momentan.`,
        synopsis_en: null,
        program_notes: '',
        internal_notes: '',
        awards: ''
      },
      team: {
        director: '',
        writer: '',
        cast: '',
        crew: '',
        team_members: ''
      },
      media: {
        poster_url: null,
        images: [],
        videos: [],
        trailer_url: null
      },
      external_links: {
        website: '',
        facebook: '',
        instagram: '',
        youtube: '',
        twitter: '',
        wikipedia_url: '',
        imdb_url: ''
      },
      metadata: {
        is_active: true,
        search_confidence: 'low',
        data_sources: ['fallback'],
        last_updated: new Date().toISOString()
      }
    };
  }
}

module.exports = ProductionPromptGenerator;
