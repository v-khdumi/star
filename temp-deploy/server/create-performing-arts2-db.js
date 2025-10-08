const { Pool } = require('pg');
require('dotenv').config({ path: '../.env' });

// Conexiune la baza de date postgres (default) pentru a crea noua bază de date
const adminPool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: 'postgres', // Conectez la postgres pentru a putea crea o nouă bază de date
  ssl: { rejectUnauthorized: false }
});

async function createNewDatabase() {
  const client = await adminPool.connect();
  
  try {
    console.log('🔍 Verific dacă baza de date REDACTED2 există deja...');
    
    // Verific dacă baza de date există
    const checkResult = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = 'REDACTED2'"
    );
    
    if (checkResult.rows.length > 0) {
      console.log('⚠️  Baza de date REDACTED2 există deja');
      
      // Întreb dacă vreau să o șterg și să o recreez
      console.log('🗑️  Șterg baza de date existentă...');
      
      // Închid conexiunile active
      await client.query(`
        SELECT pg_terminate_backend(pid) 
        FROM pg_stat_activity 
        WHERE datname = 'REDACTED2' AND pid <> pg_backend_pid()
      `);
      
      // Șterg baza de date
      await client.query('DROP DATABASE IF EXISTS REDACTED2');
      console.log('✅ Baza de date REDACTED2 a fost ștearsă');
    }
    
    // Creez baza de date nouă
    console.log('🆕 Creez baza de date REDACTED2...');
    await client.query('CREATE DATABASE REDACTED2');
    console.log('✅ Baza de date REDACTED2 a fost creată cu succes!');
    
    // Creez utilizatorul și acordă permisiuni
    console.log('👤 Configurez utilizatorul aadmin pentru noua bază de date...');
    
    client.release();
    
    // Conectez la noua bază de date pentru a configura permisiunile
    const newDbPool = new Pool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: 'REDACTED2',
      ssl: { rejectUnauthorized: false }
    });
    
    const newClient = await newDbPool.connect();
    
    // Instalez extensiile necesare
    console.log('🔧 Instalez extensiile necesare...');
    await newClient.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    await newClient.query('CREATE EXTENSION IF NOT EXISTS "unaccent"');
    
    try {
      await newClient.query('CREATE EXTENSION IF NOT EXISTS "postgis"');
      console.log('✅ Extensia PostGIS instalată');
    } catch (err) {
      console.log('⚠️  PostGIS nu este disponibil:', err.message);
    }
    
    newClient.release();
    await newDbPool.end();
    
    console.log('\n🎉 Baza de date REDACTED2 este pregătită pentru import!');
    console.log('📋 Următorul pas: importarea datelor din REDACTED.sql');
    
  } catch (error) {
    console.error('❌ Eroare la crearea bazei de date:', error.message);
    throw error;
  } finally {
    client.release();
    await adminPool.end();
  }
}

createNewDatabase().catch(console.error);
