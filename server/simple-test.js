console.log('🚀 Script pornit...');

const { Pool } = require('pg');

console.log('📦 PostgreSQL package încărcat...');

// Configurația bazei de date KHA din .env
const pool = new Pool({
  user: 'aadmin',
  host: 'kha.postgres.database.azure.com',
  database: 'performing_arts',
  password: 'Parolamea123@',
  port: 5432,
  ssl: {
    rejectUnauthorized: false
  }
});

console.log('🔧 Pool creat...');

async function testConnection() {
  console.log('🔍 Începe testarea conexiunii...');
  
  try {
    console.log('🔗 Încercare de conectare...');
    
    const client = await pool.connect();
    console.log('✅ Conexiune reușită!');
    
    // Test simplu
    const result = await client.query('SELECT NOW()');
    console.log('⏰ Ora bazei de date:', result.rows[0].now);
    
    client.release();
    console.log('🔓 Client eliberat');
    
  } catch (error) {
    console.error('❌ Eroare:', error.message);
    console.error('📝 Stack:', error.stack);
  } finally {
    console.log('🔚 Închidere pool...');
    await pool.end();
    console.log('✅ Pool închis');
  }
}

console.log('📞 Apelând funcția de test...');
testConnection().then(() => {
  console.log('🏁 Test finalizat');
}).catch(err => {
  console.error('💥 Eroare în test:', err);
});
