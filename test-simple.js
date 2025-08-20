console.log('Test simplu funcționează!');
console.log('Node.js version:', process.version);

const { Pool } = require('pg');
require('dotenv').config();

console.log('DATABASE_URL există?', !!process.env.DATABASE_URL);

// Test conexiune simplă
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function testConnection() {
  try {
    console.log('Încerc să mă conectez la baza de date...');
    const client = await pool.connect();
    console.log('✅ Conexiune reușită!');
    
    const result = await client.query('SELECT NOW()');
    console.log('⏰ Timpul serverului:', result.rows[0].now);
    
    client.release();
    await pool.end();
  } catch (error) {
    console.error('❌ Eroare de conexiune:', error.message);
  }
}

testConnection();
