const pool = require('./config/database');

async function checkTables() {
  try {
    console.log('🔍 Checking existing tables...');
    
    const result = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND (table_name LIKE 'directus_%' OR table_name LIKE '__%') 
      ORDER BY table_name
    `);
    
    console.log('📋 Relevant tables found:');
    result.rows.forEach(row => console.log('-', row.table_name));
    
    // Check specifically for users and roles tables
    const userTables = result.rows.filter(row => 
      row.table_name.includes('user') || row.table_name.includes('role')
    );
    
    console.log('\n👤 User/Role tables:');
    userTables.forEach(row => console.log('-', row.table_name));
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    process.exit(0);
  }
}

checkTables();
