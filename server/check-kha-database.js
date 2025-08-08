const { Pool } = require('pg');
require('dotenv').config();

console.log('🚀 Pornire verificare bază de date...');
console.log('Configurație:', {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    ssl: process.env.DB_SSL
});

// Configurația pentru baza de date KHA
const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

async function checkDatabaseStructure() {
    try {
        console.log('🔍 Verificare structură bază de date KHA...\n');

        // Verifică toate tabelele
        console.log('📋 Tabele disponibile:');
        const tablesResult = await pool.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            ORDER BY table_name
        `);
        
        console.log(tablesResult.rows.map(row => `  - ${row.table_name}`).join('\n'));
        console.log(`\nTotal tabele: ${tablesResult.rows.length}\n`);

        // Pentru fiecare tabel principal, verifică structura și numărul de înregistrări
        const mainTables = ['persons', 'works', 'productions', 'institutions'];
        
        for (const tableName of mainTables) {
            console.log(`\n📊 Analiză tabel: ${tableName.toUpperCase()}`);
            console.log('═'.repeat(50));
            
            try {
                // Verifică structura coloanelor
                const columnsResult = await pool.query(`
                    SELECT column_name, data_type, is_nullable, column_default
                    FROM information_schema.columns 
                    WHERE table_name = $1 
                    ORDER BY ordinal_position
                `, [tableName]);
                
                console.log('Coloane:');
                columnsResult.rows.forEach(col => {
                    console.log(`  - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'NO' ? '🔒' : '📝'}`);
                });
                
                // Verifică numărul total de înregistrări
                const countResult = await pool.query(`SELECT COUNT(*) as total FROM ${tableName}`);
                console.log(`\nTotal înregistrări: ${countResult.rows[0].total}`);
                
                // Verifică câte înregistrări au date complete
                const sampleResult = await pool.query(`SELECT * FROM ${tableName} LIMIT 5`);
                console.log('\nExemple de date (primele 5 înregistrări):');
                sampleResult.rows.forEach((row, index) => {
                    console.log(`  ${index + 1}. ID: ${row.id || 'N/A'} | Nume: ${row.name || row.title || row.first_name + ' ' + row.last_name || 'N/A'}`);
                });
                
                // Verifică câmpuri goale pentru date importante
                if (tableName === 'persons') {
                    const emptyFieldsResult = await pool.query(`
                        SELECT 
                            COUNT(*) as total,
                            COUNT(CASE WHEN biography IS NULL OR biography = '' THEN 1 END) as empty_biography,
                            COUNT(CASE WHEN birth_date IS NULL THEN 1 END) as empty_birth_date,
                            COUNT(CASE WHEN photo_url IS NULL OR photo_url = '' THEN 1 END) as empty_photo
                        FROM persons
                    `);
                    const stats = emptyFieldsResult.rows[0];
                    console.log('\nStatistici câmpuri:');
                    console.log(`  - Biografii goale: ${stats.empty_biography}/${stats.total}`);
                    console.log(`  - Date naștere lipsă: ${stats.empty_birth_date}/${stats.total}`);
                    console.log(`  - Poze lipsă: ${stats.empty_photo}/${stats.total}`);
                }
                
            } catch (error) {
                console.log(`❌ Eroare la analiza tabelului ${tableName}: ${error.message}`);
            }
        }

        // Verifică relațiile între tabele
        console.log('\n🔗 Verificare relații între tabele:');
        console.log('═'.repeat(50));
        
        try {
            // Relații persoane-producții
            const personProductionResult = await pool.query(`
                SELECT 
                    COUNT(DISTINCT pp.person_id) as persons_with_productions,
                    COUNT(DISTINCT pp.production_id) as productions_with_persons,
                    COUNT(*) as total_relations
                FROM person_productions pp
            `);
            console.log('Persoane-Producții:');
            console.log(`  - Persoane cu producții: ${personProductionResult.rows[0].persons_with_productions}`);
            console.log(`  - Producții cu persoane: ${personProductionResult.rows[0].productions_with_persons}`);
            console.log(`  - Total relații: ${personProductionResult.rows[0].total_relations}`);
            
        } catch (error) {
            console.log(`❌ Eroare la verificarea relațiilor: ${error.message}`);
        }

    } catch (error) {
        console.error('❌ Eroare la conectarea la baza de date:', error.message);
    } finally {
        await pool.end();
    }
}

checkDatabaseStructure();
