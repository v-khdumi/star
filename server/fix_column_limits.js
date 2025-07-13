const { Pool } = require('pg');

const pool = new Pool({
  connectionString: 'postgresql://kha_admin:kha2024!@kha-database-server.postgres.database.azure.com:5432/kha?sslmode=require'
});

async function fixColumnLimits() {
  try {
    console.log('🔍 Checking and fixing column length limits...\n');
    
    // First, check current column limits
    const result = await pool.query(`
      SELECT column_name, data_type, character_maximum_length 
      FROM information_schema.columns 
      WHERE table_schema = 'performing_arts' 
      AND table_name = '__production' 
      AND data_type = 'character varying'
      AND character_maximum_length IS NOT NULL
      ORDER BY character_maximum_length ASC;
    `);
    
    console.log('Current VARCHAR columns with length limits:');
    console.log('='.repeat(60));
    result.rows.forEach(row => {
      console.log(`${row.column_name.padEnd(25)} | VARCHAR(${row.character_maximum_length})`);
    });
    
    console.log('\n🔧 Fixing columns that are too small...\n');
    
    // Fix poster_url - needs to be TEXT for base64 images
    await pool.query(`
      ALTER TABLE performing_arts.__production 
      ALTER COLUMN poster_url TYPE TEXT;
    `);
    console.log('✅ poster_url changed to TEXT (unlimited length)');
    
    // Fix synopsis columns - should be TEXT for long descriptions
    await pool.query(`
      ALTER TABLE performing_arts.__production 
      ALTER COLUMN synopsis TYPE TEXT;
    `);
    console.log('✅ synopsis changed to TEXT');
    
    await pool.query(`
      ALTER TABLE performing_arts.__production 
      ALTER COLUMN synopsis_en TYPE TEXT;
    `);
    console.log('✅ synopsis_en changed to TEXT');
    
    // Fix program_notes and internal_notes - should be TEXT
    await pool.query(`
      ALTER TABLE performing_arts.__production 
      ALTER COLUMN program_notes TYPE TEXT;
    `);
    console.log('✅ program_notes changed to TEXT');
    
    await pool.query(`
      ALTER TABLE performing_arts.__production 
      ALTER COLUMN internal_notes TYPE TEXT;
    `);
    console.log('✅ internal_notes changed to TEXT');
    
    // Fix other fields that might be too small
    await pool.query(`
      ALTER TABLE performing_arts.__production 
      ALTER COLUMN team_members TYPE TEXT;
    `);
    console.log('✅ team_members changed to TEXT');
    
    await pool.query(`
      ALTER TABLE performing_arts.__production 
      ALTER COLUMN crew TYPE TEXT;
    `);
    console.log('✅ crew changed to TEXT');
    
    // Check the results
    console.log('\n🔍 Verifying changes...\n');
    const newResult = await pool.query(`
      SELECT column_name, data_type, character_maximum_length 
      FROM information_schema.columns 
      WHERE table_schema = 'performing_arts' 
      AND table_name = '__production' 
      AND column_name IN ('poster_url', 'synopsis', 'synopsis_en', 'program_notes', 'internal_notes', 'team_members', 'crew');
    `);
    
    console.log('Updated columns:');
    console.log('='.repeat(60));
    newResult.rows.forEach(row => {
      const length = row.character_maximum_length ? `(${row.character_maximum_length})` : '(unlimited)';
      console.log(`${row.column_name.padEnd(25)} | ${row.data_type.toUpperCase()}${length}`);
    });
    
    await pool.end();
    console.log('\n✅ Column limits fixed successfully!');
  } catch (error) {
    console.error('❌ Error:', error.message);
    await pool.end();
    process.exit(1);
  }
}

fixColumnLimits();
