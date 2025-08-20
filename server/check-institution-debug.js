const pool = require('./config/database');

async function checkInstitution() {
  try {
    console.log('🔍 Checking __institution table schema...');
    
    // Check if table exists
    const tableExists = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = '__institution'
      );
    `);
    console.log('Table exists:', tableExists.rows[0].exists);
    
    if (tableExists.rows[0].exists) {
      // Get table columns
      const columns = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns 
        WHERE table_name = '__institution'
        ORDER BY ordinal_position;
      `);
      console.log('📋 Columns:', columns.rows);
      
      // Check sample data
      const sampleData = await pool.query('SELECT id, name FROM __institution LIMIT 3');
      console.log('📊 Sample data:', sampleData.rows);
    }
    
    // Check users with institution_id
    console.log('\n🔍 Checking users with institution_id...');
    const usersWithInstitution = await pool.query(`
      SELECT id, email, institution_id 
      FROM __users 
      WHERE institution_id IS NOT NULL 
      LIMIT 5
    `);
    console.log('👥 Users with institutions:', usersWithInstitution.rows);
    
    // Check if institution_id values match existing institution IDs
    if (usersWithInstitution.rows.length > 0) {
      const institutionIds = usersWithInstitution.rows.map(u => u.institution_id);
      console.log('🔍 Checking if these institution IDs exist in __institution...');
      const matchingInstitutions = await pool.query(`
        SELECT id, name 
        FROM __institution 
        WHERE id = ANY($1)
      `, [institutionIds]);
      console.log('🏛️ Matching institutions:', matchingInstitutions.rows);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    process.exit(0);
  }
}

checkInstitution();
