const pool = require('./server/config/database');

async function checkColumns() {
  try {
    console.log('Checking __production table columns:');
    const result = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = '__production' 
      ORDER BY column_name
    `);
    
    console.log(`Found ${result.rows.length} columns:`);
    result.rows.forEach(col => {
      console.log(`  ${col.column_name}: ${col.data_type}`);
    });
    
    console.log('\nChecking for "city" column:');
    const cityCheck = result.rows.find(col => col.column_name === 'city');
    console.log(cityCheck ? 'City column exists' : 'City column DOES NOT exist');
    
    // Also check for location related columns
    console.log('\nLocation related columns:');
    const locationCols = result.rows.filter(col => 
      col.column_name.includes('location') || 
      col.column_name.includes('address') ||
      col.column_name.includes('venue')
    );
    locationCols.forEach(col => {
      console.log(`  ${col.column_name}: ${col.data_type}`);
    });
    
    await pool.end();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkColumns();
