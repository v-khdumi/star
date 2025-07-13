// Enhanced mapping function for institutions
  _mapInstitutionDataToFormFields(data) {
    console.log('🔄 _mapInstitutionDataToFormFields - Raw AI data:', 
                Object.keys(data).length > 0 ? 'Data received' : 'Empty data');
    
    // Log specific fields for debugging
    if (data) {
      console.log('🔎 Key fields from AI response:');
      console.log('- name:', data.name);
      console.log('- name_en:', data.name_en);
      console.log('- short_name:', data.short_name || data.shortName);
      console.log('- type:', data.type);
      console.log('- address:', typeof data.address === 'object' ? 'object with fields' : data.address);
      console.log('- contact:', typeof data.contact === 'object' ? 'object with fields' : 'not an object');
    }
    
    // Enhanced mapping with better fallback values and normalization
    const mappedData = {
      name: data.name || data.institution_name || '',
      name_en: data.name_en || data.nameEn || data.name_english || data.english_name || '',
      short_name: data.short_name || data.shortName || data.abbreviation || data.acronym || '',
      type: data.type || data.institution_type || data.category || '',
      founded_year: data.founded_year || data.foundedYear || data.established || data.founded || '',
      closed_year: data.closed_year || data.closedYear || data.dissolved || data.ended || '',
      
      // Process address fields - handle both nested and flat structures
      address: data.address?.street || 
               (typeof data.address === 'string' ? data.address : '') || 
               data.street || '',
      city: data.address?.city || data.city || '',
      county: data.address?.county || data.county || data.state || data.region || '',
      country: data.address?.country || data.country || 'România',
      postal_code: data.address?.postalCode || data.postal_code || data.postalCode || data.zip_code || '',
      
      // Process contact fields - handle both nested and flat structures
      phone: data.contact?.phone || data.phone || data.telephone || data.tel || '',
      email: data.contact?.email || data.email || data.mail || '',
      
      // Description and content fields with multiple fallbacks
      description: data.description || data.about || data.overview || data.summary || '',
      description_en: data.description_en || data.descriptionEn || data.english_description || '',
      mission: data.mission || data.mission_statement || '',
      vision: data.vision || data.vision_statement || '',
      history: data.history || data.historical_background || data.background || '',
      
      // Image fields
      image_url: data.image_url || data.imageUrl || data.image || data.logo || '',
      logo: data.logo || data.logoUrl || data.logo_url || '',
      
      // Status field with comprehensive fallback logic
      isActive: data.is_active !== undefined ? data.is_active : 
               data.active !== undefined ? data.active : 
               data.status === 'active' ? true : 
               data.status === 'closed' ? false : true,
      
      // External links with normalized naming
      website: data.website_url || data.websiteUrl || data.website || data.contact?.website || data.official_website || '',
      facebook: data.facebook_url || data.facebookUrl || data.facebook || '',
      instagram: data.instagram_url || data.instagramUrl || data.instagram || '',
      twitter: data.twitter_url || data.twitterUrl || data.twitter || '',
      youtube: data.youtube_url || data.youtubeUrl || data.youtube || '',
      wikipedia_url: data.wikipedia_url || data.wikipediaUrl || data.wikipedia || '',
      
      // Additional fields
      other_url: data.other_url || data.otherUrl || ''
    };
    
    // Log the mapped fields
    console.log('✅ Mapped institution data fields:');
    console.log('- name:', mappedData.name);
    console.log('- name_en:', mappedData.name_en);
    console.log('- short_name:', mappedData.short_name);
    console.log('- type:', mappedData.type);
    console.log('- country:', mappedData.country);
    console.log('- phone:', mappedData.phone);
    
    return mappedData;
  }
