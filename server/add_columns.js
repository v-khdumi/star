const pool = require('./config/database');

const columnsToAdd = [
    { name: 'synopsis_en', type: 'TEXT' },
    { name: 'premiere_venue', type: 'VARCHAR(255)' },
    { name: 'premiere_hall', type: 'VARCHAR(255)' },
    { name: 'cast', type: 'TEXT' },
    { name: 'crew', type: 'TEXT' },
    { name: 'writer', type: 'VARCHAR(255)' },
    { name: 'language', type: 'VARCHAR(50)' },
    { name: 'genre', type: 'VARCHAR(100)' },
    { name: 'age_restriction', type: 'VARCHAR(10)' },
    { name: 'website', type: 'VARCHAR(255)' },
    { name: 'facebook', type: 'VARCHAR(255)' },
    { name: 'instagram', type: 'VARCHAR(255)' },
    { name: 'youtube', type: 'VARCHAR(255)' },
    { name: 'twitter', type: 'VARCHAR(255)' },
    { name: 'production_type', type: 'VARCHAR(50)' },
    { name: 'closing_date', type: 'VARCHAR(20)' },
    { name: 'program_notes', type: 'TEXT' },
    { name: 'internal_notes', type: 'TEXT' },
    { name: 'team_members', type: 'TEXT' },
    { name: 'created_by', type: 'INTEGER' },
    { name: 'updated_at', type: 'TIMESTAMP DEFAULT NOW()' }
];

async function addColumns() {
    console.log('🔧 Adding missing columns to __production table...');
    
    for (const column of columnsToAdd) {
        try {
            await pool.query(`ALTER TABLE __production ADD COLUMN ${column.name} ${column.type}`);
            console.log(`✅ Added: ${column.name}`);
        } catch (error) {
            if (error.message.includes('already exists')) {
                console.log(`⚠️ Exists: ${column.name}`);
            } else {
                console.log(`❌ Error adding ${column.name}: ${error.message}`);
            }
        }
    }
    
    console.log('🎯 Column addition complete!');
    await pool.end();
}

addColumns().catch(console.error);
