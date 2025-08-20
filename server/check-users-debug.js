const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'performing_arts2',
  password: '123',
  port: 5432
});

async function checkUsers() {
  try {
    const result = await pool.query(`
      SELECT id, email, first_name, last_name, role_name, status, institution_id, created_at 
      FROM __users 
      ORDER BY created_at DESC 
      LIMIT 10
    `);
    
    console.log('📊 Users in database:');
    console.table(result.rows);
    
    // Check institutions
    const instResult = await pool.query('SELECT id, name FROM __institution LIMIT 5');
    console.log('\n🏛️ Institutions in database:');
    console.table(instResult.rows);
    
  } catch (error) {
    console.error('Error checking users:', error);
  } finally {
    process.exit(0);
  }
}

checkUsers();
