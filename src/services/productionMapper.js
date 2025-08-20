/**
 * Production data mapper helper
 * Maps data from AI response to form fields for productions
 */

/**
 * Maps production data from API to form fields
 * @param {Object} data - The data from AI service
 * @returns {Object} - Mapped form data
 */
export function mapProductionDataToFormFields(data) {
  if (!data) {
    console.warn('⚠️ No data provided to map');
    return {};
  }
  
  console.log('🎭 Mapping production data to form fields:', data);
  
  // Convert any array fields to string format for form fields
  const castString = Array.isArray(data.cast) 
    ? data.cast.map(item => typeof item === 'object' ? `${item.name}: ${item.role}` : item).join('\n')
    : data.cast || '';
    
  const crewString = Array.isArray(data.team) || Array.isArray(data.crew)
    ? (data.team || data.crew).map(item => typeof item === 'object' ? `${item.name}: ${item.role}` : item).join('\n')
    : data.crew || data.team || '';
  const mappedResult = {
    // Basic Info Tab
    title: data.title || data.name || data.title_ro || '',
    title_en: data.title_en || data.english_title || '',
    original_title: data.originalTitle || data.original_title || '',
    production_type: (() => {
      const typeValue = data.type || data.production_type || '';
      if (!typeValue) return '';
      
      const typeMapping = {
        'teatru': 'teatru', 'theatre': 'teatru', 'theater': 'teatru',
        'operă': 'opera', 'opera': 'opera',
        'balet': 'balet', 'ballet': 'balet',
        'operetă': 'opereta', 'operetta': 'opereta',
        'musical': 'musical',
        'dans': 'dans', 'dance': 'dans',
        'concert': 'concert',
        'film': 'film', 'movie': 'film'
      };
      
      const normalizedType = typeValue.toLowerCase();
      return typeMapping[normalizedType] || typeValue || '';
    })(),
    premiere_date: data.premiere_date || data.premiereDate || data.first_performance || '',
    closing_date: data.closing_date || data.end_date || data.endDate || data.last_performance || '',
    venue: data.venue || data.theater || data.theatre || data.location || '',
    premiere_venue: data.premiere_venue || data.premiereVenue || data.venue || '',
    premiere_hall: data.premiere_hall || data.sala_premierei || data.salaPremierei || data.hall || '',
    city: data.city || data.venue_city || '',
    country: data.country || data.venue_country || 'România',
    
    // Description Tab
    synopsis: data.synopsis || data.description || data.summary || '',
    synopsis_en: data.synopsis_en || data.english_synopsis || '',
    program_notes: data.program_notes || data.programNotes || data.notes || '',
    internal_notes: data.internal_notes || data.internalNotes || '',
    duration: data.duration || 
             (data.durationHours && data.durationMinutes ? 
              `${data.durationHours}h ${data.durationMinutes}min` : '') || '',
    language: data.language || 'română',
    genre: data.genre || (Array.isArray(data.genres) ? data.genres.join(', ') : data.genres) || '',
    
    // Team Tab
    director: data.director || data.regizor || '',
    writer: data.writer || data.dramaturg || data.playwright || data.autor || '',
    cast: castString,
    crew: crewString,
    team_members: data.team_members || crewString || '',
    
    // Media Tab
    poster_url: data.poster_url || data.posterUrl || data.imageUrl || data.image_url || data.image || '',
    awards: data.awards || data.premii || '',
    
    // External Links Tab
    website: data.website || data.website_url || data.websiteUrl || '',    facebook: data.facebook || data.facebook_url || '',
    instagram: data.instagram || data.instagram_url || '',
    twitter: data.twitter || data.twitter_url || '',
    youtube: data.youtube || data.youtube_url || '',
    wikipedia_url: data.wikipedia_url || data.wikipediaUrl || '',
    imdb_url: data.imdb_url || data.imdbUrl || '',
    digital_library_url: data.digital_library_url || '',
    trailer_url: data.trailer_url || data.trailerUrl || '',
      // System fields
    isActive: data.is_active !== undefined ? data.is_active : true
  };

  console.log('🎭 Mapping completed. Result preview:', {
    title: mappedResult.title,
    synopsis: mappedResult.synopsis ? `YES (${mappedResult.synopsis.length} chars)` : 'NO',
    program_notes: mappedResult.program_notes ? `YES (${mappedResult.program_notes.length} chars)` : 'NO',
    awards: mappedResult.awards ? `YES (${mappedResult.awards.length} chars)` : 'NO',
    director: mappedResult.director,
    totalFields: Object.keys(mappedResult).filter(k => mappedResult[k]).length
  });

  return mappedResult;
}

export default mapProductionDataToFormFields;
