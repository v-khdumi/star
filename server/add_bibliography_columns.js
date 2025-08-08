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

async function addBibliographyColumns() {
    try {
        console.log('📚 Adding bibliography columns to all main tables...\n');
        
        // List of tables and their bibliography column descriptions
        const tablesToUpdate = [
            { 
                table: '__person', 
                description: 'Bibliografie pentru persoană' 
            },
            { 
                table: '__work', 
                description: 'Bibliografie pentru lucrare' 
            },
            { 
                table: '__production', 
                description: 'Bibliografie pentru spectacol' 
            }
        ];
        
        for (const tableInfo of tablesToUpdate) {
            console.log(`📋 Checking table: ${tableInfo.table}`);
            
            // Check if bibliography column already exists
            const existingColumnsResult = await pool.query(`
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name = $1 AND column_name = 'bibliography'
            `, [tableInfo.table]);
            
            if (existingColumnsResult.rows.length === 0) {
                try {
                    const alterQuery = `ALTER TABLE ${tableInfo.table} ADD COLUMN bibliography TEXT`;
                    console.log(`➕ Adding bibliography column to ${tableInfo.table}...`);
                    await pool.query(alterQuery);
                    console.log(`   ✅ Added successfully - ${tableInfo.description}`);
                } catch (error) {
                    console.log(`   ❌ Error adding bibliography to ${tableInfo.table}: ${error.message}`);
                }
            } else {
                console.log(`✅ Bibliography column already exists in ${tableInfo.table}`);
            }
        }
        
        console.log('\n🔧 Bibliography columns addition complete!');
        
        // Verify the changes
        console.log('\n📊 Verifying bibliography columns:');
        for (const tableInfo of tablesToUpdate) {
            const verifyResult = await pool.query(`
                SELECT column_name, data_type, is_nullable
                FROM information_schema.columns 
                WHERE table_name = $1 AND column_name = 'bibliography'
            `, [tableInfo.table]);
            
            if (verifyResult.rows.length > 0) {
                const col = verifyResult.rows[0];
                console.log(`   ✅ ${tableInfo.table}.bibliography: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
            } else {
                console.log(`   ❌ ${tableInfo.table}.bibliography: NOT FOUND`);
            }
        }
        
        console.log('\n✅ Bibliography database schema update complete!');
        
    } catch (error) {
        console.error('❌ Error updating schema:', error.message);
    } finally {
        await pool.end();
    }
}

// Run if called directly
if (require.main === module) {
    addBibliographyColumns().catch(console.error);
}

module.exports = { addBibliographyColumns };
