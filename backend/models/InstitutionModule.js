// Simple module to debug module exports
const db = require('../database/db');

// Export directly as an object with methods
const Institution = {
  // Test property
  testProperty: "This is a test property",
  
  // Test method
  testMethod: function() {
    return "This is a test method";
  },
  
  // Create institution with actual database schema
  async create(institutionData) {
    console.log('InstitutionModule.create called with data:', JSON.stringify(institutionData, null, 2));
    
    try {
      if (!institutionData.name) {
        throw new Error('Numele instituției este obligatoriu');
      }

      // Build the institution object matching actual database schema
      const dbInstitution = {
        code: institutionData.code || null,
        name: institutionData.name.trim(),
        name_en: institutionData.name_en || null,
        type_id: institutionData.type_id || null,
        county: institutionData.county || null,
        city: institutionData.city || null,
        postal_code: institutionData.postal_code || null,
        address: institutionData.address || null,
        telephone: institutionData.telephone || null,
        fax: institutionData.fax || null,
        email: institutionData.email || null,
        website: institutionData.website || null,
        narrative: institutionData.narrative || institutionData.description || null,
        narrative_en: institutionData.narrative_en || null,
        location: institutionData.location || null
      };
      
      const columns = Object.keys(dbInstitution);
      const values = Object.values(dbInstitution);
      const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
      
      const query = `INSERT INTO __institution (${columns.join(', ')}) VALUES (${placeholders}) RETURNING *`;
      
      const result = await db.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Create institution error:', error);
      throw error;
    }
  }
};

// Export the module
module.exports = Institution;

// Debug logging
console.log('InstitutionModule.js loaded and exported:', Institution);
console.log('InstitutionModule.create:', Institution.create);
console.log('InstitutionModule.testProperty:', Institution.testProperty);
console.log('InstitutionModule.testMethod:', Institution.testMethod);
