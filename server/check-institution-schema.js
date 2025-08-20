const pool = require('./config/database');

async function checkInstitutionSchema() {
  try {
    console.log('🔍 Checking __institution table schema...');
    const schemaResult = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = '__institution'
      ORDER BY ordinal_position
    `);
    console.log('📋 __institution columns:', schemaResult.rows);

    console.log('\n🔍 Checking sample institution data...');
    const dataResult = await pool.query('SELECT id, name FROM __institution LIMIT 5');
    console.log('📄 Sample institutions:', dataResult.rows);

    console.log('\n🔍 Checking __users with institution_id...');
    const usersResult = await pool.query('SELECT id, email, institution_id FROM __users WHERE institution_id IS NOT NULL LIMIT 5');
    console.log('👥 Users with institutions:', usersResult.rows);

    console.log('\n🔍 Checking data types...');
    const typeResult = await pool.query(`
      SELECT 
        u.id as user_id, 
        u.email, 
        u.institution_id, 
        pg_typeof(u.institution_id) as institution_id_type,
        i.id as inst_id,
        pg_typeof(i.id) as inst_id_type,
        i.name as institution_name
      FROM __users u
      LEFT JOIN __institution i ON u.institution_id = i.id
      WHERE u.institution_id IS NOT NULL
      LIMIT 3
    `);
    console.log('🔗 Join test results:', typeResult.rows);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkInstitutionSchema();
