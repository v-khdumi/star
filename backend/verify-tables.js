const { Pool } = require('pg');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env') });

// Create a PostgreSQL connection pool (same as create-tables.js)
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  connectionTimeoutMillis: 30000
});

async function verifyTables() {
  try {
    console.log('🔍 Verifying database migration completion...\n');
    
    // Check all tables with __ prefix
    const result = await pool.query(`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public' AND tablename LIKE '___%'
      ORDER BY tablename;
    `);
    
    console.log('✅ All tables with __ prefix created:');
    console.log('=====================================');
    result.rows.forEach((row, index) => {
      console.log(`${index + 1}. ${row.tablename}`);
    });
    console.log(`\nTotal tables created: ${result.rows.length}`);
    
    // Test queries on main tables
    const tables = ['__user', '__institution', '__person', '__work', '__production'];
    console.log('\n🧪 Testing queries on main tables:');
    console.log('==================================');
    
    for (const table of tables) {
      try {
        const testQuery = await pool.query(`SELECT COUNT(*) FROM ${table}`);
        console.log(`✅ ${table}: ${testQuery.rows[0].count} records`);
      } catch (error) {
        console.log(`❌ ${table}: Error - ${error.message}`);
      }
    }
    
    console.log('\n🎉 Migration verification completed!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

verifyTables();
