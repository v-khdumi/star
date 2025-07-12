// Script pentru verificarea tabelelor existente pentru blog
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const pool = require('./config/database');

async function checkTablesForBlog() {
  let client;
  try {
    client = await pool.connect();
    console.log('✅ Conexiune la baza de date stabilită');
    
    // Verifică tabelele existente
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('🔍 Tabelele disponibile în baza de date:');
    result.rows.forEach(row => {
      console.log(`   - ${row.table_name}`);
    });
    
    // Verifică dacă directus_users există
    const usersCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'directus_users'
      );
    `);
    
    console.log('\n📊 Verificări speciale:');
    console.log(`   directus_users există: ${usersCheck.rows[0].exists}`);
    
    // Dacă directus_users nu există, să vedem ce tabele de users avem
    if (!usersCheck.rows[0].exists) {
      console.log('\n🔍 Căutare tabele cu "user" în nume:');
      const userTables = await client.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name LIKE '%user%'
        ORDER BY table_name
      `);
      
      userTables.rows.forEach(row => {
        console.log(`   - ${row.table_name}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Eroare:', error.message);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
    process.exit(0);
  }
}

checkTablesForBlog();
