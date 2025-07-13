const { Pool } = require('pg');
require('dotenv').config({ path: '../.env' });

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: { rejectUnauthorized: false }
});

async function addMissingColumns() {
    try {
        console.log('🔧 Adding missing columns to __production table...\n');
        
        // List of columns that might be missing from the form
        const columnsToAdd = [
            { name: 'premiere_venue', type: 'VARCHAR(255)', description: 'Teatru premieră' },
            { name: 'premiere_hall', type: 'VARCHAR(255)', description: 'Sala premieră' },
            { name: 'city', type: 'VARCHAR(100)', description: 'Oraș' },
            { name: 'synopsis', type: 'TEXT', description: 'Sinopsis' },
            { name: 'synopsis_en', type: 'TEXT', description: 'Sinopsis în engleză' },
            { name: 'program_notes', type: 'TEXT', description: 'Note de program' },
            { name: 'internal_notes', type: 'TEXT', description: 'Note interne' },
            { name: 'team_members', type: 'TEXT', description: 'Membri echipă' },
            { name: 'writer', type: 'VARCHAR(255)', description: 'Dramaturg/Autor' },
            { name: 'language', type: 'VARCHAR(50)', description: 'Limbă' },
            { name: 'genre', type: 'VARCHAR(100)', description: 'Gen' },
            { name: 'cast', type: 'TEXT', description: 'Distribuție' },
            { name: 'crew', type: 'TEXT', description: 'Echipă tehnică' },
            { name: 'age_restriction', type: 'VARCHAR(10)', description: 'Restricție vârstă' },
            { name: 'website', type: 'VARCHAR(255)', description: 'Website' },
            { name: 'facebook', type: 'VARCHAR(255)', description: 'Facebook' },
            { name: 'instagram', type: 'VARCHAR(255)', description: 'Instagram' },
            { name: 'youtube', type: 'VARCHAR(255)', description: 'YouTube' },
            { name: 'twitter', type: 'VARCHAR(255)', description: 'Twitter' },
            { name: 'production_type', type: 'VARCHAR(50)', description: 'Tip producție' },
            { name: 'closing_date', type: 'VARCHAR(20)', description: 'Data închiderii' },
            { name: 'created_by', type: 'INTEGER', description: 'Creat de utilizatorul' },
            { name: 'updated_at', type: 'TIMESTAMP DEFAULT NOW()', description: 'Data actualizării' }
        ];
        
        // Check which columns already exist
        const existingColumnsResult = await pool.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = '__production'
        `);
        
        const existingColumns = existingColumnsResult.rows.map(row => row.column_name);
        console.log('📋 Existing columns:', existingColumns.length);
        
        // Add missing columns
        for (const column of columnsToAdd) {
            if (!existingColumns.includes(column.name)) {
                try {
                    const alterQuery = `ALTER TABLE "__production" ADD COLUMN ${column.name} ${column.type}`;
                    console.log(`➕ Adding column: ${column.name} (${column.description})`);
                    await pool.query(alterQuery);
                    console.log(`   ✅ Added successfully`);
                } catch (error) {
                    console.log(`   ❌ Error adding ${column.name}: ${error.message}`);
                }
            } else {
                console.log(`✅ Column ${column.name} already exists`);
            }
        }
        
        console.log('\n🔧 Column addition complete!');
        
        // Now check the updated structure
        const updatedColumnsResult = await pool.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = '__production' 
            ORDER BY ordinal_position
        `);
        
        console.log(`\n📋 Updated table structure (${updatedColumnsResult.rows.length} columns):`);
        updatedColumnsResult.rows.forEach(col => {
            console.log(`   - ${col.column_name}: ${col.data_type}`);
        });
        
        console.log('\n✅ Database schema update complete!');
        
    } catch (error) {
        console.error('❌ Error updating schema:', error.message);
    } finally {
        await pool.end();
    }
}

addMissingColumns().catch(console.error);
