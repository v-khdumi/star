const pool = require('./config/database');

async function createRegistrationLinksTable() {
  try {
    console.log('🗄️ Creating registration_links table in KHA database...');
    
    // Create the main table
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS registration_links (
          id SERIAL PRIMARY KEY,
          token VARCHAR(64) UNIQUE NOT NULL,
          description TEXT NOT NULL,
          institution_id INTEGER REFERENCES __institution(id) ON DELETE CASCADE,
          expires_at TIMESTAMP NULL,
          max_uses INTEGER DEFAULT NULL,
          current_uses INTEGER DEFAULT 0,
          is_active BOOLEAN DEFAULT true,
          created_by INTEGER REFERENCES directus_users(id) ON DELETE CASCADE,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
      );
    `;
    
    await pool.query(createTableSQL);
    console.log('✅ Table registration_links created successfully!');
    
    // Create indexes
    console.log('📍 Creating indexes...');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_registration_links_token ON registration_links(token)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_registration_links_institution ON registration_links(institution_id)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_registration_links_active ON registration_links(is_active)');
    console.log('✅ Indexes created successfully!');
    
    // Add institution_id to directus_users if not exists
    console.log('🔧 Adding institution_id to directus_users...');
    await pool.query('ALTER TABLE directus_users ADD COLUMN IF NOT EXISTS institution_id INTEGER REFERENCES __institution(id) ON DELETE SET NULL');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_directus_users_institution ON directus_users(institution_id)');
    console.log('✅ directus_users updated successfully!');
    
    // Verify the table was created
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'registration_links' 
      ORDER BY ordinal_position
    `);
    
    console.log('📋 Table structure confirmed:');
    result.rows.forEach(col => {
      console.log(`  - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}`);
    });
    
    console.log('');
    console.log('🎉 Registration links table setup completed successfully!');
    console.log('🔗 Admin panel should now work properly for managing registration links.');
    
  } catch (error) {
    console.error('❌ Error creating registration_links table:', error);
    console.error('Full error details:', error.message);
  } finally {
    await pool.end();
  }
}

createRegistrationLinksTable();
