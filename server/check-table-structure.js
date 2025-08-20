const pool = require('./config/database');

async function checkUserTableStructure() {
  try {
    console.log('🔍 Checking __users table structure...');
    
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = '__users'
      ORDER BY ordinal_position
    `);
    
    console.log('📋 __users table columns:');
    result.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });
    
    // Also check a sample user
    console.log('\n🔍 Sample user data:');
    const sampleUser = await pool.query('SELECT * FROM __users LIMIT 1');
    if (sampleUser.rows.length > 0) {
      console.log('Sample user columns:', Object.keys(sampleUser.rows[0]));
      console.log('Sample user data:', sampleUser.rows[0]);
    }
    
  } catch (error) {
    console.error('❌ Error checking table structure:', error);
  } finally {
    process.exit(0);
  }
}

checkUserTableStructure();
