// Script pentru rularea migrației câmpurilor de formular dinamice
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const fs = require('fs');
const pool = require('./config/database');

console.log('🔄 Încep rularea migrației pentru câmpuri de formular...');

async function runFormFieldsMigration() {
  let client;
  try {
    client = await pool.connect();
    console.log('✅ Conexiune la baza de date stabilită');
    
    // Verifică dacă tabelele există deja
    const existingTables = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('form_fields', 'form_field_values')
      ORDER BY table_name
    `);
    
    if (existingTables.rows.length > 0) {
      console.log('⚠️ Tabele de câmpuri de formular existente detectate:');
      existingTables.rows.forEach(row => {
        console.log(`   - ${row.table_name}`);
      });
      console.log('Continuăm cu migrația...');
    }
    
    // Citește fișierul de migrație
    const migrationPath = path.join(__dirname, 'migrations', '001_create_form_fields_tables.sql');
    console.log('📁 Citesc migrația din:', migrationPath);
    
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    console.log('📄 Migrația a fost citită cu succes');
    
    // Execută migrația ca o singură tranzacție
    console.log('⚡ Execut migrația...');
    await client.query('BEGIN');
    
    try {
      // Executăm întregul script SQL ca o singură comandă
      // Acest lucru evită problemele cu împărțirea după ; care poate afecta
      // funcțiile și triggerele PostgreSQL
      await client.query(migrationSQL);
      
      await client.query('COMMIT');
      console.log('✅ Migrația pentru câmpuri de formular a fost executată cu succes!');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
    
    // Verifică dacă tabelele au fost create
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('form_fields', 'form_field_values')
      ORDER BY table_name
    `);
    
    console.log('🔍 Tabelele de câmpuri de formular disponibile:', result.rows.length);
    result.rows.forEach(row => {
      console.log(`   ✓ ${row.table_name}`);
    });
    
    console.log('\n✅ Migrația a fost finalizată cu succes!');
    
  } catch (error) {
    console.error('❌ Eroare la rularea migrației:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    if (client) {
      client.release();
      console.log('🔌 Conexiunea la baza de date a fost închisă');
    }
    await pool.end();
    process.exit(0);
  }
}

runFormFieldsMigration();
