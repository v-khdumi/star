const pool = require('./config/database');

async function createRegistrationLinksTable() {
  try {
    console.log('🔧 Creating registration_links table...');
    
    // Drop and recreate with correct INTEGER types
    await pool.query('DROP TABLE IF EXISTS registration_links CASCADE');
    
    await pool.query(`
      CREATE TABLE registration_links (
        id SERIAL PRIMARY KEY,
        token VARCHAR(255) UNIQUE NOT NULL,
        description TEXT,
        role VARCHAR(50) NOT NULL,
        institution_id INTEGER REFERENCES __institution(id),
        expires_at TIMESTAMP NOT NULL,
        max_uses INTEGER DEFAULT 1,
        current_uses INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        created_by INTEGER REFERENCES __users(id),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    console.log('✅ registration_links table created with INTEGER references');
    
  } catch (error) {
    console.error('❌ Error creating registration_links table:', error);
  } finally {
    process.exit(0);
  }
}

createRegistrationLinksTable();
