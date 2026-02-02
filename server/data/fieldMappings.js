/**
 * Field Mappings - Maps form field labels to database column names
 * This file contains the complete mapping between user-visible form fields
 * and their corresponding database columns for all entity types.
 * 
 * Last updated: 2024
 * Extracted from: PersonForm.new.js, WorkForm.js, ProductionForm.js, InstitutionForm.js
 */

const fieldMappings = {
  // ============================================================================
  // PERSON ENTITY MAPPINGS (__person table - 64 columns)
  // ============================================================================
  person: {
    // Basic identification
    'ID': 'id',
    'Cod': 'code',
    'Nume': 'name',
    'Nume (RO)': 'name_ro',
    'Nume (EN)': 'name_en',
    'Prenume': 'first_name',
    'Nume de familie': 'last_name',
    'Nume complet': 'full_name',
    'Alte nume': 'other_names',
    'Nume de naștere': 'birth_name',
    'Nume de scenă': 'stage_name',
    
    // Dates and places
    'Date': 'dates',
    'Data nașterii': 'birth_date',
    'Data decesului': 'death_date',
    'An naștere': 'birth_year',
    'An deces': 'death_year',
    'Loc naștere': 'birth_place',
    'Loc deces': 'death_place',
    
    // Professional info
    'Calificativ': 'qualifier',
    'Calificare': 'qualification',
    'Profesie': 'profession',
    'Specializare': 'specialization',
    'Rol': 'role',
    'Rol distribuție': 'cast_role',
    
    // Personal info
    'Sex': 'sex',
    'Gen': 'gender',
    'Naționalitate': 'nationality',
    'ID Țară': 'country_id',
    'Țări de activitate': 'countries_of_activity',
    
    // Biographies and descriptions
    'Biografie': 'biography',
    'Biografie (RO)': 'biography_ro',
    'Biografie (EN)': 'biography_en',
    'Biografie scurtă': 'short_biography',
    'Descriere': 'description',
    'Descriere (EN)': 'description_en',
    'Note': 'notes',
    'Note (RO)': 'notes_ro',
    'Note (EN)': 'notes_en',
    'Note interne': 'internal_notes',
    
    // Career details
    'Premii': 'awards',
    'Educație': 'education',
    'Momente importante din carieră': 'career_highlights',
    'Realizări': 'achievements',
    'Bibliografie': 'bibliography',
    'Stil artistic': 'artistic_style',
    'Influențe': 'influences',
    
    // Media
    'URL Imagine': 'image_url',
    
    // External links
    'URL Wikipedia': 'wikipedia_url',
    'URL IMDb': 'imdb_url',
    'URL Cinemagia': 'cinemagia_url',
    'URL Bibliotecă Digitală': 'digital_library_url',
    'Website': 'website',
    'Facebook': 'facebook',
    'Instagram': 'instagram',
    'Twitter': 'twitter',
    
    // System fields
    'Actor': 'actor',
    'ID Instituție': 'institution_id',
    'ID Ultima editare utilizator': 'last_edit_user_id',
    'Data ultimei editări': 'last_edit_date',
    'Slug': 'slug',
    'Status': 'status',
    'Creat la': 'created_at',
    'Actualizat la': 'updated_at'
  },

  // ============================================================================
  // WORK ENTITY MAPPINGS (__work table - 58 columns)
  // ============================================================================
  work: {
    // Basic info
    'Nume (RO)': 'name_ro',
    'Nume original': 'name_original',
    'Nume (EN)': 'name_en',
    'Titlu': 'title',
    'Titlu (RO)': 'title_ro',
    'Titlu (EN)': 'title_en',
    'Titlu original': 'original_title',
    'Autor': 'author',
    'Traducător': 'translator',
    'ID Categorie': 'category_id',
    'ID Țară': 'country_id',
    'Gen': 'genre',
    'Tip': 'type',
    'Limbă': 'language',
    'Limbă originală': 'original_language',
    
    // Publication info
    'An publicare': 'publication_year',
    'Loc publicare': 'publication_place',
    'Editor': 'publisher',
    'ISBN': 'isbn',
    'Ediție': 'edition',
    'An scris': 'year_written',
    'An premieră': 'premiere_year',
    'Data primei reprezentații': 'first_performed_date',
    'An': 'year',
    
    // Structure details
    'Număr acte': 'acts_count',
    'Număr de acte': 'number_of_acts',
    'Acte': 'acts',
    'Personaje': 'characters',
    'Teme': 'themes',
    
    // Location
    'Țară': 'country',
    
    // Content
    'Descriere': 'description',
    'Descriere (EN)': 'description_en',
    'Descriere (RO)': 'description_ro',
    'Descriere scurtă': 'short_desc',
    'Descriere scurtă (EN)': 'short_desc_en',
    'Sinopsis': 'synopsis',
    'Sinopsis (RO)': 'synopsis_ro',
    'Sinopsis (EN)': 'synopsis_en',
    'Note program': 'program_notes',
    'Note (RO)': 'notes_ro',
    'Note (EN)': 'notes_en',
    
    // Analysis
    'Context istoric': 'historical_context',
    'Analiză literară': 'literary_analysis',
    'Analiză critică': 'critical_analysis',
    
    // Additional
    'Premii': 'awards',
    'Adaptări': 'adaptations',
    'Bibliografie': 'bibliography',
    
    // System fields
    'Cod': 'code',
    'Slug': 'slug',
    'URL Imagine': 'image_url',
    'Imagine': 'image',
    'Activ': 'is_active',
    'Este traducere': 'is_translation',
    'ID Instituție': 'institution_id',
    'Data ultimei editări': 'last_edit_date',
    'ID Ultima editare utilizator': 'last_edit_user_id',
    'Creat la': 'created_at',
    'Actualizat la': 'updated_at',
    'Status': 'status',
    'Note interne': 'internal_notes',
    
    // External links
    'URL Wikipedia': 'wikipedia_url',
    'URL IMDb': 'imdb_url',
    'URL Goodreads': 'goodreads_url',
    'URL Google Books': 'google_books_url',
    'URL Website': 'website_url',
    'URL Academia': 'academia_url',
    'URL JSTOR': 'jstor_url',
    'URL YouTube': 'youtube_url',
    'URL Podcast': 'podcast_url'
  },

  // ============================================================================
  // PRODUCTION ENTITY MAPPINGS (__production table - 103 columns)
  // ============================================================================
  production: {
    // Basic identification
    'ID': 'id',
    'Titlu': 'title',
    'Titlu (RO)': 'title_ro',
    'Titlu (EN)': 'title_en',
    'Nume original': 'name_original',
    'Subtitlu': 'subtitle',
    
    // Descriptions
    'Descriere': 'description',
    'Descriere (RO)': 'description_ro',
    'Descriere (EN)': 'description_en',
    'Sinopsis': 'synopsis',
    'Sinopsis (RO)': 'synopsis_ro',
    'Sinopsis (EN)': 'synopsis_en',
    'Note program': 'program_notes',
    'Note interne': 'internal_notes',
    
    // Dates and venues
    'Data premierei': 'premiere_date',
    'An premieră': 'premiere_year',
    'Data închiderii': 'closing_date',
    'Locație': 'venue',
    'Locație premieră': 'premiere_venue',
    'Sală premieră': 'premiere_hall',
    'Oraș': 'city',
    'Țară': 'country',
    
    // Production details
    'Tip producție': 'production_type',
    'Gen': 'genre',
    'Durată': 'duration',
    'Limbă': 'language',
    'Restricție vârstă': 'age_restriction',
    'Sezon': 'season',
    'Număr reprezentații': 'performances_count',
    'Total reprezentații': 'total_performances',
    
    // Creative team
    'Regizor': 'director',
    'Compozitor muzică': 'music_composer',
    'Coregraf': 'choreographer',
    'Scenograf': 'scenographer',
    'Designer costume': 'costume_designer',
    'Designer lumini': 'lighting_designer',
    'Designer sunet': 'sound_designer',
    'Regizor asistent': 'assistant_director',
    'Dramaturg': 'dramaturg',
    'Designer video': 'video_designer',
    'Producător': 'producer',
    'Producător executiv': 'executive_producer',
    'Membri echipă': 'team_members',
    'Distribuție': 'cast',
    
    // Analysis and awards
    'Premii': 'awards',
    'Context istoric': 'historical_context',
    'Analiză critică': 'critical_analysis',
    'Note producție': 'production_notes',
    'Bibliografie': 'bibliography',
    
    // Web presence
    'Website': 'website',
    'Facebook': 'facebook',
    'Instagram': 'instagram',
    'YouTube': 'youtube',
    'URL Wikipedia': 'wikipedia_url',
    'URL IMDb': 'imdb_url',
    'URL Trailer': 'trailer_url',
    
    // Media
    'URL Poster': 'poster_url',
    'URL Imagine': 'image_url',
    'Imagine': 'image',
    
    // System fields
    'ID Instituție': 'institution_id',
    'Slug': 'slug',
    'Status': 'status',
    'Creat la': 'created_at',
    'Actualizat la': 'updated_at',
    'Creat de': 'created_by',
    'Actualizat de': 'updated_by',
    'Activ': 'is_active',
    
    // Work relationship
    'ID Operă': 'work_id',
    'Opere': 'works',
    
    // Production version
    'Adaptare': 'adaptation',
    'Traducere': 'translation',
    'Versiune': 'version',
    
    // Business details
    'Companie producție': 'production_company',
    'Informații financiare': 'financial_info',
    'Sponsori': 'sponsors',
    'Buget': 'budget',
    'Informații bilete': 'ticket_info',
    
    // Technical details
    'Caracteristici accesibilitate': 'accessibility_features',
    'Cerințe tehnice': 'technical_requirements',
    'Dimensiuni scenă': 'stage_dimensions',
    
    // Tour information
    'Date turneu': 'tour_dates',
    'Locații turneu': 'tour_venues',
    
    // Collaborations and events
    'Colaborări': 'collaborations',
    'Festivaluri': 'festivals',
    
    // Media and documentation
    'Acoperire media': 'media_coverage',
    'URL Recenzii': 'reviews_url',
    'URL Înregistrare video': 'video_recording_url',
    'URL Înregistrare audio': 'audio_recording_url',
    'Scenariu disponibil': 'script_available',
    'URL Schițe costume': 'costume_sketches_url',
    'URL Design scenă': 'set_design_url',
    'Note repetiții': 'rehearsal_notes',
    
    // Reception and impact
    'Recepție premieră': 'premiere_reception',
    'Demografice public': 'audience_demographics',
    'Programe educaționale': 'educational_programs',
    'Discuții post-spectacol': 'post_show_discussions',
    'Impact social': 'social_impact',
    'Caracteristici inovare': 'innovation_features',
    'Eforturi digitalizare': 'digitalization_efforts',
    'Materiale arhivă': 'archive_materials'
  },

  // ============================================================================
  // INSTITUTION ENTITY MAPPINGS (__institution table - 69 columns)
  // ============================================================================
  institution: {
    // Basic identification
    'ID': 'id',
    'Cod': 'code',
    'Nume': 'name',
    'Nume (RO)': 'name_ro',
    'Nume (EN)': 'name_en',
    'Nume complet': 'full_name',
    'Nume scurt': 'short_name',
    'Acronim': 'acronym',
    
    // Type and classification
    'Tip': 'type',
    'Tip instituție': 'institution_type',
    'Categorie': 'category',
    'Este public': 'is_public',
    
    // Dates and status
    'An înființare': 'founded_year',
    'An fondare': 'founding_year',
    'Data fondării': 'founding_date',
    'An închidere': 'closure_year',
    'Activ': 'is_active',
    
    // Location
    'Adresă': 'address',
    'Oraș': 'city',
    'Județ': 'county',
    'Regiune': 'region',
    'Țară': 'country',
    'Cod poștal': 'postal_code',
    'Locație': 'location',
    
    // Contact information
    'Telefon': 'phone',
    'Telefon (alt)': 'telephone',
    'Fax': 'fax',
    'Email': 'email',
    'Persoană contact': 'contact_person',
    
    // Web presence
    'Website': 'website',
    'URL Website': 'website_url',
    'Facebook': 'facebook',
    'Instagram': 'instagram',
    'Twitter': 'twitter',
    'YouTube': 'youtube',
    'Social Media': 'social_media',
    'URL Wikipedia': 'wikipedia_url',
    
    // Descriptions
    'Descriere': 'description',
    'Descriere (RO)': 'description_ro',
    'Descriere (EN)': 'description_en',
    'Narativ': 'narrative',
    'Narativ (EN)': 'narrative_en',
    'Misiune': 'mission',
    'Viziune': 'vision',
    'Istorie': 'history',
    
    // Media
    'URL Imagine': 'image_url',
    'Imagine': 'image',
    
    // Facilities and structure
    'Capacitate': 'capacity',
    'Număr locuri': 'number_of_seats',
    'Acreditare': 'accreditation',
    'Director': 'director',
    'ID Instituție părinte': 'parent_institution_id',
    
    // Activities
    'Producții notabile': 'notable_productions',
    'Activități': 'activities',
    'Realizări': 'achievements',
    'Programe speciale': 'special_programs',
    'Premii': 'awards',
    
    // Documentation
    'Note (RO)': 'notes_ro',
    'Note (EN)': 'notes_en',
    'Note interne': 'internal_notes',
    
    // System fields
    'Slug': 'slug',
    'Status': 'status',
    'Creat la': 'created_at',
    'Actualizat la': 'updated_at',
    'Creat de': 'created_by',
    'Actualizat de': 'updated_by'
  }
};

module.exports = fieldMappings;
