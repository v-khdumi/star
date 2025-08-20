const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'performing_arts2',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password123'
});

async function checkInstitutionSchema() {
  try {
    console.log('🔍 Checking __institution table schema...');
    
    // Get table structure
    const schemaQuery = `
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = '__institution'
      ORDER BY ordinal_position
    `;
    
    const schemaResult = await pool.query(schemaQuery);
    console.log('\n📋 __institution table columns:');
    schemaResult.rows.forEach(col => {
      console.log(`  - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}`);
    });
    
    // Check sample data for types
    console.log('\n🔍 Checking existing institution types...');
    const typesQuery = `
      SELECT DISTINCT type_id, COUNT(*) as count
      FROM __institution 
      WHERE type_id IS NOT NULL 
      GROUP BY type_id
      ORDER BY type_id
    `;
    const typesResult = await pool.query(typesQuery);
    console.log('Types by ID:');
    typesResult.rows.forEach(row => {
      console.log(`  - Type ID ${row.type_id}: ${row.count} institutions`);
    });
    
    // Check if there's a type column as text
    const textTypesQuery = `
      SELECT DISTINCT type, COUNT(*) as count
      FROM __institution 
      WHERE type IS NOT NULL AND type != ''
      GROUP BY type
      ORDER BY type
    `;
    try {
      const textTypesResult = await pool.query(textTypesQuery);
      console.log('Types as text:');
      textTypesResult.rows.forEach(row => {
        console.log(`  - "${row.type}": ${row.count} institutions`);
      });
    } catch (e) {
      console.log('No "type" text column found');
    }
    
    // Check cities
    console.log('\n🔍 Checking existing cities...');
    const citiesQuery = `
      SELECT DISTINCT city, COUNT(*) as count
      FROM __institution 
      WHERE city IS NOT NULL AND city != ''
      GROUP BY city
      ORDER BY city
      LIMIT 20
    `;
    const citiesResult = await pool.query(citiesQuery);
    console.log('Cities:');
    citiesResult.rows.forEach(row => {
      console.log(`  - "${row.city}": ${row.count} institutions`);
    });
    
    // Check countries
    console.log('\n🔍 Checking existing countries...');
    const countriesQuery = `
      SELECT DISTINCT country, COUNT(*) as count
      FROM __institution 
      WHERE country IS NOT NULL AND country != ''
      GROUP BY country
      ORDER BY country
    `;
    const countriesResult = await pool.query(countriesQuery);
    console.log('Countries:');
    countriesResult.rows.forEach(row => {
      console.log(`  - "${row.country}": ${row.count} institutions`);
    });
    
    // Check if __institution_type table exists
    console.log('\n🔍 Checking __institution_type table...');
    const typeTableQuery = `
      SELECT * FROM __institution_type ORDER BY id LIMIT 10
    `;
    try {
      const typeTableResult = await pool.query(typeTableQuery);
      console.log('Institution types table:');
      typeTableResult.rows.forEach(row => {
        console.log(`  - ID ${row.id}: "${row.name}"`);
      });
    } catch (e) {
      console.log('__institution_type table does not exist or is empty');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

checkInstitutionSchema();
