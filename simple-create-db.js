const { Pool } = require('pg');

async function createDatabase() {
  const pool = new Pool({
    connectionString: 'postgresql://aadmin:REDACTED@kha.postgres.database.azure.com:5432/postgres?sslmode=require'
  });

  try {
    console.log('Creez baza de date REDACTED2...');
    
    // Încerc să creez baza de date
    await pool.query('CREATE DATABASE REDACTED2');
    console.log('✅ Baza de date REDACTED2 creată!');
    
  } catch (error) {
    if (error.code === '42P04') {
      console.log('ℹ️  Baza de date REDACTED2 există deja');
    } else {
      console.error('❌ Eroare:', error.message);
    }
  } finally {
    await pool.end();
  }
}

createDatabase();
