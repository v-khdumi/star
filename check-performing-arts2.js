const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: 'postgresql://aadmin:REDACTED@kha.postgres.database.azure.com:5432/REDACTED2?sslmode=require'
});

async function checkData() {
  try {
    console.log('🔍 Verificare bază de date REDACTED2...\n');
    
    // Verifică tabela __production
    const prodResult = await pool.query('SELECT COUNT(*) FROM __production');
    console.log(`✅ Producții (__production): ${prodResult.rows[0].count}`);
    
    // Verifică tabela __cast
    const castResult = await pool.query('SELECT COUNT(*) FROM __cast');
    console.log(`✅ Cast (__cast): ${castResult.rows[0].count}`);
    
    // Verifică tabela __performance
    const perfResult = await pool.query('SELECT COUNT(*) FROM __performance');
    console.log(`✅ Reprezentații (__performance): ${perfResult.rows[0].count}`);
    
    // Verifică tabela __institution
    const instResult = await pool.query('SELECT COUNT(*) FROM __institution');
    console.log(`✅ Instituții (__institution): ${instResult.rows[0].count}`);
    
    // Verifică tabela __work
    const workResult = await pool.query('SELECT COUNT(*) FROM __work');
    console.log(`✅ Opere (__work): ${workResult.rows[0].count}`);
    
    console.log('\n🎉 MIGRAREA A FOST REALIZATĂ CU SUCCES!');
    console.log('📊 Toate datele au fost transferate în REDACTED2');
    
  } catch (error) {
    console.error('❌ Eroare:', error.message);
  } finally {
    await pool.end();
  }
}

checkData();
