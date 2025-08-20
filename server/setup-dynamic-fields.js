const { Pool } = require('pg');

async function setupDynamicFields() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://aadmin:Parolamea123%40@kha.postgres.database.azure.com:5432/performing_arts?sslmode=require'
  });

  try {
    console.log('🔧 Setting up dynamic fields system...');
    
    // Create form_fields table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS form_fields (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL,
        field_id VARCHAR(100) NOT NULL,
        label VARCHAR(200) NOT NULL,
        field_type VARCHAR(50) NOT NULL DEFAULT 'text',
        required BOOLEAN DEFAULT FALSE,
        editable BOOLEAN DEFAULT TRUE,
        custom BOOLEAN DEFAULT TRUE,
        options JSONB,
        display_order INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(entity_type, field_id)
      );
    `);
    console.log('✅ form_fields table ready');

    // Create form_field_values table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS form_field_values (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL,
        entity_id INTEGER NOT NULL,
        field_id INTEGER NOT NULL REFERENCES form_fields(id) ON DELETE CASCADE,
        field_value TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(entity_type, entity_id, field_id)
      );
    `);
    console.log('✅ form_field_values table ready');

    // Add some essential dynamic fields if they don't exist
    const defaultFields = [
      { entity: 'person', field_id: 'custom_notes', label: 'Note personalizate', type: 'textarea' },
      { entity: 'person', field_id: 'social_media_links', label: 'Link-uri social media', type: 'text' },
      { entity: 'institution', field_id: 'special_programs', label: 'Programe speciale', type: 'textarea' },
      { entity: 'work', field_id: 'critical_analysis', label: 'Analiză critică', type: 'textarea' },
      { entity: 'production', field_id: 'production_notes', label: 'Note producție', type: 'textarea' }
    ];

    console.log('🚀 Adding default dynamic fields...');
    for (const field of defaultFields) {
      await pool.query(`
        INSERT INTO form_fields (entity_type, field_id, label, field_type, custom, is_active, display_order)
        VALUES ($1, $2, $3, $4, true, true, 10)
        ON CONFLICT (entity_type, field_id) DO NOTHING
      `, [field.entity, field.field_id, field.label, field.type]);
      
      console.log(`✅ Added: ${field.entity}.${field.field_id}`);
    }

    // Verify the setup
    const count = await pool.query('SELECT COUNT(*) as total FROM form_fields');
    console.log(`📊 Total dynamic fields configured: ${count.rows[0].total}`);

    console.log('🎉 Dynamic fields system setup complete!');

  } catch (error) {
    console.error('❌ Setup error:', error.message);
  } finally {
    await pool.end();
  }
}

setupDynamicFields();
