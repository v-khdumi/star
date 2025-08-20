const pool = require('./config/database');

async function checkCastTable() {
  try {
    console.log('🔍 Checking cast-related table names...');
    
    // Test database connection
    await pool.query('SELECT 1');
    console.log('✅ Database connected');
    
    // Check all tables that might be cast-related
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name ILIKE '%cast%'
      ORDER BY table_name
    `;
    
    const tablesResult = await pool.query(tablesQuery);
    console.log('📋 Cast-related tables:');
    tablesResult.rows.forEach(table => {
      console.log(`  - ${table.table_name}`);
    });
    
    // Check if __cast exists specifically
    const castCheck = await pool.query(`
      SELECT COUNT(*) as count FROM information_schema.tables 
      WHERE table_name = '__cast'
    `);
    console.log(`\n🎭 __cast table exists: ${castCheck.rows[0].count > 0}`);
    
    // If __cast exists, check its structure
    if (castCheck.rows[0].count > 0) {
      const castStructure = await pool.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = '__cast'
        ORDER BY ordinal_position
      `);
      
      console.log('\n📋 __cast table columns:');
      castStructure.rows.forEach(col => {
        console.log(`  - ${col.column_name}: ${col.data_type}`);
      });
      
      // Check sample data
      const sampleData = await pool.query('SELECT * FROM __cast LIMIT 3');
      console.log(`\n📊 Sample __cast data (${sampleData.rowCount} rows):`);
      sampleData.rows.forEach((row, index) => {
        console.log(`  Row ${index + 1}:`, row);
      });
    }
    
  } catch (error) {
    console.error('❌ Error checking cast table:', error);
  } finally {
    process.exit(0);
  }
}

checkCastTable();
