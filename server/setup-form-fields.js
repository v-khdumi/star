const pool = require('./config/database');

async function setupFormFields() {
  try {
    console.log('🔧 Setting up form_fields table...');

    // Drop existing table if it exists
    await pool.query('DROP TABLE IF EXISTS form_fields');
    console.log('✅ Dropped existing form_fields table');

    // Create form_fields table with correct structure
    const createTableSQL = `
      CREATE TABLE form_fields (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL,
        field_id VARCHAR(100) NOT NULL,
        label VARCHAR(255) NOT NULL,
        field_type VARCHAR(50) NOT NULL DEFAULT 'text',
        required BOOLEAN DEFAULT false,
        editable BOOLEAN DEFAULT true,
        custom BOOLEAN DEFAULT false,
        options TEXT,
        display_order INTEGER DEFAULT 999,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(entity_type, field_id)
      );
    `;

    await pool.query(createTableSQL);
    console.log('✅ Created form_fields table');

    // Create indexes
    await pool.query('CREATE INDEX idx_form_fields_entity ON form_fields(entity_type)');
    await pool.query('CREATE INDEX idx_form_fields_active ON form_fields(is_active)');
    console.log('✅ Created indexes');

    // Insert default fields for persons
    const personFields = [
      { field_id: 'first_name', label: 'Prenume', field_type: 'text', required: true, editable: false, custom: false, display_order: 1 },
      { field_id: 'last_name', label: 'Nume', field_type: 'text', required: true, editable: false, custom: false, display_order: 2 },
      { field_id: 'birth_year', label: 'Anul nașterii', field_type: 'number', required: false, editable: true, custom: false, display_order: 3 },
      { field_id: 'birth_place', label: 'Locul nașterii', field_type: 'text', required: false, editable: true, custom: false, display_order: 4 },
      { field_id: 'death_year', label: 'Anul decesului', field_type: 'number', required: false, editable: true, custom: false, display_order: 5 },
      { field_id: 'biography', label: 'Biografie', field_type: 'textarea', required: false, editable: true, custom: false, display_order: 6 },
      { field_id: 'image_url', label: 'URL imagine', field_type: 'url', required: false, editable: true, custom: false, display_order: 7 }
    ];

    for (const field of personFields) {
      await pool.query(`
        INSERT INTO form_fields (entity_type, field_id, label, field_type, required, editable, custom, display_order)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, ['person', field.field_id, field.label, field.field_type, field.required, field.editable, field.custom, field.display_order]);
    }

    // Insert default fields for works
    const workFields = [
      { field_id: 'title', label: 'Titlu', field_type: 'text', required: true, editable: false, custom: false, display_order: 1 },
      { field_id: 'description', label: 'Descriere', field_type: 'textarea', required: false, editable: true, custom: false, display_order: 2 },
      { field_id: 'genre', label: 'Gen', field_type: 'text', required: false, editable: true, custom: false, display_order: 3 },
      { field_id: 'created_at', label: 'Data creării', field_type: 'date', required: false, editable: true, custom: false, display_order: 4 },
      { field_id: 'image_url', label: 'URL imagine', field_type: 'url', required: false, editable: true, custom: false, display_order: 5 }
    ];

    for (const field of workFields) {
      await pool.query(`
        INSERT INTO form_fields (entity_type, field_id, label, field_type, required, editable, custom, display_order)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, ['work', field.field_id, field.label, field.field_type, field.required, field.editable, field.custom, field.display_order]);
    }

    // Insert default fields for productions
    const productionFields = [
      { field_id: 'title', label: 'Titlu', field_type: 'text', required: true, editable: false, custom: false, display_order: 1 },
      { field_id: 'description', label: 'Descriere', field_type: 'textarea', required: false, editable: true, custom: false, display_order: 2 },
      { field_id: 'premiere_date', label: 'Data premierei', field_type: 'date', required: false, editable: true, custom: false, display_order: 3 },
      { field_id: 'venue', label: 'Locația', field_type: 'text', required: false, editable: true, custom: false, display_order: 4 },
      { field_id: 'director', label: 'Regizor', field_type: 'text', required: false, editable: true, custom: false, display_order: 5 },
      { field_id: 'image_url', label: 'URL imagine', field_type: 'url', required: false, editable: true, custom: false, display_order: 6 }
    ];

    for (const field of productionFields) {
      await pool.query(`
        INSERT INTO form_fields (entity_type, field_id, label, field_type, required, editable, custom, display_order)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, ['production', field.field_id, field.label, field.field_type, field.required, field.editable, field.custom, field.display_order]);
    }

    // Insert default fields for institutions
    const institutionFields = [
      { field_id: 'name', label: 'Nume', field_type: 'text', required: true, editable: false, custom: false, display_order: 1 },
      { field_id: 'description', label: 'Descriere', field_type: 'textarea', required: false, editable: true, custom: false, display_order: 2 },
      { field_id: 'city', label: 'Oraș', field_type: 'text', required: false, editable: true, custom: false, display_order: 3 },
      { field_id: 'county', label: 'Județ', field_type: 'text', required: false, editable: true, custom: false, display_order: 4 },
      { field_id: 'address', label: 'Adresă', field_type: 'text', required: false, editable: true, custom: false, display_order: 5 },
      { field_id: 'telephone', label: 'Telefon', field_type: 'text', required: false, editable: true, custom: false, display_order: 6 },
      { field_id: 'email', label: 'Email', field_type: 'email', required: false, editable: true, custom: false, display_order: 7 },
      { field_id: 'website', label: 'Website', field_type: 'url', required: false, editable: true, custom: false, display_order: 8 }
    ];

    for (const field of institutionFields) {
      await pool.query(`
        INSERT INTO form_fields (entity_type, field_id, label, field_type, required, editable, custom, display_order)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, ['institution', field.field_id, field.label, field.field_type, field.required, field.editable, field.custom, field.display_order]);
    }

    console.log('✅ Inserted default form fields');

    // Verify the data
    const countResult = await pool.query('SELECT entity_type, COUNT(*) as count FROM form_fields GROUP BY entity_type ORDER BY entity_type');
    console.log('📊 Form fields by entity type:');
    countResult.rows.forEach(row => {
      console.log(`   ${row.entity_type}: ${row.count} fields`);
    });

    console.log('🎉 Form fields setup completed successfully!');

  } catch (error) {
    console.error('❌ Error setting up form fields:', error);
  } finally {
    await pool.end();
  }
}

setupFormFields();
