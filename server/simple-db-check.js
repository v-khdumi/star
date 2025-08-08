const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  password: 'postgres', 
  host: 'localhost',
  port: 5432,
  database: 'arttech',
});

async function simpleCheck() {
  try {
    console.log('🔍 Testing database connection...');
    
    const client = await pool.connect();
    console.log('✅ Database connected successfully');
    
    // Check if tables exist
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE '__%'
      ORDER BY table_name
    `);
    
    console.log('📋 Available tables:', tablesResult.rows.map(r => r.table_name).join(', '));
    
    // Check person table specifically
    if (tablesResult.rows.some(r => r.table_name === '__person')) {
      const personCount = await client.query('SELECT COUNT(*) FROM __person');
      console.log(`👥 Persons in database: ${personCount.rows[0].count}`);
      
      const personSample = await client.query('SELECT id, first_name, last_name, biography FROM __person LIMIT 3');
      console.log('📝 Sample persons:');
      personSample.rows.forEach(p => {
        console.log(`  • ID ${p.id}: ${p.first_name} ${p.last_name} ${p.biography ? '(has bio)' : '(no bio)'}`);
      });
    }
    
    client.release();
    await pool.end();
    
  } catch (error) {
    console.error('❌ Database error:', error.message);
  }
}

simpleCheck();
