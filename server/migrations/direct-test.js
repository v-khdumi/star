// Test direct fără dependențe
const { Pool } = require('pg');

console.log('\n🔍 TEST CONEXIUNE DIRECTĂ\n');

const pool = new Pool({
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED',
  ssl: { rejectUnauthorized: false }
});

(async () => {
  try {
    console.log('Conectare...');
    const result = await pool.query('SELECT COUNT(*) FROM __production');
    console.log('✅ Conectat! Total producții:', result.rows[0].count);
    
    const replika = await pool.query(`SELECT * FROM __institution WHERE name ILIKE '%Replika%'`);
    console.log('\nInstituții Replika găsite:', replika.rows.length);
    console.log(replika.rows);
    
  } catch (err) {
    console.error('❌ EROARE:', err.message);
  } finally {
    await pool.end();
  }
})();
