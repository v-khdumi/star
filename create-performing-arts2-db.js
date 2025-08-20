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
    
    // Verific dacă baza de date  există deja
    const checkDb = await adminPool.query(
      "SELECT 1 FROM pg_database WHERE datname = ''"
    );
    
    if (checkDb.rows.length > 0) {
      console.log('⚠️  Baza de date  există deja');
      
      // Șterg baza de date existentă
      console.log('🗑️  Șterg baza de date existentă...');
      await adminPool.query('DROP DATABASE ');
      console.log('✅ Baza de date existing ștearsă');
    }
    
    // Creez noua bază de date
    console.log('🏗️  Creez noua bază de date ...');
    await adminPool.query('CREATE DATABASE ');
    console.log('✅ Baza de date  creată cu succes!');
    
    // Creez rolul performing_arts dacă nu există
    try {
      await adminPool.query("CREATE ROLE performing_arts WITH LOGIN");
      console.log('✅ Rolul performing_arts creat');
    } catch (roleError) {
      console.log('ℹ️  Rolul performing_arts există deja');
    }
    
    // Acord permisiuni
    await adminPool.query("GRANT ALL PRIVILEGES ON DATABASE  TO performing_arts");
    await adminPool.query("GRANT ALL PRIVILEGES ON DATABASE  TO aadmin");
    console.log('✅ Permisiuni acordate');
    
  } catch (error) {
    console.error('❌ Eroare la crearea bazei de date:', error.message);
  } finally {
    await adminPool.end();
  }
}

createPerformingArts2Database();
