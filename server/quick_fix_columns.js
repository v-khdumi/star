const { Pool } = require('pg');

async function quickFix() {
  const pool = new Pool({
    connectionString: 'postgresql://kha_admin:kha2024!@kha-database-server.postgres.database.azure.com:5432/kha?sslmode=require'
  });

  try {
    console.log('Starting column fix...');
    
    // Fix poster_url to TEXT
    await pool.query('ALTER TABLE performing_arts.__production ALTER COLUMN poster_url TYPE TEXT;');
    console.log('Fixed poster_url');
    
    // Fix synopsis to TEXT  
    await pool.query('ALTER TABLE performing_arts.__production ALTER COLUMN synopsis TYPE TEXT;');
    console.log('Fixed synopsis');
    
    // Fix synopsis_en to TEXT
    await pool.query('ALTER TABLE performing_arts.__production ALTER COLUMN synopsis_en TYPE TEXT;');
    console.log('Fixed synopsis_en');
    
    console.log('All fixes applied!');
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

quickFix();
