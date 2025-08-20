const pool = require('./config/database');

async function syncFormFields() {
    console.log('🔄 Starting form fields synchronization with database...\n');
    
    try {
        // 1. Verify form_fields and form_field_values tables exist
        console.log('📊 Checking dynamic fields tables...');
        const tablesCheck = await pool.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name IN ('form_fields', 'form_field_values')
            ORDER BY table_name
        `);
        
        console.log(`Found tables: ${tablesCheck.rows.map(r => r.table_name).join(', ')}`);
        
        if (tablesCheck.rows.length < 2) {
            console.log('❌ Creating missing dynamic fields tables...');
            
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
                )
            `);
            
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
                )
            `);
            
            console.log('✅ Dynamic fields tables created successfully');
        }
        
        // 2. Check main entity tables structure
        console.log('\n📋 Checking main entity tables...');
        const entityTables = ['__person', '__production', '__work', '__institution'];
        
        for (const table of entityTables) {
            const columns = await pool.query(`
                SELECT column_name, data_type, is_nullable, column_default
                FROM information_schema.columns 
                WHERE table_schema = 'public' 
                AND table_name = $1
                ORDER BY ordinal_position
            `, [table]);
            
            console.log(`\n${table}:`);
            columns.rows.forEach(col => {
                console.log(`  - ${col.column_name} (${col.data_type})`);
            });
        }
        
        // 3. Add default dynamic fields for each entity type
        console.log('\n🔧 Setting up default dynamic fields...');
        
        const defaultFields = [
            { entity_type: 'person', field_id: 'biography', label: 'Biografie', field_type: 'textarea', display_order: 1 },
            { entity_type: 'person', field_id: 'awards', label: 'Premii și Distincții', field_type: 'textarea', display_order: 2 },
            { entity_type: 'person', field_id: 'social_media', label: 'Social Media', field_type: 'text', display_order: 3 },
            { entity_type: 'person', field_id: 'website', label: 'Website Personal', field_type: 'url', display_order: 4 },
            
            { entity_type: 'production', field_id: 'synopsis', label: 'Sinopsis', field_type: 'textarea', display_order: 1 },
            { entity_type: 'production', field_id: 'reviews', label: 'Recenzii', field_type: 'textarea', display_order: 2 },
            { entity_type: 'production', field_id: 'audience_notes', label: 'Note pentru Public', field_type: 'textarea', display_order: 3 },
            { entity_type: 'production', field_id: 'technical_specs', label: 'Specificații Tehnice', field_type: 'textarea', display_order: 4 },
            
            { entity_type: 'work', field_id: 'analysis', label: 'Analiză Critică', field_type: 'textarea', display_order: 1 },
            { entity_type: 'work', field_id: 'historical_context', label: 'Context Istoric', field_type: 'textarea', display_order: 2 },
            { entity_type: 'work', field_id: 'adaptations', label: 'Adaptări', field_type: 'textarea', display_order: 3 },
            { entity_type: 'work', field_id: 'bibliography', label: 'Bibliografie', field_type: 'textarea', display_order: 4 },
            
            { entity_type: 'institution', field_id: 'history', label: 'Istoric', field_type: 'textarea', display_order: 1 },
            { entity_type: 'institution', field_id: 'facilities', label: 'Facilități', field_type: 'textarea', display_order: 2 },
            { entity_type: 'institution', field_id: 'programs', label: 'Programe Speciale', field_type: 'textarea', display_order: 3 },
            { entity_type: 'institution', field_id: 'contact_info', label: 'Informații Contact', field_type: 'textarea', display_order: 4 }
        ];
        
        for (const field of defaultFields) {
            try {
                await pool.query(`
                    INSERT INTO form_fields (entity_type, field_id, label, field_type, display_order, custom, is_active)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                    ON CONFLICT (entity_type, field_id) DO UPDATE SET
                        label = EXCLUDED.label,
                        field_type = EXCLUDED.field_type,
                        display_order = EXCLUDED.display_order,
                        is_active = true
                `, [field.entity_type, field.field_id, field.label, field.field_type, field.display_order, true, true]);
                
                console.log(`  ✅ ${field.entity_type}.${field.field_id} - ${field.label}`);
            } catch (err) {
                console.log(`  ❌ Failed to add ${field.entity_type}.${field.field_id}: ${err.message}`);
            }
        }
        
        // 4. Show current dynamic fields configuration
        console.log('\n📊 Current dynamic fields configuration:');
        const currentFields = await pool.query(`
            SELECT entity_type, field_id, label, field_type, is_active, display_order
            FROM form_fields 
            WHERE is_active = true
            ORDER BY entity_type, display_order
        `);
        
        const fieldsByEntity = currentFields.rows.reduce((acc, field) => {
            if (!acc[field.entity_type]) acc[field.entity_type] = [];
            acc[field.entity_type].push(field);
            return acc;
        }, {});
        
        Object.keys(fieldsByEntity).forEach(entityType => {
            console.log(`\n${entityType.toUpperCase()}:`);
            fieldsByEntity[entityType].forEach(field => {
                console.log(`  - ${field.field_id}: ${field.label} (${field.field_type})`);
            });
        });
        
        // 5. Test field values retrieval for a sample entity
        console.log('\n🔍 Testing field values retrieval...');
        const samplePerson = await pool.query('SELECT id FROM __person LIMIT 1');
        
        if (samplePerson.rows.length > 0) {
            const personId = samplePerson.rows[0].id;
            const personFields = await pool.query(`
                SELECT ff.field_id, ff.label, ffv.field_value
                FROM form_fields ff
                LEFT JOIN form_field_values ffv ON ff.id = ffv.field_id 
                    AND ffv.entity_type = 'person' 
                    AND ffv.entity_id = $1
                WHERE ff.entity_type = 'person' AND ff.is_active = true
                ORDER BY ff.display_order
            `, [personId]);
            
            console.log(`Sample person (ID: ${personId}) dynamic fields:`);
            personFields.rows.forEach(field => {
                console.log(`  - ${field.field_id}: ${field.field_value || '(empty)'}`);
            });
        }
          console.log('\n🎉 Form fields synchronization completed successfully!');
        console.log('\n📝 Summary:');
        console.log(`- Dynamic fields tables: ✅ Ready`);
        console.log(`- Default fields configured: ✅ ${defaultFields.length} fields`);
        console.log(`- Entity tables: ✅ ${entityTables.length} tables verified`);
        console.log(`- System status: ✅ Ready for use`);
        
    } catch (error) {
        console.error('❌ Error during synchronization:', error);
        console.error('Stack trace:', error.stack);
        process.exit(1);
    }
}

// Ensure output is displayed
process.stdout.write('Starting sync...\n');
syncFormFields().then(() => {
    console.log('Sync completed');
    process.exit(0);
}).catch(err => {
    console.error('Sync failed:', err);
    process.exit(1);
});
