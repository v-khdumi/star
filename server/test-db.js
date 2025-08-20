const { Pool } = require('pg');

async function testConnection() {
  const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'performing_arts2',
    password: 'parola',
    port: 5432,
  });

  try {
    console.log('Testing database connection...');
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Database connection successful!');
    console.log('Current time:', result.rows[0].now);

    console.log('\n📋 Checking vocabulary_requests table...');
    const tableCheck = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'vocabulary_requests'
      ORDER BY ordinal_position
    `);

    if (tableCheck.rows.length === 0) {
      console.log('❌ vocabulary_requests table not found');
    } else {
      console.log('✅ vocabulary_requests table found with columns:');
      tableCheck.rows.forEach(row => {
        console.log(`  - ${row.column_name} (${row.data_type})`);
      });

      const hasApprovedBy = tableCheck.rows.some(row => row.column_name === 'approved_by');
      if (hasApprovedBy) {
        console.log('✅ approved_by column exists');
      } else {
        console.log('❌ approved_by column is MISSING!');
        console.log('\n🔧 Run this SQL to fix:');
        console.log('ALTER TABLE vocabulary_requests ADD COLUMN approved_by INTEGER REFERENCES users(id);');
      }
    }

  } catch (error) {
    console.error('❌ Database error:', error.message);
  } finally {
    await pool.end();
    console.log('Database connection closed.');
  }
}

testConnection().catch(console.error);
