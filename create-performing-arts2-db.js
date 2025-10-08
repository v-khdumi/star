const { Pool } = require('pg');
require('dotenv').config();

async function createPerformingArts2Database() {
  // Conectez la baza de date postgres pentru a crea noua bază de date
  const adminPool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: 'postgres', // conectez la baza de date postgres pentru a crea alta
    ssl: { rejectUnauthorized: false }
  });

  try {
    console.log('🔌 Conectez la serverul PostgreSQL...');
    
    // Verific dacă baza de date REDACTED2 există deja
    const checkDb = await adminPool.query(
      "SELECT 1 FROM pg_database WHERE datname = 'REDACTED2'"
    );
    
    if (checkDb.rows.length > 0) {
      console.log('⚠️  Baza de date REDACTED2 există deja');
      
      // Șterg baza de date existentă
      console.log('🗑️  Șterg baza de date existentă...');
      await adminPool.query('DROP DATABASE REDACTED2');
      console.log('✅ Baza de date existing ștearsă');
    }
    
    // Creez noua bază de date
    console.log('🏗️  Creez noua bază de date REDACTED2...');
    await adminPool.query('CREATE DATABASE REDACTED2');
    console.log('✅ Baza de date REDACTED2 creată cu succes!');
    
    // Creez rolul REDACTED dacă nu există
    try {
      await adminPool.query("CREATE ROLE REDACTED WITH LOGIN");
      console.log('✅ Rolul REDACTED creat');
    } catch (roleError) {
      console.log('ℹ️  Rolul REDACTED există deja');
    }
    
    // Acord permisiuni
    await adminPool.query("GRANT ALL PRIVILEGES ON DATABASE REDACTED2 TO REDACTED");
    await adminPool.query("GRANT ALL PRIVILEGES ON DATABASE REDACTED2 TO aadmin");
    console.log('✅ Permisiuni acordate');
    
  } catch (error) {
    console.error('❌ Eroare la crearea bazei de date:', error.message);
  } finally {
    await adminPool.end();
  }
}

createPerformingArts2Database();
