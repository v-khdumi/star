const { Pool } = require('pg');

async function createDatabase() {
  const pool = new Pool({
    connectionString: 'postgresql://aadmin:Parolamea123%40@kha.postgres.database.azure.com:5432/postgres?sslmode=require'
  });

  try {
    console.log('Creez baza de date ...');
    
    // Încerc să creez baza de date
    await pool.query('CREATE DATABASE ');
    console.log('✅ Baza de date  creată!');
    
  } catch (error) {
    if (error.code === '42P04') {
      console.log('ℹ️  Baza de date  există deja');
    } else {
      console.error('❌ Eroare:', error.message);
    }
  } finally {
    await pool.end();
  }
}

createDatabase();
