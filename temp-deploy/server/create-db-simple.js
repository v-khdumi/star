const { Pool } = require('pg');
require('dotenv').config({ path: '../.env' });

async function createDatabase() {
  // Conexiune la postgres pentru a putea crea DB
  const config = {
    host: 'kha.postgres.database.azure.com',
    port: 5432,
    user: 'aadmin',
    password: 'REDACTED',
    database: 'postgres', // Conectez la postgres pentru admin
    ssl: { rejectUnauthorized: false }
  };

  const pool = new Pool(config);
  
  try {
    console.log('🔗 Conectez la serverul PostgreSQL...');
    
    // Testez conexiunea
    const client = await pool.connect();
    const result = await client.query('SELECT version()');
    console.log('✅ Conectat cu succes!');
    console.log(`📋 Versiune: ${result.rows[0].version.substring(0, 60)}...`);
    
    // Verific dacă baza de date există
    console.log('🔍 Verific dacă REDACTED2 există...');
    const checkDb = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = 'REDACTED2'"
    );
    
    if (checkDb.rows.length > 0) {
      console.log('⚠️  Baza de date REDACTED2 există deja');
      console.log('🗑️  O voi șterge și recrea...');
      
      // Închid conexiunile active la REDACTED2
      await client.query(`
        SELECT pg_terminate_backend(pid) 
        FROM pg_stat_activity 
        WHERE datname = 'REDACTED2' AND pid <> pg_backend_pid()
      `);
      
      // Șterg baza de date
      await client.query('DROP DATABASE REDACTED2');
      console.log('✅ Baza de date veche ștearsă');
    }
    
    // Creez baza de date nouă
    console.log('🆕 Creez baza de date REDACTED2...');
    await client.query('CREATE DATABASE REDACTED2 WITH OWNER aadmin ENCODING \'UTF8\'');
    console.log('✅ Baza de date REDACTED2 creată cu succes!');
    
    client.release();
    
    console.log('\n🎉 SUCCESS! Baza de date REDACTED2 este pregătită!');
    console.log('📋 Următorul pas: modificarea .env și importul datelor');
    
  } catch (error) {
    console.error('❌ Eroare:', error.message);
    console.error('📝 Detalii:', error);
  } finally {
    await pool.end();
  }
}

createDatabase();
