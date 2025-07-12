const pool = require('./config/database');

async function checkTables() {
  try {
    console.log('🔍 Checking table structures...');
    
    // Check __person table
    const personResult = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = '__person' 
      ORDER BY ordinal_position
    `);
    
    console.log('\n📋 __person table columns:');
    personResult.rows.forEach(row => {
      console.log(`  ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
    });
    
    // Check __production table
    const productionResult = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = '__production' 
      ORDER BY ordinal_position
    `);
    
    console.log('\n📋 __production table columns:');
    productionResult.rows.forEach(row => {
      console.log(`  ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
    });
    
    // Check __work table
    const workResult = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = '__work' 
      ORDER BY ordinal_position
    `);
    
    console.log('\n📋 __work table columns:');
    workResult.rows.forEach(row => {
      console.log(`  ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error checking tables:', error);
    process.exit(1);
  }
}

checkTables();
