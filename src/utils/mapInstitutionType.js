// Enhanced implementation for the institution form type mapping function

/**
 * Maps institution type text to a numeric ID for use in the form dropdown
 * Enhanced version with better matching logic to handle various formats
 * 
 * @param {string} typeText - The text description of the institution type
 * @return {string} - The numeric ID as a string, or '1' (Teatru) as default
 */
const mapTypeToId = (typeText) => {
  const typeMapping = {
    // 1: Teatru
    'teatru': '1',
    'teatrul': '1', 
    'teatrul național': '1',
    'teatru național': '1',
    'teatru national': '1',
    'teatrul national': '1',
    'teatru dramatic': '1',
    'teatrul dramatic': '1',
    'teatrul municipal': '1',
    'teatru municipal': '1',
    'teatrul de stat': '1',
    'teatru de stat': '1',
    'teatrul de comedie': '1',
    'teatru de comedie': '1',
    'companie de teatru': '1',
    
    // 2: Operă
    'operă': '2',
    'opera': '2',
    'operă națională': '2',
    'opera națională': '2',
    'opera nationala': '2',
    'teatru de operă': '2',
    'teatru de opera': '2',
    'teatrul de operă': '2',
    'teatrul de opera': '2',
    'teatrul muzical': '2',
    'teatru muzical': '2',
    'opera și balet': '2',
    'opera si balet': '2',
    
    // 3: Filarmonică
    'filarmonică': '3',
    'filarmonica': '3',
    'filarmonica națională': '3',
    'filarmonica nationala': '3',
    'orchestra': '3',
    'orchestra simfonică': '3',
    'orchestra simfonica': '3',
    'filarmonicii': '3',
    'societate filarmonică': '3',
    'societatea filarmonică': '3',
    
    // 4: Universitate
    'universitate': '4',
    'universitară': '4',
    'universitar': '4',
    'universitatea': '4',
    'facultate': '4',
    'facultatea': '4',
    'academia': '4',
    'academie': '4',
    'institut': '4',
    'instituție de învățământ superior': '4',
    'institutie de invatamant superior': '4',
    
    // 5: Școală
    'școală': '5',
    'scoala': '5',
    'școală de teatru': '5',
    'scoala de teatru': '5',
    'liceu': '5',
    'liceul': '5',
    'colegiu': '5',
    'colegiul': '5',
    'gimnaziu': '5',
    'gimnaziul': '5',
    'școală populară': '5',
    'scoala populara': '5',
    
    // 6: Conservator
    'conservator': '6',
    'conservatorul': '6',
    'conservator de muzică': '6',
    'conservatorul de muzica': '6',
    
    // 7: Centru Cultural
    'centru cultural': '7',
    'centrul cultural': '7',
    'casa de cultură': '7',
    'casa culturii': '7',
    'centru municipal': '7',
    'centru de cultură': '7',
    'centrul de cultură': '7',
    'instituție culturală': '7',
    'institutie culturala': '7',
    'așezământ cultural': '7',
    'asezamant cultural': '7',
    
    // 8: Muzeu
    'muzeu': '8',
    'muzeul': '8',
    'muzeu național': '8',
    'muzeul national': '8',
    'muzeu de artă': '8',
    'muzeul de artă': '8',
    'muzeu de arta': '8',
    'muzeul de arta': '8',
    'galerie': '8',
    'galeria': '8',
    'pinacotecă': '8',
    'pinacoteca': '8',
    
    // 9: Altele
    'altele': '9',
    'alte': '9',
    'companie': '9',
    'fundație': '9',
    'fundatia': '9',
    'asociație': '9',
    'asociatia': '9',
    'organizație': '9',
    'organizatia': '9',
    'trupă': '9',
    'trupa': '9',
    'studio': '9'
  };
  
  // Handle case and whitespace variations
  const normalizedType = (typeText || '').toLowerCase().trim();
  
  // No type provided, return default value
  if (!normalizedType) {
    console.log('⚠️ No institution type provided, defaulting to "1" (Teatru)');
    return '1';
  }
  
  console.log(`🔍 Mapping institution type: "${normalizedType}"`);
  
  // First try exact match
  if (typeMapping[normalizedType]) {
    console.log(`✅ Found exact match for "${normalizedType}": ${typeMapping[normalizedType]}`);
    return typeMapping[normalizedType];
  }
  
  // Try word-level matching - look for each word in our type text
  const words = normalizedType.split(/\s+/);
  for (const word of words) {
    if (word.length > 3 && typeMapping[word]) {
      console.log(`✅ Found word match "${word}" in "${normalizedType}": ${typeMapping[word]}`);
      return typeMapping[word];
    }
  }
  
  // Then try partial match - check if any key is contained in our text
  for (const [key, value] of Object.entries(typeMapping)) {
    if (key.length > 3 && normalizedType.includes(key)) {
      console.log(`✅ Found partial match for "${normalizedType}" with key "${key}": ${value}`);
      return value;
    }
  }
  
  // Try matching the other way - check if our text contains any key
  for (const [key, value] of Object.entries(typeMapping)) {
    if (key.length > 4 && key.includes(normalizedType)) {
      console.log(`✅ Found reverse partial match for "${normalizedType}" in key "${key}": ${value}`);
      return value;
    }
  }
  
  // Generic keyword matching for common institution types
  if (normalizedType.includes('naț') || normalizedType.includes('nat') || normalizedType.includes('national')) {
    console.log('✅ Found "national" keyword, likely a theater');
    return '1'; // National institutions are often theaters
  }
  
  // Default to '1' (Teatru) if not found
  console.log(`⚠️ No match found for institution type: "${typeText}", defaulting to "Teatru" (1)`);
  return '1';
};

// Export the function for use in InstitutionForm.js
module.exports = mapTypeToId;
