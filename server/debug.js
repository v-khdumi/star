const mysql = require('mysql2/promise');
require('dotenv').config({ path: '../.env' });

async function debugDatabase() {
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });

        console.log('✅ Conectat la baza de date');
        console.log('Database:', process.env.DB_NAME);
        console.log('Host:', process.env.DB_HOST);
        console.log('User:', process.env.DB_USER);

        // Listează toate tabelele
        const [tables] = await connection.execute('SHOW TABLES');
        console.log('\n📋 Tabele existente:');
        tables.forEach(table => {
            const tableName = Object.values(table)[0];
            console.log('  -', tableName);
        });

        // Verifică dacă tabelele de blog există
        const blogTables = ['blog_categories', 'blog_posts', 'blog_post_categories'];
        console.log('\n🔍 Verificare tabele blog:');
        for (const tableName of blogTables) {
            try {
                const [rows] = await connection.execute(`SHOW TABLES LIKE '${tableName}'`);
                if (rows.length > 0) {
                    console.log(`  ✅ ${tableName} - există`);
                    const [describe] = await connection.execute(`DESCRIBE ${tableName}`);
                    console.log(`     Coloane: ${describe.map(col => col.Field).join(', ')}`);
                } else {
                    console.log(`  ❌ ${tableName} - nu există`);
                }
            } catch (error) {
                console.log(`  ❌ ${tableName} - eroare:`, error.message);
            }
        }

    } catch (error) {
        console.error('❌ Eroare:', error.message);
        console.error('Detalii:', {
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

debugDatabase();
